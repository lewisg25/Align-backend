const mongoose = require('mongoose');
const CheckIn = require('../models/CheckIn');
const HttpError = require('../utils/httpError');
const { currentWeek, dateKey, daysBetween, DEFAULT_TZ } = require('../utils/dates');

function timezoneOf(user) {
  return user.timezone || DEFAULT_TZ;
}

function responsePayload(response, weekIdentifier) {
  return {
    id: response._id.toString(),
    questionId: response.questionId,
    questionKey: response.questionKey,
    questionText: response.questionText,
    category: response.category,
    answerText: response.answerText,
    moodScale: response.moodScale,
    responseDate: response.responseDate,
    answeredAt: response.answeredAt,
    weekIdentifier
  };
}

async function findOrCreateCheckIn(user, weekIdentifier) {
  // Upsert so two concurrent first saves of the week can't both insert.
  return CheckIn.findOneAndUpdate(
    { user: user._id, weekIdentifier },
    { $setOnInsert: { partner: user.partnerId || null, responses: [] } },
    { upsert: true, returnDocument: 'after' }
  );
}

// Adds each answer, replacing an earlier answer to the same question.
function upsertResponses(checkIn, responses, timezone) {
  return responses.map((input) => {
    const answeredAt = input.answeredAt || new Date();
    const data = { ...input, answeredAt, responseDate: dateKey(answeredAt, timezone) };
    const existing = checkIn.responses.find((item) => item.questionKey === data.questionKey);

    if (existing) {
      existing.set(data);
      return existing;
    }
    checkIn.responses.push(data);
    return checkIn.responses[checkIn.responses.length - 1];
  });
}

async function updateStreak(user) {
  const timezone = timezoneOf(user);
  const today = dateKey(new Date(), timezone);
  const last = user.lastCheckInDate ? dateKey(user.lastCheckInDate, timezone) : null;

  if (last !== today) {
    const continues = last && daysBetween(last, today) === 1;
    user.currentStreak = continues ? user.currentStreak + 1 : 1;
    user.longestStreak = Math.max(user.longestStreak, user.currentStreak);
    user.lastCheckInDate = new Date();
    await user.save();
  }

  return {
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    lastCheckInDate: user.lastCheckInDate
  };
}

async function saveResponses(user, { weekIdentifier, responses }) {
  const week = weekIdentifier || currentWeek(timezoneOf(user));
  const checkIn = await findOrCreateCheckIn(user, week);
  const saved = upsertResponses(checkIn, responses, timezoneOf(user));
  checkIn.isCompleted = true;
  await checkIn.save();
  return { checkIn, saved, week, streak: await updateStreak(user) };
}

async function submitCheckIn(user, body) {
  const { checkIn, streak } = await saveResponses(user, body);
  return { message: 'Check-in submitted successfully', checkIn, streak };
}

async function saveResponse(user, { weekIdentifier, response }) {
  const { checkIn, saved, week, streak } = await saveResponses(user, {
    weekIdentifier,
    responses: [response]
  });

  return {
    message: 'Thank you for your response.',
    weekIdentifier: week,
    checkInId: checkIn._id,
    response: responsePayload(saved[0], week),
    responses: checkIn.responses.map((item) => responsePayload(item, week)),
    streak
  };
}

async function listResponses(user) {
  const checkIns = await CheckIn.find({ user: user._id }).lean();
  const responses = checkIns
    .flatMap((checkIn) => checkIn.responses.map((r) => responsePayload(r, checkIn.weekIdentifier)))
    .sort((a, b) => new Date(b.answeredAt) - new Date(a.answeredAt));
  return { responses };
}

async function findOwnedResponse(user, responseId) {
  if (!mongoose.isValidObjectId(responseId)) {
    throw new HttpError(404, 'Saved response was not found.');
  }
  const checkIn = await CheckIn.findOne({ user: user._id, 'responses._id': responseId });
  const response = checkIn?.responses.id(responseId);
  if (!response) {
    throw new HttpError(404, 'Saved response was not found.');
  }
  return { checkIn, response };
}

async function updateResponse(user, responseId, changes) {
  const { checkIn, response } = await findOwnedResponse(user, responseId);

  for (const [key, value] of Object.entries(changes)) {
    if (value !== undefined) response[key] = value;
  }
  await checkIn.save();

  return {
    message: 'Your response was updated.',
    weekIdentifier: checkIn.weekIdentifier,
    checkInId: checkIn._id,
    response: responsePayload(response, checkIn.weekIdentifier)
  };
}

async function deleteResponse(user, responseId) {
  const { checkIn } = await findOwnedResponse(user, responseId);

  checkIn.responses.pull(responseId);
  checkIn.isCompleted = checkIn.responses.length > 0;
  await checkIn.save();

  return {
    message: 'Your response was deleted.',
    deletedResponseId: responseId,
    weekIdentifier: checkIn.weekIdentifier,
    checkInId: checkIn._id
  };
}

async function weeklySummary(user, weekIdentifier) {
  const checkIn = await CheckIn.findOne({ user: user._id, weekIdentifier }).lean();
  const insights = (checkIn?.responses || []).map((response) => ({
    category: response.category,
    questionText: response.questionText,
    learned: response.answerText,
    answeredAt: response.answeredAt
  }));
  const count = insights.length;

  return {
    message: count
      ? `You saved ${count} response${count === 1 ? '' : 's'} this week.`
      : 'Save responses to build your weekly summary.',
    insights
  };
}

function reminderSettings(user) {
  return {
    reminderEnabled: Boolean(user.reminderEnabled),
    reminderTime: user.reminderTime || '09:00'
  };
}

async function updateReminder(user, { reminderEnabled, reminderTime }) {
  if (reminderEnabled !== undefined) user.reminderEnabled = reminderEnabled;
  if (reminderTime !== undefined) user.reminderTime = reminderTime;
  await user.save();
  return { message: 'Reminder updated.', ...reminderSettings(user) };
}

module.exports = {
  deleteResponse,
  listResponses,
  reminderSettings,
  saveResponse,
  submitCheckIn,
  updateReminder,
  updateResponse,
  weeklySummary
};
