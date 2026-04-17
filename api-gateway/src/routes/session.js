const express = require('express');
const axios = require('axios');
const router = express.Router();

const SESSION_SERVICE_URL = process.env.SESSION_SERVICE_URL;

// Helper to get headers for forwarding
const getForwardHeaders = (req) => ({
  'Authorization': req.headers['authorization'],
  'x-user-id': req.headers['x-user-id'],
  'x-user-role': req.headers['x-user-role'],
  'Content-Type': 'application/json'
});

router.post('/teacher/sessions', async (req, res) => {
  try {
    const response = await axios.post(`${SESSION_SERVICE_URL}/api/v1/sessions/teacher/sessions`, req.body, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.get('/teacher/sessions/:sessionId/participants', async (req, res) => {
  try {
    const response = await axios.get(`${SESSION_SERVICE_URL}/api/v1/sessions/teacher/sessions/${req.params.sessionId}/participants`, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.get('/teacher/sessions/:sessionId/documents', async (req, res) => {
  try {
    const response = await axios.get(`${SESSION_SERVICE_URL}/api/v1/sessions/teacher/sessions/${req.params.sessionId}/documents`, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.get('/teacher/sessions/:sessionId/telemetrics', async (req, res) => {
  try {
    const response = await axios.get(`${SESSION_SERVICE_URL}/api/v1/sessions/teacher/sessions/${req.params.sessionId}/telemetrics`, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.get('/teacher/:teacherId/sessions', async (req, res) => {
  try {
    const response = await axios.get(`${SESSION_SERVICE_URL}/api/v1/sessions/teacher/${req.params.teacherId}/sessions`, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.post('/enroll', async (req, res) => {
  try {
    const response = await axios.post(`${SESSION_SERVICE_URL}/api/v1/sessions/enroll`, req.body, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.get('/student/:studentId/enrollments', async (req, res) => {
  try {
    const response = await axios.get(`${SESSION_SERVICE_URL}/api/v1/sessions/student/${req.params.studentId}/enrollments`, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    console.error('Enrollments error:', error.message);
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

// Standard Study Sessions
router.post('/', async (req, res) => {
  try {
    const response = await axios.post(`${SESSION_SERVICE_URL}/api/v1/sessions/sessions`, req.body, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.get('/:sessionId', async (req, res) => {
  try {
    const response = await axios.get(`${SESSION_SERVICE_URL}/api/v1/sessions/sessions/${req.params.sessionId}`, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.get('/users/:userId/active', async (req, res) => {
  try {
    const response = await axios.get(`${SESSION_SERVICE_URL}/api/v1/sessions/users/${req.params.userId}/sessions/active`, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.post('/:sessionId/end', async (req, res) => {
  try {
    const response = await axios.post(`${SESSION_SERVICE_URL}/api/v1/sessions/sessions/${req.params.sessionId}/end`, req.body, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

module.exports = router;
