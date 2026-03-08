'use client';
import { OPCard } from '@/types/card';
import CardImage from './CardImage';

interface Props {
  card: OPCard;
  onAdd?: () => void;
  onClose?: () => void;
}

export default function CardDetail({ card, onAdd, onClose }: Props) {
  return (
    <div className="bg-gray-900 border border-gray-700 rounded-lg p-4 max-w-sm">
      <div className="flex gap-4">
        <CardImage card={card} size="lg" />
        <div className="flex-1 min-w-0">
          <h3 className="text-white font-bold text-sm leading-tight">{card.name}</h3>
          <p className="text-gray-400 text-xs mt-0.5">{card.id}</p>

          <div className="mt-2 space-y-1">
            <Row label="Category" value={card.category} />
            <Row label="Color" value={card.colors.join(', ')} />
            {card.cost !== undefined && <Row label="Cost" value={`${card.cost} DON!!`} />}
            {card.power !== undefined && <Row label="Power" value={`${card.power.toLocaleString()}`} />}
            {card.counter !== undefined && <Row label="Counter" value={`+${card.counter.toLocaleString()}`} />}
            {card.life !== undefined && <Row label="Life" value={`${card.life}`} />}
            {card.attributes?.length && <Row label="Attribute" value={card.attributes.join(', ')} />}
            {card.types?.length && <Row label="Type" value={card.types.join(' / ')} />}
            <Row label="Rarity" value={card.rarity} />
            <Row label="Pack" value={card.pack} />
          </div>
        </div>
      </div>

      {card.effect && (
        <div className="mt-3 p-2 bg-gray-800 rounded text-xs text-gray-300 leading-relaxed">
          {card.effect}
        </div>
      )}
      {card.trigger && (
        <div className="mt-2 p-2 bg-indigo-900/50 rounded text-xs text-indigo-200 leading-relaxed">
          <span className="font-bold text-indigo-400">Trigger: </span>
          {card.trigger}
        </div>
      )}

      <div className="mt-3 flex gap-2">
        {onAdd && (
          <button
            onClick={onAdd}
            className="flex-1 bg-blue-600 hover:bg-blue-500 text-white text-sm py-1.5 rounded transition-colors"
          >
            Add to Deck
          </button>
        )}
        {onClose && (
          <button
            onClick={onClose}
            className="px-3 bg-gray-700 hover:bg-gray-600 text-white text-sm py-1.5 rounded transition-colors"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-1 text-xs">
      <span className="text-gray-500 shrink-0">{label}:</span>
      <span className="text-gray-200">{value}</span>
    </div>
  );
}
