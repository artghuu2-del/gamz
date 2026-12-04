import React, { useState } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { GAME_MODES, RunResult } from '../types/game';

interface TubeRewardPanelProps {
  result: RunResult;
  onPlayAgain: () => void;
  onChangeMode: () => void;
}

const HEAD_LABELS = ['Bonnet Moustache', 'Cheveux Hérissés', 'Lunettes Crunch'];
const TORSO_LABELS = ['Pull Classique', 'Veste Flamme', 'Sweat Épicé'];
const LEGS_LABELS = ['Pantalon Rayé', 'Jean Baskets', 'Short Grill'];

export const TubeRewardPanel: React.FC<TubeRewardPanelProps> = ({
  result,
  onPlayAgain,
  onChangeMode,
}) => {
  const [headIdx, setHeadIdx] = useState(0);
  const [torsoIdx, setTorsoIdx] = useState(0);
  const [legsIdx, setLegsIdx] = useState(0);

  const cycleHead = () => setHeadIdx((i) => (i + 1) % 3);
  const cycleTorso = () => setTorsoIdx((i) => (i + 1) % 3);
  const cycleLegs = () => setLegsIdx((i) => (i + 1) % 3);
  const randomizeAll = () => {
    setHeadIdx(Math.floor(Math.random() * 3));
    setTorsoIdx(Math.floor(Math.random() * 3));
    setLegsIdx(Math.floor(Math.random() * 3));
  };

  return (
    <div className="mx-auto w-full max-w-4xl rounded-xl border border-slate-700/80 bg-slate-900/95 p-6 shadow-2xl md:p-8">
      <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
        {/* Left: Interactive 3-Tier TwisTD Mix & Match Tube */}
        <div className="flex flex-col items-center md:col-span-5">
          <div className="flex w-full max-w-[260px] flex-col items-center rounded-xl border border-slate-700 bg-slate-950/90 p-5">
            {/* Top 3-Color Wheel Lid */}
            <svg viewBox="0 0 180 34" className="w-40" aria-hidden="true">
              <ellipse cx="90" cy="19" rx="76" ry="12" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
              <path d="M90 19 L34 11 A72 10 0 0 1 146 11 Z" fill="#FACC15" />
              <path d="M90 19 L146 11 A72 10 0 0 1 90 29 Z" fill="#EF4444" />
              <path d="M90 19 L90 29 A72 10 0 0 1 34 11 Z" fill="#22C55E" />
              <ellipse cx="90" cy="18" rx="72" ry="10" fill="none" stroke="#1E293B" strokeWidth="2" />
            </svg>

            {/* Tier 1: Yellow (Fromage) - Heads */}
            <button
              type="button"
              onClick={cycleHead}
              title="Cliquer pour tourner l'étage Tête"
              className="group relative mt-1 flex h-20 w-40 items-center justify-center rounded-t-md border-2 border-slate-800 bg-amber-400 text-slate-950 transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-white"
            >
              <svg viewBox="0 0 120 70" className="h-16 w-28" aria-hidden="true">
                {headIdx === 0 && (
                  <g>
                    {/* Orange beanie + mustache */}
                    <circle cx="60" cy="40" r="21" fill="#FDE68A" stroke="#0F172A" strokeWidth="2.5" />
                    <path d="M39 30 Q60 10 81 30 Z" fill="#EA580C" stroke="#0F172A" strokeWidth="2.5" />
                    <rect x="37" y="27" width="46" height="7" rx="3" fill="#F97316" stroke="#0F172A" strokeWidth="2" />
                    <circle cx="53" cy="39" r="2.5" fill="#0F172A" />
                    <circle cx="67" cy="39" r="2.5" fill="#0F172A" />
                    <path d="M47 47 Q54 42 60 46 Q66 42 73 47 Q66 52 60 49 Q54 52 47 47 Z" fill="#78350F" />
                  </g>
                )}
                {headIdx === 1 && (
                  <g>
                    {/* Spiky hair smiling */}
                    <circle cx="60" cy="41" r="20" fill="#FDBA74" stroke="#0F172A" strokeWidth="2.5" />
                    <path d="M40 31 L46 14 L55 24 L62 10 L69 24 L78 15 L80 31 Z" fill="#451A03" stroke="#0F172A" strokeWidth="2" />
                    <circle cx="53" cy="39" r="2.5" fill="#0F172A" />
                    <circle cx="67" cy="39" r="2.5" fill="#0F172A" />
                    <path d="M51 47 Q60 55 69 47 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
                  </g>
                )}
                {headIdx === 2 && (
                  <g>
                    {/* Cool shades + cap */}
                    <circle cx="60" cy="41" r="20" fill="#FED7AA" stroke="#0F172A" strokeWidth="2.5" />
                    <path d="M39 30 Q60 15 81 30 Z" fill="#0F172A" />
                    <rect x="60" y="25" width="27" height="5" rx="2" fill="#0F172A" />
                    <rect x="44" y="34" width="14" height="9" rx="2" fill="#0F172A" />
                    <rect x="62" y="34" width="14" height="9" rx="2" fill="#0F172A" />
                    <line x1="58" y1="38" x2="62" y2="38" stroke="#0F172A" strokeWidth="2" />
                    <path d="M52 50 Q60 54 68 50" fill="none" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
                  </g>
                )}
              </svg>
              <span className="absolute right-1.5 bottom-1 text-[10px] font-bold text-slate-900/80">
                ↻
              </span>
            </button>

            {/* Tier 2: Red (Paprika Épicé) - Torso */}
            <button
              type="button"
              onClick={cycleTorso}
              title="Cliquer pour tourner l'étage Corps"
              className="group relative flex h-20 w-40 items-center justify-center border-x-2 border-b-2 border-slate-800 bg-red-500 text-white transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-white"
            >
              <svg viewBox="0 0 120 70" className="h-16 w-28" aria-hidden="true">
                {torsoIdx === 0 && (
                  <g>
                    <rect x="38" y="8" width="44" height="54" rx="10" fill="#FB923C" stroke="#0F172A" strokeWidth="2.5" />
                    <path d="M38 18 L24 44 L33 48 L41 30" fill="#FB923C" stroke="#0F172A" strokeWidth="2.5" />
                    <path d="M82 18 L96 44 L87 48 L79 30" fill="#FB923C" stroke="#0F172A" strokeWidth="2.5" />
                    <text x="60" y="40" textAnchor="middle" fill="#0F172A" fontSize="11" fontWeight="800">
                      TWIST
                    </text>
                  </g>
                )}
                {torsoIdx === 1 && (
                  <g>
                    <rect x="38" y="8" width="44" height="54" rx="8" fill="#1E293B" stroke="#0F172A" strokeWidth="2.5" />
                    <rect x="55" y="8" width="10" height="54" fill="#FACC15" />
                    <path d="M38 18 L24 44 L33 48 L41 30" fill="#1E293B" stroke="#0F172A" strokeWidth="2.5" />
                    <path d="M82 18 L96 44 L87 48 L79 30" fill="#1E293B" stroke="#0F172A" strokeWidth="2.5" />
                  </g>
                )}
                {torsoIdx === 2 && (
                  <g>
                    <rect x="38" y="8" width="44" height="54" rx="10" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2.5" />
                    <circle cx="60" cy="34" r="10" fill="#EF4444" />
                    <path d="M38 18 L24 44 L33 48 L41 30" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2.5" />
                    <path d="M82 18 L96 44 L87 48 L79 30" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2.5" />
                  </g>
                )}
              </svg>
              <span className="absolute right-1.5 bottom-1 text-[10px] font-bold text-white/85">
                ↻
              </span>
            </button>

            {/* Tier 3: Green (Barbecue) - Legs */}
            <button
              type="button"
              onClick={cycleLegs}
              title="Cliquer pour tourner l'étage Jambes"
              className="group relative flex h-20 w-40 items-center justify-center rounded-b-md border-x-2 border-b-2 border-slate-800 bg-emerald-500 text-slate-950 transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-white"
            >
              <svg viewBox="0 0 120 70" className="h-16 w-28" aria-hidden="true">
                {legsIdx === 0 && (
                  <g>
                    <rect x="42" y="6" width="15" height="44" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
                    <rect x="63" y="6" width="15" height="44" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
                    <line x1="49" y1="8" x2="49" y2="48" stroke="#F8FAFC" strokeWidth="2" />
                    <line x1="70" y1="8" x2="70" y2="48" stroke="#F8FAFC" strokeWidth="2" />
                    <rect x="38" y="48" width="21" height="11" rx="4" fill="#F97316" stroke="#0F172A" strokeWidth="2" />
                    <rect x="61" y="48" width="21" height="11" rx="4" fill="#F97316" stroke="#0F172A" strokeWidth="2" />
                  </g>
                )}
                {legsIdx === 1 && (
                  <g>
                    <rect x="42" y="6" width="15" height="44" fill="#2563EB" stroke="#0F172A" strokeWidth="2" />
                    <rect x="63" y="6" width="15" height="44" fill="#2563EB" stroke="#0F172A" strokeWidth="2" />
                    <rect x="38" y="48" width="21" height="11" rx="4" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2" />
                    <rect x="61" y="48" width="21" height="11" rx="4" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2" />
                  </g>
                )}
                {legsIdx === 2 && (
                  <g>
                    <rect x="42" y="6" width="15" height="24" fill="#0F172A" stroke="#0F172A" strokeWidth="2" />
                    <rect x="63" y="6" width="15" height="24" fill="#0F172A" stroke="#0F172A" strokeWidth="2" />
                    <rect x="45" y="30" width="9" height="20" fill="#FDBA74" stroke="#0F172A" strokeWidth="2" />
                    <rect x="66" y="30" width="9" height="20" fill="#FDBA74" stroke="#0F172A" strokeWidth="2" />
                    <rect x="39" y="48" width="20" height="11" rx="4" fill="#EF4444" stroke="#0F172A" strokeWidth="2" />
                    <rect x="61" y="48" width="20" height="11" rx="4" fill="#EF4444" stroke="#0F172A" strokeWidth="2" />
                  </g>
                )}
              </svg>
              <span className="absolute right-1.5 bottom-1 text-[10px] font-bold text-slate-900/80">
                ↻
              </span>
            </button>

            <p className="mt-3 text-center text-xs font-medium text-slate-300">
              {HEAD_LABELS[headIdx]} · {TORSO_LABELS[torsoIdx]} · {LEGS_LABELS[legsIdx]}
            </p>
          </div>

          <button
            type="button"
            onClick={randomizeAll}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-100 ring-1 ring-slate-700 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Mélanger les 3 Étages
          </button>
        </div>

        {/* Right: Run Summary & Play Again */}
        <div className="flex flex-col justify-between md:col-span-7">
          <div>
            <p className="text-sm font-semibold text-amber-400">
              {result.completedTarget ? 'Tube TwisTD complété !' : 'Course terminée'}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-white md:text-3xl [text-wrap:balance]">
              Bravo {result.playerName} — Rang {result.rank}
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              {GAME_MODES[result.mode].label} · {result.durationSec}s · {result.distanceMeters}m parcourus
            </p>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-slate-800 py-4 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-slate-400">Score</dt>
              <dd className="mt-0.5 font-mono text-xl font-bold text-white tabular-nums">
                {result.score.toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Chips Prises</dt>
              <dd className="mt-0.5 font-mono text-xl font-bold text-amber-400 tabular-nums">
                {result.piecesCaught}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Tubes 3 Étages</dt>
              <dd className="mt-0.5 font-mono text-xl font-bold text-emerald-400 tabular-nums">
                {result.tubesCompleted}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Meilleure Série</dt>
              <dd className="mt-0.5 font-mono text-xl font-bold text-white tabular-nums">
                {result.maxStreak}x
              </dd>
            </div>
          </dl>

          {/* Flavor & Special Harvest Breakdown */}
          <div className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              <p className="text-xs font-medium text-amber-400">Fromage</p>
              <p className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
                {result.flavors.fromage}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              <p className="text-xs font-medium text-red-400">Paprika</p>
              <p className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
                {result.flavors.paprika}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              <p className="text-xs font-medium text-emerald-400">Barbecue</p>
              <p className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
                {result.flavors.barbecue}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              <p className="text-xs font-medium text-yellow-300">Bonus</p>
              <p className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
                {result.flavors.bonus}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              <p className="text-xs font-medium text-cyan-300">Magiques</p>
              <p className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
                {result.flavors.magic}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onPlayAgain}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Rejouer
            </button>

            <button
              type="button"
              onClick={onChangeMode}
              className="rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 ring-1 ring-slate-700 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              Changer de Mode
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
