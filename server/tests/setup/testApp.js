// ============================================================
// tests/setup/testApp.js — Express app for tests (no listen)
// ============================================================
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-mitrax';

// Load app without starting the HTTP server
// server.js calls startServer() which calls listen() — so we import
// a stripped version that just exports the configured express app.
const app = require('../../server');
module.exports = app;
