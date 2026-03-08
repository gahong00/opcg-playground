'use client';
import { GameState, PlayerID, GamePhase } from '@/types/game';

const PHASES: GamePhase[] = ['refresh', 'draw', 'don', 'main', 'end'];
const PHASE_LABEL: Record<GamePhase, string> = {
  refresh: 'Refresh',
  draw: 'Draw',
  don: "DON!!",
  main: 'Main',
  end: 'End',
};

interface Props {
  game: GameState;
  humanPlayer: PlayerID;
  onNextPhase: () => void;
}

export default function PhaseBar({ game, humanPlayer, onNextPhase }: Props) {
  const isMyTurn = game.activePlayer === humanPlayer;
  const activePlayer = game.players[game.activePlayer];

  return (
    <div className="flex items-center gap-3 px-4 py-2 bg-gray-950 border-b border-green-900">
      {/* Turn info */}
      <span className="text-xs text-gray-400 shrink-0">Turn {game.turn}</span>
      <span className={`text-xs font-bold shrink-0 ${isMyTurn ? 'text-green-400' : 'text-orange-400'}`}>
        {isMyTurn ? 'Your Turn' : `${activePlayer.name}'s Turn`}
      </span>

      {/* Phase steps */}
      <div className="flex gap-1 flex-1">
        {PHASES.map((p) => (
          <div
            key={p}
            className={`flex-1 text-center text-[10px] py-0.5 rounded ${
              game.phase === p
                ? 'bg-green-700 text-white font-bold'
                : 'bg-gray-800 text-gray-500'
            }`}
          >
            {PHASE_LABEL[p]}
          </div>
        ))}
      </div>

      {/* Next phase button */}
      {isMyTurn && !game.isCounterPhase && (
        <button
          onClick={onNextPhase}
          className="shrink-0 bg-blue-700 hover:bg-blue-600 text-white text-xs px-3 py-1 rounded transition-colors"
        >
          {game.phase === 'end' ? 'End Turn →' : 'Next Phase →'}
        </button>
      )}

      {game.isCounterPhase && (
        <span className="shrink-0 text-yellow-400 text-xs font-bold animate-pulse">
          ⚔ Counter Phase
        </span>
      )}
    </div>
  );
}
