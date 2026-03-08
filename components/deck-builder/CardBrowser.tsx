'use client';
import { useState, useEffect, useCallback } from 'react';
import { OPCard, CardColor, CardCategory } from '@/types/card';
import CardImage from '../ui/CardImage';
import CardDetail from '../ui/CardDetail';

const COLORS: CardColor[] = ['Red', 'Green', 'Blue', 'Purple', 'Black', 'Yellow'];
const CATEGORIES: CardCategory[] = ['Leader', 'Character', 'Event', 'Stage'];
const COLOR_DOT: Record<CardColor, string> = {
  Red: 'bg-red-500',
  Green: 'bg-green-500',
  Blue: 'bg-blue-500',
  Purple: 'bg-purple-500',
  Black: 'bg-gray-400',
  Yellow: 'bg-yellow-400',
};

interface Props {
  onSelectCard?: (card: OPCard) => void;
  onAddCard?: (card: OPCard) => void;
  leaderColors?: CardColor[];
}

const PAGE_SIZE = 48;

export default function CardBrowser({ onSelectCard, onAddCard, leaderColors }: Props) {
  const [allCards, setAllCards] = useState<OPCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedColors, setSelectedColors] = useState<CardColor[]>(leaderColors ?? []);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState<OPCard | null>(null);

  useEffect(() => {
    fetch('/api/cards')
      .then((r) => r.json())
      .then((data) => { setAllCards(data); setLoading(false); })
      .catch(() => { setError('Failed to load cards'); setLoading(false); });
  }, []);

  const filtered = allCards.filter((card) => {
    if (search) {
      const q = search.toLowerCase();
      if (
        !card.name.toLowerCase().includes(q) &&
        !card.types?.some((t) => t.toLowerCase().includes(q)) &&
        !card.effect?.toLowerCase().includes(q)
      ) return false;
    }
    if (selectedColors.length && !card.colors.some((c) => selectedColors.includes(c))) return false;
    if (selectedCategory && card.category !== selectedCategory) return false;
    return true;
  });

  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  const toggleColor = useCallback((c: CardColor) => {
    setSelectedColors((prev) =>
      prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
    );
    setPage(0);
  }, []);

  if (loading) return <div className="text-gray-400 p-8 text-center">Loading cards...</div>;
  if (error) return <div className="text-red-400 p-8 text-center">{error}</div>;

  return (
    <div className="flex flex-col h-full">
      {/* Filters */}
      <div className="flex flex-wrap gap-2 p-3 bg-gray-900 border-b border-gray-700">
        <input
          type="text"
          placeholder="Search cards..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          className="bg-gray-800 text-white text-sm px-3 py-1.5 rounded border border-gray-600 focus:outline-none focus:border-blue-500 w-48"
        />
        <div className="flex gap-1">
          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => toggleColor(c)}
              title={c}
              className={`w-6 h-6 rounded-full border-2 ${COLOR_DOT[c]} ${
                selectedColors.includes(c) ? 'border-white' : 'border-transparent opacity-50'
              } transition-all`}
            />
          ))}
        </div>
        <select
          value={selectedCategory}
          onChange={(e) => { setSelectedCategory(e.target.value); setPage(0); }}
          className="bg-gray-800 text-white text-sm px-2 py-1.5 rounded border border-gray-600 focus:outline-none"
        >
          <option value="">All Types</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <span className="text-gray-500 text-xs self-center">{filtered.length} cards</span>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Card grid */}
        <div className="flex-1 overflow-y-auto p-3">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(80px,1fr))] gap-2">
            {paged.map((card) => (
              <div key={card.id} className="flex flex-col items-center gap-1">
                <CardImage
                  card={card}
                  size="md"
                  onClick={() => setDetail(card)}
                  selected={detail?.id === card.id}
                />
                <span className="text-[9px] text-gray-400 text-center leading-tight line-clamp-2 w-full">
                  {card.name}
                </span>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-4 pb-4">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="px-3 py-1 bg-gray-700 text-white text-sm rounded disabled:opacity-40"
              >
                ‹
              </button>
              <span className="text-gray-400 text-sm self-center">
                {page + 1} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page === totalPages - 1}
                className="px-3 py-1 bg-gray-700 text-white text-sm rounded disabled:opacity-40"
              >
                ›
              </button>
            </div>
          )}
        </div>

        {/* Detail panel */}
        {detail && (
          <div className="w-72 border-l border-gray-700 p-3 overflow-y-auto bg-gray-900/50">
            <CardDetail
              card={detail}
              onAdd={onAddCard ? () => onAddCard(detail) : undefined}
              onClose={() => setDetail(null)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
