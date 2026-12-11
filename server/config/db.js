const mongoose = require('mongoose');
const dns = require('dns');
const fs = require('fs');
const path = require('path');
const env = require('./env');

let memoryServer = null;
let usingMemoryDb = false;

/**
 * Redact credentials from a MongoDB URI before logging.
 */
function redactUri(uri = '') {
  return uri.replace(/(mongodb(?:\+srv)?:\/\/)([^:@]+):([^@]+)@/, '$1***:***@');
}

/**
 * Ensure SRV DNS lookups do not fail with ECONNREFUSED on Windows when Node's
 * default c-ares DNS server resolves to localhost (127.0.0.1 / ::1).
 */
function ensureSrvDnsResolution(uri) {
  if (!uri || !uri.startsWith('mongodb+srv://')) return;
  const currentServers = dns.getServers();
  const onlyLoopback =
    currentServers.length > 0 &&
    currentServers.every((s) => s === '127.0.0.1' || s === '::1');
  if (onlyLoopback) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    console.log('[DB] Loopback DNS detected; configured public DNS (8.8.8.8, 1.1.1.1) for Atlas SRV lookup.');
  }
}

/**
 * Determine if the URI omits a database path so we can default to "bidnest".
 */
function hasExplicitDbName(uri = '') {
  const withoutQuery = uri.split('?')[0];
  const afterProtocol = withoutQuery.replace(/^mongodb(?:\+srv)?:\/\//, '');
  const slashIdx = afterProtocol.indexOf('/');
  if (slashIdx === -1) return false;
  const dbSegment = afterProtocol.slice(slashIdx + 1).trim();
  return dbSegment.length > 0;
}

/**
 * Find an existing local mongod binary if installed, so mongodb-memory-server
 * starts instantaneously in automated tests.
 */
function findSystemMongod() {
  if (process.platform === 'win32') {
    const baseDir = 'C:\\Program Files\\MongoDB\\Server';
    if (fs.existsSync(baseDir)) {
      const versions = fs.readdirSync(baseDir).sort().reverse();
      for (const ver of versions) {
        const candidate = path.join(baseDir, ver, 'bin', 'mongod.exe');
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }
  return null;
}

/**
 * Connect to MongoDB using MONGODB_URI.
 * In normal development and production, Atlas/MongoDB connection failures throw
 * instead of silently falling back to mongodb-memory-server.
 * In-memory MongoDB is reserved strictly for automated tests (NODE_ENV === 'test').
 */
async function connectDB(customUri) {
  if (mongoose.connection.readyState === 1) {
    return { usingMemoryDb };
  }

  const targetUri = (customUri || env.MONGODB_URI || '').trim();
  const isTestEnv = process.env.NODE_ENV === 'test';

  if (targetUri) {
    ensureSrvDnsResolution(targetUri);
    const connectOptions = {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
      family: 4,
    };
    if (!hasExplicitDbName(targetUri)) {
      connectOptions.dbName = 'bidnest';
    }

    try {
      await mongoose.connect(targetUri, connectOptions);
      usingMemoryDb = false;
      console.log(`[DB] Connected to MongoDB: ${redactUri(targetUri)} (db: ${mongoose.connection.name})`);
      return { usingMemoryDb };
    } catch (err) {
      console.error(`[DB] Failed to connect to MONGODB_URI (${redactUri(targetUri)}): ${err.message}`);
      if (
        targetUri.startsWith('mongodb+srv://') &&
        /timed out|Could not connect to any servers/i.test(err.message)
      ) {
        console.error(
          '[DB] Hint: Ensure Atlas Network Access allows your IP, Cluster0 is not paused, and outbound TCP port 27017 is not blocked by your network/firewall/ISP.'
        );
      }
      if (!isTestEnv) {
        throw err;
      }
      console.warn('[DB] Test environment detected. Falling back to mongodb-memory-server...');
    }
  } else {
    if (!isTestEnv) {
      throw new Error('MONGODB_URI is not configured in server/.env.');
    }
    console.log('[DB] Test environment without MONGODB_URI. Starting mongodb-memory-server...');
  }

  const { MongoMemoryServer } = require('mongodb-memory-server');
  const systemBinary = findSystemMongod();
  const options = { instance: { dbName: 'bidnest' } };
  if (systemBinary) {
    options.binary = { systemBinary };
    options.instance.storageEngine = 'wiredTiger';
  }

  memoryServer = await MongoMemoryServer.create(options);
  const memUri = memoryServer.getUri();
  await mongoose.connect(memUri);
  usingMemoryDb = true;
  console.log(`[DB] Connected to in-memory MongoDB at ${memUri}`);
  return { usingMemoryDb };
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

function isUsingMemoryDb() {
  return usingMemoryDb;
}

module.exports = { connectDB, disconnectDB, isUsingMemoryDb, findSystemMongod };
