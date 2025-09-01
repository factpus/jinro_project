import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import { SocketEventHandler } from './SocketEventHandler';
import cors from 'cors';

const app = express();
// CORS: デプロイ環境では CLIENT_ORIGIN (カンマ区切り可) を設定
const clientOriginEnv = process.env.CLIENT_ORIGIN;
const allowedOrigins = clientOriginEnv
  ? clientOriginEnv.split(',').map(o => o.trim())
  : undefined;
app.use(cors({ origin: allowedOrigins ?? true }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: allowedOrigins ?? '*',
    methods: ['GET', 'POST']
  }
});

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);
  new SocketEventHandler(io, socket).registerHandlers();
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
