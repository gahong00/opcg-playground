'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import CardBrowser from '@/components/deck-builder/CardBrowser';
import DeckList from '@/components/deck-builder/DeckList';
import { useDeckStore } from '@/store/deckStore';
import { OPCard } from '@/types/card';

type Step = 'select_leader' | 'build';

export default function DeckBuilderPage() {
  const router = useRouter();
  const { createDeck, addCard, removeCard, getDeck, decks } = useDeckStore();
  const [step, setStep] = useState<Step>('select_leader');
  const [activeDeckId, setActiveDeckId] = useState<string | null>(null);
  const [deckName, setDeckName] = useState('');
  const [pendingLeader, setPendingLeader] = useState<OPCard | null>(null);

  const activeDeck = activeDeckId ? getDeck(activeDeckId) : null;

  function handleSelectLeader(card: OPCard) {
    if (card.category !== 'Leader') return;
    setPendingLeader(card);
  }

  function handleCreateDeck() {
    if (!pendingLeader || !deckName.trim()) return;
    const id = createDeck(deckName.trim(), pendingLeader);
    setActiveDeckId(id);
    setStep('build');
  }

  function handleAddCard(card: OPCard) {
    if (!activeDeckId) return;
    if (card.category === 'Leader') return; // leaders not in main deck
    addCard(activeDeckId, card);
  }

  if (step === 'select_leader') {
    return (
      <div className="flex flex-col h-screen bg-gray-950">
        <div className="p-4 border-b border-gray-700 bg-gray-900">
          <h1 className="text-white font-bold text-lg">Deck Builder — Choose a Leader</h1>
          <p className="text-gray-400 text-sm">Select a Leader card to start building your deck</p>

          {pendingLeader && (
            <div className="mt-3 flex items-center gap-3">
              <span className="text-green-400 text-sm">Selected: <strong>{pendingLeader.name}</strong></span>
              <input
                value={deckName}
                onChange={(e) => setDeckName(e.target.value)}
                placeholder="Deck name..."
                className="bg-gray-800 text-white text-sm px-3 py-1.5 rounded border border-gray-600 focus:outline-none focus:border-blue-500"
              />
              <button
                onClick={handleCreateDeck}
                disabled={!deckName.trim()}
                className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-sm px-4 py-1.5 rounded transition-colors"
              >
                Continue →
              </button>
            </div>
          )}
        </div>
        <div className="flex-1 overflow-hidden">
          <CardBrowser
            onAddCard={handleSelectLeader}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-950">
      {/* Card browser */}
      <div className="flex-1 overflow-hidden border-r border-gray-700">
        <div className="p-3 bg-gray-900 border-b border-gray-700 flex items-center gap-3">
          <button onClick={() => router.push('/')} className="text-gray-400 hover:text-white text-sm">← Home</button>
          <h1 className="text-white font-bold">Deck Builder</h1>
        </div>
        <div className="h-[calc(100vh-49px)] overflow-hidden">
          <CardBrowser
            onAddCard={handleAddCard}
            leaderColors={activeDeck?.leader.colors}
          />
        </div>
      </div>

      {/* Deck panel */}
      {activeDeck && (
        <div className="w-72 flex-shrink-0">
          <DeckList
            deck={activeDeck}
            onRemoveCard={(cardId) => removeCard(activeDeckId!, cardId)}
            onSave={() => {}}
            onPlay={() => router.push(`/game/ai?deckId=${activeDeckId}`)}
          />
        </div>
      )}

      {/* Saved decks sidebar */}
      {!activeDeck && (
        <div className="w-64 bg-gray-900 border-l border-gray-700 p-3">
          <h2 className="text-gray-400 text-sm font-bold mb-2">Saved Decks</h2>
          {decks.length === 0 ? (
            <p className="text-gray-600 text-xs">No saved decks yet</p>
          ) : (
            <div className="space-y-2">
              {decks.map((d) => (
                <button
                  key={d.id}
                  onClick={() => { setActiveDeckId(d.id); setStep('build'); }}
                  className="w-full text-left p-2 bg-gray-800 hover:bg-gray-700 rounded text-sm text-white transition-colors"
                >
                  <div className="font-medium">{d.name}</div>
                  <div className="text-xs text-gray-500">
                    {d.cards.reduce((a, c) => a + c.quantity, 0)}/50 · {d.leader.name}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
