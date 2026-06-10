const express = require('express');
const axios = require('axios');
const router = express.Router();

const READING_PROGRESS_SERVICE_URL = process.env.READING_PROGRESS_SERVICE_URL;


const getForwardHeaders = (req) => ({
  'Authorization': req.headers['authorization'],
  'x-user-id': req.headers['x-user-id'],
  'x-user-role': req.headers['x-user-role'],
  'Content-Type': 'application/json'
});

router.post('/update', async (req, res) => {
  try {
    const response = await axios.post(`${READING_PROGRESS_SERVICE_URL}/api/v1/progress/update`, req.body, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.get('/user/:userId/document/:documentId', async (req, res) => {
  try {
    const response = await axios.get(`${READING_PROGRESS_SERVICE_URL}/api/v1/progress/user/${req.params.userId}/document/${req.params.documentId}`, {
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

module.exports = router;
