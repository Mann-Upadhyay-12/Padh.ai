const express = require('express');
const router = express.Router();

const authRouter = require('./auth');
const notificationRouter = require('./notification');
const pdfRouter = require('./pdf');
const contentRouter = require('./content');
const sessionRouter = require('./session');
const aiProxy = require('./ai-proxy'); // New proxy for AI services
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

router.use('/auth', authRouter);

// AI Proxy - Forward all /api/v1/ai requests to the GenAI Backend
router.use('/v1/ai', aiProxy);

// Protected routes
router.use('/notifications', authenticateToken, authorizeRoles('admin', 'teacher', 'student'), notificationRouter);
router.use('/pdfs', authenticateToken, pdfRouter);
router.use('/content', authenticateToken, contentRouter);
router.use('/sessions', authenticateToken, sessionRouter);

module.exports = router;
