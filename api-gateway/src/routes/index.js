const express = require('express');
const router = express.Router();

const authRouter = require('./auth');
const notificationRouter = require('./notification');
const pdfRouter = require('./pdf');
const contentRouter = require('./content');
const sessionRouter = require('./session');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

router.use('/auth', authRouter);

// Protected routes
router.use('/notifications', authenticateToken, authorizeRoles('admin', 'teacher'), notificationRouter);
router.use('/pdfs', authenticateToken, pdfRouter);
router.use('/content', authenticateToken, contentRouter);
router.use('/sessions', authenticateToken, sessionRouter);

module.exports = router;
