"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Coins } from "lucide-react";
import { useStore } from "@/lib/store";
import { useNav } from "@/lib/nav";
import { cx } from "@/lib/utils";
import { TopBar } from "@/components/ui";
import { HiloIntro } from "@/components/arcade/GameIntros";
import {
  ARCADE_STAKES,
  CUPS,
  MINES,
  MINES_TILES,
  cupsMult,
  hiloFactor,
  isRed,
  minesMult,
  rankLabel,
  suitLabel,
  type Card,
  type HiloState,
  type JukeDifficulty,
  type MinesState,
} from "@/lib/arcade";

const fmt = (n: number) => Math.round(n).toLocaleString();

/* --------------------------------------------------------------- shared ---- */

const chipCls = (on: boolean) =>
  cx("h-9 shrink-0 rounded-full px-3 text-[13px] transition active:scale-95", on ? "bg-brand/30 font-semibold text-white ring-1 ring-brand" : "bg-card text-muted hairline");

function Header({ title }: { title: string }) {
  const { me } = useStore();
  const nav = useNav();
  return (
    <TopBar
      title={title}
      onBack={nav.pop}
      right={
        <div className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold">
          <Coins size={15} className="text-gold" />
          {fmt(me.points)}
        </div>
      }
    />
  );
}

function Stats({ cash, rightLabel, right, rightMult }: { cash: number; rightLabel: string; right: string; rightMult: string }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 px-4">
      <div className="glass rounded-2xl px-3.5 py-2.5">
        <div className="text-xs text-muted">Cash out now</div>
        <div className="font-display text-2xl font-bold text-win">{fmt(cash)} pts</div>
      </div>
      <div className="glass rounded-2xl px-3.5 py-2.5">
        <div className="text-xs text-muted">{rightLabel}</div>
        <div className="font-display text-2xl font-bold">
          {right} <span className="text-sm text-gold">{rightMult}</span>
        </div>
      </div>
    </div>
  );
}

function ResultSheet(p: { win: boolean; kicker: string; big: string; sub: string; againLabel: string; onAgain: () => void; secondary?: { label: string; onClick: () => void } }) {
  const nav = useNav();
  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] mx-auto max-w-[440px] px-4 pb-[max(env(safe-area-inset-bottom),20px)]">
      <div className="glass animate-sheet space-y-4 rounded-[28px] p-5 hairline">
        <div className="text-center">
          <div className={cx("text-[13px] font-semibold", p.win ? "text-win" : "text-loss")}>{p.kicker}</div>
          <div className="mt-1 font-display text-[34px] font-bold">{p.big}</div>
          <div className="mt-1 text-sm text-muted">{p.sub}</div>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button onClick={p.secondary ? p.secondary.onClick : nav.pop} className="h-[52px] rounded-[18px] bg-card font-semibold hairline">
            {p.secondary ? p.secondary.label : "Arcade"}
          </button>
          <button onClick={p.onAgain} className="h-[52px] rounded-[18px] bg-brand font-semibold text-white">
            {p.againLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function StakeChips({ stake, setStake, locked, onLocked }: { stake: number; setStake: (n: number) => void; locked: boolean; onLocked: () => void }) {
  return (
    <>
      {ARCADE_STAKES.map((v) => (
        <button key={v} className={chipCls(stake === v)} onClick={() => (locked ? onLocked() : setStake(v))}>
          {v}
        </button>
      ))}
    </>
  );
}

/* ---------------------------------------------------------------- Hi-Lo ---- */

function PlayingCard({ c, big }: { c: Card; big?: boolean }) {
  const col = isRed(c.s) ? "#d93b3b" : "#15151a";
  if (!big)
    return (
      <div className="grid h-11 min-w-[34px] place-items-center rounded-[7px] bg-white text-[13px] font-bold" style={{ color: col }}>
        {rankLabel(c.r)}
        {suitLabel(c.s)}
      </div>
    );
  return (
    <div className="relative h-48 w-[136px] rounded-2xl bg-white shadow-[0_14px_30px_-10px_rgba(0,0,0,.6)]" style={{ color: col }}>
      <div className="absolute left-3 top-2.5 text-center font-display text-[22px] font-bold leading-[1.05]">
        {rankLabel(c.r)}
        <br />
        {suitLabel(c.s)}
      </div>
      <div className="absolute inset-0 grid place-items-center text-[64px]">{suitLabel(c.s)}</div>
    </div>
  );
}

function CardBack({ offset = 0 }: { offset?: number }) {
  return (
    <div className="absolute grid h-[156px] w-[110px] place-items-center rounded-[14px] border-2 border-[#7f77dd] bg-[#1a1530]" style={{ left: offset, top: offset }}>
      <div className="absolute inset-1.5 rounded-[9px] border border-lav/35" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mark.png" alt="" className="h-[58px] w-[58px] object-contain" />
    </div>
  );
}

export function HiLoScreen() {
  const { me, actions } = useStore();
  const [stake, setStake] = useState<number>(100);
  const [run, setRun] = useState<{ id: string; stake: number } | null>(null);
  const [st, setSt] = useState<HiloState | null>(null);
  const [hist, setHist] = useState<Card[]>([]);
  const [deal, setDeal] = useState(0);
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);
  const [result, setResult] = useState<null | { win: boolean; paid: number }>(null);
  const [msg, setMsg] = useState("Pick a stake, then tap Deal.");
  const [intro, setIntro] = useState(true);

  const playing = !!run && st?.status === "open";
  const card = st?.card ?? { r: 9, s: 0 };
  const fh = hiloFactor(card.r, "hi");
  const fl = hiloFactor(card.r, "lo");
  const mult = st?.mult ?? 1;
  const streak = st?.streak ?? 0;
  const cashNow = playing && streak ? Math.round((run?.stake ?? 0) * mult) : 0;

  const start = () => {
    if (busy) return;
    if (me.points < stake) return setMsg("Not enough points for that stake.");
    setBusy(true);
    actions.arcadeStart("hilo", "med", stake, (id) => {
      if (!id) {
        setBusy(false);
        return setMsg("Couldn’t start a hand. Try again.");
      }
      actions.arcadePeek(id, (s) => {
        setBusy(false);
        if (!s) return setMsg("Couldn’t deal. Try again.");
        setRun({ id, stake });
        setSt(s as HiloState);
        setHist([]);
        setDeal((d) => d + 1);
        setShake(false);
        setResult(null);
        setMsg("Higher or lower? Same rank is a push.");
      });
    });
  };

  const move = (dir: "hi" | "lo" | "skip") => {
    if (!run || !playing || busy) return;
    if (dir !== "skip" && !(dir === "hi" ? fh : fl)) return setMsg(dir === "hi" ? "Nothing beats an ace. Pick lower or skip." : "Nothing is lower than a 2. Pick higher or skip.");
    if (dir === "skip" && !st?.skips) return setMsg("No skips left this hand.");
    setBusy(true);
    actions.arcadeMove(run.id, { dir }, (s) => {
      setBusy(false);
      if (!s) return;
      const h = s as HiloState;
      setHist((x) => [...x, card].slice(-5));
      setSt(h);
      setDeal((d) => d + 1);
      if (h.last === "lose") {
        setShake(true);
        setMsg("Wrong call.");
        window.setTimeout(() => setResult({ win: false, paid: 0 }), 900);
      } else if (h.last === "push") setMsg("Same rank. Push, your streak stands.");
      else if (h.last === "skip") setMsg(`Skipped. ${h.skips} skips left.`);
      else setMsg("Nice. Keep going or cash out.");
    });
  };

  const cashOut = () => {
    if (!run || !playing || busy) return;
    if (!streak) return setMsg("Win at least one call before cashing out.");
    setBusy(true);
    actions.arcadeFinish(run.id, "cashout", streak, { stake: run.stake, payout: cashNow }, (paid) => {
      setBusy(false);
      setSt((s) => (s ? { ...s, status: "won" } : s));
      setResult({ win: true, paid });
    });
  };

  const btn = (ok: boolean, tone: "win" | "loss") =>
    cx(
      "h-[66px] rounded-[18px] text-base font-semibold transition active:scale-[0.98]",
      playing && ok ? (tone === "win" ? "bg-win/15 ring-1 ring-win" : "bg-loss/15 ring-1 ring-loss") : "bg-card text-dim hairline",
    );

  return (
    <div className="flex min-h-dvh flex-col pb-6">
      <style>{`@keyframes hilo-deal{from{transform:translateX(120px) rotate(14deg);opacity:0}to{transform:none;opacity:1}}@keyframes arc-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}50%{transform:translateX(5px)}75%{transform:translateX(-3px)}}`}</style>
      {intro && <HiloIntro onDone={() => setIntro(false)} />}
      <Header title="Hi-Lo" />
      <Stats cash={cashNow} rightLabel="Streak" right={String(streak)} rightMult={`${mult.toFixed(2)}x`} />

      <div className="relative mx-4 mt-3 h-[300px] overflow-hidden rounded-[22px] bg-[#1c3b2c] hairline" style={shake ? { animation: "arc-shake .35s ease-out" } : undefined}>
        <div className="absolute left-6 top-[62px] h-[156px] w-[110px]">
          <CardBack offset={8} />
          <CardBack offset={4} />
          <CardBack />
        </div>
        <div key={deal} className="absolute left-[calc(50%-15px)] top-11" style={{ animation: deal ? "hilo-deal .35s ease-out" : undefined }}>
          <PlayingCard c={card} big />
        </div>
        <div className="absolute inset-x-0 bottom-3.5 flex justify-center gap-1.5">
          {hist.map((h, i) => (
            <PlayingCard key={i} c={h} />
          ))}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5 px-4">
        <button onClick={() => move("hi")} className={btn(!!fh, "win")}>
          <span className="flex items-center justify-center gap-1.5">
            <ArrowUp size={18} strokeWidth={2.4} />
            Higher
          </span>
          <span className="mt-0.5 block text-xs font-medium opacity-80">{fh ? `${fh.toFixed(2)}x · ${Math.round(((14 - card.r) / 12) * 100)}%` : "not possible"}</span>
        </button>
        <button onClick={() => move("lo")} className={btn(!!fl, "loss")}>
          <span className="flex items-center justify-center gap-1.5">
            <ArrowDown size={18} strokeWidth={2.4} />
            Lower
          </span>
          <span className="mt-0.5 block text-xs font-medium opacity-80">{fl ? `${fl.toFixed(2)}x · ${Math.round(((card.r - 2) / 12) * 100)}%` : "not possible"}</span>
        </button>
      </div>

      <div className="mt-2.5 flex items-center gap-1.5 px-4">
        <StakeChips stake={stake} setStake={setStake} locked={playing} onLocked={() => setMsg("Stake is locked during a hand.")} />
        <span className="flex-1" />
        <button className={chipCls(false)} onClick={() => move("skip")}>
          Skip card · {st?.skips ?? 3}
        </button>
      </div>

      <button
        onClick={() => (result ? undefined : playing ? cashOut() : start())}
        className={cx(
          "mx-4 mt-3 h-14 rounded-[18px] text-base font-semibold transition active:scale-[0.98]",
          playing ? (cashNow ? "bg-win/20 text-win ring-1 ring-win/50" : "bg-card text-dim hairline") : "bg-brand text-white",
        )}
      >
        {playing ? (cashNow ? `Cash out ${fmt(cashNow)}` : "Cash out") : busy ? "Dealing…" : `Deal · ${stake}`}
      </button>
      <p className="mt-2.5 px-4 text-center text-[13px] text-muted">{msg}</p>

      {result && run && (
        <ResultSheet
          win={result.win}
          kicker={result.win ? `Cashed out on a ${streak}-card streak` : `Streak ended at ${streak}`}
          big={result.win ? `+${fmt(result.paid)} pts` : `−${fmt(run.stake)} pts`}
          sub={result.win ? `${mult.toFixed(2)}x on a ${run.stake} stake.` : streak ? `You could have cashed out ${fmt(run.stake * mult)} at ${mult.toFixed(2)}x.` : "Missed the first call."}
          againLabel="Deal again"
          onAgain={() => {
            setResult(null);
            setRun(null);
            start();
          }}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Mines ---- */

function Gem() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden className="animate-pop">
      <path d="M6 4 H18 L22 9 L12 21 L2 9 Z" fill="#b69aff" stroke="#eeedfe" strokeWidth="1.2" />
      <path d="M2 9 H22 M8 4 L12 21 L16 4" stroke="#eeedfe" strokeWidth="1" opacity=".7" />
    </svg>
  );
}
function Bomb() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden className="animate-pop">
      <circle cx="11" cy="14" r="7" fill="#15151a" stroke="#f28b85" strokeWidth="1.4" />
      <path d="M15 8 L17 6 M17 6 C18 4 20 4 21 3" stroke="#f2b53a" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="8.5" cy="11.5" r="1.6" fill="#fff" opacity=".7" />
    </svg>
  );
}

export function MinesScreen() {
  const { me, actions } = useStore();
  const [stake, setStake] = useState<number>(100);
  const [diff, setDiff] = useState<JukeDifficulty>("med");
  const [run, setRun] = useState<{ id: string; stake: number; bombs: number } | null>(null);
  const [st, setSt] = useState<MinesState | null>(null);
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);
  const [result, setResult] = useState<null | { win: boolean; paid: number }>(null);
  const [hideResult, setHideResult] = useState(false);
  const [msg, setMsg] = useState("Pick a stake and how many mines, then tap Start.");

  const playing = !!run && st?.status === "open";
  const over = !!st && st.status !== "open";
  const bombs = run?.bombs ?? MINES[diff].bombs;
  const k = st?.open.length ?? 0;
  const cashNow = playing && k ? Math.round((run?.stake ?? 0) * minesMult(bombs, k)) : 0;

  const start = () => {
    if (busy) return;
    if (me.points < stake) return setMsg("Not enough points for that stake.");
    setBusy(true);
    actions.arcadeStart("mines", diff, stake, (id) => {
      setBusy(false);
      if (!id) return setMsg("Couldn’t start a round. Try again.");
      setRun({ id, stake, bombs: MINES[diff].bombs });
      setSt({ open: [], bombs: MINES[diff].bombs, status: "open" });
      setShake(false);
      setResult(null);
      setHideResult(false);
      setMsg("Tap tiles to find gems. Avoid the mines.");
    });
  };

  const pick = (i: number) => {
    if (!run || !playing || busy || st?.open.includes(i)) return;
    setBusy(true);
    actions.arcadeMove(run.id, { tile: i }, (s) => {
      setBusy(false);
      if (!s) return;
      const m = s as MinesState;
      setSt(m);
      if (m.status === "lost") {
        setShake(true);
        setMsg("Mine.");
        window.setTimeout(() => setResult({ win: false, paid: 0 }), 900);
      } else if (m.status === "won") {
        setResult({ win: true, paid: m.payout ?? 0 });
      } else setMsg(`Gem. Next one pays ${minesMult(run.bombs, m.open.length + 1).toFixed(2)}x.`);
    });
  };

  const cashOut = () => {
    if (!run || !playing || busy) return;
    if (!k) return setMsg("Find at least one gem before cashing out.");
    setBusy(true);
    actions.arcadeFinish(run.id, "cashout", k, { stake: run.stake, payout: cashNow }, (paid) => {
      setBusy(false);
      setResult({ win: true, paid });
      actions.arcadePeek(run.id, (s) => s && setSt(s as MinesState));
    });
  };

  return (
    <div className="flex min-h-dvh flex-col pb-6">
      <style>{`@keyframes arc-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}50%{transform:translateX(5px)}75%{transform:translateX(-3px)}}`}</style>
      <Header title="Mines" />
      <Stats cash={cashNow} rightLabel="Next gem" right={fmt(stake * minesMult(bombs, k + 1))} rightMult={`${minesMult(bombs, k + 1).toFixed(2)}x`} />

      <div className="mx-4 mt-3 grid grid-cols-5 gap-2 rounded-[22px] bg-white/[0.03] p-3 hairline" style={shake ? { animation: "arc-shake .35s ease-out" } : undefined}>
        {[...Array(MINES_TILES).keys()].map((i) => {
          const opened = !!st?.open.includes(i);
          const mine = !!st?.mines?.includes(i);
          const boom = st?.boom === i;
          const reveal = over && !opened;
          return (
            <button
              key={i}
              aria-label={`Tile ${i + 1}`}
              onClick={() => pick(i)}
              className={cx(
                "grid aspect-square place-items-center rounded-xl transition active:scale-95",
                boom ? "bg-loss/40 ring-1 ring-loss" : opened ? "bg-brand/35 ring-1 ring-lav" : playing ? "bg-brand/15 ring-1 ring-brand/50" : "bg-card hairline",
                reveal && !boom && (mine ? "opacity-85" : "opacity-35"),
              )}
            >
              {(opened || (reveal && !mine && !!st?.mines)) && <Gem />}
              {mine && (boom || reveal) && <Bomb />}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center gap-1.5 overflow-x-auto px-4 no-scrollbar">
        <StakeChips stake={stake} setStake={setStake} locked={playing} onLocked={() => setMsg("Stake is locked during a round.")} />
        <span className="flex-1" />
        {(Object.keys(MINES) as JukeDifficulty[]).map((d) => (
          <button key={d} className={chipCls(diff === d)} onClick={() => (playing ? setMsg("Mines are locked during a round.") : setDiff(d))}>
            {MINES[d].label}
          </button>
        ))}
      </div>

      <button
        onClick={() => (result && !hideResult ? undefined : playing ? cashOut() : start())}
        className={cx(
          "mx-4 mt-3 h-14 rounded-[18px] text-base font-semibold transition active:scale-[0.98]",
          playing ? (cashNow ? "bg-win/20 text-win ring-1 ring-win/50" : "bg-card text-dim hairline") : "bg-brand text-white",
        )}
      >
        {playing ? (cashNow ? `Cash out ${fmt(cashNow)}` : "Cash out") : busy ? "Starting…" : `Start · ${stake}`}
      </button>
      <p className="mt-2.5 px-4 text-center text-[13px] text-muted">{msg}</p>

      {result && run && !hideResult && (
        <ResultSheet
          win={result.win}
          kicker={result.win ? (k === MINES_TILES - run.bombs ? "Cleared the board" : `Cashed out with ${k} gems`) : `Hit a mine after ${k} gems`}
          big={result.win ? `+${fmt(result.paid)} pts` : `−${fmt(run.stake)} pts`}
          sub={result.win ? `${minesMult(run.bombs, k).toFixed(2)}x on a ${run.stake} stake.` : k ? `You could have cashed out ${fmt(run.stake * minesMult(run.bombs, k))} at ${minesMult(run.bombs, k).toFixed(2)}x.` : "Mine on the first tile."}
          againLabel="Play again"
          onAgain={() => {
            setResult(null);
            setRun(null);
            start();
          }}
          secondary={{
            label: "See the board",
            onClick: () => {
              setHideResult(true);
              setMsg("Every mine is shown. Tap Start to play again.");
            },
          }}
        />
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- Cups ---- */

const SLOT = [0.19, 0.5, 0.81]; // cup centres as a fraction of the table width
type Phase = "idle" | "show" | "shuffle" | "pick" | "won" | "lost";

export function CupsScreen() {
  const { me, actions } = useStore();
  const [stake, setStake] = useState<number>(100);
  const [diff, setDiff] = useState<JukeDifficulty>("med");
  const [run, setRun] = useState<{ id: string; stake: number; diff: JukeDifficulty } | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [pos, setPos] = useState([0, 1, 2]); // cup -> slot
  const [ball, setBall] = useState(1); // which cup hides the ball
  const [lifted, setLifted] = useState<number[]>([]);
  const [swap, setSwap] = useState<{ a: number; b: number } | null>(null);
  const [dur, setDur] = useState(350);
  const [round, setRound] = useState(1);
  const [won, setWon] = useState(0); // rounds won
  const [result, setResult] = useState<null | { win: boolean; paid: number }>(null);
  const [msg, setMsg] = useState("Watch the ball. Pick a stake, then tap Start.");
  const timers = useRef<number[]>([]);
  const posRef = useRef(pos);
  posRef.current = pos;

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

  const d = run?.diff ?? diff;
  const cfg = CUPS[d];
  const inRun = !!run && phase !== "idle" && !result;
  const busy = phase === "show" || phase === "shuffle" || phase === "lost";
  const cashNow = phase === "won" && run ? Math.round(run.stake * cupsMult(d, won)) : 0;

  const runRound = (r: number, ballCup: number, dd: JukeDifficulty) => {
    const c = CUPS[dd];
    const n = c.swaps + (r - 1) * c.perRound;
    const ms = Math.max(70, Math.round(c.ms * Math.pow(c.decay, r - 1)));
    setPhase("show");
    setLifted([ballCup]);
    setSwap(null);
    setDur(350);
    setMsg("The ball is under this cup. Keep your eye on it.");
    later(1100, () => {
      setLifted([]);
      setPhase("shuffle");
      setMsg("Shuffling…");
    });
    let t = 1550;
    for (let k = 0; k < n; k++) {
      later(t, () => {
        const p = posRef.current.slice();
        const a = Math.floor(Math.random() * 3);
        let b = Math.floor(Math.random() * 2);
        if (b >= a) b++;
        [p[a], p[b]] = [p[b], p[a]];
        setPos(p);
        setSwap({ a, b });
        setDur(ms);
      });
      t += ms + 40;
    }
    later(t + 60, () => {
      setSwap(null);
      setPhase("pick");
      setMsg("Which cup has the ball?");
    });
  };

  const start = () => {
    if (inRun) return;
    if (me.points < stake) return setMsg("Not enough points for that stake.");
    actions.arcadeStart("cups", diff, stake, (id) => {
      if (!id) return setMsg("Couldn’t start a game. Try again.");
      const b = Math.floor(Math.random() * 3);
      setRun({ id, stake, diff });
      setResult(null);
      setRound(1);
      setWon(0);
      setPos([0, 1, 2]);
      setBall(b);
      runRound(1, b, diff);
    });
  };

  const pick = (i: number) => {
    if (phase !== "pick" || !run) return;
    setDur(350);
    setLifted([i]);
    if (i === ball) {
      setWon((w) => w + 1);
      setPhase("won");
      setMsg("Found it. Cash out, or go again. It gets a lot faster.");
    } else {
      setPhase("lost");
      setMsg("Empty.");
      actions.arcadeFinish(run.id, "lost", won, { stake: run.stake, payout: 0 });
      later(600, () => setLifted([i, ball]));
      later(1500, () => setResult({ win: false, paid: 0 }));
    }
  };

  const next = () => {
    if (!run) return;
    const r = round + 1;
    setRound(r);
    setLifted([]);
    later(400, () => runRound(r, ball, run.diff));
  };

  const cashOut = () => {
    if (!run || phase !== "won") return;
    setPhase("idle");
    actions.arcadeFinish(run.id, "cashout", won, { stake: run.stake, payout: cashNow }, (paid) => setResult({ win: true, paid }));
  };

  const nextMult = cupsMult(d, won + (phase === "won" ? 1 : phase === "idle" && !run ? 1 : 1));

  return (
    <div className="flex min-h-dvh flex-col pb-6">
      <style>{`@keyframes cup-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}`}</style>
      <Header title="Cups" />
      <Stats cash={cashNow} rightLabel={`Round ${round}`} right={fmt((run?.stake ?? stake) * (phase === "won" ? cupsMult(d, won) : nextMult))} rightMult={`${(phase === "won" ? cupsMult(d, won) : nextMult).toFixed(2)}x`} />

      <div className="relative mx-4 mt-3 h-[330px] overflow-hidden rounded-[22px] bg-[#2a1f4a] hairline">
        <div className="absolute inset-x-5 top-[196px] h-5 rounded-[50%] bg-black/25" />
        <div className={cx("absolute inset-x-0 top-[18px] text-center text-[13px] font-semibold tracking-wide", phase === "pick" ? "text-gold" : "text-white/60")}>
          {phase === "pick" ? "Pick a cup" : phase === "shuffle" ? "Shuffling" : phase === "show" ? "Watch the ball" : ""}
        </div>
        <div
          className="absolute top-[178px] z-0 h-[26px] w-[26px] -translate-x-1/2 rounded-full bg-white shadow-[inset_-4px_-4px_0_rgba(0,0,0,.12)]"
          style={{ left: `${SLOT[pos[ball]] * 100}%`, opacity: lifted.includes(ball) || phase === "idle" ? 1 : 0, transition: `left ${dur}ms ease-in-out, opacity .2s` }}
        />
        {[0, 1, 2].map((i) => {
          const up = lifted.includes(i);
          const dy = swap?.a === i ? -22 : swap?.b === i ? 16 : 0;
          return (
            <button
              key={i}
              aria-label={`Cup ${i + 1}`}
              onClick={() => pick(i)}
              className="absolute h-24 w-[84px] -translate-x-1/2"
              style={{
                left: `${SLOT[pos[i]] * 100}%`,
                top: 110 + dy + (up ? -78 : 0),
                zIndex: swap?.a === i ? 3 : swap?.b === i ? 1 : 2,
                transition: `left ${dur}ms ease-in-out, top ${swap ? Math.round(dur / 2) : 300}ms ease-in-out`,
                animation: phase === "pick" ? `cup-bob 1.2s ease-in-out ${i * 0.15}s infinite` : undefined,
              }}
            >
              <span className="absolute inset-0 rounded-md bg-[#6e5fe0] [clip-path:polygon(16%_0,84%_0,100%_100%,0_100%)]" />
              <span className="absolute inset-x-3 top-0 h-3.5 rounded-md bg-[#8b7cf6]" />
              <span className="absolute inset-x-0 bottom-0 h-3 rounded bg-[#534ab7]" />
              <span className="absolute left-[22px] top-6 h-[46px] w-2 rounded bg-white/20" />
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center gap-1.5 px-4">
        <StakeChips stake={stake} setStake={setStake} locked={inRun} onLocked={() => setMsg("Stake is locked during a game.")} />
        <span className="flex-1" />
        {(Object.keys(CUPS) as JukeDifficulty[]).map((dd) => (
          <button key={dd} className={chipCls(diff === dd)} onClick={() => (inRun ? setMsg("Difficulty is locked during a game.") : setDiff(dd))}>
            {CUPS[dd].label}
          </button>
        ))}
      </div>

      <div className={cx("mx-4 mt-3 grid gap-2.5", phase === "won" ? "grid-cols-2" : "grid-cols-1")}>
        {phase === "won" && (
          <button onClick={cashOut} className="h-14 rounded-[18px] bg-win/20 text-base font-semibold text-win ring-1 ring-win/50 transition active:scale-[0.98]">
            Cash out {fmt(cashNow)}
          </button>
        )}
        <button
          onClick={() => {
            if (result || busy || phase === "pick") return;
            if (phase === "won") next();
            else start();
          }}
          className={cx(
            "h-14 rounded-[18px] text-base font-semibold transition active:scale-[0.98]",
            busy || phase === "pick" ? "bg-card text-dim hairline" : "bg-brand text-white",
          )}
        >
          {phase === "won" ? `Next round · ${cupsMult(d, won + 1).toFixed(2)}x` : phase === "pick" ? "Tap a cup" : busy ? "Watch closely…" : `Start · ${stake}`}
        </button>
      </div>
      <p className="mt-2.5 px-4 text-center text-[13px] text-muted">{msg}</p>

      {result && run && (
        <ResultSheet
          win={result.win}
          kicker={result.win ? `Cashed out after round ${round}` : `Lost in round ${round}`}
          big={result.win ? `+${fmt(result.paid)} pts` : `−${fmt(run.stake)} pts`}
          sub={result.win ? `${cupsMult(run.diff, won).toFixed(2)}x on a ${run.stake} stake.` : won ? `You could have cashed out ${fmt(run.stake * cupsMult(run.diff, won))} at ${cupsMult(run.diff, won).toFixed(2)}x.` : "Lost track on the first shuffle."}
          againLabel="Play again"
          onAgain={() => {
            setResult(null);
            setPhase("idle");
            setLifted([]);
            setRun(null);
            start();
          }}
        />
      )}
    </div>
  );
}
