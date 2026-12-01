/**
 * Arcade: solo mini games played for points.
 * Payout rules are mirrored in supabase/arcade.sql, which is the source of truth
 * in production (the server decides what a run pays).
 */

export type JukeDifficulty = "easy" | "med" | "hard";

export const ARCADE_STAKES = [50, 100, 250] as const;
export const ARCADE_MAX_MULT = 25;

export interface JukeConfig {
  label: string;
  /** multiplier growth per yard: payout = stake × growth^yards */
  growth: number;
  /** defender base speed, px/s on a 358px-wide field */
  speed: number;
  /** chance a row gets a second defender */
  twoChance: number;
  /** on hard, defenders keep sweeping the row you're standing in */
  liveRow: boolean;
}

export const JUKE: Record<JukeDifficulty, JukeConfig> = {
  easy: { label: "Easy", growth: 1.03, speed: 80, twoChance: 0.3, liveRow: false },
  med: { label: "Med", growth: 1.25, speed: 130, twoChance: 0.45, liveRow: false },
  hard: { label: "Hard", growth: 1.45, speed: 185, twoChance: 0.6, liveRow: true },
};

export const jukeMult = (d: JukeDifficulty, yards: number) => Math.min(ARCADE_MAX_MULT, Math.pow(JUKE[d].growth, yards));

export type BounceDifficulty = JukeDifficulty;

export interface BounceConfig {
  label: string;
  /** platform width on a 358px-wide field */
  width: number;
  /** vertical gap between platforms, px */
  gap: [number, number];
  /** screen rise speed px/s: starts at scroll, grows by ramp each second, capped */
  scroll: number;
  ramp: number;
  cap: number;
  /** chance a platform slides side to side */
  mover: number;
  /** multiplier gained per metre: payout = stake × (1 + perMetre × metres) */
  perMetre: number;
}

export const BOUNCE: Record<BounceDifficulty, BounceConfig> = {
  easy: { label: "Easy", width: 92, gap: [55, 85], scroll: 22, ramp: 0.8, cap: 60, mover: 0, perMetre: 0.004 },
  med: { label: "Med", width: 72, gap: [65, 100], scroll: 34, ramp: 1.5, cap: 95, mover: 0.2, perMetre: 0.02 },
  hard: { label: "Hard", width: 58, gap: [80, 118], scroll: 52, ramp: 2.6, cap: 135, mover: 0.4, perMetre: 0.05 },
};

export const bounceMult = (d: BounceDifficulty, metres: number) => Math.min(ARCADE_MAX_MULT, 1 + BOUNCE[d].perMetre * metres);

export interface ArcadeGame {
  id: string;
  name: string;
  blurb: string;
  ready: boolean;
}

export const ARCADE_GAMES: ArcadeGame[] = [
  { id: "juke", name: "Juke", blurb: "Dodge tacklers. Cash out before you get hit.", ready: true },
  { id: "bounce", name: "Bounce", blurb: "Keep the ball on screen as it rises.", ready: true },
  { id: "hilo", name: "Hi-Lo", blurb: "Higher or lower? Build a streak, cash out anytime.", ready: true },
  { id: "mines", name: "Mines", blurb: "Find gems, dodge the mines.", ready: true },
  { id: "cups", name: "Cups", blurb: "Follow the ball. It gets faster every round.", ready: true },
];

/* ---------------------------------------------------- Hi-Lo, Mines, Cups ---- */

export interface Card { r: number; s: number } // r: 2–14 (ace high), s: 0 ♠ 1 ♥ 2 ♦ 3 ♣
export const HILO_EDGE = 0.95;
/** payout factor for calling hi/lo on rank r (same rank is a push); 0 = impossible */
export const hiloFactor = (r: number, dir: "hi" | "lo") => {
  const n = dir === "hi" ? 14 - r : r - 2;
  return n ? (HILO_EDGE * 12) / n : 0;
};
export const rankLabel = (r: number) => ({ 11: "J", 12: "Q", 13: "K", 14: "A" })[r] ?? String(r);
export const suitLabel = (s: number) => ["♠", "♥", "♦", "♣"][s];
export const isRed = (s: number) => s === 1 || s === 2;

export interface HiloState {
  card: Card;
  prev?: Card;
  last?: "win" | "push" | "lose" | "skip";
  mult: number;
  streak: number;
  skips: number;
  status: "open" | "won" | "lost";
  payout?: number | null;
}

export const MINES_EDGE = 0.97;
export const MINES_TILES = 25;
export const MINES: Record<JukeDifficulty, { label: string; bombs: number }> = {
  easy: { label: "1 mine", bombs: 1 },
  med: { label: "3 mines", bombs: 3 },
  hard: { label: "6 mines", bombs: 6 },
};
export const minesMult = (bombs: number, k: number) => {
  if (k <= 0) return 1;
  let m = MINES_EDGE;
  for (let i = 0; i < k; i++) m *= (MINES_TILES - i) / (MINES_TILES - bombs - i);
  return Math.min(ARCADE_MAX_MULT, m);
};

export interface MinesState {
  open: number[];
  bombs: number;
  status: "open" | "won" | "lost";
  payout?: number | null;
  mines?: number[]; // only once the round is over
  boom?: number;
}

export interface CupsConfig {
  label: string;
  swaps: number; // swaps in round 1
  perRound: number; // extra swaps each round
  ms: number; // swap time in round 1
  decay: number; // swap time × decay each round (gets fast quickly)
  factor: number; // multiplier per round won
}
export const CUPS: Record<JukeDifficulty, CupsConfig> = {
  easy: { label: "Easy", swaps: 6, perRound: 3, ms: 420, decay: 0.8, factor: 1.25 },
  med: { label: "Med", swaps: 8, perRound: 4, ms: 300, decay: 0.75, factor: 1.45 },
  hard: { label: "Hard", swaps: 11, perRound: 5, ms: 220, decay: 0.7, factor: 1.8 },
};
export const cupsMult = (d: JukeDifficulty, rounds: number) => Math.min(ARCADE_MAX_MULT, Math.pow(CUPS[d].factor, rounds));
