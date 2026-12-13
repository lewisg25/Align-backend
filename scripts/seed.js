// Loads the check-in questions into MongoDB. Safe to run repeatedly.
require('dotenv').config();

const { loadEnv } = require('../src/config/env');
const { connectDb, disconnectDb } = require('../src/config/db');
const Question = require('../src/models/Question');
const { questions } = require('../src/data/questions');

async function seed() {
  const env = loadEnv();
  await connectDb(env.MONGO_URI, env.MONGO_DB_NAME);

  try {
    const result = await Question.bulkWrite(
      questions.map((question) => ({
        updateOne: {
          filter: { questionId: question.questionId },
          update: { $set: question },
          upsert: true
        }
      }))
    );
    // Remove questions that no longer exist in src/data/questions.js.
    const removed = await Question.deleteMany({
      questionId: { $nin: questions.map((question) => question.questionId) }
    });

    console.log(
      `Seeded ${questions.length} questions into "${env.MONGO_DB_NAME}" ` +
        `(inserted ${result.upsertedCount}, updated ${result.modifiedCount}, removed ${removed.deletedCount}).`
    );
  } finally {
    await disconnectDb();
  }
}

seed().catch((error) => {
  console.error(`Seed failed: ${error.message}`);
  process.exit(1);
});
