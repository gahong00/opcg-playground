'use client';
import Image from 'next/image';
import { OPCard } from '@/types/card';

const COLOR_BG: Record<string, string> = {
  Red: 'bg-red-700',
  Green: 'bg-green-700',
  Blue: 'bg-blue-700',
  Purple: 'bg-purple-700',
  Black: 'bg-gray-800',
  Yellow: 'bg-yellow-600',
};

interface Props {
  card: OPCard;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  tapped?: boolean;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
  showOverlay?: boolean;
}

const SIZES = {
  xs: { w: 40, h: 56, text: 'text-[8px]' },
  sm: { w: 56, h: 80, text: 'text-[9px]' },
  md: { w: 80, h: 112, text: 'text-xs' },
  lg: { w: 120, h: 168, text: 'text-sm' },
};

export default function CardImage({
  card,
  size = 'md',
  tapped = false,
  selected = false,
  onClick,
  className = '',
  showOverlay = false,
}: Props) {
  const { w, h, text } = SIZES[size];
  const colorClass = COLOR_BG[card.colors[0]] ?? 'bg-gray-600';

  return (
    <div
      onClick={onClick}
      style={{ width: w, height: h }}
      className={`
        relative rounded-sm overflow-hidden cursor-pointer select-none flex-shrink-0
        transition-transform duration-150
        ${tapped ? 'rotate-90' : ''}
        ${selected ? 'ring-2 ring-yellow-400 scale-105' : 'hover:scale-105'}
        ${className}
      `}
    >
      {card.imageUrl ? (
        <Image
          src={card.imageUrl}
          alt={card.name}
          fill
          className="object-cover"
          sizes={`${w}px`}
          unoptimized
        />
      ) : (
        <div className={`w-full h-full ${colorClass} flex flex-col items-center justify-center p-1`}>
          <span className={`${text} text-white text-center font-bold leading-tight`}>
            {card.name}
          </span>
          {card.cost !== undefined && (
            <span className="text-[8px] text-white/70 mt-1">Cost {card.cost}</span>
          )}
        </div>
      )}

      {/* Power badge */}
      {card.power !== undefined && (
        <div className="absolute bottom-0 right-0 bg-black/70 text-white text-[7px] px-0.5 rounded-tl">
          {card.power >= 1000 ? `${card.power / 1000}k` : card.power}
        </div>
      )}

      {showOverlay && (
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
          <span className={`${text} text-white font-bold`}>SELECT</span>
        </div>
      )}
    </div>
  );
}
