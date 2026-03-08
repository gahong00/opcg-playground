'use client';
import { Deck } from '@/types/card';
import CardImage from '../ui/CardImage';

interface Props {
  deck: Deck;
  onRemoveCard: (cardId: string) => void;
  onSave?: () => void;
  onPlay?: () => void;
}

export default function DeckList({ deck, onRemoveCard, onSave, onPlay }: Props) {
  const total = deck.cards.reduce((acc, dc) => acc + dc.quantity, 0);
  const isValid = total === 50;

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Header */}
      <div className="p-3 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <h2 className="text-white font-bold text-sm">{deck.name}</h2>
          <span className={`text-sm font-bold ${isValid ? 'text-green-400' : 'text-yellow-400'}`}>
            {total}/50
          </span>
        </div>
        {/* Leader */}
        <div className="flex items-center gap-2 mt-2">
          <CardImage card={deck.leader} size="xs" />
          <div>
            <p className="text-xs text-gray-400">Leader</p>
            <p className="text-xs text-white">{deck.leader.name}</p>
            <p className="text-xs text-gray-500">{deck.leader.colors.join('/')}</p>
          </div>
        </div>
      </div>

      {/* Card list */}
      <div className="flex-1 overflow-y-auto p-2">
        {deck.cards.length === 0 ? (
          <p className="text-gray-500 text-xs text-center mt-4">No cards added yet</p>
        ) : (
          <div className="space-y-1">
            {deck.cards
              .sort((a, b) => (a.card.cost ?? 0) - (b.card.cost ?? 0))
              .map(({ card, quantity }) => (
                <div
                  key={card.id}
                  className="flex items-center gap-2 p-1.5 rounded hover:bg-gray-800 group"
                >
                  <CardImage card={card} size="xs" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-white truncate">{card.name}</p>
                    <p className="text-[10px] text-gray-500">
                      Cost {card.cost ?? '—'} · {card.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-yellow-400 text-sm font-bold w-4 text-center">
                      ×{quantity}
                    </span>
                    <button
                      onClick={() => onRemoveCard(card.id)}
                      className="text-gray-600 hover:text-red-400 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="p-3 border-t border-gray-700 space-y-2">
        {!isValid && (
          <p className="text-yellow-500 text-xs text-center">
            Need {50 - total} more card{50 - total !== 1 ? 's' : ''}
          </p>
        )}
        <div className="flex gap-2">
          {onSave && (
            <button
              onClick={onSave}
              className="flex-1 bg-gray-700 hover:bg-gray-600 text-white text-sm py-2 rounded transition-colors"
            >
              Save
            </button>
          )}
          {onPlay && (
            <button
              onClick={onPlay}
              disabled={!isValid}
              className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm py-2 rounded transition-colors"
            >
              Play!
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
