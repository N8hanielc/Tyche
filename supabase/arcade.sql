-- ============================================================================
-- Tyche — Arcade (solo mini games played for points)
-- Run in Supabase → SQL Editor after schema.sql. Safe to re-run.
--
-- A run is: arcade_start (stake leaves your balance) → play → arcade_finish
-- (cash out pays stake × multiplier, a loss pays nothing). Multipliers and
-- caps live here, not in the app, so a modified client can't change payouts.
--
-- Luck games (Hi-Lo, Mines) are dealt here: cards are drawn and mines placed
-- on the server, moves go through arcade_move, and mine positions are only
-- revealed once a round is over.
-- Skill games (Juke, Bounce, Cups) can't be replayed server-side, so the
-- server checks the run is plausible (time vs progress) and caps the payout.
-- ============================================================================

create table if not exists tyche_private.arcade_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  game text not null,                 -- juke | bounce | hilo | mines | cups
  difficulty text not null,           -- easy | med | hard
  stake int not null check (stake > 0),
  status text not null default 'open', -- open | won | lost
  yards int,                          -- progress: yards, metres, streak, gems or rounds
  multiplier numeric,
  payout int,
  started_at timestamptz not null default clock_timestamp(),
  ended_at timestamptz
);
alter table tyche_private.arcade_runs add column if not exists state jsonb not null default '{}'::jsonb;
create index if not exists arcade_runs_user_at on tyche_private.arcade_runs (user_id, started_at desc);

-- Admin-overridable knobs (tyche_private.settings), with defaults.
create or replace function tyche_private.arcade_cfg(k text) returns numeric language sql stable as $$
  select coalesce((select value from tyche_private.settings where key = k),
    case k
      when 'arcade_max_mult' then 25          -- no single run pays more than 25× its stake
      when 'arcade_max_stake' then 250
      when 'arcade_daily_win_cap' then 2000   -- most net points one account can win in the arcade per day
      when 'juke_growth_easy' then 1.03
      when 'juke_growth_med' then 1.25
      when 'juke_growth_hard' then 1.45
      when 'juke_min_secs_per_yard' then 0.17
      when 'bounce_per_metre_easy' then 0.004
      when 'bounce_per_metre_med' then 0.02
      when 'bounce_per_metre_hard' then 0.05
      when 'bounce_max_metres_per_sec' then 6
      when 'hilo_edge' then 0.95
      when 'mines_edge' then 0.97
      when 'mines_easy' then 1
      when 'mines_med' then 3
      when 'mines_hard' then 6
      when 'cups_factor_easy' then 1.25
      when 'cups_factor_med' then 1.45
      when 'cups_factor_hard' then 1.8
      when 'cups_min_secs_per_round' then 2.5
      else null end)
$$;

create or replace function tyche_private.arcade_card() returns jsonb language sql volatile as $$
  select jsonb_build_object('r', 2 + floor(random() * 13)::int, 's', floor(random() * 4)::int)
$$;

-- multiplier after k gems with b mines on a 25-tile board
create or replace function tyche_private.mines_mult(b int, k int) returns numeric language plpgsql stable as $$
declare m numeric := tyche_private.arcade_cfg('mines_edge'); i int;
begin
  if k <= 0 then return 1; end if;
  for i in 0 .. k - 1 loop m := m * (25 - i)::numeric / (25 - b - i); end loop;
  return m;
end $$;

-- what the player is allowed to see of a run
create or replace function tyche_private.arcade_public(r tyche_private.arcade_runs) returns jsonb language sql stable as $$
  select case r.game
    when 'mines' then jsonb_build_object('open', r.state -> 'open', 'bombs', jsonb_array_length(r.state -> 'mines'), 'status', r.status, 'payout', r.payout)
      || case when r.status <> 'open' then jsonb_build_object('mines', r.state -> 'mines') else '{}'::jsonb end
    else r.state || jsonb_build_object('status', r.status, 'payout', r.payout)
  end
$$;

-- pays a winning run, applying the per-run and daily caps
create or replace function tyche_private.arcade_pay(run uuid, mult numeric, progress int) returns int
language plpgsql security definer set search_path = public as $$
declare r tyche_private.arcade_runs; pay int; won_today int; cap int;
begin
  select * into r from tyche_private.arcade_runs where id = run for update;
  mult := least(mult, tyche_private.arcade_cfg('arcade_max_mult'));
  pay := round(r.stake * mult)::int;
  select coalesce(sum(payout - stake), 0) into won_today from tyche_private.arcade_runs
  where user_id = r.user_id and status in ('won', 'lost') and ended_at >= date_trunc('day', now());
  cap := tyche_private.arcade_cfg('arcade_daily_win_cap')::int;
  pay := least(pay, greatest(r.stake, r.stake + cap - greatest(won_today, 0)));
  update tyche_private.arcade_runs set status = 'won', yards = progress, multiplier = mult, payout = pay, ended_at = now() where id = run;
  perform tyche_private.pts('arcade_win');
  update profiles set points = points + pay where id = r.user_id;
  return pay;
end $$;

create or replace function public.arcade_start(game text, difficulty text, stake int) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := tyche_private.me();
  bal int;
  rid uuid;
  st jsonb := '{}'::jsonb;
begin
  perform tyche_private.assert_can_play(uid);
  if game not in ('juke', 'bounce', 'hilo', 'mines', 'cups') then raise exception 'Unknown game'; end if;
  if difficulty not in ('easy', 'med', 'hard') then raise exception 'Unknown difficulty'; end if;
  if stake < tyche_private.cfg('min_stake') or stake > tyche_private.arcade_cfg('arcade_max_stake') then
    raise exception 'Stake must be between % and % points', tyche_private.cfg('min_stake'), tyche_private.arcade_cfg('arcade_max_stake');
  end if;
  -- a run left open (app closed mid-run) counts as lost
  update tyche_private.arcade_runs set status = 'lost', payout = 0, ended_at = now() where user_id = uid and status = 'open';
  select points into bal from profiles where id = uid for update;
  if bal < stake then raise exception 'Not enough points'; end if;
  if game = 'hilo' then
    st := jsonb_build_object('card', tyche_private.arcade_card(), 'mult', 1, 'streak', 0, 'skips', 3);
  elsif game = 'mines' then
    st := jsonb_build_object('open', '[]'::jsonb, 'mines',
      (select jsonb_agg(i) from (select i from generate_series(0, 24) i order by random() limit tyche_private.arcade_cfg('mines_' || difficulty)::int) x));
  end if;
  insert into tyche_private.arcade_runs (user_id, game, difficulty, stake, state) values (uid, game, difficulty, stake, st) returning id into rid;
  perform tyche_private.pts('arcade_stake');
  update profiles set points = points - stake where id = uid;
  perform tyche_private.touch(uid);
  return rid;
end $$;

create or replace function public.arcade_peek(run uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r tyche_private.arcade_runs;
begin
  select * into r from tyche_private.arcade_runs where id = run and user_id = tyche_private.me();
  if not found then raise exception 'Run not found'; end if;
  return tyche_private.arcade_public(r);
end $$;

-- Hi-Lo: mv = {"dir": "hi" | "lo" | "skip"}. Mines: mv = {"tile": 0-24}.
create or replace function public.arcade_move(run uuid, mv jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := tyche_private.me();
  r tyche_private.arcade_runs;
  st jsonb;
  cur jsonb; nx jsonb; rk int; nr int; n int; dir text; res text;
  tile int; k int; b int;
begin
  select * into r from tyche_private.arcade_runs where id = run and user_id = uid for update;
  if not found then raise exception 'Run not found'; end if;
  if r.status <> 'open' then raise exception 'This run is already over'; end if;
  st := r.state;

  if r.game = 'hilo' then
    cur := st -> 'card'; rk := (cur ->> 'r')::int; dir := mv ->> 'dir';
    if dir = 'skip' then
      if (st ->> 'skips')::int <= 0 then raise exception 'No skips left'; end if;
      st := st || jsonb_build_object('card', tyche_private.arcade_card(), 'prev', cur, 'last', 'skip', 'skips', (st ->> 'skips')::int - 1);
    else
      n := case dir when 'hi' then 14 - rk when 'lo' then rk - 2 end;
      if n is null then raise exception 'Unknown move'; end if;
      if n = 0 then raise exception 'That call can’t win'; end if;
      nx := tyche_private.arcade_card(); nr := (nx ->> 'r')::int;
      if nr = rk then res := 'push';
      elsif (dir = 'hi' and nr > rk) or (dir = 'lo' and nr < rk) then res := 'win';
      else res := 'lose'; end if;
      st := st || jsonb_build_object('card', nx, 'prev', cur, 'last', res);
      if res = 'win' then
        st := st || jsonb_build_object('mult', round((st ->> 'mult')::numeric * tyche_private.arcade_cfg('hilo_edge') * 12 / n, 4), 'streak', (st ->> 'streak')::int + 1);
      end if;
    end if;
    update tyche_private.arcade_runs set state = st where id = run;
    if res = 'lose' then
      update tyche_private.arcade_runs set status = 'lost', yards = (st ->> 'streak')::int, payout = 0, ended_at = now() where id = run;
    end if;

  elsif r.game = 'mines' then
    tile := (mv ->> 'tile')::int;
    if tile is null or tile < 0 or tile > 24 then raise exception 'Unknown tile'; end if;
    if (st -> 'open') @> to_jsonb(tile) then raise exception 'Already open'; end if;
    b := jsonb_array_length(st -> 'mines');
    if (st -> 'mines') @> to_jsonb(tile) then
      st := st || jsonb_build_object('boom', tile);
      update tyche_private.arcade_runs set state = st, status = 'lost', yards = jsonb_array_length(st -> 'open'), payout = 0, ended_at = now() where id = run;
    else
      st := st || jsonb_build_object('open', (st -> 'open') || to_jsonb(tile));
      update tyche_private.arcade_runs set state = st where id = run;
      k := jsonb_array_length(st -> 'open');
      if k = 25 - b then perform tyche_private.arcade_pay(run, tyche_private.mines_mult(b, k), k); end if;
    end if;

  else
    raise exception 'This game has no moves';
  end if;

  select * into r from tyche_private.arcade_runs where id = run;
  return tyche_private.arcade_public(r);
end $$;

-- outcome: 'cashout' or 'tackled'/'lost'. progress = yards (Juke), metres (Bounce), rounds won (Cups);
-- ignored for Hi-Lo and Mines, which the server already knows. Returns the points paid.
create or replace function public.arcade_finish(run uuid, outcome text, yards int) returns int
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := tyche_private.me();
  r tyche_private.arcade_runs;
  mult numeric;
  secs numeric;
  prog int := coalesce(yards, 0);
begin
  select * into r from tyche_private.arcade_runs where id = run and user_id = uid for update;
  if not found then raise exception 'Run not found'; end if;
  if r.status <> 'open' then raise exception 'This run is already over'; end if;

  if outcome in ('tackled', 'lost') then
    update tyche_private.arcade_runs set status = 'lost', yards = greatest(prog, 0), payout = 0, ended_at = now() where id = run;
    return 0;
  end if;
  if outcome <> 'cashout' then raise exception 'Unknown outcome'; end if;
  secs := extract(epoch from now() - r.started_at);

  if r.game = 'hilo' then
    prog := (r.state ->> 'streak')::int;
    if prog <= 0 then raise exception 'Win a call before cashing out'; end if;
    mult := (r.state ->> 'mult')::numeric;
  elsif r.game = 'mines' then
    prog := jsonb_array_length(r.state -> 'open');
    if prog <= 0 then raise exception 'Find a gem before cashing out'; end if;
    mult := tyche_private.mines_mult(jsonb_array_length(r.state -> 'mines'), prog);
  elsif prog <= 0 then
    raise exception 'Nothing to cash out yet';
  elsif r.game = 'juke' then
    if prog > 60 or secs < prog * tyche_private.arcade_cfg('juke_min_secs_per_yard') then raise exception 'That run doesn’t add up'; end if;
    mult := power(tyche_private.arcade_cfg('juke_growth_' || r.difficulty), prog);
  elsif r.game = 'bounce' then
    if prog > 2000 or prog > secs * tyche_private.arcade_cfg('bounce_max_metres_per_sec') + 5 then raise exception 'That run doesn’t add up'; end if;
    mult := 1 + tyche_private.arcade_cfg('bounce_per_metre_' || r.difficulty) * prog;
  elsif r.game = 'cups' then
    if prog > 30 or secs < prog * tyche_private.arcade_cfg('cups_min_secs_per_round') then raise exception 'That run doesn’t add up'; end if;
    mult := power(tyche_private.arcade_cfg('cups_factor_' || r.difficulty), prog);
  end if;
  return tyche_private.arcade_pay(run, mult, prog);
end $$;

revoke execute on function tyche_private.arcade_pay(uuid, numeric, int) from public, anon, authenticated;
revoke execute on function public.arcade_start(text, text, int) from public, anon;
revoke execute on function public.arcade_peek(uuid) from public, anon;
revoke execute on function public.arcade_move(uuid, jsonb) from public, anon;
revoke execute on function public.arcade_finish(uuid, text, int) from public, anon;
grant execute on function public.arcade_start(text, text, int) to authenticated;
grant execute on function public.arcade_peek(uuid) to authenticated;
grant execute on function public.arcade_move(uuid, jsonb) to authenticated;
grant execute on function public.arcade_finish(uuid, text, int) to authenticated;

-- Tell the API to pick up the new functions right away (fixes "Could not find the function").
notify pgrst, 'reload schema';
