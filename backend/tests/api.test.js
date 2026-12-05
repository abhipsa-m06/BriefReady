import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';

let mongoServer;
let app;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('BriefReady Backend End-to-End API', () => {
  let token = '';
  let projectId = '';

  it('GET /api/health returns service and AI status', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.status, 'ok');
    assert.ok(res.body.ai);
  });

  it('POST /api/auth/signup creates a user and returns JWT', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({
        name: 'Alex Rivera',
        email: 'alex@briefready.test',
        password: 'password123',
        role: 'freelancer',
      })
      .expect(201);

    assert.ok(res.body.token);
    assert.equal(res.body.user.email, 'alex@briefready.test');
    token = res.body.token;
  });

  it('POST /api/auth/login authenticates existing user', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'alex@briefready.test',
        password: 'password123',
      })
      .expect(200);

    assert.ok(res.body.token);
  });

  it('POST /api/projects creates project and runs Demo Mode analysis', async () => {
    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Clinic Booking Portal',
        clientName: 'Northside Health',
        originalRequest:
          'We need a modern web app with user login and appointment booking. Needs Stripe payment and must be ready in 3 days. Make it clean and fast.',
        teamContext: {
          availableTime: '3 days',
          teamSize: '1 developer',
        },
      })
      .expect(201);

    projectId = createRes.body.project._id;
    assert.equal(createRes.body.project.status, 'draft');

    const analyzeRes = await request(app)
      .post(`/api/projects/${projectId}/analyze`)
      .set('Authorization', `Bearer ${token}`)
      .send({ forceDemo: true })
      .expect(200);

    const project = analyzeRes.body.project;
    assert.equal(project.analysis.isAnalyzed, true);
    assert.equal(project.analysis.analysisSource, 'demo');
    assert.ok(project.analysis.requirements.some((r) => r.classification === 'CONFIRMED'));
    assert.ok(project.analysis.requirements.some((r) => r.classification === 'UNCLEAR'));
    assert.ok(project.analysis.requirements.some((r) => r.classification === 'MISSING'));
    assert.ok(project.analysis.risks.some((r) => r.category === 'deadline'));
    assert.ok(project.analysis.clientQuestions.length > 0);
    assert.ok(project.checklist.length > 0);
  });

  it('PATCH /api/projects/:id/brief updates brief and checklist toggles', async () => {
    const briefRes = await request(app)
      .patch(`/api/projects/${projectId}/brief`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        overview: 'Updated brief overview for Northside Health MVP.',
        deadlines: '2 weeks agreed after scope call.',
      })
      .expect(200);

    assert.equal(
      briefRes.body.project.brief.overview,
      'Updated brief overview for Northside Health MVP.'
    );

    const firstItem = briefRes.body.project.checklist[0];
    const chkRes = await request(app)
      .patch(`/api/projects/${projectId}/checklist/${firstItem.itemId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ completed: true })
      .expect(200);

    assert.equal(chkRes.body.project.checklist[0].completed, true);
  });

  it('POST /api/projects/:id/compare proposes changes without overwriting, then resolves on approval', async () => {
    const beforeReqsCount = (
      await request(app)
        .get(`/api/projects/${projectId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200)
    ).body.project.analysis.requirements.length;

    const cmpRes = await request(app)
      .post(`/api/projects/${projectId}/compare`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        clientResponseText:
          'We need two user roles: Admin and Patient. Launch deadline is 3 weeks from Monday. We will host on AWS and use a Figma design system. Please also add SMS reminders.',
        forceDemo: true,
      })
      .expect(200);

    const pending = cmpRes.body.project.pendingComparison;
    assert.ok(pending);
    // Requirements must NOT have been overwritten yet
    assert.equal(cmpRes.body.project.analysis.requirements.length, beforeReqsCount);

    const decisions = {};
    for (const c of pending.proposedChanges.newlyConfirmed) decisions[c.changeId] = 'approved';
    for (const c of pending.proposedChanges.added) decisions[c.changeId] = 'approved';
    for (const c of pending.proposedChanges.modified) decisions[c.changeId] = 'rejected';
    for (const c of pending.proposedChanges.removed) decisions[c.changeId] = 'rejected';

    const resolveRes = await request(app)
      .post(`/api/projects/${projectId}/compare/resolve`)
      .set('Authorization', `Bearer ${token}`)
      .send({ decisions })
      .expect(200);

    assert.equal(resolveRes.body.project.pendingComparison, null);
    assert.ok(resolveRes.body.project.history.some((h) => h.eventType === 'changes_applied'));
    assert.ok(resolveRes.body.project.history[0].previousSnapshot);
  });

  it('Feasibility Checker computes distinct multi-factor scores across project contexts', async () => {
    const rushRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: '2-Day Enterprise Portal',
        originalRequest:
          'Build an AI SaaS dashboard with Stripe billing, user auth, booking calendar, and CSV export in 2 days.',
        teamContext: {},
      })
      .expect(201);

    const rushAnalyzed = await request(app)
      .post(`/api/projects/${rushRes.body.project._id}/analyze`)
      .set('Authorization', `Bearer ${token}`)
      .send({ forceDemo: true })
      .expect(200);

    const calmRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: '4-Week Portfolio Website',
        originalRequest:
          'Create a web application with user login, dashboard, and email notifications for Admin and Staff roles. Launch deadline is 4 weeks, hosted on Vercel, with Figma design mockups and $2000 budget.',
        teamContext: {
          availableTime: '4 weeks',
          teamSize: '2 developers',
          skills: 'React, Node.js, Express, MongoDB',
          tools: 'Vercel, MongoDB Atlas',
          constraints: 'Open-source stack',
        },
      })
      .expect(201);

    const calmAnalyzed = await request(app)
      .post(`/api/projects/${calmRes.body.project._id}/analyze`)
      .set('Authorization', `Bearer ${token}`)
      .send({ forceDemo: true })
      .expect(200);

    const rushScore = rushAnalyzed.body.project.analysis.feasibility.score;
    const calmScore = calmAnalyzed.body.project.analysis.feasibility.score;

    assert.ok(rushScore < 45, `Expected rush project score < 45, got ${rushScore}`);
    assert.ok(calmScore > 75, `Expected well-scoped project score > 75, got ${calmScore}`);
    assert.equal(rushAnalyzed.body.project.analysis.feasibility.breakdown.length, 5);
    assert.notEqual(rushScore, calmScore);

    // Updating teamContext recalculates feasibility score dynamically
    const updatedRush = await request(app)
      .patch(`/api/projects/${rushRes.body.project._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        teamContext: {
          availableTime: '3 weeks',
          teamSize: '3 developers',
          skills: 'React, Node.js, Stripe, OpenAI',
          tools: 'Vercel, MongoDB Atlas, Stripe',
          constraints: 'MVP first',
        },
      })
      .expect(200);

    assert.ok(
      updatedRush.body.project.analysis.feasibility.score > rushScore,
      'Expected feasibility score to improve after adding capacity context'
    );
  });
});
