import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const srcDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(srcDir, '../../.env') });
dotenv.config({ path: path.resolve(srcDir, '../.env') });

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error('JWT_SECRET must be set in .env and be at least 16 characters.');
  process.exit(1);
}

const { app } = await import('./app.js');
const { connectDatabase, disconnectDatabase } = await import('./config/db.js');

const port = Number(process.env.PORT) || 5000;
let server;

connectDatabase()
  .then(() => {
    server = app.listen(port, () => {
      console.log(`CareerFlow API listening on http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error('MongoDB connection failed after retries:', error.message || error);
    process.exit(1);
  });

async function shutdown(signal) {
  console.log(`Received ${signal}. Closing CareerFlow API`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDatabase();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
