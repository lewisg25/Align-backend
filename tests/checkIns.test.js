const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { registerAndGetToken, startTestApp } = require('./helpers');
const { currentWeek } = require('../src/utils/dates');

let ctx;
let auth;
before(async () => { ctx = await startTestApp(); });
after(() => ctx.stop());
beforeEach(async () => {
  await ctx.reset();
  auth = { Authorization: `Bearer ${await registerAndGetToken(ctx.app)}` };
});

const answer = (overrides = {}) => ({
  questionId: 1,
  questionText: 'How do you feel most supported by me?',
  category: 'Foundation & Discovery',
  answerText: 'When you listen.',
  moodScale: 4,
  ...overrides
});

test('check-in routes require auth', async () => {
  assert.equal((await request(ctx.app).get('/check-ins/questions')).status, 401);
  assert.equal((await request(ctx.app).get('/dashboard')).status, 401);
});

test('dashboard returns the user and one question for their tier', async () => {
  const res = await request(ctx.app).get('/api/dashboard').set(auth);

  assert.equal(res.status, 200);
  assert.equal(res.body.message, 'Welcome, Taylor!');
  assert.equal(res.body.user.partnerId, undefined);
  assert.equal(res.body.dailyCheckIn.answeredToday, false);
  assert.equal(res.body.questions.length, 1);
  assert.equal(res.body.questions[0].tier, '1-3_years');
});

test('saving a response locks today and updates the streak', async () => {
  const saved = await request(ctx.app).post('/check-ins/response').set(auth).send(answer());

  assert.equal(saved.status, 200);
  assert.equal(saved.body.weekIdentifier, currentWeek());
  assert.equal(saved.body.response.answerText, 'When you listen.');
  assert.equal(saved.body.response.questionKey, '1');
  assert.equal(saved.body.streak.currentStreak, 1);

  const questions = await request(ctx.app).get('/check-ins/questions').set(auth);
  assert.equal(questions.body.answeredToday, true);
  assert.ok(questions.body.lockedUntil);
  assert.equal(questions.body.questions[0].text, answer().questionText);
});

test('answering the same question again replaces the earlier answer', async () => {
  await request(ctx.app).post('/check-ins/response').set(auth).send(answer());
  const again = await request(ctx.app)
    .post('/check-ins/response')
    .set(auth)
    .send({ response: answer({ answerText: 'Updated answer' }) });

  assert.equal(again.body.responses.length, 1);
  assert.equal(again.body.responses[0].answerText, 'Updated answer');
});

test('response validation rejects empty answers and bad week ids', async () => {
  const empty = await request(ctx.app).post('/check-ins/response').set(auth).send(answer({ answerText: '' }));
  assert.equal(empty.status, 400);
  assert.equal(empty.body.error, 'Question text and answer text are required.');

  const badWeek = await request(ctx.app).post('/check-ins/response').set(auth).send(answer({ weekIdentifier: 'nope' }));
  assert.equal(badWeek.status, 400);
});

test('submit saves several answers and skips unanswered ones', async () => {
  const res = await request(ctx.app)
    .post('/check-ins/submit')
    .set(auth)
    .send({ responses: [answer(), answer({ questionId: 2, questionText: 'Q2', answerText: '' })] });

  assert.equal(res.status, 200);
  assert.equal(res.body.checkIn.responses.length, 1);
});

test('list, update, summarise and delete responses', async () => {
  const saved = await request(ctx.app).post('/check-ins/response').set(auth).send(answer());
  const id = saved.body.response.id;

  const list = await request(ctx.app).get('/check-ins/responses').set(auth);
  assert.equal(list.body.responses.length, 1);

  const updated = await request(ctx.app).put(`/check-ins/response/${id}`).set(auth).send({ answerText: 'Edited' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.response.answerText, 'Edited');
  assert.equal(updated.body.response.questionKey, '1');

  const summary = await request(ctx.app).get(`/check-ins/summary/${currentWeek()}`).set(auth);
  assert.equal(summary.body.insights[0].learned, 'Edited');

  const deleted = await request(ctx.app).delete(`/check-ins/response/${id}`).set(auth);
  assert.equal(deleted.status, 200);
  assert.equal((await request(ctx.app).get('/check-ins/responses').set(auth)).body.responses.length, 0);
});

test("users cannot touch each other's responses", async () => {
  const saved = await request(ctx.app).post('/check-ins/response').set(auth).send(answer());
  const otherToken = await registerAndGetToken(ctx.app, { email: 'other@example.com' });
  const other = { Authorization: `Bearer ${otherToken}` };

  const id = saved.body.response.id;
  assert.equal((await request(ctx.app).put(`/check-ins/response/${id}`).set(other).send({ answerText: 'x' })).status, 404);
  assert.equal((await request(ctx.app).delete(`/check-ins/response/${id}`).set(other)).status, 404);
  assert.equal((await request(ctx.app).delete('/check-ins/response/not-an-id').set(other)).status, 404);
});

test('reminder settings can be read and updated', async () => {
  const initial = await request(ctx.app).get('/check-ins/reminder').set(auth);
  assert.deepEqual(initial.body, { reminderEnabled: false, reminderTime: '09:00' });

  const updated = await request(ctx.app).put('/check-ins/reminder').set(auth).send({ enabled: 'true', time: '20:30' });
  assert.equal(updated.body.reminderEnabled, true);
  assert.equal(updated.body.reminderTime, '20:30');

  const off = await request(ctx.app).post('/check-ins/reminder').set(auth).send({ reminderEnabled: 'false' });
  assert.equal(off.body.reminderEnabled, false);

  const bad = await request(ctx.app).put('/check-ins/reminder').set(auth).send({ reminderTime: '9am' });
  assert.equal(bad.status, 400);
});

test('health reports the database and unknown routes return JSON 404', async () => {
  const health = await request(ctx.app).get('/health');
  assert.equal(health.body.database, 'connected');

  const missing = await request(ctx.app).get('/nope');
  assert.equal(missing.status, 404);
  assert.equal(missing.body.message, 'Not found.');
});

test('malformed JSON gets a 400, not a 500', async () => {
  const res = await request(ctx.app)
    .post('/auth/login')
    .set('Content-Type', 'application/json')
    .send('{bad json');
  assert.equal(res.status, 400);
});
