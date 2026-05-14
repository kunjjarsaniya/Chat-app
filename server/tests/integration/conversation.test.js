// ============================================================
// tests/integration/conversation.test.js
// ============================================================
const request = require('supertest');
const User = require('../../models/User');
require('../setup/mongoMemory');

let app;
beforeAll(() => { app = require('../setup/testApp'); });

const userA = { fullName: 'Alice', username: 'alice', email: 'alice@test.com', password: 'password123' };
const userB = { fullName: 'Bob',   username: 'bob',   email: 'bob@test.com',   password: 'password123' };

const loginAs = async (credentials) => {
    const res = await request(app).post('/api/auth/login').send(credentials);
    return res.headers['set-cookie'];
};

describe('Conversation endpoints', () => {
    let cookieA, cookieB, userAId, userBId;

    beforeEach(async () => {
        const a = await request(app).post('/api/auth/signup').send(userA);
        const b = await request(app).post('/api/auth/signup').send(userB);
        
        userAId = a.body.userId;
        userBId = b.body.userId;

        // Manually verify users in DB for testing
        await User.updateMany({ _id: { $in: [userAId, userBId] } }, { emailVerified: true });

        cookieA = await loginAs({ email: userA.email, password: userA.password });
        cookieB = await loginAs({ email: userB.email, password: userB.password });
    });

    it('GET /api/conversations — returns empty list initially', async () => {
        const res = await request(app).get('/api/conversations').set('Cookie', cookieA);
        expect(res.status).toBe(200);
        expect(res.body.conversations).toHaveLength(0);
    });

    it('POST /api/conversations/direct — creates a new conversation', async () => {
        const res = await request(app)
            .post('/api/conversations/direct')
            .set('Cookie', cookieA)
            .send({ userId: userBId });
        expect(res.status).toBe(200);
        expect(res.body.conversation).toBeDefined();
        expect(res.body.conversation.type).toBe('direct');
    });

    it('POST /api/conversations/direct — returns existing conversation on repeat call', async () => {
        const r1 = await request(app).post('/api/conversations/direct').set('Cookie', cookieA).send({ userId: userBId });
        const r2 = await request(app).post('/api/conversations/direct').set('Cookie', cookieA).send({ userId: userBId });
        expect(r1.body.conversation._id).toBe(r2.body.conversation._id);
    });

    it('returns 400 when userId is missing', async () => {
        const res = await request(app).post('/api/conversations/direct').set('Cookie', cookieA).send({});
        expect(res.status).toBe(400);
    });

    it('returns 401 when unauthenticated', async () => {
        const res = await request(app).get('/api/conversations');
        expect(res.status).toBe(401);
    });
});
