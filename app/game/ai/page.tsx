'use client';
import { useEffect, useRef, useState, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useDeckStore } from '@/store/deckStore';
import { useGameStore } from '@/store/gameStore';
import { createGame } from '@/lib/gameEngine';
import { runAITurn, aiCounter } from '@/lib/ai';
import GameBoard from '@/components/game-board/GameBoard';
import { AttackTarget, PlayerID } from '@/types/game';
import { OPCard } from '@/types/card';
import { v4 as uuidv4 } from 'uuid';

function AIGameContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const deckId = searchParams.get('deckId');
  const { getDeck, decks } = useDeckStore();
  const { game, setGame, clearGame } = useGameStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const aiRunning = useRef(false);

  const humanPlayer: PlayerID = 'player1';
  const aiPlayer: PlayerID = 'player2';

  // Initialize game
  useEffect(() => {
    const deck = deckId ? getDeck(deckId) : decks[0];
    if (!deck) {
      setError('No deck found. Please build a deck first.');
      setLoading(false);
      return;
    }

    // Load all cards to build AI deck
    fetch('/api/cards')
      .then((r) => r.json())
      .then((allCards: OPCard[]) => {
        // Find a random leader for AI (matching first color of human)
        const humanColor = deck.leader.colors[0];
        const aiLeaders = allCards.filter(
          (c) => c.category === 'Leader' && c.colors.includes(humanColor)
        );
        const aiLeader = aiLeaders[Math.floor(Math.random() * aiLeaders.length)] ?? allCards.find((c) => c.category === 'Leader')!;

        // Build a simple AI deck: 50 characters of matching color, lowest cost first
        const aiColor = aiLeader.colors[0];
        const validCards = allCards.filter(
          (c) => c.category === 'Character' && c.colors.includes(aiColor)
        );
        const aiDeck: OPCard[] = [];
        for (const card of validCards) {
          for (let i = 0; i < 4 && aiDeck.length < 50; i++) {
            aiDeck.push(card);
          }
          if (aiDeck.length >= 50) break;
        }
        // Pad if needed
        while (aiDeck.length < 50 && validCards.length > 0) {
          aiDeck.push(validCards[0]);
        }

        // Flatten human deck
        const humanDeck: OPCard[] = [];
        for (const { card, quantity } of deck.cards) {
          for (let i = 0; i < quantity; i++) humanDeck.push(card);
        }

        const g = createGame(
          uuidv4(),
          'You',
          deck.leader,
          humanDeck,
          'AI Opponent',
          aiLeader,
          aiDeck,
          'ai'
        );
        setGame(g);
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to load card data');
        setLoading(false);
      });

    return () => clearGame();
  }, []);

  // AI turn runner
  useEffect(() => {
    if (!game || game.result || aiRunning.current) return;
    if (game.activePlayer !== aiPlayer) return;
    if (game.isCounterPhase && game.counteringPlayer === aiPlayer) {
      // Handle AI counter
      const newState = aiCounter(game, aiPlayer);
      setGame(newState);
      return;
    }
    if (game.phase !== 'refresh' && game.phase !== 'draw' && game.phase !== 'don' && game.phase !== 'main') return;

    aiRunning.current = true;
    runAITurn(game, aiPlayer, (s) => setGame(s)).then((finalState) => {
      setGame(finalState);
      aiRunning.current = false;
    });
  }, [game?.activePlayer, game?.phase, game?.isCounterPhase, game?.turn]);

  const handleNextPhase = useCallback(() => {
    if (!game) return;
    import('@/lib/gameEngine').then(({ nextPhase }) => setGame(nextPhase(game)));
  }, [game, setGame]);

  const handlePlayCard = useCallback((instanceId: string) => {
    if (!game) return;
    import('@/lib/gameEngine').then(({ playCard }) => setGame(playCard(game, humanPlayer, instanceId)));
  }, [game, setGame]);

  const handleAttachDon = useCallback((targetId: string, amount: number) => {
    if (!game) return;
    import('@/lib/gameEngine').then(({ attachDon }) => setGame(attachDon(game, humanPlayer, targetId, amount)));
  }, [game, setGame]);

  const handleDeclareAttack = useCallback((attackerId: string, target: AttackTarget) => {
    if (!game) return;
    import('@/lib/gameEngine').then(({ declareAttack }) => setGame(declareAttack(game, humanPlayer, attackerId, target)));
  }, [game, setGame]);

  const handleCounter = useCallback((counterCardId?: string) => {
    if (!game) return;
    import('@/lib/gameEngine').then(({ resolveCounter }) => {
      const newState = resolveCounter(game, humanPlayer, counterCardId);
      setGame(newState);
    });
  }, [game, setGame]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-950">
        <div className="text-white text-center">
          <div className="text-4xl mb-4 animate-spin">⚓</div>
          <p className="text-gray-400">Preparing the game...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gray-950 gap-4">
        <p className="text-red-400">{error}</p>
        <button onClick={() => router.push('/deck-builder')} className="bg-blue-600 text-white px-4 py-2 rounded">
          Go to Deck Builder
        </button>
      </div>
    );
  }

  if (!game) return null;

  return (
    <div className="h-screen overflow-hidden">
      <GameBoard
        game={game}
        humanPlayer={humanPlayer}
        onNextPhase={handleNextPhase}
        onPlayCard={handlePlayCard}
        onAttachDon={handleAttachDon}
        onDeclareAttack={handleDeclareAttack}
        onCounter={handleCounter}
      />
    </div>
  );
}

export default function AIGamePage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen bg-gray-950">
        <div className="text-white">Loading...</div>
      </div>
    }>
      <AIGameContent />
    </Suspense>
  );
}
