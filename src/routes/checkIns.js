const express = require('express');
const validate = require('../middleware/validate');
const schemas = require('../validation/schemas');
const checkIns = require('../services/checkInService');
const { dailyQuestions } = require('../services/questionService');

function checkInRoutes({ requireAuth }) {
  const router = express.Router();
  router.use(requireAuth);

  router.get('/questions', async (req, res) => {
    res.json(await dailyQuestions(req.user));
  });

  router.get('/responses', async (req, res) => {
    res.json(await checkIns.listResponses(req.user));
  });

  router.get('/summary/:weekIdentifier', async (req, res) => {
    const week = schemas.weekIdentifier.parse(req.params.weekIdentifier);
    res.json(await checkIns.weeklySummary(req.user, week));
  });

  router.get('/reminder', (req, res) => {
    res.json(checkIns.reminderSettings(req.user));
  });

  const saveReminder = async (req, res) => {
    res.json(await checkIns.updateReminder(req.user, req.body));
  };
  router.put('/reminder', validate(schemas.reminder), saveReminder);
  router.post('/reminder', validate(schemas.reminder), saveReminder);

  router.post('/submit', validate(schemas.submitCheckIn), async (req, res) => {
    res.json(await checkIns.submitCheckIn(req.user, req.body));
  });

  router.post('/response', validate(schemas.saveResponse), async (req, res) => {
    res.json(await checkIns.saveResponse(req.user, req.body));
  });

  router.put('/response/:responseId', validate(schemas.updateResponse), async (req, res) => {
    res.json(await checkIns.updateResponse(req.user, req.params.responseId, req.body));
  });

  router.delete('/response/:responseId', async (req, res) => {
    res.json(await checkIns.deleteResponse(req.user, req.params.responseId));
  });

  return router;
}

module.exports = checkInRoutes;
