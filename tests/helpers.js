const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const { createApp } = require('../src/app');
const { loadEnv } = require('../src/config/env');
const { connectDb, disconnectDb } = require('../src/config/db');

async function startTestApp() {
  const mongo = await MongoMemoryServer.create();
  const env = loadEnv({
    NODE_ENV: 'test',
    MONGO_URI: mongo.getUri(),
    MONGO_DB_NAME: 'align-test',
    JWT_SECRET: 'test-secret-that-is-definitely-long-enough',
    CLIENT_URL: 'http://localhost:5173'
  });
  await connectDb(env.MONGO_URI, env.MONGO_DB_NAME);

  return {
    app: createApp(env),
    reset: () => mongoose.connection.db.dropDatabase().then(() => mongoose.connection.syncIndexes()),
    stop: async () => {
      await disconnectDb();
      await mongo.stop();
    }
  };
}

const newUser = (overrides = {}) => ({
  firstName: 'Taylor',
  email: 'taylor@example.com',
  password: 'password123',
  partnerName: 'Jordan',
  yearsMarried: 2,
  ...overrides
});

async function registerAndGetToken(app, overrides) {
  const res = await request(app).post('/auth/register').send(newUser(overrides));
  return res.body.token;
}

module.exports = { newUser, registerAndGetToken, startTestApp };
