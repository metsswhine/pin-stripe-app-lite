import React, { useEffect, useRef, useState } from 'react';
import { soundFx } from '../audio/soundFx';

interface StartScreenProps {
  onStart: () => void;
}

const START_POSTER_URL =
  '/assets/aistudio/file_00000000db0c82069f9c5856606013c1_b4990b8c.jpg';

export const StartScreen: React.FC<StartScreenProps> = ({ onStart }) => {
  const [imgError, setImgError] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const exitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  const handlePressStart = () => {
    if (isLeaving) return;
    setIsLeaving(true);
    soundFx.playSnap();
    exitTimerRef.current = window.setTimeout(() => {
      onStart();
    }, 190);
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#03050F]">
      <div
        className={`relative min-h-[100dvh] w-full max-w-md mx-auto flex flex-col justify-end items-center overflow-hidden bg-[#040714] text-white ${
          isLeaving ? 'animate-start-exit' : ''
        }`}
      >
        {/* Full-Bleed Key Visual */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 max-w-md mx-auto overflow-hidden z-0"
        >
          {!imgError ? (
            <img
              src={START_POSTER_URL}
              alt="Bowling Battle Stadium"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-[50%_22%] select-none"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-b from-[#08163A] via-[#0B102B] to-[#040612] flex flex-col items-center justify-center px-6 text-center">
              <div className="font-display font-black italic text-4xl tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white via-sky-200 to-amber-300 drop-shadow-[0_4px_18px_rgba(56,189,248,0.5)]">
                Bowling Battle Stadium
              </div>
            </div>
          )}

          {/* Measured lower scrim over reflective lane floor for crisp CTA contrast */}
          <div className="absolute inset-x-0 bottom-0 h-[26%] bg-gradient-to-t from-[#020510]/92 via-[#03081A]/48 to-transparent" />
        </div>

        {/* Lower Lane Action Zone: Slow-Blinking Arcade START Button */}
        <div className="relative z-10 w-full flex items-center justify-center px-6 pb-[max(2.1rem,calc(env(safe-area-inset-bottom,0px)+1.5rem))] sm:pb-10">
          <div className="relative flex items-center justify-center w-full max-w-[332px]">
            {/* Left Neon Rail Accent */}
            <span
              aria-hidden="true"
              className="h-[2px] flex-1 bg-gradient-to-r from-transparent via-cyan-400/75 to-amber-200 -mr-1 shadow-[0_0_10px_rgba(56,189,248,0.75)]"
            />

            {/* Synchronized Breathing Glow Behind Button */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute w-64 h-16 rounded-full bg-gradient-to-r from-cyan-400/45 via-amber-300/45 to-fuchsia-400/40 blur-xl animate-start-aura"
            />

            {/* Angled Metallic Arcade START CTA */}
            <div
              className={`relative shrink-0 ${
                isLeaving
                  ? 'scale-105 opacity-100 transition-transform duration-150'
                  : 'animate-start-blink'
              }`}
            >
              <button
                type="button"
                onClick={handlePressStart}
                disabled={isLeaving}
                aria-label="ゲームをスタート"
                className="group relative -skew-x-12 min-w-[236px] min-h-[58px] px-11 py-3.5 rounded-lg bg-gradient-to-b from-[#0E2B6B]/95 via-[#071842]/96 to-[#040C26]/98 border-2 border-amber-300/95 shadow-[0_5px_0_#78350F,0_0_24px_rgba(56,189,248,0.58),inset_0_1px_0_rgba(254,249,195,0.65),inset_0_-6px_14px_rgba(14,165,233,0.28)] overflow-hidden cursor-pointer transition-transform duration-150 active:translate-y-[3px] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#03050F]"
              >
                {/* Inner Cyan Hairline Rim */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[3px] rounded-[5px] border border-cyan-300/50"
                />

                {/* Subtle Top Specular Gloss */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/18 to-transparent"
                />

                {/* Slow Sweeping Metallic Glint */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-amber-100/55 to-transparent animate-start-sheen"
                />

                {/* Label */}
                <span className="relative block skew-x-8 font-display font-black italic text-[28px] sm:text-[31px] leading-none tracking-[0.28em] pl-[0.28em] text-transparent bg-clip-text bg-gradient-to-b from-white via-[#FFF7CC] to-amber-300 drop-shadow-[0_2px_10px_rgba(251,191,36,0.55)] whitespace-nowrap shrink-0">
                  START
                </span>
              </button>
            </div>

            {/* Right Neon Rail Accent */}
            <span
              aria-hidden="true"
              className="h-[2px] flex-1 bg-gradient-to-l from-transparent via-cyan-400/75 to-amber-200 -ml-1 shadow-[0_0_10px_rgba(56,189,248,0.75)]"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
