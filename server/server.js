const http = require('http');
const { Server } = require('socket.io');
const env = require('./config/env');
const { connectDB, disconnectDB, isUsingMemoryDb } = require('./config/db');
const app = require('./app');
const { initSocket } = require('./sockets/socketHandler');
const { setSocketIO } = require('./services/notificationService');
const { startAuctionCron, stopAuctionCron } = require('./services/cronService');
const User = require('./models/User');
const { seedDatabase } = require('./seed/seedData');

let serverInstance = null;
let isBootstrapping = false;

async function bootstrap() {
  if (serverInstance || isBootstrapping) {
    return serverInstance;
  }
  isBootstrapping = true;

  try {
    // 1. Ensure database connection completes before starting HTTP/Socket.io server
    await connectDB();

    // Auto-seed only when running on in-memory DB (tests) and database is empty
    if (isUsingMemoryDb()) {
      const userCount = await User.countDocuments();
      if (userCount === 0) {
        console.log('[SEED] Empty in-memory database detected. Auto-seeding demo data...');
        await seedDatabase({ silent: false });
      }
    }

    // 2. Create HTTP + Socket.io server
    const server = http.createServer(app);
    const io = new Server(server, {
      cors: {
        origin: [env.CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
        credentials: true,
      },
    });

    setSocketIO(io);
    initSocket(io);
    startAuctionCron();

    // 3. Handle listen errors (e.g., EADDRINUSE) gracefully before listening
    await new Promise((resolve, reject) => {
      server.once('error', (err) => {
        if (err.code === 'EADDRINUSE') {
          console.error(
            `[SERVER] Port ${env.PORT} is already in use. Another server instance may already be running. ` +
              `Stop the existing process or set a different PORT in server/.env.`
          );
        } else {
          console.error(`[SERVER] Failed to bind port ${env.PORT}:`, err.message);
        }
        stopAuctionCron();
        reject(err);
      });

      server.listen(env.PORT, () => {
        serverInstance = server;
        console.log(`[SERVER] BidNest API & Socket.io running on http://localhost:${env.PORT}`);
        resolve(server);
      });
    });

    const shutdown = async (signal) => {
      console.log(`[SERVER] Received ${signal}. Shutting down gracefully...`);
      stopAuctionCron();
      io.close();
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));

    return server;
  } finally {
    isBootstrapping = false;
  }
}

if (require.main === module) {
  bootstrap().catch((err) => {
    console.error('[SERVER] Startup aborted:', err.message);
    process.exit(1);
  });
}

module.exports = { bootstrap };
