import { Server as SocketIOServer, type Socket } from 'socket.io';
import { type Server as HTTPServer } from 'http';
import { logger } from '../../platform/logging/logger.ts';

import { env } from '../../env.ts';

let io: SocketIOServer | null = null;

export function initWebsocket(server: HTTPServer) {
  io = new SocketIOServer(server, {
    cors: {
      origin: env.FRONTEND_URL,
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket: Socket) => {
    logger.info({ socketId: socket.id }, '[billing/ws] Client connected');

    socket.on('join_payment', (reference: string) => {
      void socket.join(reference);
    });

    socket.on('disconnect', () => {
      logger.info({ socketId: socket.id }, '[billing/ws] Client disconnected');
    });
  });

  return io;
}

export function emitPaymentUpdate(reference: string, state: string) {
  if (io) {
    io.to(reference).emit('payment_update', state);
  }
}
