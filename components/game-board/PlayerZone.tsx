'use client';
import { PlayerState, CardInstance, AttackTarget } from '@/types/game';
import CardImage from '../ui/CardImage';

interface Props {
  playerState: PlayerState;
  isActive: boolean;
  isOpponent: boolean;
  onCardClick: (card: CardInstance) => void;
  onAttackTarget: (target: AttackTarget) => void;
}

export default function PlayerZone({ playerState, isActive, isOpponent, onCardClick, onAttackTarget }: Props) {
  const { leader, field, hand, lifeCards, donArea, activeDon, donDeck, deck, trash, name } = playerState;

  return (
    <div className={`flex-1 flex flex-col p-2 gap-2 ${isActive ? 'bg-green-900/20' : ''}`}>
      {/* Player info row */}
      <div className="flex items-center gap-2">
        <span className={`text-xs font-bold ${isActive ? 'text-green-400' : 'text-gray-400'}`}>
          {isActive ? '▶ ' : ''}{name}
        </span>
        <span className="text-xs text-gray-500">
          Hand: {hand.length} · Deck: {deck.length} · Trash: {trash.length}
        </span>
        <div className="flex items-center gap-1 ml-auto">
          <span className="text-yellow-400 text-xs font-bold">DON!!: {activeDon}</span>
          <span className="text-gray-500 text-xs">/{donArea.length}</span>
        </div>
      </div>

      {/* Field row */}
      <div className="flex items-center gap-2 min-h-[90px]">
        {/* Life cards */}
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-[9px] text-red-400 font-bold">LIFE</span>
          <div className="flex flex-col gap-0.5">
            {lifeCards.map((c) => (
              <div key={c.instanceId} className="w-8 h-11 bg-blue-900 rounded border border-blue-700 flex items-center justify-center">
                <span className="text-white text-[8px]">❤</span>
              </div>
            ))}
            {lifeCards.length === 0 && (
              <div className="w-8 h-11 border border-dashed border-red-700 rounded flex items-center justify-center">
                <span className="text-red-500 text-[8px]">0</span>
              </div>
            )}
          </div>
        </div>

        {/* Leader */}
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-[9px] text-yellow-400">LEADER</span>
          <CardImage
            card={leader.card}
            size="md"
            tapped={leader.tapped}
            onClick={() => onAttackTarget({ type: 'leader' })}
          />
          {leader.attachedDon > 0 && (
            <span className="text-[9px] text-yellow-300">+{leader.attachedDon} DON</span>
          )}
        </div>

        {/* Separator */}
        <div className="w-px h-16 bg-green-800/50" />

        {/* Field characters */}
        <div className="flex flex-wrap gap-1 flex-1">
          {field.map((c) => (
            <div key={c.instanceId} className="flex flex-col items-center gap-0.5">
              <CardImage
                card={c.card}
                size="md"
                tapped={c.tapped}
                onClick={() => isOpponent
                  ? onAttackTarget({ type: 'character', instanceId: c.instanceId })
                  : onCardClick(c)
                }
              />
              {c.attachedDon > 0 && (
                <span className="text-[9px] text-yellow-300">+{c.attachedDon}</span>
              )}
            </div>
          ))}
          {field.length === 0 && (
            <div className="w-20 h-28 border border-dashed border-green-800 rounded flex items-center justify-center">
              <span className="text-green-800 text-xs">Empty</span>
            </div>
          )}
        </div>

        {/* DON!! area */}
        <div className="flex flex-col items-center gap-0.5 ml-auto">
          <span className="text-[9px] text-yellow-400">DON!!</span>
          <div className="w-8 h-11 bg-yellow-900 rounded border border-yellow-600 flex items-center justify-center">
            <span className="text-yellow-300 text-[9px] font-bold">{donDeck.length}</span>
          </div>
          <span className="text-[8px] text-yellow-600">left</span>
        </div>

        {/* Deck + Trash */}
        <div className="flex flex-col gap-1">
          <div className="flex flex-col items-center">
            <div className="w-8 h-11 bg-gray-800 rounded border border-gray-600 flex items-center justify-center">
              <span className="text-gray-400 text-[9px]">{deck.length}</span>
            </div>
            <span className="text-[8px] text-gray-500">Deck</span>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-8 h-11 bg-gray-800 rounded border border-gray-700 flex items-center justify-center">
              <span className="text-gray-500 text-[9px]">{trash.length}</span>
            </div>
            <span className="text-[8px] text-gray-500">Trash</span>
          </div>
        </div>
      </div>

      {/* Hand row (only for human player) */}
      {!isOpponent && (
        <div className="flex gap-1 overflow-x-auto pb-1">
          {hand.map((c) => (
            <CardImage
              key={c.instanceId}
              card={c.card}
              size="md"
              onClick={() => onCardClick(c)}
            />
          ))}
          {hand.length === 0 && (
            <span className="text-gray-600 text-xs self-center">No cards in hand</span>
          )}
        </div>
      )}

      {/* Opponent hand (hidden) */}
      {isOpponent && hand.length > 0 && (
        <div className="flex gap-1">
          {hand.map((c) => (
            <div key={c.instanceId} className="w-14 h-20 bg-blue-900 rounded border border-blue-700" />
          ))}
        </div>
      )}
    </div>
  );
}
