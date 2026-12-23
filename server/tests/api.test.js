import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';

let mongoServer;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test_orbitdesk_jwt_secret_key_for_vitest_only_12345';
  process.env.JWT_EXPIRES_IN = '1d';
  process.env.CLIENT_URL = 'http://localhost:5173';
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

const registerUser = async (overrides = {}) => {
  const agent = request.agent(app);
  const payload = {
    name: overrides.name || 'Aarav Patel',
    email: overrides.email || 'aarav@orbitdesk.test',
    password: overrides.password || 'StrongPass1',
    confirmPassword: overrides.password || 'StrongPass1',
  };
  const res = await agent.post('/api/auth/register').send(payload);
  return { agent, res, payload };
};

describe('OrbitDesk API Integration & Security Tests', () => {
  describe('Health Check', () => {
    it('GET /api/health returns 200 ok', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.status).toBe('ok');
    });
  });

  describe('Authentication & Authorization', () => {
    it('registers a user, sets HTTP-only cookie, and never returns password hash', async () => {
      const { res } = await registerUser();
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('aarav@orbitdesk.test');
      expect(res.body.data.user.password).toBeUndefined();
      const setCookie = res.headers['set-cookie']?.join(';') || '';
      expect(setCookie).toContain('orbitdesk_token=');
      expect(setCookie.toLowerCase()).toContain('httponly');
    });

    it('rejects duplicate email registration', async () => {
      await registerUser();
      const { res } = await registerUser();
      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('rejects weak passwords during registration', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Weak User',
        email: 'weak@orbitdesk.test',
        password: 'password',
      });
      expect(res.status).toBe(400);
    });

    it('logs in with valid credentials and rejects invalid credentials', async () => {
      await registerUser();
      const badRes = await request(app).post('/api/auth/login').send({
        email: 'aarav@orbitdesk.test',
        password: 'WrongPassword1',
      });
      expect(badRes.status).toBe(401);

      const okRes = await request(app).post('/api/auth/login').send({
        email: 'aarav@orbitdesk.test',
        password: 'StrongPass1',
      });
      expect(okRes.status).toBe(200);
      expect(okRes.body.data.user.password).toBeUndefined();
    });

    it('blocks protected routes without valid token and handles logout', async () => {
      const unauth = await request(app).get('/api/auth/me');
      expect(unauth.status).toBe(401);

      const invalidToken = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(invalidToken.status).toBe(401);

      const { agent } = await registerUser();
      const me = await agent.get('/api/auth/me');
      expect(me.status).toBe(200);

      const logoutRes = await agent.post('/api/auth/logout');
      expect(logoutRes.status).toBe(200);

      const afterLogout = await agent.get('/api/auth/me');
      expect(afterLogout.status).toBe(401);
    });
  });

  describe('Tasks, Notes & Note–Task Connections', () => {
    it('supports full task CRUD, filtering, and status completion timestamp', async () => {
      const { agent } = await registerUser();

      const create = await agent.post('/api/tasks').send({
        title: 'Learn JWT Authentication',
        description: 'Understand access tokens and HTTP-only cookies',
        priority: 'High',
        status: 'Todo',
        category: 'Learning',
        tags: ['JWT', 'Security'],
      });
      expect(create.status).toBe(201);
      const taskId = create.body.data.task._id;

      const list = await agent.get('/api/tasks?priority=High&search=JWT');
      expect(list.status).toBe(200);
      expect(list.body.data.tasks).toHaveLength(1);

      const statusRes = await agent.patch(`/api/tasks/${taskId}/status`).send({ status: 'Completed' });
      expect(statusRes.status).toBe(200);
      expect(statusRes.body.data.task.completedAt).toBeTruthy();

      const delRes = await agent.delete(`/api/tasks/${taskId}`);
      expect(delRes.status).toBe(200);

      const missing = await agent.get(`/api/tasks/${taskId}`);
      expect(missing.status).toBe(404);
    });

    it('rejects invalid MongoDB ObjectId cleanly', async () => {
      const { agent } = await registerUser();
      const res = await agent.get('/api/tasks/not-a-valid-id');
      expect(res.status).toBe(400);
    });

    it('creates, pins, favourites notes and links them bi-directionally to tasks', async () => {
      const { agent } = await registerUser();

      const noteRes = await agent.post('/api/notes').send({
        title: 'JWT Concepts',
        content: '## Access Tokens\n- Signed with **HS256**',
        category: 'Learning',
      });
      expect(noteRes.status).toBe(201);
      const noteId = noteRes.body.data.note._id;

      const pinRes = await agent.patch(`/api/notes/${noteId}/pin`);
      expect(pinRes.body.data.note.isPinned).toBe(true);

      const favRes = await agent.patch(`/api/notes/${noteId}/favourite`);
      expect(favRes.body.data.note.isFavourite).toBe(true);

      const taskRes = await agent.post('/api/tasks').send({
        title: 'Build Auth API',
        linkedNotes: [noteId],
      });
      expect(taskRes.status).toBe(201);
      expect(taskRes.body.data.task.linkedNotes).toHaveLength(1);
      expect(taskRes.body.data.task.linkedNotes[0].title).toBe('JWT Concepts');

      const noteDetail = await agent.get(`/api/notes/${noteId}`);
      expect(noteDetail.body.data.note.linkedTasks).toHaveLength(1);
      expect(noteDetail.body.data.note.linkedTasks[0].title).toBe('Build Auth API');

      // Deleting note cleans up reference on the task
      await agent.delete(`/api/notes/${noteId}`);
      const refreshedTask = await agent.get(`/api/tasks/${taskRes.body.data.task._id}`);
      expect(refreshedTask.body.data.task.linkedNotes).toHaveLength(0);
    });

    it('strictly isolates records across users (prevents IDOR)', async () => {
      const userA = await registerUser({ email: 'usera@orbitdesk.test' });
      const userB = await registerUser({ email: 'userb@orbitdesk.test' });

      const noteA = await userA.agent.post('/api/notes').send({ title: 'User A Private Note' });
      const taskA = await userA.agent.post('/api/tasks').send({ title: 'User A Private Task' });

      const bReadTask = await userB.agent.get(`/api/tasks/${taskA.body.data.task._id}`);
      expect(bReadTask.status).toBe(404);

      const bDeleteNote = await userB.agent.delete(`/api/notes/${noteA.body.data.note._id}`);
      expect(bDeleteNote.status).toBe(404);

      // User B cannot attach User A's note to their task
      const bLinkAttempt = await userB.agent.post('/api/tasks').send({
        title: 'Sneaky task',
        linkedNotes: [noteA.body.data.note._id],
      });
      expect(bLinkAttempt.status).toBe(400);
    });
  });

  describe('Focus Studio & Analytics', () => {
    it('starts, pauses, resumes, completes a focus session and reflects in analytics', async () => {
      const { agent } = await registerUser();

      const taskRes = await agent.post('/api/tasks').send({
        title: 'Study System Design',
        priority: 'Urgent',
      });
      const taskId = taskRes.body.data.task._id;

      const startRes = await agent.post('/api/focus/start').send({
        taskId,
        sessionType: 'focus',
        plannedDuration: 1500,
      });
      expect(startRes.status).toBe(201);
      const sessionId = startRes.body.data.session._id;

      const pauseRes = await agent.post(`/api/focus/${sessionId}/pause`);
      expect(pauseRes.status).toBe(200);
      expect(pauseRes.body.data.session.status).toBe('paused');

      const resumeRes = await agent.post(`/api/focus/${sessionId}/resume`);
      expect(resumeRes.status).toBe(200);
      expect(resumeRes.body.data.session.status).toBe('active');

      const completeRes = await agent.post(`/api/focus/${sessionId}/complete`).send({
        duration: 1500,
        completed: true,
      });
      expect(completeRes.status).toBe(200);
      expect(completeRes.body.data.session.completed).toBe(true);
      expect(completeRes.body.data.session.duration).toBe(1500);

      await agent.patch(`/api/tasks/${taskId}/status`).send({ status: 'Completed' });

      const dash = await agent.get('/api/analytics/dashboard');
      expect(dash.status).toBe(200);
      expect(dash.body.data.stats.totalTasks).toBe(1);
      expect(dash.body.data.stats.completedTasks).toBe(1);
      expect(dash.body.data.stats.todayFocusMinutes).toBe(25);
      expect(dash.body.data.stats.weeklyScore).toBeGreaterThan(0);

      const analytics = await agent.get('/api/analytics/productivity');
      expect(analytics.status).toBe(200);
      expect(analytics.body.data.summary.totalFocusMinutes).toBe(25);
      expect(analytics.body.data.summary.completedFocusSessions).toBe(1);
    });

    it('updates profile and changes password after verifying current password', async () => {
      const { agent } = await registerUser();

      const updateRes = await agent.put('/api/users/profile').send({
        name: 'Aarav K. Patel',
        roleTitle: 'MERN Engineer',
        preferences: { theme: 'dark', focusDuration: 30 },
      });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.user.name).toBe('Aarav K. Patel');
      expect(updateRes.body.data.user.preferences.focusDuration).toBe(30);

      const wrongPw = await agent.patch('/api/users/change-password').send({
        currentPassword: 'WrongPassword1',
        newPassword: 'NewStrongPass2',
        confirmPassword: 'NewStrongPass2',
      });
      expect(wrongPw.status).toBe(401);

      const goodPw = await agent.patch('/api/users/change-password').send({
        currentPassword: 'StrongPass1',
        newPassword: 'NewStrongPass2',
        confirmPassword: 'NewStrongPass2',
      });
      expect(goodPw.status).toBe(200);

      const loginNew = await request(app).post('/api/auth/login').send({
        email: 'aarav@orbitdesk.test',
        password: 'NewStrongPass2',
      });
      expect(loginNew.status).toBe(200);
    }, 15000);
  });
});
