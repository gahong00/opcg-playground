import { v4 as uuidv4 } from 'uuid';
import { OPCard } from '@/types/card';
import {
  GameState,
  PlayerState,
  PlayerID,
  CardInstance,
  GamePhase,
  AttackTarget,
  CardLocation,
} from '@/types/game';

// ── Helpers ──────────────────────────────────────────────────────────────────

function makeInstance(card: OPCard, location: CardLocation): CardInstance {
  return {
    instanceId: uuidv4(),
    card,
    tapped: false,
    attachedDon: 0,
    location,
  };
}

function makeDonDeck(): CardInstance[] {
  // 10 DON!! cards
  return Array.from({ length: 10 }, () =>
    makeInstance(
      {
        id: 'DON',
        name: 'DON!!',
        pack: 'base',
        rarity: 'Common',
        category: 'Don',
        colors: [],
      },
      'don_deck'
    )
  );
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function drawCards(player: PlayerState, n: number): PlayerState {
  const drawn = player.deck.slice(0, n).map((c) => ({ ...c, location: 'hand' as CardLocation }));
  return {
    ...player,
    deck: player.deck.slice(n),
    hand: [...player.hand, ...drawn],
  };
}

function log(state: GameState, msg: string): GameState {
  return { ...state, log: [...state.log, msg] };
}

// ── Init ──────────────────────────────────────────────────────────────────────

export function createGame(
  gameId: string,
  p1Name: string,
  p1Leader: OPCard,
  p1Deck: OPCard[],
  p2Name: string,
  p2Leader: OPCard,
  p2Deck: OPCard[],
  mode: GameState['mode']
): GameState {
  function buildPlayer(id: PlayerID, name: string, leader: OPCard, deckCards: OPCard[]): PlayerState {
    const leaderInst = makeInstance(leader, 'leader');
    leaderInst.tapped = false;
    const shuffled = shuffle(deckCards.map((c) => makeInstance(c, 'deck')));
    const life = leader.life ?? 5;
    const lifeCards = shuffled.splice(0, life).map((c) => ({ ...c, location: 'life' as CardLocation }));
    // draw 5
    const hand = shuffled.splice(0, 5).map((c) => ({ ...c, location: 'hand' as CardLocation }));
    return {
      id,
      name,
      leader: leaderInst,
      deck: shuffled,
      hand,
      field: [],
      trash: [],
      lifeCards,
      donDeck: makeDonDeck(),
      donArea: [],
      activeDon: 0,
    };
  }

  const players: GameState['players'] = {
    player1: buildPlayer('player1', p1Name, p1Leader, p1Deck),
    player2: buildPlayer('player2', p2Name, p2Leader, p2Deck),
  };

  // Player 1 goes first; in OPCG p1 gets 1 DON on first turn, p2 gets 2
  let state: GameState = {
    id: gameId,
    phase: 'refresh',
    turn: 1,
    activePlayer: 'player1',
    players,
    result: null,
    log: ['Game started! Player 1 goes first.'],
    mode,
    isCounterPhase: false,
  };

  // Initial DON for player1 (turn 1: 1 DON)
  state = addDon(state, 'player1', 1);
  return state;
}

// ── DON!! ─────────────────────────────────────────────────────────────────────

function addDon(state: GameState, playerId: PlayerID, amount: number): GameState {
  const player = state.players[playerId];
  const take = Math.min(amount, player.donDeck.length);
  const newDon = player.donDeck.slice(0, take).map((c) => ({ ...c, location: 'don_area' as CardLocation }));
  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: {
        ...player,
        donDeck: player.donDeck.slice(take),
        donArea: [...player.donArea, ...newDon],
        activeDon: player.activeDon + take,
      },
    },
  };
}

// ── Phase transitions ─────────────────────────────────────────────────────────

export function nextPhase(state: GameState): GameState {
  if (state.result) return state;

  const phases: GamePhase[] = ['refresh', 'draw', 'don', 'main', 'end'];
  const idx = phases.indexOf(state.phase);

  if (state.phase === 'end') {
    return startNextTurn(state);
  }

  const next = phases[idx + 1];
  let newState: GameState = { ...state, phase: next };

  const ap = state.activePlayer;

  if (next === 'draw') {
    newState = drawCards_phase(newState, ap);
  } else if (next === 'don') {
    newState = don_phase(newState, ap);
  }

  return newState;
}

function drawCards_phase(state: GameState, playerId: PlayerID): GameState {
  const player = state.players[playerId];
  if (player.deck.length === 0) {
    return {
      ...log(state, `${player.name} has no cards to draw — deck out!`),
      result: { winner: opponent(playerId), reason: 'deck_out' },
    };
  }
  const updated = drawCards(player, 1);
  return log(
    { ...state, players: { ...state.players, [playerId]: updated } },
    `${player.name} draws a card.`
  );
}

function don_phase(state: GameState, playerId: PlayerID): GameState {
  // turn 1 p1 already got 1 DON during init; from turn 2 everyone gets 2
  const amount = state.turn === 1 && playerId === 'player1' ? 0 : 2;
  if (amount === 0) return state;
  const newState = addDon(state, playerId, amount);
  return log(newState, `${state.players[playerId].name} adds ${amount} DON!!.`);
}

function startNextTurn(state: GameState): GameState {
  const ap = state.activePlayer;
  const next = opponent(ap);

  // refresh: untap leader, characters, and DON!! for the new active player
  let player = state.players[next];
  const refreshedLeader = { ...player.leader, tapped: false };
  const refreshedField = player.field.map((c) => ({ ...c, tapped: false }));
  // refresh all DON!! (make them all active again)
  const refreshedDonArea = player.donArea.map((c) => ({ ...c, tapped: false }));
  const activeDon = refreshedDonArea.length;

  player = {
    ...player,
    leader: refreshedLeader,
    field: refreshedField,
    donArea: refreshedDonArea,
    activeDon,
  };

  return log(
    {
      ...state,
      phase: 'refresh',
      turn: state.turn + 1,
      activePlayer: next,
      players: { ...state.players, [next]: player },
    },
    `--- Turn ${state.turn + 1}: ${player.name}'s turn ---`
  );
}

// ── Play card ─────────────────────────────────────────────────────────────────

export function playCard(state: GameState, playerId: PlayerID, instanceId: string): GameState {
  if (state.phase !== 'main' || state.activePlayer !== playerId) return state;

  const player = state.players[playerId];
  const cardIdx = player.hand.findIndex((c) => c.instanceId === instanceId);
  if (cardIdx === -1) return state;

  const card = player.hand[cardIdx];
  const cost = card.card.cost ?? 0;

  if (player.activeDon < cost) {
    return log(state, `Not enough DON!! to play ${card.card.name}.`);
  }

  const newHand = player.hand.filter((_, i) => i !== cardIdx);

  if (card.card.category === 'Character') {
    const played = { ...card, location: 'field' as CardLocation, tapped: false };
    const updatedPlayer = {
      ...player,
      hand: newHand,
      field: [...player.field, played],
      activeDon: player.activeDon - cost,
    };
    return log(
      { ...state, players: { ...state.players, [playerId]: updatedPlayer } },
      `${player.name} plays ${card.card.name} (cost ${cost}).`
    );
  }

  if (card.card.category === 'Event') {
    // Events go to trash after resolution (simplified: just trash them)
    const trashed = { ...card, location: 'trash' as CardLocation };
    const updatedPlayer = {
      ...player,
      hand: newHand,
      trash: [...player.trash, trashed],
      activeDon: player.activeDon - cost,
    };
    return log(
      { ...state, players: { ...state.players, [playerId]: updatedPlayer } },
      `${player.name} plays event ${card.card.name}.`
    );
  }

  if (card.card.category === 'Stage') {
    const staged = { ...card, location: 'field' as CardLocation };
    const updatedPlayer = {
      ...player,
      hand: newHand,
      field: [...player.field, staged],
      activeDon: player.activeDon - cost,
    };
    return log(
      { ...state, players: { ...state.players, [playerId]: updatedPlayer } },
      `${player.name} plays stage ${card.card.name}.`
    );
  }

  return state;
}

// ── Attach DON!! ──────────────────────────────────────────────────────────────

export function attachDon(
  state: GameState,
  playerId: PlayerID,
  targetInstanceId: string,
  amount: number
): GameState {
  if (state.phase !== 'main' || state.activePlayer !== playerId) return state;

  const player = state.players[playerId];
  if (player.activeDon < amount) return log(state, 'Not enough active DON!!.');

  // Can attach to leader or field characters
  let updated = { ...player };
  if (player.leader.instanceId === targetInstanceId) {
    updated = {
      ...updated,
      leader: { ...player.leader, attachedDon: player.leader.attachedDon + amount },
      activeDon: player.activeDon - amount,
    };
  } else {
    const ci = player.field.findIndex((c) => c.instanceId === targetInstanceId);
    if (ci === -1) return state;
    const char = player.field[ci];
    const newField = [...player.field];
    newField[ci] = { ...char, attachedDon: char.attachedDon + amount };
    updated = { ...updated, field: newField, activeDon: player.activeDon - amount };
  }

  return log(
    { ...state, players: { ...state.players, [playerId]: updated } },
    `${player.name} attaches ${amount} DON!! to ${targetInstanceId}.`
  );
}

// ── Attack ────────────────────────────────────────────────────────────────────

export function declareAttack(
  state: GameState,
  attackerId: PlayerID,
  attackerInstanceId: string,
  target: AttackTarget
): GameState {
  if (state.phase !== 'main' || state.activePlayer !== attackerId) return state;

  const player = state.players[attackerId];
  let attacker: CardInstance | undefined;

  if (player.leader.instanceId === attackerInstanceId) {
    attacker = player.leader;
  } else {
    attacker = player.field.find((c) => c.instanceId === attackerInstanceId);
  }

  if (!attacker || attacker.tapped) return log(state, 'Attacker is already tapped or invalid.');

  // Tap the attacker
  let updated = { ...player };
  if (player.leader.instanceId === attackerInstanceId) {
    updated = { ...updated, leader: { ...player.leader, tapped: true } };
  } else {
    updated = {
      ...updated,
      field: player.field.map((c) =>
        c.instanceId === attackerInstanceId ? { ...c, tapped: true } : c
      ),
    };
  }

  const newState: GameState = {
    ...log({ ...state, players: { ...state.players, [attackerId]: updated } },
      `${player.name} attacks with ${attacker.card.name}!`),
    attackingCard: attackerInstanceId,
    attackTarget: target,
    isCounterPhase: true,
    counteringPlayer: opponent(attackerId),
  };

  return newState;
}

export function resolveCounter(
  state: GameState,
  defenderId: PlayerID,
  counterCardInstanceId?: string
): GameState {
  if (!state.isCounterPhase || state.counteringPlayer !== defenderId) return state;

  const attackerId = opponent(defenderId) as PlayerID;
  const attacker_player = state.players[attackerId];
  const defender = state.players[defenderId];

  // Find attacker
  let attackerCard: CardInstance | undefined;
  if (attacker_player.leader.instanceId === state.attackingCard) {
    attackerCard = attacker_player.leader;
  } else {
    attackerCard = attacker_player.field.find((c) => c.instanceId === state.attackingCard);
  }
  if (!attackerCard) return state;

  const attackPower = (attackerCard.card.power ?? 0) + attackerCard.attachedDon * 1000;

  let counterPower = 0;
  let newDefender = { ...defender };

  if (counterCardInstanceId) {
    const ci = defender.hand.findIndex((c) => c.instanceId === counterCardInstanceId);
    if (ci !== -1) {
      const cc = defender.hand[ci];
      counterPower = cc.card.counter ?? 0;
      newDefender = {
        ...newDefender,
        hand: defender.hand.filter((_, i) => i !== ci),
        trash: [...defender.trash, { ...cc, location: 'trash' as CardLocation }],
      };
    }
  }

  // Find defender power
  let defenderCard: CardInstance | undefined;
  let defenderPower = 0;
  if (state.attackTarget?.type === 'leader') {
    defenderCard = defender.leader;
    defenderPower = (defender.leader.card.power ?? 0) + defender.leader.attachedDon * 1000 + counterPower;
  } else if (state.attackTarget?.instanceId) {
    defenderCard = defender.field.find((c) => c.instanceId === state.attackTarget?.instanceId);
    defenderPower = (defenderCard?.card.power ?? 0) + (defenderCard?.attachedDon ?? 0) * 1000 + counterPower;
  }

  let newState: GameState = {
    ...state,
    players: { ...state.players, [defenderId]: newDefender },
    isCounterPhase: false,
    counteringPlayer: undefined,
    attackingCard: undefined,
    attackTarget: undefined,
  };

  if (attackPower > defenderPower) {
    // Attack succeeds
    if (state.attackTarget?.type === 'leader') {
      // Defender loses a life card
      if (newDefender.lifeCards.length === 0) {
        newState = {
          ...log(newState, `${defender.name}'s leader is KO'd!`),
          result: { winner: attackerId, reason: 'leader_ko' },
        };
      } else {
        const lifeCard = newDefender.lifeCards[newDefender.lifeCards.length - 1];
        const addToHand = { ...lifeCard, location: 'hand' as CardLocation };
        const updatedDefender = {
          ...newDefender,
          lifeCards: newDefender.lifeCards.slice(0, -1),
          hand: [...newDefender.hand, addToHand],
        };
        newState = log(
          { ...newState, players: { ...newState.players, [defenderId]: updatedDefender } },
          `${defender.name} loses a life card! (${updatedDefender.lifeCards.length} remaining)`
        );
      }
    } else if (state.attackTarget?.instanceId) {
      // KO the character
      const ci = newDefender.field.findIndex((c) => c.instanceId === state.attackTarget?.instanceId);
      if (ci !== -1) {
        const ko = newDefender.field[ci];
        const updatedDefender = {
          ...newDefender,
          field: newDefender.field.filter((_, i) => i !== ci),
          trash: [...newDefender.trash, { ...ko, location: 'trash' as CardLocation }],
        };
        newState = log(
          { ...newState, players: { ...newState.players, [defenderId]: updatedDefender } },
          `${ko.card.name} is KO'd!`
        );
      }
    }
  } else {
    newState = log(newState, 'Attack blocked!');
  }

  return newState;
}

// ── Util ──────────────────────────────────────────────────────────────────────

export function opponent(id: PlayerID): PlayerID {
  return id === 'player1' ? 'player2' : 'player1';
}

export function canPlayCard(state: GameState, playerId: PlayerID, instanceId: string): boolean {
  if (state.phase !== 'main' || state.activePlayer !== playerId) return false;
  const player = state.players[playerId];
  const card = player.hand.find((c) => c.instanceId === instanceId);
  if (!card) return false;
  return player.activeDon >= (card.card.cost ?? 0);
}

export function canAttack(state: GameState, playerId: PlayerID, instanceId: string): boolean {
  if (state.phase !== 'main' || state.activePlayer !== playerId) return false;
  const player = state.players[playerId];
  const card =
    player.leader.instanceId === instanceId
      ? player.leader
      : player.field.find((c) => c.instanceId === instanceId);
  if (!card) return false;
  return !card.tapped;
}
