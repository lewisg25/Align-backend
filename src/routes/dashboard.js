const express = require('express');
const { dailyQuestions } = require('../services/questionService');
const { serializeUser } = require('../services/userSerializer');

function dashboardRoutes({ requireAuth }) {
  const router = express.Router();

  router.get('/', requireAuth, async (req, res) => {
    const dailyCheckIn = await dailyQuestions(req.user);
    const { partnerId, timezone, ...user } = serializeUser(req.user);

    res.json({
      message: `Welcome, ${req.user.firstName}!`,
      user,
      dailyCheckIn,
      questions: dailyCheckIn.questions
    });
  });

  return router;
}

module.exports = dashboardRoutes;
