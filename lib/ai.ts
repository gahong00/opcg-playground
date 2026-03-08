/**
 * Medium-difficulty AI opponent for OPCG.
 *
 * Strategy:
 * 1. Main phase: play the highest-cost affordable character
 * 2. Attack: use any untapped character/leader to attack
 *    - prioritize attacking characters over leader
 *    - target the weakest character first, then leader
 * 3. Counter: defend if the incoming attack would KO leader with low life
 */

import {
  GameState,
  PlayerID,
  CardInstance,
  AttackTarget,
} from '@/types/game';
import {
  nextPhase,
  playCard,
  declareAttack,
  resolveCounter,
  opponent,
} from './gameEngine';

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function runAITurn(
  state: GameState,
  aiId: PlayerID,
  onStateUpdate: (s: GameState) => void
): Promise<GameState> {
  let s = state;

  // Helper to update and pause for UX
  async function update(next: GameState, delay = 600): Promise<GameState> {
    s = next;
    onStateUpdate(s);
    await sleep(delay);
    return s;
  }

  if (s.activePlayer !== aiId) return s;

  // Refresh phase
  if (s.phase === 'refresh') s = await update(nextPhase(s));
  // Draw phase
  if (s.phase === 'draw') s = await update(nextPhase(s));
  // DON phase
  if (s.phase === 'don') s = await update(nextPhase(s));

  // Main phase — play cards
  if (s.phase === 'main') {
    const player = s.players[aiId];
    // Sort hand by cost descending, play what we can afford
    const playable = [...player.hand]
      .filter(
        (c) =>
          (c.card.category === 'Character' || c.card.category === 'Event') &&
          player.activeDon >= (c.card.cost ?? 0)
      )
      .sort((a, b) => (b.card.cost ?? 0) - (a.card.cost ?? 0));

    for (const card of playable) {
      if (s.result) break;
      const cur = s.players[aiId];
      if (cur.activeDon >= (card.card.cost ?? 0)) {
        s = await update(playCard(s, aiId, card.instanceId));
      }
    }

    // Attack phase within main
    const opp = opponent(aiId);
    let didAttack = true;
    while (didAttack && !s.result) {
      didAttack = false;
      const ap = s.players[aiId];
      // Collect untapped attackers (leader + field)
      const attackers: CardInstance[] = [];
      if (!ap.leader.tapped) attackers.push(ap.leader);
      attackers.push(...ap.field.filter((c) => !c.tapped));

      if (attackers.length === 0) break;

      const attacker = attackers[0];
      const oppPlayer = s.players[opp];

      // Choose target: weakest character, or leader if no characters
      let target: AttackTarget;
      if (oppPlayer.field.length > 0) {
        const weakest = [...oppPlayer.field].sort(
          (a, b) => (a.card.power ?? 0) - (b.card.power ?? 0)
        )[0];
        const atkPower = (attacker.card.power ?? 0) + attacker.attachedDon * 1000;
        const defPower = (weakest.card.power ?? 0) + weakest.attachedDon * 1000;
        // Only attack character if we can beat it, otherwise go for leader
        if (atkPower >= defPower) {
          target = { type: 'character', instanceId: weakest.instanceId };
        } else {
          target = { type: 'leader' };
        }
      } else {
        target = { type: 'leader' };
      }

      s = await update(declareAttack(s, aiId, attacker.instanceId, target));
      // AI doesn't counter its own attacks
      if (s.isCounterPhase && s.counteringPlayer === opp) {
        // Human player counters — wait (this shouldn't happen in AI vs human mid-turn)
        // For AI vs AI or local modes, auto-pass counter
        if (s.mode !== 'multiplayer') {
          s = await update(resolveCounter(s, opp), 300);
        }
      }
      didAttack = true;
    }

    // End turn
    if (!s.result) {
      s = await update(nextPhase(s)); // end phase
    }
  }

  return s;
}

export function aiCounter(state: GameState, aiId: PlayerID): GameState {
  if (!state.isCounterPhase || state.counteringPlayer !== aiId) return state;

  const player = state.players[aiId];
  const attacker_player = state.players[opponent(aiId)];

  // Find attacker power
  const atkCard =
    attacker_player.leader.instanceId === state.attackingCard
      ? attacker_player.leader
      : attacker_player.field.find((c) => c.instanceId === state.attackingCard);

  const atkPower = (atkCard?.card.power ?? 0) + (atkCard?.attachedDon ?? 0) * 1000;

  // If attack targets leader, consider countering if low on life
  if (state.attackTarget?.type === 'leader' && player.lifeCards.length <= 2) {
    const defPower = (player.leader.card.power ?? 0) + player.leader.attachedDon * 1000;
    if (atkPower > defPower) {
      // Find a counter card
      const counterCard = player.hand.find((c) => (c.card.counter ?? 0) > 0);
      if (counterCard) {
        return resolveCounter(state, aiId, counterCard.instanceId);
      }
    }
  }

  // Default: don't counter
  return resolveCounter(state, aiId);
}
