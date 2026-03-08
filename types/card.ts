export type CardCategory = 'Leader' | 'Character' | 'Event' | 'Stage' | 'Don';
export type CardRarity = 'Common' | 'Uncommon' | 'Rare' | 'SuperRare' | 'SecretRare' | 'Leader' | 'Promo';
export type CardColor = 'Red' | 'Green' | 'Blue' | 'Purple' | 'Black' | 'Yellow';
export type CardAttribute = 'Strike' | 'Slash' | 'Ranged' | 'Special' | 'Wisdom';

export interface OPCard {
  id: string;
  name: string;
  pack: string;
  rarity: CardRarity;
  category: CardCategory;
  colors: CardColor[];
  cost?: number;
  power?: number;
  counter?: number;
  attributes?: CardAttribute[];
  types?: string[];
  effect?: string;
  trigger?: string;
  life?: number; // Leader only
  imageUrl?: string;
}

export interface DeckCard {
  card: OPCard;
  quantity: number;
}

export interface Deck {
  id: string;
  name: string;
  leader: OPCard;
  cards: DeckCard[]; // 50 cards total
  createdAt: number;
  updatedAt: number;
}
