import React, { useEffect, useRef } from 'react';
import {
  FlavorCounts,
  GAME_MODES,
  GameMode,
  GameState,
  LiveHUDState,
  PieceKind,
  RunResult,
} from '../types/game';
import { arcadeAudio } from '../utils/audio';

interface RunnerCanvasProps {
  gameState: GameState;
  mode: GameMode;
  playerName: string;
  runKey: number;
  onHudUpdate: (hud: LiveHUDState) => void;
  onFinishRun: (result: RunResult) => void;
  onTogglePause: () => void;
  touchActionRef: React.MutableRefObject<{
    left: boolean;
    right: boolean;
    slide: boolean;
    triggerJump: boolean;
    jumpHeld?: boolean;
  }>;
}

interface ChipPieceEntity {
  id: number;
  x: number;
  y: number;
  baseY: number;
  size: number;
  kind: PieceKind;
  phase: number;
  tilt: number;
  collected: boolean;
}

interface ObstacleEntity {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'barrier' | 'drone' | 'spikes';
  hit: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingLabel {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  large?: boolean;
}

const LOGICAL_WIDTH = 960;
const LOGICAL_HEIGHT = 500;
const GROUND_Y = 416;
const MAGIC_FLY_DURATION = 6.0;

function computeRank(
  score: number,
  pieces: number,
  maxStreak: number,
  completed: boolean
): RunResult['rank'] {
  if (completed && maxStreak >= 8 && score >= 2600) return 'S';
  if (completed && (maxStreak >= 5 || score >= 1700)) return 'A';
  if (completed || pieces >= 10) return 'B';
  return 'C';
}

export const RunnerCanvas: React.FC<RunnerCanvasProps> = ({
  gameState,
  mode,
  playerName,
  runKey,
  onHudUpdate,
  onFinishRun,
  onTogglePause,
  touchActionRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;

  const callbacksRef = useRef({ onHudUpdate, onFinishRun, onTogglePause });
  callbacksRef.current = { onHudUpdate, onFinishRun, onTogglePause };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const config = GAME_MODES[mode];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const player = {
      x: 170,
      y: GROUND_Y - 58,
      w: 38,
      h: 58,
      standH: 58,
      slideH: 30,
      vx: 0,
      vy: 0,
      jumpsUsed: 0,
      maxJumps: 2,
      onGround: true,
      sliding: false,
      invulnTimer: 0,
      runCycle: 0,
      squashX: 1,
      squashY: 1,
      magnetFlash: 0,
    };

    const keys = {
      left: false,
      right: false,
      up: false,
      down: false,
    };

    let score = 0;
    let piecesCaught = 0;
    let tubesCompleted = 0;
    let tierFromage = false;
    let tierPaprika = false;
    let tierBarbecue = false;
    const flavors: FlavorCounts = {
      fromage: 0,
      paprika: 0,
      barbecue: 0,
      bonus: 0,
      magic: 0,
    };
    let hearts = 3;
    const maxHearts = 3;
    let streak = 0;
    let maxStreak = 0;
    let distancePx = 0;
    let elapsedSec = 0;
    let currentSpeed = config.baseSpeed;
    let spawnCooldown = 0.65;
    let nextEntityId = 1;
    let finishPending = false;
    let finishDelayTimer = 0;
    let screenShake = 0;
    let bgScroll1 = 0;
    let bgScroll2 = 0;
    let groundScroll = 0;
    let flavorRotation = 0;
    let magicFlyTimer = 0;
    let magicTrailCooldown = 0;
    let globalPhase = 0;

    const pieces: ChipPieceEntity[] = [];
    const obstacles: ObstacleEntity[] = [];
    const particles: Particle[] = [];
    const labels: FloatingLabel[] = [];

    const FLAVOR_CYCLE: ('fromage' | 'paprika' | 'barbecue')[] = [
      'fromage',
      'paprika',
      'barbecue',
    ];

    const nextFlavor = (): 'fromage' | 'paprika' | 'barbecue' => {
      const f = FLAVOR_CYCLE[flavorRotation % 3];
      flavorRotation += 1;
      return f;
    };

    const pushHud = () => {
      callbacksRef.current.onHudUpdate({
        score,
        piecesCaught,
        targetPieces: config.targetPieces,
        tubesCompleted,
        tierFromage,
        tierPaprika,
        tierBarbecue,
        hearts,
        maxHearts,
        streak,
        maxStreak,
        distanceMeters: Math.floor(distancePx / 32),
        magicFlyRemaining: Number(magicFlyTimer.toFixed(1)),
        magicFlyDuration: MAGIC_FLY_DURATION,
      });
    };

    pushHud();

    const spawnBurst = (x: number, y: number, color: string, count = 12) => {
      const n = reducedMotion ? Math.min(4, count) : count;
      for (let i = 0; i < n; i++) {
        const angle = (Math.PI * 2 * i) / n + Math.random() * 0.4;
        const spd = 90 + Math.random() * 190;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 40,
          life: 0.42 + Math.random() * 0.22,
          maxLife: 0.64,
          size: 3 + Math.random() * 4,
          color,
        });
      }
    };

    const triggerJump = () => {
      if (gameStateRef.current !== 'PLAYING' || finishPending) return;
      if (magicFlyTimer > 0) {
        player.vy = -340;
        arcadeAudio.doubleJump();
        spawnBurst(player.x + player.w / 2, player.y + player.h, '#38BDF8', 7);
        return;
      }
      if (player.onGround) {
        player.vy = -690;
        player.onGround = false;
        player.sliding = false;
        player.h = player.standH;
        player.jumpsUsed = 1;
        player.squashX = 0.84;
        player.squashY = 1.18;
        arcadeAudio.jump();
        spawnBurst(player.x + player.w / 2, GROUND_Y - 4, '#FACC15', 6);
      } else if (player.jumpsUsed < player.maxJumps) {
        player.vy = -615;
        player.jumpsUsed = 2;
        player.sliding = false;
        player.h = player.standH;
        player.squashX = 0.86;
        player.squashY = 1.16;
        arcadeAudio.doubleJump();
        spawnBurst(player.x + player.w / 2, player.y + player.h, '#FB923C', 9);
      }
    };

    const releaseJump = () => {
      if (magicFlyTimer <= 0 && player.vy < -230) {
        player.vy *= 0.62;
      }
    };

    const spawnPattern = () => {
      const startX = LOGICAL_WIDTH + 60;
      const roll = Math.random();
      const maybeSpawnHeart = hearts < maxHearts && Math.random() < 0.16;

      // While flying, spawn a rich high-altitude sky ribbon of flavor + bonus chips
      if (magicFlyTimer > 0.6 && Math.random() < 0.55) {
        const skyY = 110 + Math.random() * 115;
        for (let i = 0; i < 4; i++) {
          const isBonus = i === 2;
          pieces.push({
            id: nextEntityId++,
            x: startX + i * 74,
            y: skyY + Math.sin(i * 1.1) * 32,
            baseY: skyY + Math.sin(i * 1.1) * 32,
            size: isBonus ? 34 : 28,
            kind: isBonus ? 'bonus' : nextFlavor(),
            phase: i * 0.7,
            tilt: (i - 1.5) * 0.18,
            collected: false,
          });
        }
        spawnCooldown = 1.05;
        return;
      }

      if (roll < 0.24) {
        // Jump arc with flavor + bonus/magic chip over barrier
        obstacles.push({
          id: nextEntityId++,
          x: startX + 86,
          y: GROUND_Y - 46,
          w: 32,
          h: 46,
          kind: 'barrier',
          hit: false,
        });
        const arcOffsets = [
          { dx: 0, dy: 72 },
          { dx: 96, dy: 148 },
          { dx: 192, dy: 72 },
        ];
        const specialRoll = Math.random();
        arcOffsets.forEach((pt, idx) => {
          let kind: PieceKind = nextFlavor();
          if (idx === 1) {
            if (specialRoll < 0.26) kind = 'magic';
            else if (specialRoll < 0.65) kind = 'bonus';
          }
          pieces.push({
            id: nextEntityId++,
            x: startX + pt.dx,
            y: GROUND_Y - pt.dy,
            baseY: GROUND_Y - pt.dy,
            size: kind === 'bonus' || kind === 'magic' ? 34 : 30,
            kind,
            phase: idx * 0.8,
            tilt: (idx - 1) * 0.25,
            collected: false,
          });
        });
        spawnCooldown = 1.35;
      } else if (roll < 0.46) {
        // Slide tunnel under hover drone
        obstacles.push({
          id: nextEntityId++,
          x: startX + 70,
          y: GROUND_Y - 82,
          w: 48,
          h: 30,
          kind: 'drone',
          hit: false,
        });
        for (let i = 0; i < 3; i++) {
          const isBonus = i === 1 && Math.random() < 0.45;
          pieces.push({
            id: nextEntityId++,
            x: startX + i * 70,
            y: GROUND_Y - 28,
            baseY: GROUND_Y - 28,
            size: isBonus ? 33 : 28,
            kind: isBonus ? 'bonus' : nextFlavor(),
            phase: i * 0.6,
            tilt: (i - 1) * 0.2,
            collected: false,
          });
        }
        spawnCooldown = 1.25;
      } else if (roll < 0.68) {
        // Double-jump sky chain leading to Bonus or Magic chip
        obstacles.push({
          id: nextEntityId++,
          x: startX + 120,
          y: GROUND_Y - 26,
          w: 54,
          h: 26,
          kind: 'spikes',
          hit: false,
        });
        const heights = [95, 165, 224];
        const skySpecial: PieceKind = Math.random() < 0.48 ? 'magic' : 'bonus';
        heights.forEach((h, idx) => {
          const kind = idx === 2 ? skySpecial : nextFlavor();
          pieces.push({
            id: nextEntityId++,
            x: startX + idx * 82,
            y: GROUND_Y - h,
            baseY: GROUND_Y - h,
            size: idx === 2 ? 34 : 28,
            kind,
            phase: idx * 0.9,
            tilt: idx * 0.2,
            collected: false,
          });
        });
        spawnCooldown = 1.4;
      } else if (roll < 0.86) {
        // Sprint burst with optional heart or bonus chip
        for (let i = 0; i < 3; i++) {
          const isHeartSlot = maybeSpawnHeart && i === 1;
          const isBonusSlot = !isHeartSlot && i === 2 && Math.random() < 0.4;
          const kind: PieceKind = isHeartSlot ? 'heart' : isBonusSlot ? 'bonus' : nextFlavor();
          pieces.push({
            id: nextEntityId++,
            x: startX + i * 76,
            y: GROUND_Y - (i % 2 === 0 ? 44 : 108),
            baseY: GROUND_Y - (i % 2 === 0 ? 44 : 108),
            size: isBonusSlot ? 33 : 28,
            kind,
            phase: i * 0.7,
            tilt: i * 0.3,
            collected: false,
          });
        }
        spawnCooldown = 1.1;
      } else {
        // Double obstacle rhythm with luminous Magic or Bonus chip
        obstacles.push({
          id: nextEntityId++,
          x: startX,
          y: GROUND_Y - 44,
          w: 30,
          h: 44,
          kind: 'barrier',
          hit: false,
        });
        const midKind: PieceKind = maybeSpawnHeart
          ? 'heart'
          : Math.random() < 0.45
          ? 'magic'
          : 'bonus';
        pieces.push({
          id: nextEntityId++,
          x: startX + 108,
          y: GROUND_Y - 126,
          baseY: GROUND_Y - 126,
          size: 34,
          kind: midKind,
          phase: 0.4,
          tilt: 0.2,
          collected: false,
        });
        obstacles.push({
          id: nextEntityId++,
          x: startX + 225,
          y: GROUND_Y - 82,
          w: 48,
          h: 30,
          kind: 'drone',
          hit: false,
        });
        pieces.push({
          id: nextEntityId++,
          x: startX + 235,
          y: GROUND_Y - 28,
          baseY: GROUND_Y - 28,
          size: 28,
          kind: nextFlavor(),
          phase: 1.2,
          tilt: -0.2,
          collected: false,
        });
        spawnCooldown = 1.6;
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (gameStateRef.current === 'PLAYING' || gameStateRef.current === 'PAUSED') {
          e.preventDefault();
          callbacksRef.current.onTogglePause();
        }
        return;
      }

      if (gameStateRef.current !== 'PLAYING') return;

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (!keys.up) {
          keys.up = true;
          triggerJump();
        }
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        keys.down = true;
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        keys.left = true;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        keys.right = true;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        keys.up = false;
        releaseJump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        keys.down = false;
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keys.left = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keys.right = false;
      }
    };

    const handleCanvasPointerDown = (e: PointerEvent) => {
      if (gameStateRef.current !== 'PLAYING') return;
      const rect = canvas.getBoundingClientRect();
      const relY = (e.clientY - rect.top) / rect.height;
      if (relY > 0.78 && player.onGround) {
        keys.down = true;
        window.setTimeout(() => {
          keys.down = false;
        }, 420);
      } else {
        triggerJump();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    canvas.addEventListener('pointerdown', handleCanvasPointerDown);

    const finalizeRun = (completedTarget: boolean) => {
      const finalResult: RunResult = {
        id: `run-${Date.now()}`,
        playerName: playerName.trim() || 'Joueur',
        mode,
        score,
        piecesCaught,
        tubesCompleted,
        flavors: { ...flavors },
        maxStreak,
        distanceMeters: Math.floor(distancePx / 32),
        durationSec: Math.max(1, Math.round(elapsedSec)),
        completedTarget,
        rank: computeRank(score, piecesCaught, maxStreak, completedTarget),
        createdAt: new Date().toISOString(),
      };
      callbacksRef.current.onFinishRun(finalResult);
    };

    const update = (dt: number) => {
      if (gameStateRef.current !== 'PLAYING') return;

      if (touchActionRef.current.triggerJump) {
        touchActionRef.current.triggerJump = false;
        triggerJump();
      }

      if (finishPending) {
        finishDelayTimer -= dt;
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 420 * dt;
          p.life -= dt;
          if (p.life <= 0) particles.splice(i, 1);
        }
        if (finishDelayTimer <= 0) {
          finalizeRun(true);
        }
        return;
      }

      globalPhase += dt * 6;
      elapsedSec += dt;
      const progressRatio = config.targetPieces
        ? Math.min(1, piecesCaught / config.targetPieces)
        : Math.min(1, elapsedSec / 75);
      const magicBoost = magicFlyTimer > 0 ? 1.14 : 1;
      currentSpeed =
        (config.baseSpeed + (config.maxSpeed - config.baseSpeed) * progressRatio) * magicBoost;

      distancePx += currentSpeed * dt;
      bgScroll1 = (bgScroll1 + currentSpeed * 0.16 * dt) % LOGICAL_WIDTH;
      bgScroll2 = (bgScroll2 + currentSpeed * 0.38 * dt) % LOGICAL_WIDTH;
      groundScroll = (groundScroll + currentSpeed * dt) % 64;

      if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 28);
      if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
      if (player.magnetFlash > 0) player.magnetFlash = Math.max(0, player.magnetFlash - dt * 3);

      const moveLeft = keys.left || touchActionRef.current.left;
      const moveRight = keys.right || touchActionRef.current.right;
      const moveSlide = keys.down || touchActionRef.current.slide;
      const moveUp = keys.up || Boolean(touchActionRef.current.jumpHeld);

      if (moveLeft && !moveRight) {
        player.vx = -340;
      } else if (moveRight && !moveLeft) {
        player.vx = 340;
      } else {
        player.vx = 0;
      }

      player.x = Math.max(64, Math.min(LOGICAL_WIDTH - 220, player.x + player.vx * dt));

      if (magicFlyTimer > 0) {
        magicFlyTimer = Math.max(0, magicFlyTimer - dt);

        // Ensure standing height while flying
        if (player.sliding) {
          player.sliding = false;
          const bottom = player.y + player.h;
          player.h = player.standH;
          player.y = bottom - player.h;
        }

        // Smooth aerial hover & steering
        let targetVy = Math.sin(globalPhase * 0.8) * 35;
        if (moveUp) {
          targetVy = -340;
        } else if (moveSlide) {
          targetVy = 340;
        }
        player.vy += (targetVy - player.vy) * Math.min(1, dt * 10);
        player.y += player.vy * dt;

        // Keep comfortably airborne between ceiling and ground
        if (player.y < 42) {
          player.y = 42;
          player.vy = 0;
        }
        if (player.y + player.h >= GROUND_Y) {
          player.y = GROUND_Y - player.h;
          player.vy = 0;
        }
        player.onGround = false;

        // Emit continuous shimmering magic particles
        magicTrailCooldown -= dt;
        if (magicTrailCooldown <= 0) {
          magicTrailCooldown = reducedMotion ? 0.12 : 0.032;
          const magicPalette = ['#C084FC', '#38BDF8', '#F472B6', '#FDE047'];
          particles.push({
            x: player.x - 4 + Math.random() * 10,
            y: player.y + 16 + Math.random() * 28,
            vx: -110 - Math.random() * 80,
            vy: (Math.random() - 0.5) * 70,
            life: 0.45 + Math.random() * 0.25,
            maxLife: 0.7,
            size: 3 + Math.random() * 4,
            color: magicPalette[Math.floor(Math.random() * magicPalette.length)],
          });
        }
      } else {
        if (moveSlide) {
          if (!player.onGround) {
            player.vy = Math.max(player.vy, 700);
          } else if (!player.sliding) {
            player.sliding = true;
            const bottom = player.y + player.h;
            player.h = player.slideH;
            player.y = bottom - player.h;
          }
        } else if (player.sliding) {
          player.sliding = false;
          const bottom = player.y + player.h;
          player.h = player.standH;
          player.y = bottom - player.h;
        }

        player.vy += 1960 * dt;
        player.y += player.vy * dt;

        if (player.y + player.h >= GROUND_Y) {
          if (!player.onGround) {
            player.squashX = 1.18;
            player.squashY = 0.84;
          }
          player.y = GROUND_Y - player.h;
          player.vy = 0;
          player.onGround = true;
          player.jumpsUsed = 0;
        } else {
          player.onGround = false;
        }
      }

      player.squashX += (1 - player.squashX) * Math.min(1, dt * 14);
      player.squashY += (1 - player.squashY) * Math.min(1, dt * 14);
      player.runCycle += dt * (currentSpeed / 40);

      spawnCooldown -= dt;
      if (spawnCooldown <= 0) {
        spawnPattern();
      }

      let hudDirty = false;
      const playerCx = player.x + player.w / 2;
      const playerCy = player.y + player.h / 2;

      for (let i = pieces.length - 1; i >= 0; i--) {
        const piece = pieces[i];
        piece.x -= currentSpeed * dt;
        piece.phase += dt * 4.5;
        piece.y = piece.baseY + Math.sin(piece.phase) * 5;

        const pieceCx = piece.x + piece.size / 2;
        const pieceCy = piece.y + piece.size / 2;
        const dist = Math.hypot(playerCx - pieceCx, playerCy - pieceCy);

        if (!piece.collected && dist < (magicFlyTimer > 0 ? 52 : 44)) {
          piece.collected = true;
          hudDirty = true;
          player.magnetFlash = 1;

          if (piece.kind === 'heart') {
            hearts = Math.min(maxHearts, hearts + 1);
            score += 75;
            arcadeAudio.catchHeart();
            spawnBurst(pieceCx, pieceCy, '#FB7185', 12);
            labels.push({
              x: pieceCx,
              y: pieceCy - 10,
              text: '+1 VIE',
              color: '#FDA4AF',
              life: 0.8,
              maxLife: 0.8,
            });
          } else {
            streak += piece.kind === 'bonus' || piece.kind === 'magic' ? 2 : 1;
            maxStreak = Math.max(maxStreak, streak);
            piecesCaught += 1;

            const multiplier = 1 + Math.floor(streak / 4) * 0.25;
            const basePts =
              piece.kind === 'bonus' ? 350 : piece.kind === 'magic' ? 200 : 100;
            const gained = Math.round(basePts * multiplier);
            score += gained;

            if (piece.kind === 'fromage') {
              flavors.fromage += 1;
              tierFromage = true;
              arcadeAudio.catchPiece(streak);
              spawnBurst(pieceCx, pieceCy, '#FACC15', 11);
              labels.push({
                x: pieceCx,
                y: pieceCy - 10,
                text: `FROMAGE +${gained}`,
                color: '#FDE047',
                life: 0.75,
                maxLife: 0.75,
              });
            } else if (piece.kind === 'paprika') {
              flavors.paprika += 1;
              tierPaprika = true;
              arcadeAudio.catchPiece(streak);
              spawnBurst(pieceCx, pieceCy, '#EF4444', 11);
              labels.push({
                x: pieceCx,
                y: pieceCy - 10,
                text: `PAPRIKA +${gained}`,
                color: '#FCA5A5',
                life: 0.75,
                maxLife: 0.75,
              });
            } else if (piece.kind === 'barbecue') {
              flavors.barbecue += 1;
              tierBarbecue = true;
              arcadeAudio.catchPiece(streak);
              spawnBurst(pieceCx, pieceCy, '#22C55E', 11);
              labels.push({
                x: pieceCx,
                y: pieceCy - 10,
                text: `BBQ +${gained}`,
                color: '#86EFAC',
                life: 0.75,
                maxLife: 0.75,
              });
            } else if (piece.kind === 'bonus') {
              flavors.bonus += 1;
              arcadeAudio.catchGold();
              spawnBurst(pieceCx, pieceCy, '#FACC15', 16);
              spawnBurst(pieceCx, pieceCy, '#FB923C', 10);
              labels.push({
                x: pieceCx,
                y: pieceCy - 14,
                text: `+${gained} PTS BONUS !`,
                color: '#FDE047',
                life: 1.05,
                maxLife: 1.05,
                large: true,
              });
            } else {
              // Luminous Magic Chip: activates aerial flight!
              flavors.magic += 1;
              magicFlyTimer = MAGIC_FLY_DURATION;
              player.vy = -220;
              player.onGround = false;
              arcadeAudio.catchMagic();
              spawnBurst(pieceCx, pieceCy, '#C084FC', 16);
              spawnBurst(pieceCx, pieceCy, '#38BDF8', 14);
              labels.push({
                x: pieceCx,
                y: pieceCy - 16,
                text: `VOL MAGIQUE · 6s ! +${gained}`,
                color: '#67E8F9',
                life: 1.2,
                maxLife: 1.2,
                large: true,
              });
            }

            if (tierFromage && tierPaprika && tierBarbecue) {
              tubesCompleted += 1;
              score += 400;
              tierFromage = false;
              tierPaprika = false;
              tierBarbecue = false;
              arcadeAudio.catchGold();
              spawnBurst(playerCx, playerCy - 10, '#FACC15', 14);
              spawnBurst(playerCx, playerCy - 10, '#22C55E', 14);
              labels.push({
                x: playerCx,
                y: player.y - 24,
                text: 'TUBE 3 ÉTAGES +400 !',
                color: '#FDE047',
                life: 1.0,
                maxLife: 1.0,
                large: true,
              });
            }

            if (config.targetPieces && piecesCaught >= config.targetPieces) {
              finishPending = true;
              finishDelayTimer = 0.55;
              arcadeAudio.victory();
              spawnBurst(playerCx, playerCy, '#FACC15', 18);
              spawnBurst(pieceCx, pieceCy, '#EF4444', 14);
              spawnBurst(pieceCx, pieceCy, '#22C55E', 14);
            }
          }

          pieces.splice(i, 1);
          continue;
        }

        if (piece.x + piece.size < -40) {
          if (piece.kind !== 'heart' && streak > 0) {
            streak = 0;
            hudDirty = true;
          }
          pieces.splice(i, 1);
        }
      }

      for (let i = obstacles.length - 1; i >= 0; i--) {
        const obs = obstacles[i];
        obs.x -= currentSpeed * dt;

        const pad = 6;
        const hitX = player.x + pad < obs.x + obs.w - pad && player.x + player.w - pad > obs.x + pad;
        const hitY = player.y + pad < obs.y + obs.h - pad && player.y + player.h - pad > obs.y + pad;

        if (!obs.hit && hitX && hitY) {
          if (magicFlyTimer > 0) {
            // Magic shield shatters obstacle harmlessly!
            obs.hit = true;
            score += 100;
            hudDirty = true;
            arcadeAudio.catchPiece(streak + 2);
            spawnBurst(obs.x + obs.w / 2, obs.y + obs.h / 2, '#C084FC', 14);
            labels.push({
              x: obs.x + obs.w / 2,
              y: obs.y - 10,
              text: 'BOUCLIER +100',
              color: '#E9D5FF',
              life: 0.75,
              maxLife: 0.75,
            });
            obstacles.splice(i, 1);
            continue;
          } else if (player.invulnTimer <= 0) {
            obs.hit = true;
            hearts -= 1;
            streak = 0;
            player.invulnTimer = 1.35;
            screenShake = 8;
            hudDirty = true;
            arcadeAudio.hitObstacle();
            spawnBurst(playerCx, playerCy, '#EF4444', 14);
            labels.push({
              x: playerCx,
              y: player.y - 12,
              text: 'AÏE !',
              color: '#FCA5A5',
              life: 0.75,
              maxLife: 0.75,
            });

            if (hearts <= 0) {
              pushHud();
              if (mode === 'endless' && piecesCaught > 0) {
                arcadeAudio.victory();
              } else {
                arcadeAudio.gameOver();
              }
              finalizeRun(false);
              return;
            }
          }
        }

        if (obs.x + obs.w < -60) {
          obstacles.splice(i, 1);
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += magicFlyTimer > 0 ? 120 * dt : 420 * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }

      for (let i = labels.length - 1; i >= 0; i--) {
        const l = labels[i];
        l.y -= 44 * dt;
        l.life -= dt;
        if (l.life <= 0) labels.splice(i, 1);
      }

      if (hudDirty || Math.floor(elapsedSec * 10) !== Math.floor((elapsedSec - dt) * 10)) {
        pushHud();
      }
    };

    const drawPiece = (piece: ChipPieceEntity) => {
      const { x, y, size, kind, tilt } = piece;
      ctx.save();
      ctx.translate(x + size / 2, y + size / 2);

      if (kind === 'heart') {
        ctx.fillStyle = '#FB7185';
        ctx.beginPath();
        ctx.arc(-5, -3, 6.5, 0, Math.PI * 2);
        ctx.arc(5, -3, 6.5, 0, Math.PI * 2);
        ctx.moveTo(-11, -1);
        ctx.lineTo(0, 11);
        ctx.lineTo(11, -1);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FFF1F2';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        return;
      }

      if (kind === 'bonus') {
        // Mega golden crowned bonus chip (+points!)
        const pulse = 1 + Math.sin(piece.phase * 1.4) * 0.06;
        ctx.scale(pulse, pulse);
        ctx.rotate(Math.sin(piece.phase * 0.7) * 0.14);
        ctx.shadowColor = 'rgba(251, 191, 36, 0.75)';
        ctx.shadowBlur = 16;

        const grad = ctx.createLinearGradient(-16, -16, 16, 16);
        grad.addColorStop(0, '#FEF08A');
        grad.addColorStop(0.5, '#FACC15');
        grad.addColorStop(1, '#F97316');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 2.4;

        ctx.beginPath();
        ctx.ellipse(0, 0, size * 0.56, size * 0.44, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Bold "+" badge inside bonus chip
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#78350F';
        ctx.font = '800 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+350', 0, 1);

        // Sparkle glints
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-13, -12, 3, 3);
        ctx.fillRect(11, 8, 3, 3);
        ctx.restore();
        return;
      }

      if (kind === 'magic') {
        // Luminous iridescent magic chip with pulsing glow halo
        const pulse = 1 + Math.sin(piece.phase * 1.8) * 0.1;
        ctx.save();
        ctx.strokeStyle = `rgba(56, 189, 248, ${0.45 + Math.sin(piece.phase * 2) * 0.3})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.72 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.rotate(piece.phase * 0.45);
        ctx.shadowColor = 'rgba(192, 132, 252, 0.9)';
        ctx.shadowBlur = 18;

        const grad = ctx.createLinearGradient(-16, -16, 16, 16);
        grad.addColorStop(0, '#67E8F9');
        grad.addColorStop(0.5, '#C084FC');
        grad.addColorStop(1, '#F472B6');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 2;

        // 4-point luminous diamond/star chip
        ctx.beginPath();
        for (let s = 0; s < 4; s++) {
          const outerA = (s * Math.PI) / 2;
          const innerA = outerA + Math.PI / 4;
          const ox = Math.cos(outerA) * (size * 0.56);
          const oy = Math.sin(outerA) * (size * 0.56);
          const ix = Math.cos(innerA) * (size * 0.28);
          const iy = Math.sin(innerA) * (size * 0.28);
          if (s === 0) ctx.moveTo(ox, oy);
          else ctx.lineTo(ox, oy);
          ctx.lineTo(ix, iy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Orbiting tiny magic spark
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#FFFFFF';
        const ox = Math.cos(piece.phase * 1.6) * (size * 0.62);
        const oy = Math.sin(piece.phase * 1.6) * (size * 0.62);
        ctx.beginPath();
        ctx.arc(ox, oy, 2.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        return;
      }

      ctx.rotate(tilt + Math.sin(piece.phase * 0.8) * 0.12);

      if (kind === 'fromage') {
        // Golden yellow wavy cheese chip
        ctx.shadowColor = 'rgba(250, 204, 21, 0.45)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, size * 0.54, size * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        // Ridges
        ctx.strokeStyle = '#CA8A04';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-9, -4);
        ctx.lineTo(9, -4);
        ctx.moveTo(-10, 1);
        ctx.lineTo(10, 1);
        ctx.moveTo(-7, 6);
        ctx.lineTo(7, 6);
        ctx.stroke();
      } else if (kind === 'paprika') {
        // Crispy red spicy triangle tortilla/paprika chip
        ctx.shadowColor = 'rgba(239, 68, 68, 0.45)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#EF4444';
        ctx.strokeStyle = '#7F1D1D';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -size * 0.52);
        ctx.lineTo(size * 0.5, size * 0.42);
        ctx.lineTo(-size * 0.5, size * 0.42);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        // Spice dots
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(-3, -2, 2.5, 2.5);
        ctx.fillRect(3, 3, 2.5, 2.5);
        ctx.fillRect(-5, 5, 2.5, 2.5);
      } else {
        // Green Barbecue curved chip
        ctx.shadowColor = 'rgba(34, 197, 94, 0.45)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#22C55E';
        ctx.strokeStyle = '#14532D';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, size * 0.52, size * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#DCFCE7';
        ctx.fillRect(-6, -3, 3, 3);
        ctx.fillRect(2, -4, 3, 3);
        ctx.fillRect(0, 3, 3, 3);
      }

      ctx.restore();
    };

    const drawObstacle = (obs: ObstacleEntity) => {
      ctx.save();
      if (obs.kind === 'barrier') {
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 4);
        ctx.fill();
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#EF4444';
        ctx.fillRect(obs.x + 5, obs.y + 8, obs.w - 10, 7);
        ctx.fillRect(obs.x + 5, obs.y + 22, obs.w - 10, 7);
      } else if (obs.kind === 'drone') {
        const cx = obs.x + obs.w / 2;
        const cy = obs.y + obs.h / 2;
        ctx.fillStyle = 'rgba(248, 113, 113, 0.35)';
        ctx.fillRect(obs.x - 4, obs.y - 4, 18, 3);
        ctx.fillRect(obs.x + obs.w - 14, obs.y - 4, 18, 3);

        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 8);
        ctx.fill();
        ctx.strokeStyle = '#F87171';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(cx - 8, cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FCA5A5';
        ctx.fillRect(cx + 2, cy - 2, 12, 4);
      } else {
        ctx.fillStyle = '#EF4444';
        const spikeCount = 3;
        const sw = obs.w / spikeCount;
        for (let s = 0; s < spikeCount; s++) {
          ctx.beginPath();
          ctx.moveTo(obs.x + s * sw, obs.y + obs.h);
          ctx.lineTo(obs.x + s * sw + sw / 2, obs.y);
          ctx.lineTo(obs.x + (s + 1) * sw, obs.y + obs.h);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    };

    const drawPlayer = () => {
      if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 14) % 2 === 0) {
        return;
      }

      const cx = player.x + player.w / 2;
      const bottomY = player.y + player.h;

      ctx.save();
      const shadowScale = Math.max(0.35, 1 - (GROUND_Y - bottomY) / 240);
      ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
      ctx.beginPath();
      ctx.ellipse(cx, GROUND_Y + 3, 20 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      if (magicFlyTimer > 0) {
        // Luminous magic flight aura & wings around the runner
        const glowAlpha = 0.45 + Math.sin(globalPhase * 2.5) * 0.2;
        ctx.save();
        ctx.strokeStyle = `rgba(103, 232, 249, ${glowAlpha})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cx, player.y + player.h / 2, 34, 38, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Luminous wings flapping softly
        const wingFlap = Math.sin(globalPhase * 3.5) * 7;
        ctx.fillStyle = 'rgba(192, 132, 252, 0.72)';
        ctx.beginPath();
        ctx.moveTo(cx - 8, player.y + 24);
        ctx.quadraticCurveTo(cx - 42, player.y - 4 + wingFlap, cx - 34, player.y + 26);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (player.magnetFlash > 0) {
        ctx.strokeStyle = `rgba(250, 204, 21, ${player.magnetFlash * 0.65})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, player.y + player.h / 2, 34 + (1 - player.magnetFlash) * 14, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.translate(cx, bottomY);
      ctx.scale(player.squashX, player.squashY);

      if (player.sliding) {
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.moveTo(-18, -18);
        ctx.lineTo(-42, -12 - Math.sin(player.runCycle * 2) * 3);
        ctx.lineTo(-16, -8);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.roundRect(-22, -24, 44, 18, 9);
        ctx.fill();

        // Orange beanie cap front
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.arc(13, -15, 7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const stride = player.onGround ? Math.sin(player.runCycle * 2) : 0.65;

        // 3-color TwisTD trailing scarf
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.moveTo(-6, -39);
        ctx.quadraticCurveTo(-24, -44 + stride * 5, -38, -34 + Math.cos(player.runCycle * 2) * 4);
        ctx.lineTo(-10, -32);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.moveTo(-6, -34);
        ctx.quadraticCurveTo(-21, -36 + stride * 4, -33, -27 + Math.cos(player.runCycle * 2) * 3);
        ctx.lineTo(-10, -28);
        ctx.closePath();
        ctx.fill();

        // Legs (green tier pants!)
        ctx.strokeStyle = '#16A34A';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-2, -18);
        ctx.lineTo(-4 - stride * 11, -3);
        ctx.stroke();

        ctx.strokeStyle = '#22C55E';
        ctx.beginPath();
        ctx.moveTo(4, -18);
        ctx.lineTo(6 + stride * 12, -3);
        ctx.stroke();

        // Torso (red tier!)
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.roundRect(-12, -41, 24, 24, 7);
        ctx.fill();

        // Yellow snack pack
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.roundRect(-18, -39, 9, 16, 3);
        ctx.fill();

        // Head + orange beanie (inspired by TwisTD mascot!)
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.arc(2, -49, 11, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.arc(2, -52, 11, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(-10, -53, 24, 4);

        // Eye & mustache detail
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(6, -49, 3, 3);
        ctx.fillStyle = '#78350F';
        ctx.fillRect(3, -44, 8, 2.5);
      }

      ctx.restore();
    };

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const targetW = LOGICAL_WIDTH * dpr;
      const targetH = LOGICAL_HEIGHT * dpr;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      if (screenShake > 0 && !reducedMotion) {
        ctx.translate(
          (Math.random() - 0.5) * screenShake,
          (Math.random() - 0.5) * screenShake
        );
      }

      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, '#0F172A');
      sky.addColorStop(0.65, '#1E293B');
      sky.addColorStop(1, '#263449');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Subtle background confetti specks (from TwisTD visual vibe)
      const confettiColors = ['rgba(250,204,21,0.28)', 'rgba(239,68,68,0.25)', 'rgba(34,197,94,0.25)'];
      for (let i = 0; i < 18; i++) {
        const sx = ((i * 137 - bgScroll1 * 0.4) % LOGICAL_WIDTH + LOGICAL_WIDTH) % LOGICAL_WIDTH;
        const sy = 36 + ((i * 59) % 175);
        ctx.fillStyle = confettiColors[i % 3];
        ctx.fillRect(sx, sy, 4, 4);
      }

      const drawSkyline = (offset: number, color: string, baseH: number, widthStep: number) => {
        ctx.fillStyle = color;
        for (let i = -1; i < 14; i++) {
          const bx = i * widthStep - (offset % widthStep);
          const bh = baseH + ((i * 37) % 75);
          ctx.fillRect(bx, GROUND_Y - bh, widthStep - 6, bh);
        }
      };

      drawSkyline(bgScroll1, '#142033', 88, 88);
      drawSkyline(bgScroll2, '#1A2942', 52, 72);

      ctx.fillStyle = '#0B1221';
      ctx.fillRect(0, GROUND_Y, LOGICAL_WIDTH, LOGICAL_HEIGHT - GROUND_Y);

      // 3-flavor subtle top track rail
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(0, GROUND_Y, LOGICAL_WIDTH / 3, 3);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(LOGICAL_WIDTH / 3, GROUND_Y, LOGICAL_WIDTH / 3, 3);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect((LOGICAL_WIDTH * 2) / 3, GROUND_Y, LOGICAL_WIDTH / 3, 3);

      ctx.fillStyle = '#1E293B';
      for (let x = -groundScroll; x < LOGICAL_WIDTH + 64; x += 64) {
        ctx.fillRect(x, GROUND_Y + 18, 34, 4);
      }

      pieces.forEach(drawPiece);
      obstacles.forEach(drawObstacle);
      drawPlayer();

      particles.forEach((p) => {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      });
      ctx.globalAlpha = 1;

      labels.forEach((l) => {
        ctx.globalAlpha = Math.min(1, (l.life / l.maxLife) * 1.8);
        ctx.font = l.large
          ? '800 16px "JetBrains Mono", monospace'
          : '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0F172A';
        ctx.fillText(l.text, l.x + 1, l.y + 1);
        ctx.fillStyle = l.color;
        ctx.fillText(l.text, l.x, l.y);
      });
      ctx.globalAlpha = 1;

      // On-canvas compact magic flight duration counter
      if (magicFlyTimer > 0) {
        const barW = 210;
        const barX = (LOGICAL_WIDTH - barW) / 2;
        const barY = 14;
        const pct = Math.max(0, Math.min(1, magicFlyTimer / MAGIC_FLY_DURATION));

        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, 34, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#E9D5FF';
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          `VOL MAGIQUE · ${magicFlyTimer.toFixed(1)}s`,
          LOGICAL_WIDTH / 2,
          barY + 15
        );

        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.roundRect(barX + 12, barY + 22, barW - 24, 5, 3);
        ctx.fill();

        const barGrad = ctx.createLinearGradient(barX + 12, 0, barX + barW - 12, 0);
        barGrad.addColorStop(0, '#38BDF8');
        barGrad.addColorStop(1, '#C084FC');
        ctx.fillStyle = barGrad;
        ctx.beginPath();
        ctx.roundRect(barX + 12, barY + 22, (barW - 24) * pct, 5, 3);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    };

    let animId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      update(dt);
      render();
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      canvas.removeEventListener('pointerdown', handleCanvasPointerDown);
    };
  }, [mode, playerName, runKey, touchActionRef]);

  return (
    <canvas
      ref={canvasRef}
      className="block h-full w-full cursor-pointer select-none touch-none"
      aria-label="Zone de jeu TwisTD Runner"
    />
  );
};
