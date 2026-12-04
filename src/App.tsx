import React, { useCallback, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PackagingQRCard } from './components/PackagingQRCard';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RunnerCanvas } from './components/RunnerCanvas';
import { TubeProgressHUD } from './components/TubeProgressHUD';
import { TubeRewardPanel } from './components/TubeRewardPanel';
import {
  GAME_MODES,
  GameMode,
  GameState,
  LeaderboardEntry,
  LiveHUDState,
  RunResult,
} from './types/game';
import { arcadeAudio } from './utils/audio';

const LEADERBOARD_STORAGE_KEY = 'twistd-runner-scores-v1';

function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>('classic');
  const [playerName, setPlayerName] = useState<string>('Joueur');
  const [runKey, setRunKey] = useState<number>(1);
  const [muted, setMuted] = useState<boolean>(false);
  const [lastResult, setLastResult] = useState<RunResult | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [lidImgFailed, setLidImgFailed] = useState(false);
  const [protoImgFailed, setProtoImgFailed] = useState(false);

  const [hud, setHud] = useState<LiveHUDState>({
    score: 0,
    piecesCaught: 0,
    targetPieces: GAME_MODES.classic.targetPieces,
    tubesCompleted: 0,
    tierFromage: false,
    tierPaprika: false,
    tierBarbecue: false,
    hearts: 3,
    maxHearts: 3,
    streak: 0,
    maxStreak: 0,
    distanceMeters: 0,
    magicFlyRemaining: 0,
    magicFlyDuration: 6,
  });

  const touchActionRef = useRef({
    left: false,
    right: false,
    slide: false,
    triggerJump: false,
    jumpHeld: false,
  });

  const startRun = useCallback(() => {
    setLastResult(null);
    setRunKey((k) => k + 1);
    setHud({
      score: 0,
      piecesCaught: 0,
      targetPieces: GAME_MODES[mode].targetPieces,
      tubesCompleted: 0,
      tierFromage: false,
      tierPaprika: false,
      tierBarbecue: false,
      hearts: 3,
      maxHearts: 3,
      streak: 0,
      maxStreak: 0,
      distanceMeters: 0,
      magicFlyRemaining: 0,
      magicFlyDuration: 6,
    });
    setGameState('PLAYING');
  }, [mode]);

  const handleTogglePause = useCallback(() => {
    setGameState((prev) => {
      if (prev === 'PLAYING') return 'PAUSED';
      if (prev === 'PAUSED') return 'PLAYING';
      return prev;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      arcadeAudio.setMuted(next);
      return next;
    });
  }, []);

  const handleFinishRun = useCallback((result: RunResult) => {
    setLastResult(result);

    if (result.piecesCaught > 0) {
      setLeaderboard((prev) => {
        const entry: LeaderboardEntry = {
          id: result.id,
          playerName: result.playerName,
          mode: result.mode,
          score: result.score,
          piecesCaught: result.piecesCaught,
          tubesCompleted: result.tubesCompleted,
          rank: result.rank,
          createdAt: result.createdAt,
        };
        const updated = [entry, ...prev]
          .sort((a, b) => b.score - a.score)
          .slice(0, 8);
        try {
          localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // Ignore storage quota errors
        }
        return updated;
      });
    }

    const wonRun =
      result.completedTarget || (result.mode === 'endless' && result.piecesCaught > 0);
    setGameState(wonRun ? 'VICTORY' : 'GAME_OVER');
  }, []);

  const handleClearLeaderboard = () => {
    setLeaderboard([]);
    try {
      localStorage.removeItem(LEADERBOARD_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const activeModeConfig = GAME_MODES[mode];

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100">
      {/* Three-zone Top Bar Contract */}
      <header className="border-b border-slate-800/80 bg-[#0B1120]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#stage"
            className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            TwisTD
          </a>

          <nav
            aria-label="Navigation principale"
            className="hidden items-center gap-6 text-sm font-medium text-slate-300 md:flex"
          >
            <a
              href="#stage"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Jouer
            </a>
            <a
              href="#flavors"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Les 3 Goûts
            </a>
            <a
              href="#brand"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Prototype Tube
            </a>
            <a
              href="#leaderboard"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Classement
            </a>
            <a
              href="#packaging-qr"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              QR Tube
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={startRun}
              className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0"
            >
              {gameState === 'PLAYING' || gameState === 'PAUSED'
                ? 'Recommencer'
                : 'Lancer la Course'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 md:py-8">
        {/* Primary Game Arena */}
        <section id="stage" aria-label="Zone de jeu TwisTD">
          {/* Unobtrusive Live HUD */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/85 px-4 py-3">
            <div className="flex items-center gap-5">
              <TubeProgressHUD
                tierFromage={hud.tierFromage}
                tierPaprika={hud.tierPaprika}
                tierBarbecue={hud.tierBarbecue}
                tubesCompleted={hud.tubesCompleted}
              />
              <div>
                <p className="text-xs text-slate-400">Chips</p>
                <p className="font-mono text-base font-bold text-white tabular-nums">
                  {activeModeConfig.targetPieces
                    ? `${hud.piecesCaught} / ${activeModeConfig.targetPieces}`
                    : `${hud.piecesCaught}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-6 text-sm">
              <div>
                <p className="text-xs text-slate-400">Score</p>
                <p className="font-mono text-base font-bold text-white tabular-nums">
                  {hud.score.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Série</p>
                <p className="font-mono text-base font-bold text-amber-400 tabular-nums">
                  {hud.streak}x
                </p>
              </div>
              <div className="hidden sm:block">
                <p className="text-xs text-slate-400">Distance</p>
                <p className="font-mono text-base font-semibold text-slate-200 tabular-nums">
                  {hud.distanceMeters}m
                </p>
              </div>
              {hud.magicFlyRemaining > 0 && (
                <div aria-live="polite">
                  <p className="text-xs font-medium text-cyan-300">Vol Magique</p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-white tabular-nums">
                      {hud.magicFlyRemaining.toFixed(1)}s
                    </span>
                    <svg
                      viewBox="0 0 100 6"
                      className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-800"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id="magic-hud-grad" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#22D3EE" />
                          <stop offset="100%" stopColor="#C084FC" />
                        </linearGradient>
                      </defs>
                      <rect
                        x="0"
                        y="0"
                        height="6"
                        rx="3"
                        width={Math.max(
                          0,
                          Math.min(
                            100,
                            (hud.magicFlyRemaining / Math.max(1, hud.magicFlyDuration)) * 100
                          )
                        )}
                        fill="url(#magic-hud-grad)"
                      />
                    </svg>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div
                className="flex items-center gap-1.5"
                aria-label={`Vies restantes : ${hud.hearts} sur ${hud.maxHearts}`}
              >
                {Array.from({ length: hud.maxHearts }, (_, i) => (
                  <Heart
                    key={i}
                    className={`h-4 w-4 ${
                      i < hud.hearts
                        ? 'fill-rose-500 text-rose-500'
                        : 'text-slate-700'
                    }`}
                    aria-hidden="true"
                  />
                ))}
                <span className="ml-1 font-mono text-xs font-semibold text-slate-300 tabular-nums">
                  {hud.hearts}/{hud.maxHearts}
                </span>
              </div>

              {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
                <button
                  type="button"
                  onClick={handleTogglePause}
                  aria-label={gameState === 'PAUSED' ? 'Reprendre la partie' : 'Mettre en pause'}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-slate-200 ring-1 ring-slate-700 transition-colors hover:bg-slate-700"
                >
                  {gameState === 'PAUSED' ? (
                    <Play className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Pause className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? 'Activer le son' : 'Couper le son'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-slate-200 ring-1 ring-slate-700 transition-colors hover:bg-slate-700"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Dominant Focal Anchor: Game Canvas OR Interactive Tube Reward */}
          {gameState === 'VICTORY' && lastResult ? (
            <TubeRewardPanel
              result={lastResult}
              onPlayAgain={startRun}
              onChangeMode={() => setGameState('TITLE_MENU')}
            />
          ) : (
            <div className="relative aspect-[960/500] w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950 shadow-2xl">
              <RunnerCanvas
                gameState={gameState}
                mode={mode}
                playerName={playerName}
                runKey={runKey}
                onHudUpdate={setHud}
                onFinishRun={handleFinishRun}
                onTogglePause={handleTogglePause}
                touchActionRef={touchActionRef}
              />

              {/* Title Menu Overlay */}
              {gameState === 'TITLE_MENU' && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-[2px]">
                  <div className="w-full max-w-2xl rounded-xl border border-slate-700/80 bg-slate-900/95 p-5 shadow-2xl sm:p-7">
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                      {!lidImgFailed && (
                        <div className="hidden h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-slate-700 bg-slate-950 sm:block">
                          <img
                            src="/assets/aistudio/Projet_marketing___1__5ababe1e.png"
                            alt="Logo roue TwisTD 3 saveurs"
                            referrerPolicy="no-referrer"
                            onError={() => setLidImgFailed(true)}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}
                      <div>
                        <p className="text-xs font-medium text-amber-400">
                          Fromage · Paprika Épicé · Barbecue
                        </p>
                        <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
                          Cours et Attrape les Chips TwisTD
                        </h1>
                        <p className="mt-1.5 text-sm text-slate-300">
                          Saute par-dessus les obstacles et récolte les 3 goûts pour assembler ton tube Mix &amp; Match.
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <label
                          htmlFor="runner-name-input"
                          className="block text-xs font-medium text-slate-300"
                        >
                          Nom du Joueur
                        </label>
                        <input
                          id="runner-name-input"
                          type="text"
                          value={playerName}
                          onChange={(e) => setPlayerName(e.target.value)}
                          maxLength={20}
                          placeholder="Joueur"
                          className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-7">
                        <span className="block text-xs font-medium text-slate-300">
                          Mode de Course
                        </span>
                        <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-950 p-1 ring-1 ring-slate-800">
                          {(Object.keys(GAME_MODES) as GameMode[]).map((mKey) => {
                            const active = mode === mKey;
                            return (
                              <button
                                key={mKey}
                                type="button"
                                onClick={() => setMode(mKey)}
                                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                  active
                                    ? 'bg-slate-800 text-white'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {mKey === 'sprint'
                                  ? '12 Pièces'
                                  : mKey === 'classic'
                                  ? '18 Pièces'
                                  : 'Infini'}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-slate-400">
                      {activeModeConfig.description}
                    </p>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={startRun}
                          className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-6 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0"
                        >
                          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                          Démarrer la Course
                        </button>
                        <PWAInstallButton />
                      </div>

                      <span className="text-xs text-slate-400">
                        Espace / Flèche Haut : Sauter · Bas : Glisser · Gauche / Droite : Bouger
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Pause Overlay */}
              {gameState === 'PAUSED' && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-[2px]">
                  <div className="w-full max-w-sm rounded-xl border border-slate-700 bg-slate-900 p-6 text-center shadow-2xl">
                    <h2 className="font-display text-2xl font-bold text-white">
                      Pause
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-300">
                      {hud.piecesCaught} chips attrapées · {hud.score.toLocaleString()} pts
                    </p>
                    <div className="mt-5 flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={handleTogglePause}
                        className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0"
                      >
                        <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                        Reprendre
                      </button>
                      <button
                        type="button"
                        onClick={startRun}
                        className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 ring-1 ring-slate-700 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        Recommencer
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Game Over Overlay */}
              {gameState === 'GAME_OVER' && lastResult && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-[2px]">
                  <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6 text-center shadow-2xl">
                    <p className="text-xs font-medium text-rose-400">
                      Plus de vies
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-bold text-white">
                      Presque ! Retente ta chance
                    </h2>
                    <p className="mt-2 text-sm text-slate-300">
                      Tu as attrapé{' '}
                      <span className="font-mono font-bold text-amber-400 tabular-nums">
                        {lastResult.piecesCaught}
                        {activeModeConfig.targetPieces
                          ? ` / ${activeModeConfig.targetPieces}`
                          : ''}
                      </span>{' '}
                      chips pour un score de{' '}
                      <span className="font-mono font-bold text-white tabular-nums">
                        {lastResult.score.toLocaleString()}
                      </span>{' '}
                      points.
                    </p>

                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={startRun}
                        className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        Rejouer
                      </button>
                      <button
                        type="button"
                        onClick={() => setGameState('TITLE_MENU')}
                        className="rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 ring-1 ring-slate-700 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
                      >
                        Changer de Mode
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mobile Touch Controls */}
          {gameState === 'PLAYING' && (
            <div className="mt-3 flex items-center justify-between gap-3 md:hidden">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Aller à gauche"
                  onPointerDown={() => {
                    touchActionRef.current.left = true;
                  }}
                  onPointerUp={() => {
                    touchActionRef.current.left = false;
                  }}
                  onPointerLeave={() => {
                    touchActionRef.current.left = false;
                  }}
                  className="flex h-12 w-12 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-100 active:bg-slate-800"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="Aller à droite"
                  onPointerDown={() => {
                    touchActionRef.current.right = true;
                  }}
                  onPointerUp={() => {
                    touchActionRef.current.right = false;
                  }}
                  onPointerLeave={() => {
                    touchActionRef.current.right = false;
                  }}
                  className="flex h-12 w-12 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-100 active:bg-slate-800"
                >
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onPointerDown={() => {
                    touchActionRef.current.slide = true;
                  }}
                  onPointerUp={() => {
                    touchActionRef.current.slide = false;
                  }}
                  onPointerLeave={() => {
                    touchActionRef.current.slide = false;
                  }}
                  className="inline-flex h-12 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-4 text-sm font-semibold text-slate-100 active:bg-slate-800"
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  Glisser
                </button>
                <button
                  type="button"
                  onPointerDown={() => {
                    touchActionRef.current.triggerJump = true;
                    touchActionRef.current.jumpHeld = true;
                  }}
                  onPointerUp={() => {
                    touchActionRef.current.jumpHeld = false;
                  }}
                  onPointerLeave={() => {
                    touchActionRef.current.jumpHeld = false;
                  }}
                  className="inline-flex h-12 items-center gap-1.5 rounded-lg bg-amber-400 px-5 text-sm font-bold text-slate-950 active:bg-amber-300"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  {hud.magicFlyRemaining > 0 ? 'Voler' : 'Sauter'}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Section 1: The 3 Flavors / Tiers */}
        <section id="flavors" className="mt-12 border-t border-slate-800/80 pt-10">
          <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
            3 Étages, 3 Saveurs à Attraper
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Attrape une chips de chaque couleur pendant ta course pour compléter un Tube 3 Étages et gagner +400 points bonus.
          </p>
          <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div>
              <h3 className="text-base font-semibold text-amber-400">
                01. Fromage · Étage Tête
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Chips ondulées dorées correspondant à l&apos;étage supérieur jaune du tube TwisTD.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-red-400">
                02. Paprika Épicé · Étage Corps
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Chips triangulaires relevées associées à l&apos;étage central rouge et à ses personnages.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-emerald-400">
                03. Barbecue · Étage Jambes
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Chips croustillantes fumées complétant l&apos;étage inférieur vert du tube rotatif.
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 border-t border-slate-800/70 pt-6 md:grid-cols-2">
            <div>
              <h3 className="text-base font-semibold text-yellow-300">
                Chips Bonus (+350 pts)
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                Chips dorées spéciales qui ajoutent un gros bonus de points (amplifié par ta série) avec affichage direct à l&apos;écran.
              </p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-cyan-300">
                Chips Magiques (Vol Aérien 6s)
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                Chips lumineuses qui déclenchent 6 secondes de vol magique dans les airs, entourées de particules scintillantes et d&apos;un bouclier contre les obstacles.
              </p>
            </div>
          </div>
        </section>

        {/* Section 2: Brand Prototype Showcase */}
        <section id="brand" className="mt-12 border-t border-slate-800/80 pt-10">
          <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
            Le Concept TwisTD
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Un tube snack rotatif à 360° où chaque étage renferme une saveur distincte et permet de mélanger les personnages Mix &amp; Match.
          </p>

          <div className="mt-6 grid grid-cols-1 items-stretch gap-6 md:grid-cols-12">
            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900 md:col-span-7">
              {!protoImgFailed ? (
                <img
                  src="/assets/aistudio/Projet_marketing__c79d064e.png"
                  alt="Prototype du tube snack TwisTD à 3 étages rotatifs"
                  referrerPolicy="no-referrer"
                  onError={() => setProtoImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-64 items-center justify-center p-6 text-sm text-slate-400">
                  Prototype Tube Snack 3 Étages — Fromage, Paprika Épicé, Barbecue
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900 md:col-span-5">
              {!lidImgFailed ? (
                <img
                  src="/assets/aistudio/Projet_marketing___1__5ababe1e.png"
                  alt="Visuel du couvercle TwisTD Paprika Épicé, Fromage et Barbecue"
                  referrerPolicy="no-referrer"
                  onError={() => setLidImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-64 items-center justify-center p-6 text-sm text-slate-400">
                  Couvercle TwisTD 3 Saveurs
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section 3: Leaderboard */}
        <section id="leaderboard" className="mt-12 border-t border-slate-800/80 pt-10 pb-8">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              Meilleurs Scores
            </h2>
            {leaderboard.length > 0 && (
              <button
                type="button"
                onClick={handleClearLeaderboard}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200 whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Effacer
              </button>
            )}
          </div>

          {leaderboard.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">
              Aucun score enregistré pour le moment. Lance une partie ci-dessus pour apparaître dans le classement.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs font-medium text-slate-400">
                    <th className="py-3 pr-4">#</th>
                    <th className="py-3 pr-4">Joueur</th>
                    <th className="py-3 pr-4">Mode</th>
                    <th className="py-3 pr-4 text-right">Chips</th>
                    <th className="py-3 pr-4 text-right">Tubes</th>
                    <th className="py-3 pr-4 text-right">Score</th>
                    <th className="py-3 text-right">Rang</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {leaderboard.map((entry, idx) => (
                    <tr key={entry.id} className="text-slate-200">
                      <td className="py-3 pr-4 font-mono text-xs text-slate-400 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-3 pr-4 font-medium text-white">
                        {entry.playerName}
                      </td>
                      <td className="py-3 pr-4 text-slate-300">
                        {GAME_MODES[entry.mode].label}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-amber-400 tabular-nums">
                        {entry.piecesCaught}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono text-emerald-400 tabular-nums">
                        {entry.tubesCompleted}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono font-semibold text-white tabular-nums">
                        {entry.score.toLocaleString()}
                      </td>
                      <td className="py-3 text-right font-mono font-bold text-amber-400 tabular-nums">
                        {entry.rank}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Section 4: Printable Packaging QR & Mobile Install */}
        <section id="packaging-qr" className="mt-12 border-t border-slate-800/80 pt-10 pb-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-slate-400">
              Application installable sur iPhone, Android et ordinateur (mode hors ligne inclus)
            </p>
            <PWAInstallButton />
          </div>
          <PackagingQRCard />
        </section>
      </main>
      <OfflineIndicator />
    </div>
  );
}
