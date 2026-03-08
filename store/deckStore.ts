import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Deck, OPCard } from '@/types/card';
import { v4 as uuidv4 } from 'uuid';

interface DeckStore {
  decks: Deck[];
  activeDeckId: string | null;
  createDeck: (name: string, leader: OPCard) => string;
  deleteDeck: (id: string) => void;
  addCard: (deckId: string, card: OPCard) => void;
  removeCard: (deckId: string, cardId: string) => void;
  setActiveDeck: (id: string) => void;
  getDeck: (id: string) => Deck | undefined;
}

const MAX_COPIES = 4; // 4 copies max per card (except leader)

export const useDeckStore = create<DeckStore>()(
  persist(
    (set, get) => ({
      decks: [],
      activeDeckId: null,

      createDeck: (name, leader) => {
        const id = uuidv4();
        const now = Date.now();
        const deck: Deck = {
          id,
          name,
          leader,
          cards: [],
          createdAt: now,
          updatedAt: now,
        };
        set((s) => ({ decks: [...s.decks, deck] }));
        return id;
      },

      deleteDeck: (id) =>
        set((s) => ({
          decks: s.decks.filter((d) => d.id !== id),
          activeDeckId: s.activeDeckId === id ? null : s.activeDeckId,
        })),

      addCard: (deckId, card) => {
        set((s) => ({
          decks: s.decks.map((d) => {
            if (d.id !== deckId) return d;
            const total = d.cards.reduce((acc, dc) => acc + dc.quantity, 0);
            if (total >= 50) return d; // deck full
            const existing = d.cards.find((dc) => dc.card.id === card.id);
            if (existing && existing.quantity >= MAX_COPIES) return d;
            const cards = existing
              ? d.cards.map((dc) =>
                  dc.card.id === card.id ? { ...dc, quantity: dc.quantity + 1 } : dc
                )
              : [...d.cards, { card, quantity: 1 }];
            return { ...d, cards, updatedAt: Date.now() };
          }),
        }));
      },

      removeCard: (deckId, cardId) => {
        set((s) => ({
          decks: s.decks.map((d) => {
            if (d.id !== deckId) return d;
            const cards = d.cards
              .map((dc) =>
                dc.card.id === cardId ? { ...dc, quantity: dc.quantity - 1 } : dc
              )
              .filter((dc) => dc.quantity > 0);
            return { ...d, cards, updatedAt: Date.now() };
          }),
        }));
      },

      setActiveDeck: (id) => set({ activeDeckId: id }),
      getDeck: (id) => get().decks.find((d) => d.id === id),
    }),
    { name: 'opcg-decks' }
  )
);
