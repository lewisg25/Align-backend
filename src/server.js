require('dotenv').config();

const { loadEnv } = require('./config/env');
const { connectDb, disconnectDb } = require('./config/db');
const { createApp } = require('./app');

async function start() {
  const env = loadEnv();

  await connectDb(env.MONGO_URI, env.MONGO_DB_NAME);
  console.log(`MongoDB connected (database: ${env.MONGO_DB_NAME})`);

  const server = createApp(env).listen(env.PORT, () => {
    console.log(`Align backend listening on port ${env.PORT}`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down…`);
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((error) => {
  console.error(error.message);
  process.exit(1);
});



