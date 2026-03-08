import { OPCard } from './card';

export type GamePhase =
  | 'refresh'
  | 'draw'
  | 'don'
  | 'main'
  | 'end';

export type PlayerID = 'player1' | 'player2';

export interface CardInstance {
  instanceId: string;
  card: OPCard;
  // board state
  tapped: boolean;
  attachedDon: number; // DON!! cards attached to this character
  location: CardLocation;
}

export type CardLocation =
  | 'deck'
  | 'hand'
  | 'field'
  | 'trash'
  | 'life'
  | 'don_deck'
  | 'don_area'
  | 'leader';

export interface PlayerState {
  id: PlayerID;
  name: string;
  leader: CardInstance;
  deck: CardInstance[];
  hand: CardInstance[];
  field: CardInstance[]; // characters on field
  trash: CardInstance[];
  lifeCards: CardInstance[];
  donDeck: CardInstance[]; // remaining DON!!
  donArea: CardInstance[]; // DON!! in play (active + rested)
  activeDon: number; // available DON!! to spend this turn
}

export type GameResult = {
  winner: PlayerID;
  reason: 'leader_ko' | 'deck_out';
} | null;

export interface AttackTarget {
  type: 'leader' | 'character';
  instanceId?: string; // if character
}

export interface GameState {
  id: string;
  phase: GamePhase;
  turn: number;
  activePlayer: PlayerID;
  players: Record<PlayerID, PlayerState>;
  result: GameResult;
  log: string[];
  mode: 'ai' | 'multiplayer' | 'local';
  // attack tracking
  attackingCard?: string; // instanceId of attacking card
  attackTarget?: AttackTarget;
  isCounterPhase: boolean;
  counteringPlayer?: PlayerID;
}

export type GameAction =
  | { type: 'NEXT_PHASE' }
  | { type: 'PLAY_CARD'; instanceId: string; donCost?: number }
  | { type: 'ATTACH_DON'; characterInstanceId: string; amount: number }
  | { type: 'ATTACK'; attackerInstanceId: string; target: AttackTarget }
  | { type: 'COUNTER'; instanceId?: string } // play counter card or pass
  | { type: 'ACTIVATE_EFFECT'; instanceId: string }
  | { type: 'END_TURN' };
