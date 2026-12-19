const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const env = require('./config/env');
const { initChatSocket } = require('./sockets/chatSocket');
const { syncDatabase } = require('./models');

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: env.clientUrl,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.set('io', io);
initChatSocket(io);

async function start() {
  try {
    await syncDatabase({ seedIfEmpty: true });
    server.listen(env.port, () => {
      console.log(`MarketSphere API + Socket.IO running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to initialize database models and start server:', err);
    process.exit(1);
  }
}

start();
