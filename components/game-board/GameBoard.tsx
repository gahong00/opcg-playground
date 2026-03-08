'use client';
import { useCallback } from 'react';
import { GameState, PlayerID, AttackTarget, CardInstance } from '@/types/game';
import CardImage from '../ui/CardImage';
import PlayerZone from './PlayerZone';
import GameLog from './GameLog';
import PhaseBar from './PhaseBar';
import CounterModal from './CounterModal';

interface Props {
  game: GameState;
  humanPlayer: PlayerID;
  onNextPhase: () => void;
  onPlayCard: (instanceId: string) => void;
  onAttachDon: (targetId: string, amount: number) => void;
  onDeclareAttack: (attackerId: string, target: AttackTarget) => void;
  onCounter: (counterCardId?: string) => void;
}

export default function GameBoard({
  game,
  humanPlayer,
  onNextPhase,
  onPlayCard,
  onAttachDon,
  onDeclareAttack,
  onCounter,
}: Props) {
  const isMyTurn = game.activePlayer === humanPlayer;
  const aiPlayer = humanPlayer === 'player1' ? 'player2' : 'player1';

  const myState = game.players[humanPlayer];
  const oppState = game.players[aiPlayer];

  const handleAttack = useCallback(
    (attacker: CardInstance) => {
      if (!isMyTurn || game.phase !== 'main') return;
      // For simplicity: clicking an untapped card opens attack — default target: leader
      onDeclareAttack(attacker.instanceId, { type: 'leader' });
    },
    [isMyTurn, game.phase, onDeclareAttack]
  );

  if (game.result) {
    const isWinner = game.result.winner === humanPlayer;
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <div className={`text-4xl font-bold ${isWinner ? 'text-yellow-400' : 'text-gray-400'}`}>
          {isWinner ? '🏆 Victory!' : '💀 Defeat'}
        </div>
        <p className="text-gray-300">
          {game.result.reason === 'leader_ko' ? 'Leader KO' : 'Deck Out'}
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full overflow-hidden bg-green-950">
      {/* Main board */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <PhaseBar game={game} humanPlayer={humanPlayer} onNextPhase={onNextPhase} />

        {/* Opponent zone */}
        <PlayerZone
          playerState={oppState}
          isActive={game.activePlayer === aiPlayer}
          isOpponent
          onCardClick={() => {}}
          onAttackTarget={(target) => {
            if (game.isCounterPhase) return;
            // clicking opponent card while my card attacking: set target
          }}
        />

        {/* Divider */}
        <div className="h-px bg-green-800/50 mx-4" />

        {/* My zone */}
        <PlayerZone
          playerState={myState}
          isActive={isMyTurn}
          isOpponent={false}
          onCardClick={(card) => {
            if (!isMyTurn || game.phase !== 'main') return;
            if (card.tapped) return;
            if (myState.hand.some((c) => c.instanceId === card.instanceId)) {
              onPlayCard(card.instanceId);
            } else if (
              myState.field.some((c) => c.instanceId === card.instanceId) ||
              myState.leader.instanceId === card.instanceId
            ) {
              handleAttack(card);
            }
          }}
          onAttackTarget={() => {}}
        />
      </div>

      {/* Sidebar */}
      <div className="w-64 flex flex-col border-l border-green-900 bg-gray-950/80">
        <GameLog log={game.log} />
      </div>

      {/* Counter modal */}
      {game.isCounterPhase && game.counteringPlayer === humanPlayer && (
        <CounterModal
          hand={myState.hand}
          onCounter={onCounter}
          onPass={() => onCounter()}
        />
      )}
    </div>
  );
}
