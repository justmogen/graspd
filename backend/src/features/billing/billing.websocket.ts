import { Server, type Socket } from 'socket.io';
import { type Server as HTTPServer } from 'http';
// Socket type is available from Server import

// Export a function to initialize websocket
let io: Server | null = null;

export function initWebsocket(server: HTTPServer) {
  io = new Server(server, {
    cors: {
      origin: '*', // restrict in production
    },
  });

  io.on('connection', (socket: Socket) => {
    console.log('Client connected:', socket.id);

    socket.on('join_payment', (reference: string) => {
      void socket.join(reference);
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });

  return io;
}

// Helper to emit payment updates
export function emitPaymentUpdate(reference: string, state: string) {
  if (io) {
    io.to(reference).emit('payment_update', state);
  }
}
