/**
 * Custom Next.js server with Socket.io for multiplayer support.
 * Run with: npx ts-node server.ts  (or npm run dev:socket)
 */
import { createServer } from 'http';
import { parse } from 'url';
import next from 'next';
import { Server as SocketIOServer } from 'socket.io';
import { createGame, nextPhase, playCard, declareAttack, resolveCounter, attachDon } from './lib/gameEngine';
import { GameState, PlayerID, AttackTarget } from './types/game';
import { OPCard } from './types/card';
import { v4 as uuidv4 } from 'uuid';

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

const rooms = new Map<string, {
  gameState: GameState;
  players: { socket: string; playerId: PlayerID; name: string }[];
}>();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url!, true);
    handle(req, res, parsedUrl);
  });

  const io = new SocketIOServer(httpServer, {
    cors: { origin: '*' },
  });

  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    socket.on('create_room', ({ playerName, leader, deck }: { playerName: string; leader: OPCard; deck: OPCard[] }) => {
      const roomId = uuidv4().slice(0, 6).toUpperCase();
      rooms.set(roomId, {
        gameState: null as unknown as GameState,
        players: [{ socket: socket.id, playerId: 'player1', name: playerName }],
      });
      socket.join(roomId);
      socket.emit('room_created', { roomId });
    });

    socket.on('join_room', ({ roomId, playerName, leader, deck }: {
      roomId: string; playerName: string; leader: OPCard; deck: OPCard[];
    }) => {
      const room = rooms.get(roomId);
      if (!room || room.players.length >= 2) {
        socket.emit('error', { message: 'Room full or not found' });
        return;
      }
      room.players.push({ socket: socket.id, playerId: 'player2', name: playerName });
      socket.join(roomId);

      // Need decks from both players — for simplicity store them
      // In production you'd track this properly
      socket.emit('joined_room', { roomId, playerId: 'player2' });
      io.to(roomId).emit('game_start', { message: 'Both players connected!' });
    });

    socket.on('game_action', ({ roomId, action }: { roomId: string; action: { type: string; [key: string]: unknown } }) => {
      const room = rooms.get(roomId);
      if (!room) return;

      let { gameState } = room;
      const playerInfo = room.players.find((p) => p.socket === socket.id);
      if (!playerInfo) return;
      const playerId = playerInfo.playerId;

      switch (action.type) {
        case 'NEXT_PHASE':
          gameState = nextPhase(gameState);
          break;
        case 'PLAY_CARD':
          gameState = playCard(gameState, playerId, action.instanceId as string);
          break;
        case 'DECLARE_ATTACK':
          gameState = declareAttack(gameState, playerId, action.attackerId as string, action.target as AttackTarget);
          break;
        case 'COUNTER':
          gameState = resolveCounter(gameState, playerId, action.counterCardId as string | undefined);
          break;
        case 'ATTACH_DON':
          gameState = attachDon(gameState, playerId, action.targetId as string, action.amount as number);
          break;
      }

      room.gameState = gameState;
      io.to(roomId).emit('game_state', gameState);
    });

    socket.on('disconnect', () => {
      // Clean up rooms
      for (const [roomId, room] of rooms.entries()) {
        if (room.players.some((p) => p.socket === socket.id)) {
          io.to(roomId).emit('player_disconnected');
          rooms.delete(roomId);
        }
      }
    });
  });

  const PORT = parseInt(process.env.PORT ?? '3000', 10);
  httpServer.listen(PORT, () => {
    console.log(`> Ready on http://localhost:${PORT}`);
  });
});
