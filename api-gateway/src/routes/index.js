const express = require('express');
const router = express.Router();

const authRouter = require('./auth');
const notificationRouter = require('./notification');
const pdfRouter = require('./pdf');
const contentRouter = require('./content');
const sessionRouter = require('./session');
const readingProgressRouter = require('./reading_progress');
const questionRouter = require('./question');
const aiProxy = require('./ai-proxy'); 
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

router.use('/auth', authRouter);


router.use('/v1/ai', authenticateToken, aiProxy);


router.use('/notifications', authenticateToken, authorizeRoles('admin', 'teacher', 'student'), notificationRouter);
router.use('/pdfs', authenticateToken, pdfRouter);
router.use('/content', authenticateToken, contentRouter);
router.use('/sessions', authenticateToken, sessionRouter);
router.use('/progress', authenticateToken, readingProgressRouter);
router.use('/questions', authenticateToken, questionRouter);

module.exports = router;
