import { create } from 'zustand';
import { GameState, PlayerID, AttackTarget } from '@/types/game';
import {
  nextPhase,
  playCard,
  attachDon,
  declareAttack,
  resolveCounter,
} from '@/lib/gameEngine';

interface GameStore {
  game: GameState | null;
  setGame: (g: GameState) => void;
  clearGame: () => void;
  // actions for current human player
  doNextPhase: () => void;
  doPlayCard: (playerId: PlayerID, instanceId: string) => void;
  doAttachDon: (playerId: PlayerID, targetId: string, amount: number) => void;
  doDeclareAttack: (playerId: PlayerID, attackerId: string, target: AttackTarget) => void;
  doResolveCounter: (defenderId: PlayerID, counterCardId?: string) => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  game: null,
  setGame: (g) => set({ game: g }),
  clearGame: () => set({ game: null }),

  doNextPhase: () => {
    const g = get().game;
    if (!g) return;
    set({ game: nextPhase(g) });
  },

  doPlayCard: (playerId, instanceId) => {
    const g = get().game;
    if (!g) return;
    set({ game: playCard(g, playerId, instanceId) });
  },

  doAttachDon: (playerId, targetId, amount) => {
    const g = get().game;
    if (!g) return;
    set({ game: attachDon(g, playerId, targetId, amount) });
  },

  doDeclareAttack: (playerId, attackerId, target) => {
    const g = get().game;
    if (!g) return;
    set({ game: declareAttack(g, playerId, attackerId, target) });
  },

  doResolveCounter: (defenderId, counterCardId) => {
    const g = get().game;
    if (!g) return;
    set({ game: resolveCounter(g, defenderId, counterCardId) });
  },
}));
