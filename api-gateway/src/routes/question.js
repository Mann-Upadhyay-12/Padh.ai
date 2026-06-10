const express = require('express');
const axios = require('axios');
const router = express.Router();

const QUESTION_SERVICE_URL = process.env.QUESTION_SERVICE_URL || 'http://localhost:8011';


const getForwardHeaders = (req) => ({
  'Authorization': req.headers['authorization'],
  'x-user-id': req.headers['x-user-id'],
  'x-user-role': req.headers['x-user-role']
});

router.get('/documents/:documentId', async (req, res) => {
  try {
    const response = await axios.get(`${QUESTION_SERVICE_URL}/api/v1/questions/documents/${req.params.documentId}/questions`, {
      headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.get('/sessions/:sessionId', async (req, res) => {
  try {
    const response = await axios.get(`${QUESTION_SERVICE_URL}/api/v1/questions/sessions/${req.params.sessionId}/questions`, {
      headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

module.exports = router;
