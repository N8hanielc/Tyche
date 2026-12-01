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

export interface ArcadeGame {
  id: string;
  name: string;
  blurb: string;
  ready: boolean;
}

export const ARCADE_GAMES: ArcadeGame[] = [
  { id: "juke", name: "Juke", blurb: "Dodge tacklers. Cash out before you get hit.", ready: true },
  { id: "tower", name: "Tower", blurb: "Climb floor by floor", ready: false },
  { id: "hilo", name: "Hi-Lo", blurb: "Higher or lower card", ready: false },
  { id: "mines", name: "Mines", blurb: "Pick tiles, skip bombs", ready: false },
  { id: "shells", name: "Shells", blurb: "Find the ball under the cup", ready: false },
];
