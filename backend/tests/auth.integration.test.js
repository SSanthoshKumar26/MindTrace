process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1/mindtrace_test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_that_is_long_enough_for_testing_only';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_that_is_long_enough_for_testing_only';
process.env.EMAIL_PROVIDER = 'console';
process.env.TRUST_PROXY = 'true';
process.env.FRONTEND_URL = 'https://mindtrace-bjkq.onrender.com,http://localhost:5173';

const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { connectDatabase } = require('../src/config/database');
const { createApp } = require('../src/app');
const { User } = require('../src/models/User');
const { Session } = require('../src/models/Session');
const { AiDailyQuota } = require('../src/models/AiDailyQuota');
const { RevisionSession } = require('../src/models/RevisionSession');
const { env } = require('../src/config/env');
const { setEmailTransportForTests } = require('../src/services/emailService');
const { authorize } = require('../src/middleware/auth');

let mongo;
let app;
let delivered = [];
let csrf;
let csrfCookie;
let ipSequence = 10;
const csrfIps = new Map();

function cookieFrom(response, name) {
  const cookies = response.headers['set-cookie'] || [];
  const line = cookies.find((value) => value.startsWith(`${name}=`));
  return line?.split(';', 1)[0].slice(name.length + 1);
}

function codeFromMail(message) {
  const code = message.text.match(/code is (\d{6})/i);
  assert.ok(code, 'email should contain a six-digit code');
  return code[1];
}

async function secureAgent() {
  const agent = request.agent(app);
  const ip = `198.51.100.${ipSequence++}`;
  const response = await agent.get('/api/v1/auth/csrf').set('x-forwarded-for', ip).expect(200);
  csrfIps.set(response.body.csrfToken, ip);
  return { agent, csrfToken: response.body.csrfToken, csrfCookie: cookieFrom(response, 'mt_csrf') };
}

function post(agent, csrfToken, path, body) {
  let call = agent.post(path).set('x-csrf-token', csrfToken).set('x-forwarded-for', csrfIps.get(csrfToken));
  if (body !== undefined) call = call.send(body);
  return call;
}

test.before(async () => {
  mongo = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
  await connectDatabase(mongo.getUri());
  app = createApp();
  setEmailTransportForTests(async (message) => { delivered.push(message); });
  const csrfSetup = await secureAgent();
  csrf = csrfSetup.csrfToken;
  csrfCookie = csrfSetup.csrfCookie;
});

test.after(async () => {
  setEmailTransportForTests(null);
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

test('CORS reflects approved frontend origins, covers errors, and answers preflight before CSRF', async () => {
  const productionOrigin = 'https://mindtrace-bjkq.onrender.com';
  const localOrigin = 'http://localhost:5173';

  const csrfResponse = await request(app)
    .get('/api/v1/auth/csrf')
    .set('Origin', productionOrigin)
    .expect(200);
  assert.equal(csrfResponse.headers['access-control-allow-origin'], productionOrigin);
  assert.equal(csrfResponse.headers['access-control-allow-credentials'], 'true');

  const localResponse = await request(app)
    .get('/api/v1/auth/csrf')
    .set('Origin', localOrigin)
    .expect(200);
  assert.equal(localResponse.headers['access-control-allow-origin'], localOrigin);
  assert.equal(localResponse.headers['access-control-allow-credentials'], 'true');

  const errorResponse = await request(app)
    .get('/api/v1/not-a-route')
    .set('Origin', productionOrigin)
    .expect(404);
  assert.equal(errorResponse.headers['access-control-allow-origin'], productionOrigin);
  assert.equal(errorResponse.headers['access-control-allow-credentials'], 'true');

  const csrfErrorResponse = await request(app)
    .post('/api/v1/auth/logout')
    .set('Origin', productionOrigin)
    .expect(403);
  assert.equal(csrfErrorResponse.headers['access-control-allow-origin'], productionOrigin);
  assert.equal(csrfErrorResponse.headers['access-control-allow-credentials'], 'true');

  const preflightResponse = await request(app)
    .options('/api/v1/auth/login')
    .set('Origin', productionOrigin)
    .set('Access-Control-Request-Method', 'POST')
    .set('Access-Control-Request-Headers', 'content-type,x-csrf-token')
    .expect(204);
  assert.equal(preflightResponse.headers['access-control-allow-origin'], productionOrigin);
  assert.equal(preflightResponse.headers['access-control-allow-credentials'], 'true');
  assert.match(preflightResponse.headers['access-control-allow-methods'], /POST/);
  assert.match(preflightResponse.headers['access-control-allow-headers'], /x-csrf-token/i);

  const rejectedOriginResponse = await request(app)
    .get('/api/v1/auth/csrf')
    .set('Origin', 'https://unapproved.example')
    .expect(200);
  assert.equal(rejectedOriginResponse.headers['access-control-allow-origin'], undefined);
});

test('registration supports student and parent account types, rejects elevated roles, and sends one-time verification', async () => {
  const { agent, csrfToken } = await secureAgent();
  const registration = await post(agent, csrfToken, '/api/v1/auth/register', { name: 'Mira Rao', email: 'mira@example.edu', password: 'SecurePass123', role: 'student' });
  assert.equal(registration.status, 201, JSON.stringify(registration.body));
  const created = await User.findOne({ email: 'mira@example.edu' }).select('+passwordHash +emailVerificationTokenHash');
  assert.equal(created.role, 'student');
  assert.equal(created.emailVerified, false);
  assert.notEqual(created.passwordHash, 'SecurePass123');
  assert.match(created.passwordHash, /^\$2[aby]\$/);
  assert.ok(created.emailVerificationTokenHash);
  assert.equal(delivered.length, 1);
  await post(agent, csrfToken, '/api/v1/auth/resend-verification', { email: 'mira@example.edu' }).expect(200);
  assert.equal(delivered.length, 2);

  const parentRegistration = await post(agent, csrfToken, '/api/v1/auth/register', { name: 'Parent Signup', email: 'parent-signup@example.edu', password: 'ParentSignup123', role: 'parent' }).expect(201);
  assert.equal(parentRegistration.body.data.user.role, 'parent');
  assert.equal((await User.findOne({ email: 'parent-signup@example.edu' })).role, 'parent');
  assert.equal(delivered.at(-1).to, 'parent-signup@example.edu');
  await post(agent, csrfToken, '/api/v1/auth/register', { name: 'Missing Role', email: 'missing-role@example.edu', password: 'SecurePass123' }).expect(422);
  await post(agent, csrfToken, '/api/v1/auth/resend-verification', { email: 'mira@example.edu' }).expect(200);

  await post(agent, csrfToken, '/api/v1/auth/register', { name: 'Admin Attempt', email: 'admin@example.edu', password: 'SecurePass123', role: 'platform_admin' }).expect(422);
  await post(agent, csrfToken, '/api/v1/auth/register', { name: 'Mira Rao', email: 'mira@example.edu', password: 'SecurePass123', role: 'student' }).expect(409);
  await post(agent, csrfToken, '/api/v1/auth/register', { name: 'No CSRF', email: 'nocookie@example.edu', password: 'SecurePass123' }).set('x-csrf-token', 'invalid').expect(403);
});

test('verification delivery failures are reported and the saved account can request a resend', async () => {
  const client = await secureAgent();
  setEmailTransportForTests(async () => { throw new Error('Provider offline'); });
  await post(client.agent, client.csrfToken, '/api/v1/auth/register', { name: 'Parent Retry', email: 'parent-retry@example.edu', password: 'ParentRetry123', role: 'parent' }).expect(503);
  const saved = await User.findOne({ email: 'parent-retry@example.edu' });
  assert.equal(saved.role, 'parent');
  assert.equal(saved.emailVerified, false);
  setEmailTransportForTests(async (message) => { delivered.push(message); });
  await post(client.agent, client.csrfToken, '/api/v1/auth/resend-verification', { email: 'parent-retry@example.edu' }).expect(200);
  assert.equal(delivered.at(-1).to, 'parent-retry@example.edu');
});

test('email verification is one-time and login uses email/password with secure cookies', async () => {
  const verifyMessage = [...delivered].reverse().find((message) => message.to === 'mira@example.edu');
  const verifyOtp = codeFromMail(verifyMessage);
  const { agent, csrfToken } = await secureAgent();
  await post(agent, csrfToken, '/api/v1/auth/login', { email: 'mira@example.edu', password: 'SecurePass123' }).expect(403);
  await post(agent, csrfToken, '/api/v1/auth/verify-email', { email: 'mira@example.edu', otp: verifyOtp }).expect(200);
  await post(agent, csrfToken, '/api/v1/auth/verify-email', { email: 'mira@example.edu', otp: verifyOtp }).expect(400);
  const login = await post(agent, csrfToken, '/api/v1/auth/login', { email: 'mira@example.edu', password: 'SecurePass123' }).expect(200);
  assert.equal(login.body.data.user.role, 'student');
  assert.equal(login.body.data.user.emailVerified, true);
  assert.ok(login.headers['set-cookie'].some((line) => line.startsWith('mt_access=') && /HttpOnly/i.test(line)));
  assert.ok(login.headers['set-cookie'].some((line) => line.startsWith('mt_refresh=') && /HttpOnly/i.test(line)));
  assert.ok(login.headers['set-cookie'].every((line) => /Expires=/i.test(line)));
  assert.ok(jwt.decode(cookieFrom(login, 'mt_refresh')).exp > jwt.decode(cookieFrom(login, 'mt_access')).exp);
  assert.equal(login.body.data.accessToken, undefined);
  await post(agent, csrfToken, '/api/v1/auth/logout').expect(200);
});

test('admin and parent login endpoints enforce roles, and admin login skips email OTP', async () => {
  const admin = new User({ name: 'Admin User', email: 'admin@example.edu', role: 'platform_admin', emailVerified: false });
  await admin.setPassword('AdminSecure123');
  await admin.save();
  const parent = new User({ name: 'Parent User', email: 'parent@example.edu', role: 'parent', emailVerified: true });
  await parent.setPassword('ParentSecure123');
  await parent.save();

  const adminAgent = await secureAgent();
  await post(adminAgent.agent, adminAgent.csrfToken, '/api/v1/auth/admin/login', { email: admin.email, password: 'AdminSecure123' }).expect(200);
  await post(adminAgent.agent, adminAgent.csrfToken, '/api/v1/auth/parent/login', { email: admin.email, password: 'AdminSecure123' }).expect(401);

  const parentAgent = await secureAgent();
  await post(parentAgent.agent, parentAgent.csrfToken, '/api/v1/auth/parent/login', { email: parent.email, password: 'ParentSecure123' }).expect(200);
  await post(parentAgent.agent, parentAgent.csrfToken, '/api/v1/auth/admin/login', { email: parent.email, password: 'ParentSecure123' }).expect(401);
  const sharedLogin = await post(parentAgent.agent, parentAgent.csrfToken, '/api/v1/auth/login', { email: parent.email, password: 'ParentSecure123' }).expect(200);
  assert.equal(sharedLogin.body.data.user.role, 'parent');
});

test('authenticated profile API returns safe user data and blocks role escalation', async () => {
  const { agent, csrfToken } = await secureAgent();
  await post(agent, csrfToken, '/api/v1/auth/login', { email: 'mira@example.edu', password: 'SecurePass123' }).expect(200);
  const me = await agent.get('/api/v1/users/me').expect(200);
  assert.equal(me.body.data.user.email, 'mira@example.edu');
  assert.equal(me.body.data.user.passwordHash, undefined);
  await agent.patch('/api/v1/users/me').set('x-csrf-token', csrfToken).send({ name: 'Mira Updated', role: 'platform_admin' }).expect(422);
  const updated = await agent.patch('/api/v1/users/me').set('x-csrf-token', csrfToken).send({ name: 'Mira Updated', studentAcademic: { grade: 12, board: 'CBSE', targetExams: ['JEE Main'] } }).expect(200);
  assert.equal(updated.body.data.user.name, 'Mira Updated');
  assert.equal(updated.body.data.user.role, 'student');
  const sessions = await agent.get('/api/v1/auth/sessions').expect(200);
  assert.equal(sessions.body.data.sessions.length, 1);
  assert.equal(sessions.body.data.sessions[0].current, true);
});

test('refresh rotates tokens, reuse detection revokes sessions, and logout revokes the current session', async () => {
  const { agent, csrfToken } = await secureAgent();
  const login = await post(agent, csrfToken, '/api/v1/auth/login', { email: 'mira@example.edu', password: 'SecurePass123' }).expect(200);
  const oldRefresh = cookieFrom(login, 'mt_refresh');
  const rotated = await post(agent, csrfToken, '/api/v1/auth/refresh').expect(200);
  const newRefresh = cookieFrom(rotated, 'mt_refresh');
  assert.ok(newRefresh && newRefresh !== oldRefresh);

  await request(app).post('/api/v1/auth/refresh').set('Cookie', `mt_refresh=${oldRefresh}; mt_csrf=${csrfCookie}`).set('x-csrf-token', csrfCookie).expect(401);
  assert.equal((await Session.countDocuments({ userId: (await User.findOne({ email: 'mira@example.edu' }))._id, revokedAt: null })), 0);
  await agent.get('/api/v1/users/me').expect(401);

  const nextLogin = await post(agent, csrfToken, '/api/v1/auth/login', { email: 'mira@example.edu', password: 'SecurePass123' }).expect(200);
  assert.ok(cookieFrom(nextLogin, 'mt_refresh'));
  await post(agent, csrfToken, '/api/v1/auth/logout').expect(200);
  await agent.get('/api/v1/users/me').expect(401);
});

test('forgot and reset password responses avoid account enumeration and reset tokens expire after use', async () => {
  delivered = [];
  const { agent, csrfToken } = await secureAgent();
  const known = await post(agent, csrfToken, '/api/v1/auth/forgot-password', { email: 'mira@example.edu' }).expect(200);
  const unknownAgent = await secureAgent();
  const unknown = await post(unknownAgent.agent, unknownAgent.csrfToken, '/api/v1/auth/forgot-password', { email: 'missing@example.edu' }).expect(200);
  assert.deepEqual(known.body, unknown.body);
  const resetOtp = codeFromMail(delivered[0]);
  await User.updateOne({ email: 'mira@example.edu' }, { $set: { passwordResetExpiresAt: new Date(Date.now() - 1000) } });
  await post(agent, csrfToken, '/api/v1/auth/reset-password', { email: 'mira@example.edu', otp: resetOtp, password: 'NewSecurePass456' }).expect(400);
  await post(agent, csrfToken, '/api/v1/auth/forgot-password', { email: 'mira@example.edu' }).expect(200);
  const validResetOtp = codeFromMail(delivered.at(-1));
  await post(agent, csrfToken, '/api/v1/auth/reset-password', { email: 'mira@example.edu', otp: validResetOtp, password: 'NewSecurePass456' }).expect(200);
  await post(agent, csrfToken, '/api/v1/auth/reset-password', { email: 'mira@example.edu', otp: validResetOtp, password: 'AnotherPass789' }).expect(400);
  await post(agent, csrfToken, '/api/v1/auth/login', { email: 'mira@example.edu', password: 'SecurePass123' }).expect(401);
  await post(agent, csrfToken, '/api/v1/auth/login', { email: 'mira@example.edu', password: 'NewSecurePass456' }).expect(200);
  await post(agent, csrfToken, '/api/v1/auth/logout').expect(200);
});

test('change password and logout-all revoke all device sessions', async () => {
  const first = await secureAgent();
  const second = await secureAgent();
  await post(first.agent, first.csrfToken, '/api/v1/auth/login', { email: 'mira@example.edu', password: 'NewSecurePass456' }).expect(200);
  await post(second.agent, second.csrfToken, '/api/v1/auth/login', { email: 'mira@example.edu', password: 'NewSecurePass456' }).expect(200);
  const active = await first.agent.get('/api/v1/auth/sessions').expect(200);
  assert.equal(active.body.data.sessions.length, 2);
  const otherSession = active.body.data.sessions.find((session) => !session.current);
  await first.agent.delete(`/api/v1/auth/sessions/${otherSession.id}`).set('x-csrf-token', first.csrfToken).expect(200);
  await second.agent.get('/api/v1/users/me').expect(401);
  await post(first.agent, first.csrfToken, '/api/v1/auth/change-password', { currentPassword: 'NewSecurePass456', newPassword: 'FinalSecurePass789' }).expect(200);
  await first.agent.get('/api/v1/users/me').expect(401);
  await post(second.agent, second.csrfToken, '/api/v1/auth/login', { email: 'mira@example.edu', password: 'FinalSecurePass789' }).expect(200);
  await post(second.agent, second.csrfToken, '/api/v1/auth/logout-all').expect(200);
  await second.agent.get('/api/v1/users/me').expect(401);
});

test('expired refresh tokens and unauthenticated profile requests are rejected', async () => {
  const { agent, csrfToken } = await secureAgent();
  await agent.get('/api/v1/users/me').expect(401);
  const expired = jwt.sign({ sub: new mongoose.Types.ObjectId().toString(), sid: new mongoose.Types.ObjectId().toString(), typ: 'refresh' }, process.env.JWT_REFRESH_SECRET, { expiresIn: -10, issuer: 'mindtrace-api', audience: 'mindtrace-web' });
  await request(app).post('/api/v1/auth/refresh').set('Cookie', `mt_refresh=${expired}; mt_csrf=${csrfCookie}`).set('x-csrf-token', csrfCookie).expect(401);
  assert.equal(typeof csrfToken, 'string');
});

test('role authorization middleware rejects users without the required role', async () => {
  const denied = new Promise((resolve, reject) => authorize('platform_admin')({ user: { role: 'student' } }, {}, (error) => error ? resolve(error.statusCode) : reject(new Error('Expected denial'))));
  assert.equal(await denied, 403);
});

test('login attempts are rate limited', async () => {
  const { agent, csrfToken } = await secureAgent();
  for (let index = 0; index < 8; index += 1) {
    await post(agent, csrfToken, '/api/v1/auth/login', { email: 'mira@example.edu', password: 'wrong-password' }).expect(401);
  }
  await post(agent, csrfToken, '/api/v1/auth/login', { email: 'mira@example.edu', password: 'wrong-password' }).expect(429);
});

test('student, parent consent, and admin APIs enforce role and ownership boundaries', async () => {
  const studentClient = await secureAgent();
  await post(studentClient.agent, studentClient.csrfToken, '/api/v1/auth/login', { email: 'mira@example.edu', password: 'FinalSecurePass789' }).expect(200);
  assert.equal((await studentClient.agent.get('/api/v1/users/me').expect(200)).body.data.user.role, 'student');
  await studentClient.agent.get('/api/v1/admin/usage').expect(403);
  await studentClient.agent.get('/api/v1/parents/children').expect(403);
  const student = await User.findOne({ email: 'mira@example.edu' });
  await studentClient.agent.patch('/api/v1/students/profile').set('x-csrf-token', studentClient.csrfToken).set('x-forwarded-for', csrfIps.get(studentClient.csrfToken)).send({ studentAcademic: { grade: 12, board: 'CBSE', targetExams: ['CBSE Boards'], examDate: '2027-03-10' } }).expect(200);
  const syllabus = await studentClient.agent.get('/api/v1/students/syllabus').expect(200);
  assert.ok(Array.isArray(syllabus.body.data));
  assert.ok(syllabus.body.data.length > 30);
  const physicsChapter = syllabus.body.data.find((item) => item.subject === 'Physics' && item.chapter === 'Ray Optics and Optical Instruments');
  assert.ok(physicsChapter, 'CBSE Class 12 static syllabus should include Ray Optics');
  await studentClient.agent.patch('/api/v1/students/profile').set('x-csrf-token', studentClient.csrfToken).send({ studentAcademic: { grade: 9, board: 'CBSE' } }).expect(200);
  const classNineSyllabus = await studentClient.agent.get('/api/v1/students/syllabus').expect(200);
  assert.ok(classNineSyllabus.body.data.some((item) => item.subject === 'Science' && item.chapter === 'Earth as a System: Energy, Matter & Life'));
  assert.ok(classNineSyllabus.body.data.some((item) => item.subject === 'Science Advanced' && item.chapter === 'Engineering Life: Miracles in Biotechnology'));
  assert.ok(classNineSyllabus.body.data.some((item) => item.subject === 'Mathematics Advanced' && item.chapter === 'Logarithms'));
  await studentClient.agent.patch('/api/v1/students/profile').set('x-csrf-token', studentClient.csrfToken).send({ studentAcademic: { grade: 12, board: 'CBSE' } }).expect(200);
  const mistakePayload = { subject: physicsChapter.subject, chapter: physicsChapter.chapter, syllabusId: physicsChapter._id, questionText: 'A lens question', correctAnswer: 'Use the thin lens equation.', explanation: 'Apply the lens equation to the given values.', diagnosis: 'The student needs to select the correct relationship.', category: 'concept_gap', idempotencyKey: 'ownership-test-save-001' };
  const mistake = await post(studentClient.agent, studentClient.csrfToken, '/api/v1/students/mistakes', mistakePayload).expect(201);
  const replay = await post(studentClient.agent, studentClient.csrfToken, '/api/v1/students/mistakes', mistakePayload).expect(200);
  assert.equal(replay.body.data._id, mistake.body.data._id);
  assert.equal(await mongoose.model('Mistake').countDocuments({ studentId: student._id, idempotencyKey: mistakePayload.idempotencyKey }), 1);
  const sessionPayload = { idempotencyKey: `test-session-${mistake.body.data._id}`, mistakeIds: [mistake.body.data._id] };
  const session = await post(studentClient.agent, studentClient.csrfToken, '/api/v1/students/revision/sessions', sessionPayload).expect(201);
  await post(studentClient.agent, studentClient.csrfToken, `/api/v1/students/revision/${mistake.body.data._id}/attempts`, { answer: 'Lens equation applied', correct: true, confidence: 4, difficulty: 2, sessionId: session.body.data._id }).expect(201);
  const savedSession = await RevisionSession.findById(session.body.data._id).lean();
  assert.equal(savedSession.status, 'completed');
  assert.equal(savedSession.results.length, 1);
  const replayedSession = await post(studentClient.agent, studentClient.csrfToken, '/api/v1/students/revision/sessions', sessionPayload).expect(200);
  assert.equal(replayedSession.body.data._id, session.body.data._id);
  assert.equal((await mongoose.model('Mistake').findById(mistake.body.data._id).lean()).attempts.length, 1);
  const inbox = await studentClient.agent.get('/api/v1/students/notifications').expect(200);
  assert.ok(inbox.body.data.items.some((item) => item.title === 'Mistake added to Today’s Fix'));

  const sourceMistake = await post(studentClient.agent, studentClient.csrfToken, '/api/v1/students/mistakes', {
    subject: physicsChapter.subject, chapter: physicsChapter.chapter, syllabusId: physicsChapter._id,
    questionText: 'A two page source retention check.', correctAnswer: 'Use the correct optics relationship.',
    explanation: 'Identify the known values, then apply the matching optics relationship.',
    diagnosis: 'The first step needs a more precise relationship.', category: 'concept_gap',
    images: [
      { name: 'practice.pdf page 1', imageBase64: 'AQIDBA==', mimeType: 'image/jpeg' },
      { name: 'practice.pdf page 2', imageBase64: 'BQYHCA==', mimeType: 'image/jpeg' },
    ],
  }).expect(201);
  const retainedSources = await studentClient.agent.get(`/api/v1/students/mistakes/${sourceMistake.body.data._id}/sources`).expect(200);
  assert.deepEqual(retainedSources.body.data.map((source) => source.name), ['practice.pdf page 1', 'practice.pdf page 2']);
  const studyBlock = await post(studentClient.agent, studentClient.csrfToken, '/api/v1/students/study-plan', {
    title: 'Optics: recall and practice', subject: 'Physics', chapter: physicsChapter.chapter,
    scheduledDate: '2027-01-02', minutes: 60, priority: 'high', sessionType: 'targeted_revision',
    notes: 'Recall the lens equation, solve three examples, and explain sign conventions.',
  }).expect(201);
  const editedStudyBlock = await studentClient.agent.patch(`/api/v1/students/study-plan/${studyBlock.body.data._id}`).set('x-csrf-token', studentClient.csrfToken).send({ notes: 'Add a final timed question.', completed: true }).expect(200);
  assert.equal(editedStudyBlock.body.data.notes, 'Add a final timed question.');
  assert.equal(editedStudyBlock.body.data.completed, true);
  const savedStudyPlan = await studentClient.agent.get('/api/v1/students/study-plan').expect(200);
  assert.ok(savedStudyPlan.body.data.some((item) => item._id === studyBlock.body.data._id));

  const originalKeys = [env.GROQ_API_KEY, env.GROQ_API_KEY_2, env.GROQ_API_KEY_3, env.GEMINI_API_KEY];
  env.GROQ_API_KEY = ''; env.GROQ_API_KEY_2 = ''; env.GROQ_API_KEY_3 = ''; env.GEMINI_API_KEY = '';
  try {
    const failedAnalysis = await post(studentClient.agent, studentClient.csrfToken, '/api/v1/students/mistakes/analyze', { questionText: 'A simple test question', imageBase64: 'AQIDBA==', mimeType: 'image/jpeg' }).expect(502);
    assert.equal(failedAnalysis.body.error.code, 'AI_ALL_TIERS_FAILED');
    const quotaAfterFailure = await AiDailyQuota.findOne({ userId: student._id, dayKey: new Date().toISOString().slice(0, 10) }).lean();
    assert.equal(quotaAfterFailure.used, 0);
    const visionKeys = [env.GROQ_API_KEY, env.GROQ_API_KEY_2, env.GROQ_API_KEY_3, env.GEMINI_API_KEY];
    const originalFetch = global.fetch;
    let visionImageCount = 0;
    env.GROQ_API_KEY = 'test-groq-vision-key'; env.GROQ_API_KEY_2 = ''; env.GROQ_API_KEY_3 = ''; env.GEMINI_API_KEY = '';
    global.fetch = async (_url, options) => {
      const requestBody = JSON.parse(options.body);
      visionImageCount = requestBody.messages[1].content.filter((part) => part.type === 'image_url').length;
      return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({
        questionText: 'A converging lens forms an image. Find its focal length.', options: [], equations: [],
        diagramDescription: '', visibleStudentAnswer: 'f equals 20 centimetres', subject: 'Physics',
        syllabusId: String(physicsChapter._id), uncertaintyFlags: [], correctAnswer: 'f = 20 cm',
        stepByStepSolution: 'Identify the lens equation. Substitute the known object and image distances. Rearrange to solve for the focal length.',
        conceptExplanation: 'The thin lens equation relates focal length to object and image distances.',
        diagnosis: 'The student should state the equation before substituting values.', mistakeTypes: ['formula'], answerAssessment: 'Partially Correct',
      }) } }] }) };
    };
    try {
      const analyzed = await post(studentClient.agent, studentClient.csrfToken, '/api/v1/students/mistakes/analyze', {
        images: [
          { name: 'lens.pdf page 1', imageBase64: 'AQIDBA==', mimeType: 'image/jpeg' },
          { name: 'lens.pdf page 2', imageBase64: 'BQYHCA==', mimeType: 'image/jpeg' },
        ], explanationLanguage: 'English',
      }).expect(200);
      assert.equal(visionImageCount, 2);
      assert.equal(analyzed.body.data.syllabusId, String(physicsChapter._id));
      assert.equal(analyzed.body.data.imageScans.used, 1);
      assert.equal((await AiDailyQuota.findOne({ userId: student._id, dayKey: new Date().toISOString().slice(0, 10) }).lean()).used, 1);
    } finally {
      global.fetch = originalFetch;
      [env.GROQ_API_KEY, env.GROQ_API_KEY_2, env.GROQ_API_KEY_3, env.GEMINI_API_KEY] = visionKeys;
    }
    await AiDailyQuota.updateOne({ userId: student._id, dayKey: new Date().toISOString().slice(0, 10) }, { $set: { used: 5 } }, { upsert: true });
    await post(studentClient.agent, studentClient.csrfToken, '/api/v1/students/mistakes/analyze', { questionText: 'A simple test question', imageBase64: 'AQIDBA==', mimeType: 'image/jpeg' }).expect(429);
    const usage = await studentClient.agent.get('/api/v1/students/mistakes/ai-usage').expect(200);
    assert.equal(usage.body.data.used, 5);
    assert.equal(usage.body.data.remaining, 0);
  } finally {
    [env.GROQ_API_KEY, env.GROQ_API_KEY_2, env.GROQ_API_KEY_3, env.GEMINI_API_KEY] = originalKeys;
  }
  const tutorKeys = [env.GROQ_API_KEY, env.GROQ_API_KEY_2, env.GROQ_API_KEY_3, env.GEMINI_API_KEY];
  const originalFetch = global.fetch;
  const providerRequests = [];
  env.GROQ_API_KEY = 'test-groq-key'; env.GROQ_API_KEY_2 = ''; env.GROQ_API_KEY_3 = ''; env.GEMINI_API_KEY = '';
  global.fetch = async (_url, options) => {
    providerRequests.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ choices: [{ message: { content: `Tutor reply ${providerRequests.length}` } }] }) };
  };
  try {
    const firstTutorReply = await post(studentClient.agent, studentClient.csrfToken, '/api/v1/students/tutor', { message: 'Explain refraction simply.', mode: 'explain', explanationLanguage: 'English', mistakeId: mistake.body.data._id }).expect(200);
    assert.equal(firstTutorReply.body.data.provider, 'groq');
    assert.ok(firstTutorReply.body.data.conversationId);
    const secondTutorReply = await post(studentClient.agent, studentClient.csrfToken, '/api/v1/students/tutor', { conversationId: firstTutorReply.body.data.conversationId, message: 'Can you give me a hint first?', mode: 'hint', explanationLanguage: 'Hinglish' }).expect(200);
    assert.equal(secondTutorReply.body.data.messages.length, 4);
    assert.equal(providerRequests.length, 2);
    assert.equal(providerRequests[1].messages.filter((message) => ['user', 'assistant'].includes(message.role)).length, 3);
    const threads = await studentClient.agent.get('/api/v1/students/tutor/conversations').expect(200);
    assert.equal(threads.body.data.length, 1);
    assert.equal((await studentClient.agent.get(`/api/v1/students/tutor/conversations/${firstTutorReply.body.data.conversationId}`).expect(200)).body.data.messages.length, 4);
  } finally {
    global.fetch = originalFetch;
    [env.GROQ_API_KEY, env.GROQ_API_KEY_2, env.GROQ_API_KEY_3, env.GEMINI_API_KEY] = tutorKeys;
  }

  const other = new User({ name: 'Second Student', email: 'second-student@example.edu', role: 'student', emailVerified: true });
  await other.setPassword('SecondSecure123'); await other.save();
  const otherClient = await secureAgent();
  await post(otherClient.agent, otherClient.csrfToken, '/api/v1/auth/login', { email: other.email, password: 'SecondSecure123' }).expect(200);
  await otherClient.agent.patch(`/api/v1/students/mistakes/${mistake.body.data._id}`).set('x-csrf-token', otherClient.csrfToken).send({ status: 'resolved' }).expect(404);

  const parent = await User.findOne({ email: 'parent@example.edu' });
  const parentClient = await secureAgent();
  await post(parentClient.agent, parentClient.csrfToken, '/api/v1/auth/parent/login', { email: parent.email, password: 'ParentSecure123' }).expect(200);
  await post(parentClient.agent, parentClient.csrfToken, '/api/v1/parents/link-requests', { studentEmail: student.email }).expect(201);
  await parentClient.agent.get(`/api/v1/parents/children/${student.id}/progress`).expect(404);
  await parentClient.agent.get('/api/v1/students/profile').expect(403);
  await parentClient.agent.get('/api/v1/admin/usage').expect(403);
  await post(studentClient.agent, studentClient.csrfToken, '/api/v1/students/consents', { parentId: parent.id, granted: true }).expect(201);
  await parentClient.agent.get(`/api/v1/parents/children/${student.id}/progress`).expect(200);
  await post(parentClient.agent, parentClient.csrfToken, '/api/v1/parents/link-requests', { studentEmail: student.email }).expect(200);
  await parentClient.agent.get(`/api/v1/parents/children/${student.id}/progress`).expect(200);
  assert.equal((await parentClient.agent.get('/api/v1/parents/consents').expect(200)).body.data.length, 1);
  assert.deepEqual((await parentClient.agent.get('/api/v1/parents/subscription').expect(200)).body.data, []);
  await post(parentClient.agent, parentClient.csrfToken, '/api/v1/parents/link-requests', { studentEmail: other.email }).expect(201);
  await post(otherClient.agent, otherClient.csrfToken, '/api/v1/students/consents', { parentId: parent.id, granted: true }).expect(201);
  assert.equal((await parentClient.agent.get('/api/v1/parents/children').expect(200)).body.data.length, 2);
  await post(studentClient.agent, studentClient.csrfToken, '/api/v1/students/consents', { parentId: parent.id, granted: false }).expect(201);
  await parentClient.agent.get(`/api/v1/parents/children/${student.id}/progress`).expect(404);
  assert.equal((await parentClient.agent.get('/api/v1/parents/children').expect(200)).body.data.length, 1);
  const parentConsentHistory = (await parentClient.agent.get('/api/v1/parents/consents').expect(200)).body.data;
  assert.equal(parentConsentHistory[0].studentId._id, student.id);
  assert.equal(parentConsentHistory[0].granted, false);
  const unlinkedParent = new User({ name: 'Unlinked Parent', email: 'unlinked-parent@example.edu', role: 'parent', emailVerified: true });
  await unlinkedParent.setPassword('UnlinkedParent123'); await unlinkedParent.save();
  const unlinkedClient = await secureAgent();
  await post(unlinkedClient.agent, unlinkedClient.csrfToken, '/api/v1/auth/parent/login', { email: unlinkedParent.email, password: 'UnlinkedParent123' }).expect(200);
  await unlinkedClient.agent.get(`/api/v1/parents/children/${student.id}/progress`).expect(404);
  assert.deepEqual((await unlinkedClient.agent.get('/api/v1/parents/consents').expect(200)).body.data, []);

  const admin = await User.findOne({ email: 'admin@example.edu' });
  const adminClient = await secureAgent();
  await post(adminClient.agent, adminClient.csrfToken, '/api/v1/auth/admin/login', { email: admin.email, password: 'AdminSecure123' }).expect(200);
  assert.equal((await adminClient.agent.get('/api/v1/users/me').expect(200)).body.data.user.role, 'platform_admin');
  await adminClient.agent.get('/api/v1/students/profile').expect(403);
  await adminClient.agent.get('/api/v1/parents/children').expect(403);
  const chapter = await post(adminClient.agent, adminClient.csrfToken, '/api/v1/admin/syllabus', { classLevel: 12, board: 'CBSE', subject: 'Physics', chapter: 'Optics' }).expect(201);
  assert.equal((await studentClient.agent.get('/api/v1/students/syllabus?classLevel=12&board=CBSE').expect(200)).body.data.some((row) => row._id === chapter.body.data._id), true);
  await post(adminClient.agent, adminClient.csrfToken, '/api/v1/admin/questions', { classLevel: 12, board: 'CBSE', subject: 'Physics', chapter: 'Optics', text: 'Find the focal length.', answer: 'Use the lens equation.', marks: 2, difficulty: 'easy', questionType: 'numerical' }).expect(201);
  await adminClient.agent.patch('/api/v1/admin/usage/limits').set('x-csrf-token', adminClient.csrfToken).send({ dailyAiLimit: 7 }).expect(200);
  assert.equal((await adminClient.agent.get('/api/v1/admin/usage').expect(200)).body.data.ai.dailyLimitPerStudent, 7);
  await adminClient.agent.get('/api/v1/admin/exams').expect(200);
  await adminClient.agent.post('/api/v1/admin/subscriptions').set('x-csrf-token', adminClient.csrfToken).send({ userId: student.id, plan: 'MindTrace Plus' }).expect(201);
  assert.equal((await adminClient.agent.get('/api/v1/admin/usage').expect(200)).body.data.subscriptions.active, 1);
  assert.ok((await adminClient.agent.get('/api/v1/admin/usage').expect(200)).body.data.activity.recent.length > 0);
  const promoted = await adminClient.agent.patch(`/api/v1/admin/users/${other.id}/role`).set('x-csrf-token', adminClient.csrfToken).send({ role: 'parent' }).expect(200);
  assert.equal(promoted.body.data.role, 'parent');
  assert.equal((await otherClient.agent.get('/api/v1/users/me').expect(200)).body.data.user.role, 'parent');
  await otherClient.agent.get('/api/v1/students/profile').expect(403);
  const promotedParentClient = await secureAgent();
  const promotedParentLogin = await post(promotedParentClient.agent, promotedParentClient.csrfToken, '/api/v1/auth/parent/login', { email: other.email, password: 'SecondSecure123' }).expect(200);
  assert.equal(promotedParentLogin.body.data.user.role, 'parent');
  await promotedParentClient.agent.get('/api/v1/parents/children').expect(200);
  await parentClient.agent.get('/api/v1/admin/subscriptions').expect(403);
  await otherClient.agent.get('/api/v1/admin/users').expect(403);
});
