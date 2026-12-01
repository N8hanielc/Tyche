"use client";

import { useEffect, useRef, useState } from "react";
import { Coins, MoveHorizontal } from "lucide-react";
import { useStore } from "@/lib/store";
import { useNav } from "@/lib/nav";
import { cx } from "@/lib/utils";
import { TopBar } from "@/components/ui";
import { BounceIntro } from "@/components/arcade/GameIntros";
import { ARCADE_STAKES, BOUNCE, bounceMult, type BounceDifficulty } from "@/lib/arcade";

const fmt = (n: number) => Math.round(n).toLocaleString();

const W = 358; // logical field width; the field is scaled to the screen
const H = 480;
const G = 1500;
const JUMP = 650; // ~140px bounce
const R = 10;
const METRE = 40;

interface Plat { x: number; y: number; w: number; vx: number; ground?: boolean; hit?: number }
interface Game {
  id: string | null;
  diff: BounceDifficulty;
  stake: number;
  playing: boolean;
  dead: boolean;
  x: number;
  y: number;
  vy: number;
  cam: number;
  maxY: number;
  t: number;
  plats: Plat[];
  next: number;
}
type Result = { kind: "win"; m: number; paid: number; mult: number } | { kind: "loss"; m: number };

function fill(g: Game) {
  const c = BOUNCE[g.diff];
  while (g.next < g.cam + H + 240) {
    const w = c.width * (0.85 + Math.random() * 0.3);
    const vx = Math.random() < c.mover ? (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 50) : 0;
    g.plats.push({ x: Math.random() * (W - w), y: g.next, w, vx });
    g.next += c.gap[0] + Math.random() * (c.gap[1] - c.gap[0]);
  }
}

function fresh(diff: BounceDifficulty, stake = 0, id: string | null = null): Game {
  const g: Game = { id, diff, stake, playing: false, dead: false, x: W / 2, y: 0, vy: 0, cam: -20, maxY: 0, t: 0, plats: [{ x: 0, y: 0, w: W, vx: 0, ground: true }], next: 60 };
  fill(g);
  return g;
}

export function BounceScreen() {
  const { me, actions } = useStore();
  const nav = useNav();
  const [stake, setStake] = useState<number>(100);
  const [diff, setDiff] = useState<BounceDifficulty>("med");
  const [result, setResult] = useState<Result | null>(null);
  const [msg, setMsg] = useState("Pick a stake, then tap Start. Drag your finger to move the ball.");
  const [starting, setStarting] = useState(false);
  const [, setFrame] = useState(0);
  const [scale, setScale] = useState(1);
  const [intro, setIntro] = useState(true);

  const fieldRef = useRef<HTMLDivElement>(null);
  const game = useRef<Game>(fresh("med"));
  const target = useRef<number | null>(null);
  const dragging = useRef(false);
  const actionsRef = useRef(actions);
  actionsRef.current = actions;

  useEffect(() => {
    const el = fieldRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / W));
    ro.observe(el);
    setScale(el.clientWidth / W);
    return () => ro.disconnect();
  }, []);

  const metres = () => Math.floor(game.current.maxY / METRE);

  const lose = () => {
    const g = game.current;
    const m = metres();
    g.playing = false;
    g.dead = true;
    target.current = null;
    setMsg("Dropped off the screen.");
    if (g.id) actionsRef.current.arcadeFinish(g.id, "lost", m, { stake: g.stake, payout: 0 });
    window.setTimeout(() => setResult({ kind: "loss", m }), 700);
  };

  // physics loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const g = game.current;
      if (g.playing) {
        const c = BOUNCE[g.diff];
        g.t += dt;
        if (target.current != null) g.x += (target.current - g.x) * Math.min(1, dt * 16);
        g.x = Math.max(R, Math.min(W - R, g.x));
        const prev = g.y;
        g.vy -= G * dt;
        g.y += g.vy * dt;
        for (const p of g.plats) {
          if (!p.vx) continue;
          p.x += p.vx * dt;
          if (p.x < 0 || p.x + p.w > W) {
            p.vx = -p.vx;
            p.x = Math.max(0, Math.min(W - p.w, p.x));
          }
        }
        if (g.vy < 0) {
          for (const p of g.plats) {
            if (prev >= p.y && g.y <= p.y && g.x >= p.x - 6 && g.x <= p.x + p.w + 6) {
              g.y = p.y;
              g.vy = JUMP;
              p.hit = g.t;
              break;
            }
          }
        }
        const speed = Math.min(c.cap, c.scroll + c.ramp * g.t);
        g.cam = Math.max(g.cam + speed * dt, g.y - H * 0.55);
        g.maxY = Math.max(g.maxY, g.y);
        fill(g);
        g.plats = g.plats.filter((p) => p.y > g.cam - 60);
        if (g.y < g.cam - 2 * R) lose();
      }
      setFrame((f) => (f + 1) % 1_000_000);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = () => {
    if (starting) return;
    if (me.points < stake) return setMsg("Not enough points for that stake.");
    setStarting(true);
    actions.arcadeStart("bounce", diff, stake, (id) => {
      setStarting(false);
      if (!id) return setMsg("Couldn’t start a run. Try again.");
      const g = fresh(diff, stake, id);
      g.playing = true;
      g.vy = JUMP;
      game.current = g;
      target.current = null;
      setResult(null);
      setMsg("Stay on screen. It keeps rising.");
    });
  };

  const cashOut = () => {
    const g = game.current;
    const m = metres();
    if (m < 1) return setMsg("Climb a little before cashing out.");
    g.playing = false;
    target.current = null;
    const mult = bounceMult(g.diff, m);
    if (g.id)
      actions.arcadeFinish(g.id, "cashout", m, { stake: g.stake, payout: Math.round(g.stake * mult) }, (paid) => setResult({ kind: "win", m, paid, mult }));
  };

  const setTargetFrom = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (r.width) target.current = (e.clientX - r.left) * (W / r.width);
  };

  /* ------------------------------------------------------------ render ---- */
  const g = game.current;
  const sy = (y: number) => H - (y - g.cam);
  const m = metres();
  const mult = bounceMult(g.diff, m);
  const squash = g.playing && g.vy > JUMP - 120;
  const locked = g.playing || starting;
  const chip = (on: boolean) =>
    cx("h-9 rounded-full px-3 text-[13px] transition active:scale-95", on ? "bg-brand/30 font-semibold text-white ring-1 ring-brand" : "bg-card text-muted hairline");

  return (
    <div className="flex min-h-dvh flex-col pb-6">
      {intro && <BounceIntro onDone={() => setIntro(false)} />}
      <TopBar
        title="Bounce"
        onBack={nav.pop}
        right={
          <div className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold">
            <Coins size={15} className="text-gold" />
            {fmt(me.points)}
          </div>
        }
      />

      <div ref={fieldRef} className="relative mx-4 overflow-hidden rounded-[22px] bg-white" style={{ height: H * scale }}>
        <div className="absolute left-0 top-0 origin-top-left" style={{ width: W, height: H, transform: `scale(${scale})` }}>
          {g.plats
            .filter((p) => sy(p.y) > -20 && sy(p.y) < H + 20)
            .map((p, i) => {
              const flash = p.hit !== undefined && g.t - p.hit < 0.15;
              return (
                <div
                  key={i}
                  className="absolute h-2 rounded-full"
                  style={{
                    left: p.x,
                    width: p.w,
                    top: sy(p.y) - 1,
                    background: p.ground ? "#e6dbff" : "linear-gradient(90deg,#8247ff,#c04bff 55%,#ff4fd8)",
                    boxShadow: `0 0 ${flash ? 24 : 12}px rgba(160,75,255,${flash ? 0.95 : 0.6}), 0 0 3px rgba(130,71,255,.9)`,
                    filter: flash ? "brightness(1.25)" : undefined,
                  }}
                />
              );
            })}
          <div
            className="absolute z-[3] h-5 w-5 rounded-full border-[1.5px] border-[#d3d1c7] bg-white shadow-[0_3px_8px_rgba(0,0,0,.18)]"
            style={{ left: g.x - R, top: sy(g.y) - 2 * R, transform: squash ? "scale(1.15,.85)" : undefined, transformOrigin: "50% 100%" }}
          />
          <div className="absolute left-3 top-3 z-[4] rounded-full border border-[#e4e4ea] bg-white/95 px-3 py-1.5 text-[13px] font-semibold text-[#15151a]">
            {m} m <span className="text-brand">{mult.toFixed(2)}x</span>
          </div>
          <div className="absolute inset-x-0 bottom-0 z-[4] h-[3px] bg-loss" />
          {!g.playing && !result && (
            <div className="absolute inset-x-0 bottom-4 z-[4] flex items-center justify-center gap-1.5 text-xs text-[#9a99a2]">
              <MoveHorizontal size={18} />
              Drag your finger to move the ball
            </div>
          )}
        </div>
        <div
          role="presentation"
          className="absolute inset-0 z-[5] cursor-grab touch-none"
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            setTargetFrom(e);
          }}
          onPointerMove={(e) => dragging.current && setTargetFrom(e)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
        />
      </div>

      <div className="mt-3 flex items-center gap-1.5 px-4">
        {ARCADE_STAKES.map((v) => (
          <button key={v} className={chip(stake === v)} onClick={() => (locked ? setMsg("Stake is locked during a run.") : setStake(v))}>
            {v}
          </button>
        ))}
        <span className="flex-1" />
        {(Object.keys(BOUNCE) as BounceDifficulty[]).map((d) => (
          <button
            key={d}
            className={chip(diff === d)}
            onClick={() => {
              if (locked) return setMsg("Difficulty is locked during a run.");
              setDiff(d);
              game.current = fresh(d);
            }}
          >
            {BOUNCE[d].label}
          </button>
        ))}
      </div>

      <button
        onClick={() => {
          if (result) return;
          if (g.playing) cashOut();
          else if (!g.dead) start();
        }}
        className={cx(
          "mx-4 mt-3 h-14 rounded-[18px] text-base font-semibold transition active:scale-[0.98]",
          g.playing ? "bg-brand/25 text-white ring-1 ring-brand" : "bg-brand text-white",
        )}
      >
        {g.playing ? (m >= 1 ? `Cash out ${fmt(g.stake * mult)} · ${mult.toFixed(2)}x` : "Cash out") : starting ? "Starting…" : `Start · ${stake}`}
      </button>
      <p className="mt-2.5 px-4 text-center text-[13px] text-muted">{msg}</p>

      {result && (
        <div className="fixed inset-x-0 bottom-0 z-[60] mx-auto max-w-[440px] px-4 pb-[max(env(safe-area-inset-bottom),20px)]">
          <div className="glass animate-sheet space-y-4 rounded-[28px] p-5 hairline">
            <div className="text-center">
              <div className={cx("text-[13px] font-semibold", result.kind === "win" ? "text-win" : "text-loss")}>
                {result.kind === "win" ? `Cashed out at ${result.m} m` : `Fell at ${result.m} m`}
              </div>
              <div className="mt-1 font-display text-[34px] font-bold">{result.kind === "win" ? `+${fmt(result.paid)} pts` : `−${fmt(g.stake)} pts`}</div>
              <div className="mt-1 text-sm text-muted">
                {result.kind === "win"
                  ? `${result.mult.toFixed(2)}x on a ${g.stake} stake.`
                  : result.m
                    ? `You could have cashed out ${fmt(g.stake * bounceMult(g.diff, result.m))} at ${bounceMult(g.diff, result.m).toFixed(2)}x.`
                    : "Missed the first bar."}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button onClick={nav.pop} className="h-[52px] rounded-[18px] bg-card font-semibold hairline">
                Arcade
              </button>
              <button
                onClick={() => {
                  setResult(null);
                  game.current = fresh(diff);
                  start();
                }}
                className="h-[52px] rounded-[18px] bg-brand font-semibold text-white"
              >
                Bounce again
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
