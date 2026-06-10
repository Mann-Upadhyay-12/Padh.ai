const express = require('express');
const axios = require('axios');
const router = express.Router();

const BACKEND_SERVICE_URL = process.env.BACKEND_SERVICE_URL || 'http://127.0.0.1:8000';
const DOCUMENT_PROCESSING_SERVICE_URL = process.env.DOCUMENT_PROCESSING_SERVICE_URL || 'http://127.0.0.1:8007';


router.post('/generate-notes', async (req, res) => {
  try {
    const { document_id, section_id, raw_content, preferences } = req.body;
    let contentToProcess = raw_content;

    
    if (document_id && !contentToProcess) {
      try {
        console.log(`Fetching Master Summary for document: ${document_id}`);
        const metaRes = await axios.get(`${DOCUMENT_PROCESSING_SERVICE_URL}/api/v1/documents/${document_id}/metadata/master_summary`, {
          headers: { 'Authorization': req.headers['authorization'] }
        });
        
        if (metaRes.data && metaRes.data.value && metaRes.data.value.content) {
          contentToProcess = metaRes.data.value.content;
          console.log(`✓ Using Master Summary for ${document_id}`);
        }
      } catch (metaErr) {
        console.warn(`Could not fetch master summary for ${document_id}: ${metaErr.message}`);
        
      }
    }

    const response = await axios.post(`${BACKEND_SERVICE_URL}/api/v1/ai/generate-notes`, {
      ...req.body,
      raw_content: contentToProcess
    }, {
      headers: { ...req.headers, host: undefined, 'content-length': undefined },
      timeout: 300000
    });

    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('AI Note Proxy Error:', error.message);
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'AI Backend unreachable' });
  }
});

const QUESTION_SERVICE_URL = process.env.QUESTION_SERVICE_URL || 'http://127.0.0.1:8011';


router.post('/evaluate-answer', async (req, res) => {
  try {
    const { question_id, student_answer, question: providedQuestion, marking_scheme: providedScheme } = req.body;
    let questionText = providedQuestion;
    let markingScheme = providedScheme;

    if (question_id && (!questionText || !markingScheme)) {
      try {
        console.log(`Fetching Question & Marking Scheme for: ${question_id}`);
        
        
        const qRes = await axios.get(`${QUESTION_SERVICE_URL}/api/v1/questions/questions/${question_id}`, {
          headers: { 'Authorization': req.headers['authorization'] }
        });
        questionText = qRes.data.question_text;

        
        const msRes = await axios.get(`${QUESTION_SERVICE_URL}/api/v1/questions/questions/${question_id}/marking-scheme`, {
          headers: { 'Authorization': req.headers['authorization'] }
        });
        
        
        const ms = msRes.data;
        markingScheme = `
Total Marks: ${ms.total_marks}
Key Points to cover: ${JSON.stringify(ms.key_points)}
Grading Rubric: ${ms.grading_rubric}
Strictness: ${ms.strictness_level}
        `.trim();

        console.log(`✓ Fetched schema for ${question_id}`);
      } catch (err) {
        console.warn(`Could not fetch details for ${question_id}: ${err.message}`);
      }
    }

    const response = await axios.post(`${BACKEND_SERVICE_URL}/api/v1/ai/evaluate-answer`, {
      question: questionText,
      marking_scheme: markingScheme,
      student_answer,
      user_details: req.body.user_details
    }, {
      headers: { 'Authorization': req.headers['authorization'] }
    });

    res.json(response.data);
  } catch (error) {
    console.error('AI Evaluation Proxy Error:', error.message);
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'Evaluation failed' });
  }
});


router.all('/*', async (req, res) => {
  try {
    const targetUrl = `${BACKEND_SERVICE_URL}/api/v1/ai${req.path}`;
    const proxyHeaders = { ...req.headers };
    delete proxyHeaders.host;
    delete proxyHeaders['content-length'];

    console.log(`Proxying AI request: ${req.method} ${targetUrl}`);

    const response = await axios({
      method: req.method,
      url: targetUrl,
      data: req.body,
      params: req.query,
      headers: proxyHeaders,
      timeout: 300000 
    });

    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('AI Proxy Error:', error.message);
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else {
      res.status(500).json({ message: 'AI Backend unreachable', error: error.message });
    }
  }
});

module.exports = router;
