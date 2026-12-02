"use client";

import { cx } from "@/lib/utils";

/** Tyche is 18+. */
export const MIN_AGE = 18;
const BLOCK_KEY = "tyche:age-block";

export function ageFrom(birthdate: string, now = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthdate);
  if (!m) return null;
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d || y < 1900 || dt > now) return null;
  let age = now.getFullYear() - y;
  if (now.getMonth() < mo - 1 || (now.getMonth() === mo - 1 && now.getDate() < d)) age--;
  return age;
}

/** Someone under 18 tried to sign up on this device: keep sign-up closed here. */
export function ageBlocked(): boolean {
  try {
    return localStorage.getItem(BLOCK_KEY) === "1";
  } catch {
    return false;
  }
}
export function blockAge() {
  try {
    localStorage.setItem(BLOCK_KEY, "1");
  } catch {}
}

/**
 * Checks a birth date. Returns an error message, or null when it's fine.
 * Under 18 also locks sign-up on this device, so changing the date doesn't get around it.
 */
export function checkBirthdate(birthdate: string): string | null {
  const age = ageFrom(birthdate);
  if (age === null) return "Enter your date of birth.";
  if (age < MIN_AGE) {
    blockAge();
    return "under";
  }
  return null;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Month / day / year pickers. value is YYYY-MM-DD (parts may be empty while picking). */
export function BirthdateField({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  const [y = "", m = "", d = ""] = value.split("-");
  const set = (ny: string, nm: string, nd: string) => onChange(`${ny}-${nm}-${nd}`);
  const thisYear = new Date().getFullYear();
  const sel = "h-12 min-w-0 rounded-2xl bg-card px-3 text-[15px] text-white outline-none [color-scheme:dark] hairline focus:shadow-[0_0_0_1.5px_#8247ff]";
  return (
    <div className="mb-4">
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="text-[13px] font-semibold text-muted">Date of birth</span>
        <span className="text-[11px] text-dim">You must be {MIN_AGE}+. We don’t store it.</span>
      </div>
      <div className="grid grid-cols-[1.6fr_1fr_1.2fr] gap-2">
        <select aria-label="Birth month" value={m} onChange={(e) => set(y, e.target.value, d)} className={cx(sel, !m && "text-dim")}>
          <option value="">Month</option>
          {MONTHS.map((name, i) => (
            <option key={name} value={String(i + 1).padStart(2, "0")}>{name}</option>
          ))}
        </select>
        <select aria-label="Birth day" value={d} onChange={(e) => set(y, m, e.target.value)} className={cx(sel, !d && "text-dim")}>
          <option value="">Day</option>
          {Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, "0")).map((n) => (
            <option key={n} value={n}>{+n}</option>
          ))}
        </select>
        <select aria-label="Birth year" value={y} onChange={(e) => set(e.target.value, m, d)} className={cx(sel, !y && "text-dim")}>
          <option value="">Year</option>
          {Array.from({ length: 100 }, (_, i) => String(thisYear - 13 - i)).map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </div>
      {error && <p className="mt-1.5 text-[13px] text-loss">{error}</p>}
    </div>
  );
}

/** Shown instead of sign-up when someone under 18 tried on this device. */
export function UnderAge({ onBack }: { onBack?: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 text-[44px]">🔞</div>
      <h1 className="font-display text-[26px] font-extrabold tracking-[-0.02em]">Tyche is for adults</h1>
      <p className="mt-2 max-w-[300px] text-[14px] leading-relaxed text-muted">
        You have to be {MIN_AGE} or older to use Tyche. Thanks for being honest. Come back when you’re {MIN_AGE}.
      </p>
      {onBack && (
        <button onClick={onBack} className="mt-6 text-[14px] font-semibold text-white">
          Back
        </button>
      )}
    </div>
  );
}
