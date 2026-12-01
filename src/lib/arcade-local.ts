/**
 * Demo-mode (no Supabase) dealer for Hi-Lo and Mines. Mirrors arcade_start /
 * arcade_move / arcade_peek in supabase/arcade.sql, which deals in production.
 */
import { CUPS, HILO_EDGE, MINES, MINES_TILES, minesMult, type Card, type HiloState, type JukeDifficulty, type MinesState } from "./arcade";

type Hidden = { game: string; stake: number; hilo?: HiloState; mines?: MinesState & { mines: number[] } };
const runs = new Map<string, Hidden>();

const card = (): Card => ({ r: 2 + Math.floor(Math.random() * 13), s: Math.floor(Math.random() * 4) });

export function localInit(id: string, game: string, difficulty: string, stake: number) {
  const d = (difficulty in CUPS ? difficulty : "med") as JukeDifficulty;
  const run: Hidden = { game, stake };
  if (game === "hilo") run.hilo = { card: card(), mult: 1, streak: 0, skips: 3, status: "open" };
  if (game === "mines") {
    const mines = [...Array(MINES_TILES).keys()].sort(() => Math.random() - 0.5).slice(0, MINES[d].bombs);
    run.mines = { open: [], bombs: mines.length, status: "open", mines };
  }
  runs.set(id, run);
}

function publicState(run: Hidden): HiloState | MinesState | null {
  if (run.hilo) return { ...run.hilo };
  if (run.mines) {
    const { mines, ...rest } = run.mines;
    return run.mines.status === "open" ? { ...rest, open: [...rest.open] } : { ...rest, open: [...rest.open], mines: [...mines] };
  }
  return null;
}

export function localPeek(id: string) {
  const run = runs.get(id);
  return run ? publicState(run) : null;
}

/** Returns the new public state, plus points to credit if the move ended the run with a win. */
export function localMove(id: string, mv: { dir?: "hi" | "lo" | "skip"; tile?: number }): { state: HiloState | MinesState | null; credit: number; error?: string } {
  const run = runs.get(id);
  if (!run) return { state: null, credit: 0, error: "Run not found" };
  if (run.hilo) {
    const h = run.hilo;
    if (h.status !== "open") return { state: publicState(run), credit: 0, error: "This run is already over" };
    if (mv.dir === "skip") {
      if (h.skips <= 0) return { state: publicState(run), credit: 0, error: "No skips left" };
      run.hilo = { ...h, prev: h.card, card: card(), last: "skip", skips: h.skips - 1 };
    } else if (mv.dir) {
      const n = mv.dir === "hi" ? 14 - h.card.r : h.card.r - 2;
      if (!n) return { state: publicState(run), credit: 0, error: "That call can’t win" };
      const nx = card();
      const res = nx.r === h.card.r ? "push" : (mv.dir === "hi" ? nx.r > h.card.r : nx.r < h.card.r) ? "win" : "lose";
      run.hilo = { ...h, prev: h.card, card: nx, last: res };
      if (res === "win") run.hilo.mult = Math.round(h.mult * ((HILO_EDGE * 12) / n) * 10000) / 10000;
      if (res === "win") run.hilo.streak = h.streak + 1;
      if (res === "lose") run.hilo.status = "lost";
    }
    return { state: publicState(run), credit: 0 };
  }
  if (run.mines) {
    const m = run.mines;
    const t = mv.tile ?? -1;
    if (m.status !== "open") return { state: publicState(run), credit: 0, error: "This run is already over" };
    if (t < 0 || t >= MINES_TILES || m.open.includes(t)) return { state: publicState(run), credit: 0, error: "Unknown tile" };
    if (m.mines.includes(t)) {
      m.status = "lost";
      m.boom = t;
      m.payout = 0;
      return { state: publicState(run), credit: 0 };
    }
    m.open = [...m.open, t];
    if (m.open.length === MINES_TILES - m.bombs) {
      m.status = "won";
      m.payout = Math.round(run.stake * minesMult(m.bombs, m.open.length));
      return { state: publicState(run), credit: m.payout };
    }
    return { state: publicState(run), credit: 0 };
  }
  return { state: null, credit: 0, error: "This game has no moves" };
}

/** Marks a dealt run as cashed out (local mode). */
export function localSettle(id: string, status: "won" | "lost", payout: number) {
  const run = runs.get(id);
  if (run?.hilo) run.hilo = { ...run.hilo, status, payout };
  if (run?.mines) {
    run.mines.status = status;
    run.mines.payout = payout;
  }
}
