import { OPCard, CardCategory, CardRarity, CardColor } from '@/types/card';

const PUNK_RECORDS_BASE =
  'https://raw.githubusercontent.com/buhbbl/punk-records/main/data/en';

interface RawCard {
  id: string;
  name: string;
  pack: string;
  rarity: string;
  category: string;
  colors: string[];
  cost?: number;
  power?: number;
  counter?: number;
  attributes?: string[];
  types?: string[];
  effect?: string;
  trigger?: string;
  life?: number;
  images?: { thumb?: string; full?: string };
}

function normalizeCard(raw: RawCard): OPCard {
  return {
    id: raw.id,
    name: raw.name,
    pack: raw.pack,
    rarity: raw.rarity as CardRarity,
    category: raw.category as CardCategory,
    colors: (raw.colors ?? []) as CardColor[],
    cost: raw.cost,
    power: raw.power,
    counter: raw.counter,
    attributes: raw.attributes as OPCard['attributes'],
    types: raw.types,
    effect: raw.effect,
    trigger: raw.trigger,
    life: raw.life,
    imageUrl: raw.images?.full ?? raw.images?.thumb,
  };
}

let cardCache: OPCard[] | null = null;

export async function fetchAllCards(): Promise<OPCard[]> {
  if (cardCache) return cardCache;

  // Fetch packs index
  const packsRes = await fetch(`${PUNK_RECORDS_BASE}/packs.json`, {
    next: { revalidate: 3600 },
  });
  if (!packsRes.ok) throw new Error('Failed to fetch packs');
  const packs: { id: string }[] = await packsRes.json();

  // Fetch each pack's cards in parallel
  const results = await Promise.allSettled(
    packs.map((pack) =>
      fetch(`${PUNK_RECORDS_BASE}/cards/${pack.id}.json`, {
        next: { revalidate: 3600 },
      }).then((r) => (r.ok ? r.json() : []))
    )
  );

  const allCards: OPCard[] = [];
  for (const result of results) {
    if (result.status === 'fulfilled') {
      const cards: RawCard[] = Array.isArray(result.value) ? result.value : [];
      allCards.push(...cards.map(normalizeCard));
    }
  }

  cardCache = allCards;
  return allCards;
}

export async function fetchCard(id: string): Promise<OPCard | null> {
  const cards = await fetchAllCards();
  return cards.find((c) => c.id === id) ?? null;
}

export function filterCards(
  cards: OPCard[],
  opts: {
    search?: string;
    colors?: string[];
    category?: string;
    cost?: number[];
    pack?: string;
  }
): OPCard[] {
  return cards.filter((card) => {
    if (opts.search) {
      const q = opts.search.toLowerCase();
      if (
        !card.name.toLowerCase().includes(q) &&
        !card.effect?.toLowerCase().includes(q) &&
        !card.types?.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
    }
    if (opts.colors?.length) {
      if (!card.colors.some((c) => opts.colors!.includes(c))) return false;
    }
    if (opts.category && card.category !== opts.category) return false;
    if (opts.cost?.length && card.cost !== undefined) {
      if (!opts.cost.includes(card.cost)) return false;
    }
    if (opts.pack && card.pack !== opts.pack) return false;
    return true;
  });
}
