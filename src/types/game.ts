export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type GameMode = 'sprint' | 'classic' | 'endless';

export type PieceKind = 'fromage' | 'paprika' | 'barbecue' | 'bonus' | 'magic' | 'heart';

export interface ModeConfig {
  id: GameMode;
  label: string;
  targetPieces: number | null;
  baseSpeed: number;
  maxSpeed: number;
  description: string;
}

export const GAME_MODES: Record<GameMode, ModeConfig> = {
  sprint: {
    id: 'sprint',
    label: 'Sprint 12 Pièces',
    targetPieces: 12,
    baseSpeed: 375,
    maxSpeed: 560,
    description: 'Attrape 12 chips & étages pour assembler un tube express.',
  },
  classic: {
    id: 'classic',
    label: 'Tube Complet (18)',
    targetPieces: 18,
    baseSpeed: 400,
    maxSpeed: 650,
    description: 'Récolte 18 pièces Fromage, Paprika et Barbecue pour gagner.',
  },
  endless: {
    id: 'endless',
    label: 'Course Infinie',
    targetPieces: null,
    baseSpeed: 390,
    maxSpeed: 760,
    description: 'Cours le plus loin possible et bats le record TwisTD.',
  },
};

export interface FlavorCounts {
  fromage: number;
  paprika: number;
  barbecue: number;
  bonus: number;
  magic: number;
}

export interface RunResult {
  id: string;
  playerName: string;
  mode: GameMode;
  score: number;
  piecesCaught: number;
  tubesCompleted: number;
  flavors: FlavorCounts;
  maxStreak: number;
  distanceMeters: number;
  durationSec: number;
  completedTarget: boolean;
  rank: 'S' | 'A' | 'B' | 'C';
  createdAt: string;
}

export interface LiveHUDState {
  score: number;
  piecesCaught: number;
  targetPieces: number | null;
  tubesCompleted: number;
  tierFromage: boolean;
  tierPaprika: boolean;
  tierBarbecue: boolean;
  hearts: number;
  maxHearts: number;
  streak: number;
  maxStreak: number;
  distanceMeters: number;
  magicFlyRemaining: number;
  magicFlyDuration: number;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  mode: GameMode;
  score: number;
  piecesCaught: number;
  tubesCompleted: number;
  rank: 'S' | 'A' | 'B' | 'C';
  createdAt: string;
}
