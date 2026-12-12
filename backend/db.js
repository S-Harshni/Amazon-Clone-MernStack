import mongoose from 'mongoose';
import config from './config.js';
import { seedDatabase } from './seed.js';

let memoryServer = null;

// Connects to MONGODB_URI. Outside production, when no URI is set, starts an
// in-memory MongoDB (mongodb-memory-server, a dev dependency) and seeds it so
// the app runs with zero setup. Data is lost when the process stops.
export async function connectDatabase() {
  let uri = config.mongoUri;
  if (!uri) {
    if (config.isProduction) throw new Error('MONGODB_URI is required in production');
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log('[db] MONGODB_URI not set: using an in-memory MongoDB (data resets on restart)');
  }
  await mongoose.connect(uri);
  if (memoryServer) {
    const counts = await seedDatabase();
    console.log('[db] seeded in-memory database', counts);
  }
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}
