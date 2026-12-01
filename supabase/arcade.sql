-- ============================================================================
-- Tyche — Arcade (solo mini games played for points)
-- Run in Supabase → SQL Editor after schema.sql. Safe to re-run.
--
-- A run is: arcade_start (stake leaves your balance) → play → arcade_finish
-- (cash out pays stake × multiplier, a tackle pays nothing). Multipliers and
-- caps live here, not in the app, so a modified client can't change payouts.
-- Juke is a skill game, so the server can't replay it; instead it checks the
-- run is plausible (time per yard, max yards) and caps the payout.
-- ============================================================================

create table if not exists tyche_private.arcade_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  game text not null,                 -- juke | bounce
  difficulty text not null,           -- easy | med | hard
  stake int not null check (stake > 0),
  status text not null default 'open', -- open | won | lost
  yards int,
  multiplier numeric,
  payout int,
  started_at timestamptz not null default clock_timestamp(),
  ended_at timestamptz
);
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
      else null end)
$$;

create or replace function public.arcade_start(game text, difficulty text, stake int) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := tyche_private.me();
  bal int;
  rid uuid;
begin
  perform tyche_private.assert_can_play(uid);
  if game not in ('juke', 'bounce') then raise exception 'Unknown game'; end if;
  if difficulty not in ('easy', 'med', 'hard') then raise exception 'Unknown difficulty'; end if;
  if stake < tyche_private.cfg('min_stake') or stake > tyche_private.arcade_cfg('arcade_max_stake') then
    raise exception 'Stake must be between % and % points', tyche_private.cfg('min_stake'), tyche_private.arcade_cfg('arcade_max_stake');
  end if;
  -- a run left open (app closed mid-run) counts as lost
  update tyche_private.arcade_runs set status = 'lost', payout = 0, ended_at = now() where user_id = uid and status = 'open';
  select points into bal from profiles where id = uid for update;
  if bal < stake then raise exception 'Not enough points'; end if;
  insert into tyche_private.arcade_runs (user_id, game, difficulty, stake) values (uid, game, difficulty, stake) returning id into rid;
  perform tyche_private.pts('arcade_stake');
  update profiles set points = points - stake where id = uid;
  perform tyche_private.touch(uid);
  return rid;
end $$;

-- outcome: 'cashout' or 'tackled'/'lost'. yards = progress: yards for Juke, metres for Bounce. Returns the points paid.
create or replace function public.arcade_finish(run uuid, outcome text, yards int) returns int
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := tyche_private.me();
  r tyche_private.arcade_runs;
  growth numeric;
  mult numeric;
  pay int;
  won_today int;
  cap int;
begin
  select * into r from tyche_private.arcade_runs where id = run and user_id = uid for update;
  if not found then raise exception 'Run not found'; end if;
  if r.status <> 'open' then raise exception 'This run is already over'; end if;

  if outcome in ('tackled', 'lost') or yards is null or yards <= 0 then
    update tyche_private.arcade_runs set status = 'lost', yards = greatest(coalesce(arcade_finish.yards, 0), 0), payout = 0, ended_at = now() where id = run;
    return 0;
  end if;
  if outcome <> 'cashout' then raise exception 'Unknown outcome'; end if;
  if r.game = 'juke' then
    if yards > 60 or extract(epoch from now() - r.started_at) < yards * tyche_private.arcade_cfg('juke_min_secs_per_yard') then
      raise exception 'That run doesn’t add up';
    end if;
    growth := tyche_private.arcade_cfg('juke_growth_' || r.difficulty);
    mult := power(growth, yards);
  else -- bounce
    if yards > 2000 or yards > extract(epoch from now() - r.started_at) * tyche_private.arcade_cfg('bounce_max_metres_per_sec') + 5 then
      raise exception 'That run doesn’t add up';
    end if;
    mult := 1 + tyche_private.arcade_cfg('bounce_per_metre_' || r.difficulty) * yards;
  end if;
  mult := least(mult, tyche_private.arcade_cfg('arcade_max_mult'));
  pay := round(r.stake * mult)::int;

  -- daily cap on net arcade winnings
  select coalesce(sum(payout - stake), 0) into won_today from tyche_private.arcade_runs
  where user_id = uid and status in ('won', 'lost') and ended_at >= date_trunc('day', now());
  cap := tyche_private.arcade_cfg('arcade_daily_win_cap')::int;
  pay := least(pay, greatest(r.stake, r.stake + cap - greatest(won_today, 0)));

  update tyche_private.arcade_runs set status = 'won', yards = arcade_finish.yards, multiplier = mult, payout = pay, ended_at = now() where id = run;
  perform tyche_private.pts('arcade_win');
  update profiles set points = points + pay where id = uid;
  return pay;
end $$;

revoke execute on function public.arcade_start(text, text, int) from public, anon;
revoke execute on function public.arcade_finish(uuid, text, int) from public, anon;
grant execute on function public.arcade_start(text, text, int) to authenticated;
grant execute on function public.arcade_finish(uuid, text, int) to authenticated;
