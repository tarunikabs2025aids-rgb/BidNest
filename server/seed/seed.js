const { connectDB, disconnectDB, isUsingMemoryDb } = require('../config/db');
const { seedDatabase } = require('./seedData');

async function run() {
  try {
    await connectDB();
    if (isUsingMemoryDb()) {
      console.log(
        '[SEED] Note: Local MongoDB is not running, so seed verified against mongodb-memory-server. When starting the server without local MongoDB, server.js auto-seeds on boot!'
      );
    }
    await seedDatabase({ silent: false });
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('[SEED] Failed:', err);
    await disconnectDB();
    process.exit(1);
  }
}

run();
