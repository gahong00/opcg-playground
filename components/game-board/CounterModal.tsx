'use client';
import { CardInstance } from '@/types/game';
import CardImage from '../ui/CardImage';

interface Props {
  hand: CardInstance[];
  onCounter: (instanceId: string) => void;
  onPass: () => void;
}

export default function CounterModal({ hand, onCounter, onPass }: Props) {
  const counterCards = hand.filter((c) => (c.card.counter ?? 0) > 0);

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-gray-900 border border-yellow-600 rounded-xl p-6 max-w-lg w-full mx-4">
        <h2 className="text-yellow-400 font-bold text-lg mb-1">⚔ Counter Phase</h2>
        <p className="text-gray-400 text-sm mb-4">
          Play a counter card to boost your defense, or pass.
        </p>

        {counterCards.length === 0 ? (
          <p className="text-gray-500 text-sm mb-4">No counter cards available.</p>
        ) : (
          <div className="flex flex-wrap gap-2 mb-4">
            {counterCards.map((c) => (
              <button key={c.instanceId} onClick={() => onCounter(c.instanceId)} className="flex flex-col items-center gap-1 hover:scale-105 transition-transform">
                <CardImage card={c.card} size="md" />
                <span className="text-xs text-green-400">+{c.card.counter?.toLocaleString()}</span>
              </button>
            ))}
          </div>
        )}

        <div className="flex justify-end">
          <button
            onClick={onPass}
            className="bg-gray-700 hover:bg-gray-600 text-white px-6 py-2 rounded transition-colors"
          >
            Pass (No Counter)
          </button>
        </div>
      </div>
    </div>
  );
}
