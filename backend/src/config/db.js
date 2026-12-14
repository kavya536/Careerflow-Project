import mongoose from 'mongoose';

let memoryServer;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function connectDatabase() {
  let uri = process.env.MONGODB_URI;

  if (process.env.USE_MEMORY_DB === 'true') {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('careerflow');
    console.log('Connected to an ephemeral MongoDB instance. Data is discarded when the API stops.');
  }

  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env and set a MongoDB connection string.');
  }

  const maxAttempts = Math.max(1, Number(process.env.MONGO_CONNECT_RETRIES) || 20);
  const delayMs = Math.max(250, Number(process.env.MONGO_CONNECT_DELAY_MS) || 1500);

  mongoose.set('strictQuery', true);

  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      console.log(`MongoDB connecting (attempt ${attempt}/${maxAttempts})`);
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 3000,
      });
      console.log('MongoDB connected');
      return;
    } catch (error) {
      lastError = error;
      const reason = error.message || String(error);
      if (attempt === maxAttempts) break;
      console.error(`MongoDB not ready: ${reason}. Retrying in ${delayMs}ms`);
      await sleep(delayMs);
    }
  }

  throw lastError || new Error('MongoDB connection failed');
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = undefined;
  }
}
