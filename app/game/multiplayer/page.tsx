'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { useDeckStore } from '@/store/deckStore';
import { useGameStore } from '@/store/gameStore';
import GameBoard from '@/components/game-board/GameBoard';
import { AttackTarget, GameState, PlayerID } from '@/types/game';

type LobbyState = 'idle' | 'creating' | 'joining' | 'waiting' | 'in_game';

export default function MultiplayerPage() {
  const router = useRouter();
  const { decks } = useDeckStore();
  const { game, setGame, clearGame } = useGameStore();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [lobbyState, setLobbyState] = useState<LobbyState>('idle');
  const [roomId, setRoomId] = useState('');
  const [joinRoomId, setJoinRoomId] = useState('');
  const [playerName, setPlayerName] = useState('Player');
  const [selectedDeckId, setSelectedDeckId] = useState(decks[0]?.id ?? '');
  const [myPlayerId, setMyPlayerId] = useState<PlayerID>('player1');
  const [error, setError] = useState('');

  useEffect(() => {
    return () => { socket?.disconnect(); clearGame(); };
  }, []);

  function connectSocket() {
    const s = io(window.location.origin, { path: '/api/socket' });
    setSocket(s);

    s.on('room_created', ({ roomId }: { roomId: string }) => {
      setRoomId(roomId);
      setLobbyState('waiting');
    });

    s.on('joined_room', ({ playerId }: { playerId: PlayerID }) => {
      setMyPlayerId(playerId);
    });

    s.on('game_start', () => {
      setLobbyState('in_game');
    });

    s.on('game_state', (state: GameState) => {
      setGame(state);
    });

    s.on('player_disconnected', () => {
      setError('Opponent disconnected.');
    });

    s.on('error', ({ message }: { message: string }) => {
      setError(message);
    });

    return s;
  }

  function handleCreate() {
    const deck = decks.find((d) => d.id === selectedDeckId);
    if (!deck) { setError('Select a deck first'); return; }
    const s = connectSocket();
    setLobbyState('creating');
    const humanDeck = deck.cards.flatMap(({ card, quantity }) =>
      Array.from({ length: quantity }, () => card)
    );
    s.emit('create_room', { playerName, leader: deck.leader, deck: humanDeck });
    setMyPlayerId('player1');
  }

  function handleJoin() {
    const deck = decks.find((d) => d.id === selectedDeckId);
    if (!deck) { setError('Select a deck first'); return; }
    if (!joinRoomId.trim()) { setError('Enter a room code'); return; }
    const s = connectSocket();
    const humanDeck = deck.cards.flatMap(({ card, quantity }) =>
      Array.from({ length: quantity }, () => card)
    );
    s.emit('join_room', { roomId: joinRoomId.trim().toUpperCase(), playerName, leader: deck.leader, deck: humanDeck });
    setLobbyState('joining');
  }

  function sendAction(action: object) {
    socket?.emit('game_action', { roomId, action });
  }

  if (lobbyState === 'in_game' && game) {
    return (
      <div className="h-screen overflow-hidden">
        <GameBoard
          game={game}
          humanPlayer={myPlayerId}
          onNextPhase={() => sendAction({ type: 'NEXT_PHASE' })}
          onPlayCard={(id) => sendAction({ type: 'PLAY_CARD', instanceId: id })}
          onAttachDon={(targetId, amount) => sendAction({ type: 'ATTACH_DON', targetId, amount })}
          onDeclareAttack={(attackerId, target) => sendAction({ type: 'DECLARE_ATTACK', attackerId, target })}
          onCounter={(counterCardId) => sendAction({ type: 'COUNTER', counterCardId })}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center px-4 gap-6">
      <button onClick={() => router.push('/')} className="absolute top-4 left-4 text-gray-400 hover:text-white text-sm">
        ← Back
      </button>

      <h1 className="text-white text-2xl font-bold">Multiplayer</h1>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      {lobbyState === 'waiting' && (
        <div className="text-center">
          <p className="text-gray-400 mb-2">Room created! Share this code with your friend:</p>
          <div className="text-4xl font-black text-yellow-400 tracking-widest mb-4">{roomId}</div>
          <p className="text-gray-500 text-sm animate-pulse">Waiting for opponent...</p>
        </div>
      )}

      {(lobbyState === 'idle' || lobbyState === 'creating' || lobbyState === 'joining') && (
        <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-sm space-y-4">
          <div>
            <label className="text-gray-400 text-sm block mb-1">Your Name</label>
            <input
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              className="w-full bg-gray-800 text-white text-sm px-3 py-2 rounded border border-gray-600 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-gray-400 text-sm block mb-1">Select Deck</label>
            {decks.length === 0 ? (
              <button onClick={() => router.push('/deck-builder')} className="text-blue-400 text-sm underline">
                Build a deck first →
              </button>
            ) : (
              <select
                value={selectedDeckId}
                onChange={(e) => setSelectedDeckId(e.target.value)}
                className="w-full bg-gray-800 text-white text-sm px-3 py-2 rounded border border-gray-600 focus:outline-none"
              >
                {decks.map((d) => (
                  <option key={d.id} value={d.id}>{d.name} ({d.leader.name})</option>
                ))}
              </select>
            )}
          </div>

          <button
            onClick={handleCreate}
            disabled={!selectedDeckId}
            className="w-full bg-green-700 hover:bg-green-600 disabled:opacity-40 text-white py-2 rounded transition-colors font-bold"
          >
            Create Room
          </button>

          <div className="flex gap-2">
            <input
              value={joinRoomId}
              onChange={(e) => setJoinRoomId(e.target.value.toUpperCase())}
              placeholder="Room code..."
              maxLength={6}
              className="flex-1 bg-gray-800 text-white text-sm px-3 py-2 rounded border border-gray-600 focus:outline-none focus:border-blue-500 uppercase tracking-widest"
            />
            <button
              onClick={handleJoin}
              disabled={!selectedDeckId || !joinRoomId}
              className="bg-purple-700 hover:bg-purple-600 disabled:opacity-40 text-white px-4 py-2 rounded transition-colors font-bold"
            >
              Join
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
