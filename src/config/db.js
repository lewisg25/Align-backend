const mongoose = require('mongoose');

async function connectDb(uri, dbName) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { dbName });
  // Build declared indexes (unique email, one check-in per user per week, …).
  await mongoose.connection.syncIndexes();
  return mongoose.connection;
}

function disconnectDb() {
  return mongoose.disconnect();
}

module.exports = { connectDb, disconnectDb };
