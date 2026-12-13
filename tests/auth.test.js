const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { newUser, registerAndGetToken, startTestApp } = require('./helpers');

let ctx;
before(async () => { ctx = await startTestApp(); });
after(() => ctx.stop());
beforeEach(() => ctx.reset());

test('register creates a user, returns a token and sets the session cookie', async () => {
  const res = await request(ctx.app).post('/auth/register').send(newUser());

  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.email, 'taylor@example.com');
  assert.equal(res.body.user.partnerName, 'Jordan');
  assert.equal(res.body.user.relationshipTier, '1-3_years');
  assert.equal(res.body.user.passwordHash, undefined);
  assert.match(res.headers['set-cookie'][0], /alignSession=.*HttpOnly/);
});

test('register also works under /api and accepts a single name field', async () => {
  const res = await request(ctx.app)
    .post('/api/auth/register')
    .send(newUser({ firstName: undefined, name: 'Sam Lee', yearsMarried: '6' }));

  assert.equal(res.status, 201);
  assert.equal(res.body.user.firstName, 'Sam');
  assert.equal(res.body.user.lastName, 'Lee');
  assert.equal(res.body.user.relationshipTier, '5-7_years');
});

test('register rejects bad input and duplicate emails', async () => {
  const short = await request(ctx.app).post('/auth/register').send(newUser({ password: 'short' }));
  assert.equal(short.status, 400);
  assert.equal(short.body.message, 'Password must be at least 8 characters.');

  const badEmail = await request(ctx.app).post('/auth/register').send(newUser({ email: 'nope' }));
  assert.equal(badEmail.status, 400);

  await request(ctx.app).post('/auth/register').send(newUser());
  const dupe = await request(ctx.app).post('/auth/register').send(newUser({ email: 'TAYLOR@example.com ' }));
  assert.equal(dupe.status, 409);
});

test('login succeeds with the right password and fails with the wrong one', async () => {
  await request(ctx.app).post('/auth/register').send(newUser());

  const ok = await request(ctx.app).post('/auth/login').send({ email: 'Taylor@Example.com', password: 'password123' });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);

  const wrong = await request(ctx.app).post('/auth/login').send({ email: 'taylor@example.com', password: 'wrong-password' });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.body.message, 'Email or password is incorrect.');

  const unknown = await request(ctx.app).post('/auth/login').send({ email: 'nobody@example.com', password: 'password123' });
  assert.equal(unknown.status, 401);
});

test('/auth/me works with a bearer token or the cookie, and rejects bad tokens', async () => {
  const register = await request(ctx.app).post('/auth/register').send(newUser());
  const cookie = register.headers['set-cookie'][0].split(';')[0];

  const viaBearer = await request(ctx.app).get('/auth/me').set('Authorization', `Bearer ${register.body.token}`);
  assert.equal(viaBearer.status, 200);
  assert.equal(viaBearer.body.user.firstName, 'Taylor');

  const viaCookie = await request(ctx.app).get('/auth/me').set('Cookie', cookie);
  assert.equal(viaCookie.status, 200);

  assert.equal((await request(ctx.app).get('/auth/me')).status, 401);
  assert.equal((await request(ctx.app).get('/auth/me').set('Authorization', 'Bearer junk')).status, 401);
});

test('PATCH /auth/me updates the profile and recomputes the tier', async () => {
  const token = await registerAndGetToken(ctx.app);

  const res = await request(ctx.app)
    .patch('/auth/me')
    .set('Authorization', `Bearer ${token}`)
    .send({ partnerName: 'Alex', yearsMarried: 10 });

  assert.equal(res.status, 200);
  assert.equal(res.body.user.partnerName, 'Alex');
  assert.equal(res.body.user.relationshipTier, 'other');
});

test('logout clears the cookie', async () => {
  const res = await request(ctx.app).post('/auth/logout');
  assert.equal(res.status, 204);
  assert.match(res.headers['set-cookie'][0], /alignSession=;/);
});

test('email-code routes from the old backend are gone', async () => {
  const res = await request(ctx.app).post('/auth/email/start').send({ email: 'taylor@example.com' });
  assert.equal(res.status, 404);
});
