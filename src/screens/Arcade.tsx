"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Coins, Lock } from "lucide-react";
import { useStore } from "@/lib/store";
import { useNav } from "@/lib/nav";
import { cx } from "@/lib/utils";
import { TopBar } from "@/components/ui";
import { JukeIntro } from "@/components/arcade/GameIntros";
import { ARCADE_GAMES, ARCADE_STAKES, JUKE, jukeMult, type JukeDifficulty } from "@/lib/arcade";

const fmt = (n: number) => Math.round(n).toLocaleString();

/* ------------------------------------------------------------------ hub ---- */

export function ArcadeScreen() {
  const { me } = useStore();
  const nav = useNav();
  const ready = ARCADE_GAMES.filter((g) => g.ready);
  const rest = ARCADE_GAMES.filter((g) => !g.ready);
  return (
    <div>
      <TopBar
        title="Arcade"
        sub="Solo games for points"
        right={
          <div className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold">
            <Coins size={15} className="text-gold" />
            {fmt(me.points)}
          </div>
        }
      />
      <div className="space-y-5 px-4 pt-2">
        {ready.map((g) => (
          <button key={g.id} onClick={() => nav.push({ kind: g.id as "juke" | "bounce" | "hilo" | "mines" | "cups" })} className="glass block w-full overflow-hidden rounded-[26px] text-left transition active:scale-[0.99]">
            {g.id === "juke" ? <FieldArt /> : g.id === "bounce" ? <BounceArt /> : <MiniArt id={g.id} />}
            <div className="flex items-center justify-between gap-3 px-4 py-4">
              <div className="min-w-0">
                <div className="font-display text-[22px] font-bold">{g.name}</div>
                <div className="text-[13px] text-muted">{g.blurb}</div>
              </div>
              <span className="shrink-0 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white">Play</span>
            </div>
          </button>
        ))}

        <div>
          <div className="mb-2 flex items-baseline justify-between px-1">
            <h2 className="text-[17px] font-semibold">Coming soon</h2>
            <span className="text-[13px] text-dim">{rest.length} games</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {rest.map((g) => (
              <div key={g.id} className="glass rounded-[20px] p-4">
                <Lock size={18} className="mb-3 text-lav" />
                <div className="text-[15px] font-semibold">{g.name}</div>
                <div className="text-xs text-dim">{g.blurb}</div>
              </div>
            ))}
          </div>
        </div>
        <p className="px-1 pb-4 text-center text-[11px] text-dim">Arcade games use Tyche points only. Points have no cash value.</p>
      </div>
    </div>
  );
}

function MiniArt({ id }: { id: string }) {
  if (id === "hilo")
    return (
      <div className="relative grid h-40 place-items-center overflow-hidden bg-[#1c3b2c]">
        <div className="absolute left-[calc(50%-70px)] top-6 grid h-28 w-20 -rotate-12 place-items-center rounded-xl border-2 border-[#7f77dd] bg-[#1a1530]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.png" alt="" className="h-10 w-10 object-contain" />
        </div>
        <div className="absolute left-[calc(50%-10px)] top-5 h-28 w-20 rotate-6 rounded-xl bg-white text-[#d93b3b] shadow-xl">
          <div className="absolute left-2 top-1.5 font-display text-lg font-bold leading-none">A<br />♥</div>
          <div className="absolute inset-0 grid place-items-center text-4xl">♥</div>
        </div>
      </div>
    );
  if (id === "mines")
    return (
      <div className="grid h-40 place-items-center bg-white/[0.03]">
        <div className="grid grid-cols-5 gap-1.5">
          {[...Array(15).keys()].map((i) => (
            <div key={i} className={cx("h-7 w-7 rounded-md", i === 6 || i === 12 ? "bg-brand/40 ring-1 ring-lav" : i === 9 ? "bg-loss/40 ring-1 ring-loss" : "bg-brand/15 ring-1 ring-brand/40")} />
          ))}
        </div>
      </div>
    );
  return (
    <div className="relative h-40 overflow-hidden bg-[#2a1f4a]">
      {[0.22, 0.5, 0.78].map((x, i) => (
        <span key={i} className="absolute h-16 w-14 -translate-x-1/2 rounded-md bg-[#6e5fe0] [clip-path:polygon(16%_0,84%_0,100%_100%,0_100%)]" style={{ left: `${x * 100}%`, top: i === 1 ? 30 : 56 }} />
      ))}
      <span className="absolute left-1/2 top-[100px] h-5 w-5 -translate-x-1/2 rounded-full bg-white" />
    </div>
  );
}

function BounceArt() {
  const bars = [
    { x: 40, y: 120, w: 80 },
    { x: 190, y: 92, w: 70 },
    { x: 90, y: 58, w: 76 },
    { x: 240, y: 26, w: 64 },
  ];
  return (
    <div className="relative h-40 overflow-hidden bg-white">
      {bars.map((b, i) => (
        <div
          key={i}
          className="absolute h-2 rounded-full"
          style={{ left: b.x, top: b.y, width: b.w, background: "linear-gradient(90deg,#8247ff,#c04bff 55%,#ff4fd8)", boxShadow: "0 0 12px rgba(160,75,255,.6)" }}
        />
      ))}
      <div className="absolute h-5 w-5 rounded-full border-[1.5px] border-[#d3d1c7] bg-white shadow-[0_3px_8px_rgba(0,0,0,.18)]" style={{ left: 215, top: 58 }} />
      <span className="absolute right-3 top-3 rounded-full bg-black/80 px-2.5 py-1 text-[11px] font-semibold text-white">NEW</span>
    </div>
  );
}

function FieldArt() {
  return (
    <div className="relative h-40 overflow-hidden bg-[#1f5c35]">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={cx("absolute inset-x-0 h-10 border-b-2 border-white/30", i % 2 === 1 && "bg-black/[0.08]")} style={{ top: i * 40 }} />
      ))}
      <Person x={40} y={14} color="#e2504a" />
      <Person x={250} y={56} color="#e2504a" />
      <Person x={300} y={8} color="#e2504a" />
      <Person x={170} y={108} color="#8247ff" />
      <span className="absolute right-3 top-3 rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-semibold">NEW</span>
    </div>
  );
}

function Person({ x, y, color, rot = 0, z = 1 }: { x: number; y: number; color: string; rot?: number; z?: number }) {
  const helmet = color === "#e2504a" ? "#2a2a30" : "#b69aff";
  return (
    <div className="absolute h-10 w-6" style={{ left: x, top: y, transform: `rotate(${rot}deg)`, zIndex: z }}>
      <div className="absolute left-[3px] top-0 h-4 w-[18px] rounded-[9px_9px_5px_5px]" style={{ background: helmet }} />
      <div className="absolute left-0 top-[13px] h-[22px] w-6 rounded-[6px_6px_3px_3px]" style={{ background: color }} />
      <div className="absolute bottom-0 left-1 h-[7px] w-4 rounded-sm bg-[#1a1a1f]" />
    </div>
  );
}

/* ----------------------------------------------------------------- juke ---- */

const ROW = 64;
const FIELD_H = 430;
const BASE = FIELD_H - ROW; // top of the end-zone row
const HOP = 0.17; // seconds per juke
const DEF_W = 24;
const ROWS = 80;

interface Def { ph: number; sp: number }
interface Run {
  id: string | null;
  diff: JukeDifficulty;
  stake: number;
  lane: number;
  from: number;
  h0: number;
  playing: boolean;
  dead: boolean;
  deadT: number;
  tk: { idx: number; row: number; x0: number } | null;
  rows: Def[][];
}
type Result = { kind: "win"; lane: number; paid: number; mult: number } | { kind: "loss"; lane: number; passed: number };

function makeRows(d: JukeDifficulty, span: number): Def[][] {
  const out: Def[][] = [];
  for (let i = 0; i < ROWS; i++) {
    const ph = Math.random() * span * 2, sp = 0.8 + Math.random() * 0.5;
    const row: Def[] = [{ ph, sp }];
    if (Math.random() < JUKE[d].twoChance) row.push({ ph: ph + span * (0.75 + Math.random() * 0.5), sp });
    out.push(row);
  }
  return out;
}

export function JukeScreen() {
  const { me, actions } = useStore();
  const nav = useNav();
  const [stake, setStake] = useState<number>(100);
  const [diff, setDiff] = useState<JukeDifficulty>("med");
  const [result, setResult] = useState<Result | null>(null);
  const [best, setBest] = useState(0);
  const [msg, setMsg] = useState("Pick a stake, then tap Start. Time your jukes.");
  const [starting, setStarting] = useState(false);
  const [intro, setIntro] = useState(true);
  const [, setFrame] = useState(0);

  const fieldRef = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(358);
  const t = useRef(0);
  const run = useRef<Run>({ id: null, diff: "med", stake: 100, lane: 0, from: 0, h0: -9, playing: false, dead: false, deadT: 0, tk: null, rows: makeRows("med", 334) });

  const span = W - DEF_W;
  const px = W / 2; // runner centre

  useEffect(() => {
    const el = fieldRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const defX = useCallback(
    (d: Def, row: number, at: number) => {
      const v = JUKE[run.current.diff].speed * (span / 334) * d.sp * (1 + row * 0.04);
      const pos = (d.ph + at * v) % (2 * span);
      return pos < span ? pos : 2 * span - pos;
    },
    [span],
  );

  const tackle = useCallback(
    (idx: number) => {
      const r = run.current;
      const passed = t.current - r.h0 < HOP ? r.from : r.lane;
      r.dead = true;
      r.playing = false;
      r.deadT = t.current;
      r.tk = { idx, row: r.lane, x0: defX(r.rows[(r.lane - 1) % ROWS][idx], r.lane, t.current) };
      setMsg("Tackled.");
      if (r.id) actions.arcadeFinish(r.id, "tackled", r.lane, { stake: r.stake, payout: 0 });
      const lane = r.lane;
      window.setTimeout(() => setResult({ kind: "loss", lane, passed }), 1500);
    },
    [actions, defX],
  );

  // game loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      t.current += Math.min(0.05, (now - last) / 1000);
      last = now;
      const r = run.current;
      if (r.playing && !r.dead && r.lane > 0) {
        const k = (t.current - r.h0) / HOP;
        if ((k >= 0.5 && k < 1) || (k >= 1 && JUKE[r.diff].liveRow)) {
          const defs = r.rows[(r.lane - 1) % ROWS];
          const hit = defs.findIndex((d) => Math.abs(defX(d, r.lane, t.current) + DEF_W / 2 - px) < 21);
          if (hit >= 0) tackle(hit);
        }
      }
      setFrame((f) => (f + 1) % 1_000_000);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [defX, px, tackle]);

  const start = () => {
    if (starting) return;
    if (me.points < stake) {
      setMsg("Not enough points for that stake.");
      return;
    }
    setStarting(true);
    actions.arcadeStart("juke", diff, stake, (id) => {
      setStarting(false);
      if (!id) {
        setMsg("Couldn’t start a run. Try again.");
        return;
      }
      run.current = { id, diff, stake, lane: 0, from: 0, h0: -9, playing: true, dead: false, deadT: 0, tk: null, rows: makeRows(diff, span) };
      setResult(null);
      setMsg(JUKE[diff].liveRow ? "Hard: your row stays live. Keep moving." : "Wait for a gap, then juke.");
    });
  };

  const juke = () => {
    const r = run.current;
    if (result || r.dead || starting) return;
    if (!r.playing) return start();
    if (t.current - r.h0 < HOP) return;
    r.from = r.lane;
    r.lane += 1;
    r.h0 = t.current;
    setMsg(`Next yard pays ${jukeMult(r.diff, r.lane + 1).toFixed(2)}x`);
  };

  const cashOut = () => {
    const r = run.current;
    if (!r.playing) return setMsg("Start a run first.");
    if (r.lane === 0) return setMsg("Juke at least once before cashing out.");
    if (t.current - r.h0 < HOP) return;
    r.playing = false;
    const mult = jukeMult(r.diff, r.lane);
    const local = Math.round(r.stake * mult);
    const lane = r.lane;
    if (r.id)
      actions.arcadeFinish(r.id, "cashout", lane, { stake: r.stake, payout: local }, (paid) => {
        setResult({ kind: "win", lane, paid, mult });
        setBest((b) => Math.max(b, mult));
      });
  };

  /* ------------------------------------------------------------ render ---- */
  const r = run.current;
  const cfg = JUKE[r.diff];
  const L = r.lane;
  const tf = r.dead ? r.deadT : t.current;
  const kk = Math.min(1, Math.max(0, (t.current - r.h0) / HOP));
  const hopping = kk < 1;
  const rowTop = (i: number) => BASE - i * ROW;
  const pTop = rowTop(r.from) + 12 + (rowTop(L) - rowTop(r.from)) * kk - Math.sin(kk * Math.PI) * 14;
  const cam = Math.max(0, L - 3) * ROW;

  let tkX = 0, tkRot = 0, impact = false, knock = 0;
  if (r.tk) {
    const fromLeft = r.tk.x0 + DEF_W / 2 < px;
    const target = fromLeft ? px - 29 : px + 7;
    const k2 = Math.min(1, (t.current - r.deadT) / 0.12);
    tkX = r.tk.x0 + (target - r.tk.x0) * k2;
    tkRot = (fromLeft ? 50 : -50) * k2;
    impact = k2 >= 1;
    knock = impact ? (fromLeft ? 1 : -1) : 0;
  }

  const lanes = [];
  for (let i = Math.max(1, L - 3); i <= L + 8; i++) {
    const live = i > L || (i === L && (cfg.liveRow || hopping || r.dead));
    const cleared = i <= L && !live;
    const next = i === L + 1 && r.playing;
    lanes.push(
      <div key={i} className={cx("absolute inset-x-0 border-t-2 border-white/30", i % 2 === 1 && "bg-black/[0.07]")} style={{ top: rowTop(i), height: ROW }}>
        {cleared && (
          <>
            <Cone x={px - 50} />
            <Cone x={px + 36} />
          </>
        )}
        {live &&
          r.rows[(i - 1) % ROWS].map((d, k) =>
            r.tk && r.tk.row === i && r.tk.idx === k ? null : <Person key={k} x={defX(d, i, tf)} y={12} color="#e2504a" />,
          )}
        <span
          className={cx(
            "absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full px-2.5 py-1 text-xs font-bold",
            cleared ? "bg-win text-ink" : next ? "bg-gold text-ink" : "bg-black/35 text-white/80",
          )}
        >
          {jukeMult(r.diff, i).toFixed(2)}x
        </span>
      </div>,
    );
  }

  const cashNow = r.playing && L > 0 ? Math.round(r.stake * jukeMult(r.diff, L)) : 0;
  const locked = r.playing || starting;
  const chip = (on: boolean) =>
    cx("h-9 rounded-full px-3 text-[13px] transition active:scale-95", on ? "bg-brand/30 font-semibold text-white ring-1 ring-brand" : "bg-card text-muted hairline");

  return (
    <div className="flex min-h-dvh flex-col pb-6">
      {intro && <JukeIntro onDone={() => setIntro(false)} />}
      <style>{`@keyframes juke-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}50%{transform:translateX(5px)}75%{transform:translateX(-3px)}}`}</style>
      <TopBar
        title="Juke"
        onBack={nav.pop}
        right={
          <div className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold">
            <Coins size={15} className="text-gold" />
            {fmt(me.points)}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 px-4">
        <div className="glass rounded-2xl px-3.5 py-2.5">
          <div className="text-xs text-muted">Cash out now</div>
          <div className="font-display text-2xl font-bold text-win">{fmt(cashNow)} pts</div>
        </div>
        <div className="glass rounded-2xl px-3.5 py-2.5">
          <div className="text-xs text-muted">Next yard</div>
          <div className="font-display text-2xl font-bold">
            {fmt(Math.round(r.stake * jukeMult(r.diff, L + 1)))} <span className="text-sm text-gold">{jukeMult(r.diff, L + 1).toFixed(2)}x</span>
          </div>
        </div>
      </div>

      <div
        ref={fieldRef}
        role="button"
        tabIndex={0}
        aria-label="Juke forward"
        onPointerDown={juke}
        onKeyDown={(e) => (e.key === " " || e.key === "ArrowUp") && (e.preventDefault(), juke())}
        className="relative mx-4 mt-3 select-none overflow-hidden rounded-[22px] bg-[#1f5c35] hairline touch-manipulation"
        style={{ height: FIELD_H }}
      >
        <div className="absolute inset-0" style={impact ? { animation: "juke-shake .35s ease-out" } : undefined}>
          <div className="absolute inset-0 transition-transform duration-300 ease-out" style={{ transform: `translateY(${cam}px)` }}>
            {lanes}
            <div className="absolute inset-x-0 grid place-items-center bg-brand font-display text-lg font-bold tracking-[0.4em] text-white/55" style={{ top: BASE, height: ROW }}>
              TYCHE
            </div>
            {r.tk && <Person x={tkX} y={rowTop(r.tk.row) + 12} color="#e2504a" rot={tkRot} z={4} />}
            <div className="absolute" style={{ left: px - 12 + knock * 16, top: pTop, zIndex: 3, transition: "left .2s ease-out" }}>
              <Person x={0} y={0} color="#8247ff" rot={knock * 85} />
            </div>
            {impact && (
              <span className="absolute z-[5] animate-pop rounded-full bg-loss px-3 py-1 text-[13px] font-bold tracking-wider text-white" style={{ left: px - 36, top: rowTop(L) - 22 }}>
                TACKLED
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-1.5 px-4">
        {ARCADE_STAKES.map((v) => (
          <button key={v} className={chip(stake === v)} onClick={() => (locked ? setMsg("Stake is locked during a run.") : setStake(v))}>
            {v}
          </button>
        ))}
        <span className="flex-1" />
        {(Object.keys(JUKE) as JukeDifficulty[]).map((d) => (
          <button key={d} className={chip(diff === d)} onClick={() => (locked ? setMsg("Difficulty is locked during a run.") : setDiff(d))}>
            {JUKE[d].label}
          </button>
        ))}
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-2.5 px-4">
        <button
          onClick={cashOut}
          className={cx(
            "h-14 rounded-[18px] text-base font-semibold transition active:scale-[0.98]",
            cashNow ? "bg-win/20 text-win ring-1 ring-win/50" : "bg-card text-dim hairline",
          )}
        >
          {cashNow ? `Cash out ${fmt(cashNow)}` : "Cash out"}
        </button>
        <button onClick={juke} className="flex h-14 items-center justify-center gap-2 rounded-[18px] bg-brand text-base font-semibold text-white transition active:scale-[0.98]">
          <ArrowUp size={18} strokeWidth={2.6} />
          {r.playing ? "Juke" : starting ? "Starting…" : `Start · ${stake}`}
        </button>
      </div>
      <p className="mt-2.5 px-4 text-center text-[13px] text-muted">{msg}</p>

      {result && (
        <div className="fixed inset-x-0 bottom-0 z-[60] mx-auto max-w-[440px] px-4 pb-[max(env(safe-area-inset-bottom),20px)]">
          <div className="glass animate-sheet space-y-4 rounded-[28px] p-5 hairline">
            <div className="text-center">
              <div className={cx("text-[13px] font-semibold", result.kind === "win" ? "text-win" : "text-loss")}>
                {result.kind === "win" ? `Scored at yard ${result.lane}` : `Tackled at yard ${result.lane}`}
              </div>
              <div className="mt-1 font-display text-[34px] font-bold">{result.kind === "win" ? `+${fmt(result.paid)} pts` : `−${fmt(r.stake)} pts`}</div>
              <div className="mt-1 text-sm text-muted">
                {result.kind === "win"
                  ? `Cashed out at ${result.mult.toFixed(2)}x on a ${r.stake} stake.`
                  : result.passed
                    ? `You could have cashed out ${fmt(Math.round(r.stake * jukeMult(r.diff, result.passed)))} at ${jukeMult(r.diff, result.passed).toFixed(2)}x.`
                    : "Wrapped up on the first juke."}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-card px-3 py-2.5">
                <div className="text-xs text-dim">Best run</div>
                <div className="text-[17px] font-semibold">{best ? `${best.toFixed(2)}x` : "—"}</div>
              </div>
              <div className="rounded-2xl bg-card px-3 py-2.5">
                <div className="text-xs text-dim">Balance</div>
                <div className="text-[17px] font-semibold">{fmt(me.points)} pts</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button onClick={nav.pop} className="h-[52px] rounded-[18px] bg-card font-semibold hairline">
                Arcade
              </button>
              <button
                onClick={() => {
                  setResult(null);
                  run.current = { ...run.current, playing: false, dead: false, tk: null, lane: 0, from: 0 };
                  start();
                }}
                className="h-[52px] rounded-[18px] bg-brand font-semibold text-white"
              >
                Run it back
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Cone({ x }: { x: number }) {
  return <span className="absolute top-6 h-0 w-0 border-x-[7px] border-b-[16px] border-x-transparent border-b-[#f28c38]" style={{ left: x }} />;
}
