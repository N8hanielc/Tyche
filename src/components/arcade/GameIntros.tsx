"use client";

/**
 * Opening animations for Arcade games. Each plays once when the game opens,
 * then calls onDone. Tap anywhere to skip. Skipped for reduced-motion users.
 * Artwork is laid out on a 390×700 stage centred in the screen.
 */
import { useEffect } from "react";

const KEYFRAMES = `
@keyframes ai-out{0%,84%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.08)}}
@keyframes ai-pop{from{transform:scale(.4);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes ai-tdrop{0%{transform:translateY(-260px)}70%{transform:translateY(8px)}100%{transform:translateY(0)}}
@keyframes ai-tfly{0%{transform:translate(0,0) rotate(0)}100%{transform:translate(420px,-560px) rotate(540deg)}}
@keyframes ai-defrun{0%{transform:translateX(-220px) rotate(8deg)}80%{transform:translateX(0) rotate(14deg)}100%{transform:translateX(70px) rotate(78deg) translateY(34px)}}
@keyframes ai-legs{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.6)}}
@keyframes ai-thud{0%,100%{transform:translate(0,0)}25%{transform:translate(-7px,3px)}50%{transform:translate(6px,-3px)}75%{transform:translate(-3px,2px)}}
@keyframes ai-ball{0%{transform:translateY(0) scale(1.25,.75);animation-timing-function:ease-out}12%{transform:translateY(-10px) scale(.92,1.08);animation-timing-function:ease-out}50%{transform:translateY(-130px) scale(1);animation-timing-function:ease-in}100%{transform:translateY(0) scale(1.25,.75)}}
@keyframes ai-tglow{0%,100%{filter:drop-shadow(0 0 22px rgba(160,75,255,.85))}35%,70%{filter:drop-shadow(0 0 4px rgba(160,75,255,.25))}}
@keyframes ai-launch{to{transform:translateY(-760px)}}
@keyframes ai-shadow{0%,100%{transform:scaleX(1);opacity:.35}50%{transform:scaleX(.55);opacity:.12}}
@keyframes ai-boxin{from{transform:translateY(-60px) rotateY(-28deg) rotateX(8deg) scale(.85);opacity:0}to{transform:rotateY(-18deg) rotateX(4deg);opacity:1}}
@keyframes ai-boxout{to{transform:rotateY(-18deg) rotateX(4deg) translateY(300px);opacity:0}}
@keyframes ai-lid{to{transform:rotateX(-118deg)}}
@keyframes ai-cardup{0%{transform:translateY(0)}100%{transform:translateY(-150px) rotate(var(--rot)) translateX(var(--dx))}}
@keyframes ai-sheen{from{transform:translateX(-160px) skewX(-18deg)}to{transform:translateX(260px) skewX(-18deg)}}
`;

function useIntro(onDone: () => void, ms: number) {
  useEffect(() => {
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(onDone, reduce ? 0 : ms);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

function Shell({ bg, ms, onDone, children, hintColor }: { bg: string; ms: number; onDone: () => void; children: React.ReactNode; hintColor: string }) {
  useIntro(onDone, ms);
  return (
    <button
      type="button"
      aria-label="Skip intro"
      onClick={onDone}
      className="fixed inset-0 z-[80] mx-auto block w-full max-w-[440px] cursor-pointer overflow-hidden border-0 p-0"
      style={{ background: bg, animation: `ai-out ${ms}ms ease-in forwards` }}
    >
      <style>{KEYFRAMES}</style>
      <div className="absolute left-1/2 top-1/2 h-[700px] w-[390px] -translate-x-1/2 -translate-y-1/2">{children}</div>
      <div className="absolute inset-x-0 bottom-[max(env(safe-area-inset-bottom),40px)] text-center text-xs tracking-wider" style={{ color: hintColor }}>
        Tap to skip
      </div>
    </button>
  );
}

const LOGO = "/logo-mark.png";

/* ---------------------------------------------------------------- Juke ---- */

export function JukeIntro({ onDone }: { onDone: () => void }) {
  return (
    <Shell bg="#1f5c35" ms={3200} onDone={onDone} hintColor="rgba(255,255,255,.55)">
      <div className="absolute inset-0" style={{ animation: "ai-thud .35s ease-out 1.55s both" }}>
        {[130, 230, 330, 430, 530].map((y) => (
          <div key={y} className="absolute -inset-x-40 h-0.5 bg-white/30" style={{ top: y }} />
        ))}
        <div className="absolute -inset-x-40 h-[100px] bg-black/[0.07]" style={{ top: 230 }} />
        <div className="absolute -inset-x-40 h-[100px] bg-black/[0.07]" style={{ top: 430 }} />
        <div className="absolute -inset-x-40 bottom-0 grid h-[110px] place-items-center bg-[#5b4bd6] pl-2.5 font-display text-[26px] font-bold tracking-[10px] text-white/50">
          TYCHE
        </div>
        <div className="absolute h-[120px] w-[120px]" style={{ left: 135, top: 280, animation: "ai-tdrop .55s cubic-bezier(.3,1.3,.5,1) .1s both" }}>
          <div className="absolute left-[30px] top-[116px] h-2.5 w-[60px] rounded-[50%] bg-black/30" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO} alt="" className="h-[120px] w-[120px] object-contain" style={{ animation: "ai-tfly .75s cubic-bezier(.2,.6,.4,1) 1.55s forwards" }} />
        </div>
        <div className="absolute h-10 w-6 origin-bottom" style={{ left: 96, top: 314, animation: "ai-defrun 1s cubic-bezier(.5,0,.8,.6) .6s both" }}>
          <div className="relative h-10 w-6 origin-bottom scale-[2.1]">
            <div className="absolute left-[3px] top-0 h-4 w-[18px] rounded-[9px_9px_5px_5px] bg-[#2a2a30]" />
            <div className="absolute left-0 top-[13px] h-[22px] w-6 rounded-[6px_6px_3px_3px] bg-[#e2504a]" />
            <div className="absolute bottom-0 left-1 h-[7px] w-4 origin-top rounded-sm bg-[#1a1a1f]" style={{ animation: "ai-legs .16s linear .6s 6" }} />
          </div>
        </div>
        <span className="absolute rounded-full bg-[#e2504a] px-3.5 py-1.5 text-[15px] font-bold tracking-[2px] text-white" style={{ left: 140, top: 230, animation: "ai-pop .3s ease-out 1.6s both" }}>
          TACKLED
        </span>
      </div>
      <div className="absolute inset-x-0 top-[60px] text-center font-display text-[34px] font-bold tracking-wide text-white" style={{ animation: "ai-pop .4s ease-out 2.05s both" }}>
        JUKE
      </div>
    </Shell>
  );
}

/* -------------------------------------------------------------- Bounce ---- */

export function BounceIntro({ onDone }: { onDone: () => void }) {
  return (
    <Shell bg="#ffffff" ms={3500} onDone={onDone} hintColor="#b4b2a9">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={LOGO} alt="" className="absolute h-40 w-40 object-contain" style={{ left: 115, top: 270, animation: "ai-tglow .56s linear 5 both" }} />
      <div className="absolute h-1.5 w-6 rounded-[50%] bg-black" style={{ left: 183, top: 273, animation: "ai-shadow .56s linear 5 both" }} />
      <div className="absolute h-6 w-6" style={{ left: 183, top: 252, animation: "ai-launch .5s cubic-bezier(.5,0,.9,.4) 2.8s forwards" }}>
        <div
          className="h-6 w-6 origin-bottom rounded-full border-[1.5px] border-[#e6dbff] bg-white"
          style={{
            boxShadow: "0 0 14px 3px rgba(160,75,255,.55), 0 0 4px rgba(255,79,216,.6), 0 3px 8px rgba(0,0,0,.12)",
            animation: "ai-ball .56s linear 5 both",
          }}
        />
      </div>
    </Shell>
  );
}

/* --------------------------------------------------------------- Hi-Lo ---- */

export function HiloIntro({ onDone }: { onDone: () => void }) {
  const cards: [number, number, number][] = [
    [-14, -40, 0],
    [0, 0, 0.08],
    [14, 40, 0.16],
  ];
  return (
    <Shell bg="#08080a" ms={3000} onDone={onDone} hintColor="#5f5e5a">
      <div className="absolute h-[360px] w-[360px] rounded-full bg-[#534ab7] opacity-[.22] blur-[90px]" style={{ left: 15, top: 160 }} />
      <div className="absolute [perspective:900px]" style={{ left: 110, top: 220, width: 170, height: 240 }}>
        <div className="relative h-full w-full [transform-style:preserve-3d]" style={{ animation: "ai-boxin .6s cubic-bezier(.2,.9,.3,1) both, ai-boxout .5s ease-in 2.2s forwards" }}>
          {cards.map(([rot, dx, d], i) => (
            <div
              key={i}
              className="absolute grid place-items-center rounded-[10px] border-[1.5px] border-[#7f77dd] bg-[#141018]"
              style={
                {
                  left: 12,
                  top: 8,
                  width: 146,
                  height: 220,
                  "--rot": `${rot}deg`,
                  "--dx": `${dx}px`,
                  animation: `ai-cardup .6s cubic-bezier(.2,.8,.3,1) ${1.15 + d}s both`,
                } as React.CSSProperties
              }
            >
              <div className="absolute inset-1.5 rounded-[7px] border border-[#b69aff]/40" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={LOGO} alt="" className="h-11 w-11 object-contain" />
            </div>
          ))}
          <div className="absolute left-[-16px] top-1.5 h-[234px] w-4 origin-top-right skew-y-[-30deg] border-l border-[#2c2c2a] bg-[#050506]" />
          <div className="absolute inset-0 overflow-hidden rounded border border-[#2c2c2a] shadow-[0_30px_60px_-20px_rgba(0,0,0,.9)]" style={{ background: "linear-gradient(160deg,#1e1e22,#0b0b0d 55%,#151518)" }}>
            <div className="absolute inset-2.5 rounded-sm border-[1.5px] border-[#6b6b70]" />
            <div className="absolute inset-[15px] rounded-sm border border-[#3a3a3e]" />
            <div className="absolute inset-x-0 top-11 pl-2 text-center font-display text-[26px] font-bold tracking-[8px] text-[#c9c9ce]">TYCHE</div>
            <div className="absolute inset-x-[30px] top-20 h-px bg-[#4a4a4f]" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LOGO} alt="" className="absolute h-[66px] w-[66px] object-contain" style={{ left: 52, top: 96, filter: "drop-shadow(0 0 10px rgba(130,71,255,.45))" }} />
            <div className="absolute inset-x-[30px] top-44 h-px bg-[#4a4a4f]" />
            <div className="absolute inset-x-0 top-[186px] text-center text-[9px] font-semibold tracking-[3px] text-[#8e8e93]">PLAYING CARDS</div>
            <div className="absolute inset-x-0 top-[202px] text-center text-[8px] tracking-[2px] text-[#5f5e5a]">ARCADE EDITION</div>
            <div className="absolute inset-y-0 w-[60px] bg-white/[0.07]" style={{ animation: "ai-sheen 1.1s ease-in-out .5s both" }} />
          </div>
          <div className="absolute left-0 top-[-1px] h-[34px] w-[170px] origin-top [transform-style:preserve-3d]" style={{ animation: "ai-lid .55s cubic-bezier(.3,.7,.3,1) .75s both" }}>
            <div className="absolute inset-0 rounded-t border border-b-[#4a4a4f] border-[#2c2c2a]" style={{ background: "linear-gradient(180deg,#232327,#0f0f11)" }} />
            <div className="absolute inset-x-[50px] -bottom-2.5 h-3.5 rounded-b-[40px] border border-t-0 border-[#2c2c2a] bg-[#0f0f11]" />
          </div>
        </div>
      </div>
    </Shell>
  );
}
