const express = require('express');
const axios = require('axios');
const router = express.Router();

const SESSION_SERVICE_URL = process.env.SESSION_SERVICE_URL;


const getForwardHeaders = (req) => ({
  'Authorization': req.headers['authorization'],
  'x-user-id': req.headers['x-user-id'],
  'x-user-role': req.headers['x-user-role'],
  'Content-Type': 'application/json'
});

router.post('/course/cohorts', async (req, res) => {
  try {
    const response = await axios.post(`${SESSION_SERVICE_URL}/api/v1/sessions/course_cohorts`, req.body, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.get('/course/cohorts/:cohortId/participants', async (req, res) => {
  try {
    const response = await axios.get(`${SESSION_SERVICE_URL}/api/v1/sessions/course_cohorts/${req.params.cohortId}/participants`, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.get('/course/cohorts/:cohortId/documents', async (req, res) => {
  try {
    const response = await axios.get(`${SESSION_SERVICE_URL}/api/v1/sessions/course_cohorts/${req.params.cohortId}/documents`, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.get('/course/cohorts/:cohortId/telemetrics', async (req, res) => {
  try {
    const response = await axios.get(`${SESSION_SERVICE_URL}/api/v1/sessions/course_cohorts/${req.params.cohortId}/telemetrics`, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.get('/teacher/:teacherId/cohorts', async (req, res) => {
  try {
    const response = await axios.get(`${SESSION_SERVICE_URL}/api/v1/sessions/teacher/${req.params.teacherId}/course_cohorts`, {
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


router.post('/learning-sessions', async (req, res) => {
  try {
    const response = await axios.post(`${SESSION_SERVICE_URL}/api/v1/sessions/learning-sessions`, req.body, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.get('/learning-sessions/:sessionId', async (req, res) => {
  try {
    const response = await axios.get(`${SESSION_SERVICE_URL}/api/v1/sessions/learning-sessions/${req.params.sessionId}`, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.get('/users/:userId/learning-sessions/active', async (req, res) => {
  try {
    const response = await axios.get(`${SESSION_SERVICE_URL}/api/v1/sessions/users/${req.params.userId}/learning-sessions/active`, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.post('/learning-sessions/:sessionId/end', async (req, res) => {
  try {
    const response = await axios.post(`${SESSION_SERVICE_URL}/api/v1/sessions/learning-sessions/${req.params.sessionId}/end`, req.body, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

module.exports = router;
