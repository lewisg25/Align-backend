const Question = require('../models/Question');
const CheckIn = require('../models/CheckIn');
const { questions: seedQuestions } = require('../data/questions');
const { addDays, currentWeek, dateKey, DEFAULT_TZ } = require('../utils/dates');
const { tierForYears } = require('./relationship');

async function questionsForTier(tier) {
  const stored = await Question.find({ tier }).sort({ questionId: 1 }).lean();
  return stored.length ? stored : seedQuestions.filter((question) => question.tier === tier);
}

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function toPayload(question, extra = {}) {
  return {
    _id: question._id,
    questionId: question.questionId,
    text: question.text,
    category: question.category,
    tier: question.tier,
    ...extra
  };
}

// Today's question for the user. Once they have answered today, the answered
// question is returned and locked until tomorrow (in their timezone).
async function dailyQuestions(user) {
  const timezone = user.timezone || DEFAULT_TZ;
  const today = dateKey(new Date(), timezone);
  const weekIdentifier = currentWeek(timezone);
  const relationshipTier = tierForYears(user.yearsMarried);

  const [checkIn, questions] = await Promise.all([
    CheckIn.findOne({ user: user._id, weekIdentifier }).lean(),
    questionsForTier(relationshipTier)
  ]);
  const responses = checkIn?.responses || [];
  const base = {
    yearsTogether: user.yearsMarried,
    yearsMarried: user.yearsMarried,
    relationshipTier,
    weekIdentifier
  };

  const answered = responses.find((response) => dateKey(response.answeredAt, timezone) === today);
  if (answered) {
    return {
      ...base,
      lockedUntil: addDays(today, 1),
      answeredToday: true,
      message: "You already completed today's check-in. Come back tomorrow for your next question.",
      questions: [
        {
          questionId: answered.questionKey,
          text: answered.questionText,
          category: answered.category,
          tier: relationshipTier,
          answeredToday: true
        }
      ]
    };
  }

  // Prefer a question not yet answered this week.
  const answeredKeys = new Set(responses.map((response) => response.questionKey));
  const open = questions.filter((question) => !answeredKeys.has(String(question.questionId)));
  const question = pickRandom(open.length ? open : questions);

  return {
    ...base,
    answeredToday: false,
    questions: question ? [toPayload(question)] : []
  };
}

module.exports = { dailyQuestions };
