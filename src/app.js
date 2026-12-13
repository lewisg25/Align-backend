const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const { createTokens } = require('./services/tokens');
const requireAuth = require('./middleware/auth');
const { errorHandler, notFound } = require('./middleware/errors');
const authRoutes = require('./routes/auth');
const checkInRoutes = require('./routes/checkIns');
const dashboardRoutes = require('./routes/dashboard');

function createApp(env) {
  const app = express();
  const tokens = createTokens(env);
  const deps = { env, tokens, requireAuth: requireAuth(tokens) };

  // Behind a host's proxy (Render, Railway, …) so rate limiting sees real IPs.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: env.clientOrigins, credentials: true }));
  if (env.NODE_ENV !== 'test') app.use(morgan(env.isProduction ? 'combined' : 'dev'));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.get('/', (req, res) => res.json({ message: 'Align backend is running.' }));
  app.get('/health', (req, res) => {
    const database = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
    res.status(database === 'connected' ? 200 : 503).json({
      status: database === 'connected' ? 'healthy' : 'unhealthy',
      database,
      date: new Date().toISOString()
    });
  });

  // Each router is built once (so rate limits are shared) and mounted at both
  // / and /api so either base URL works for the frontend.
  const routers = {
    '/auth': authRoutes(deps),
    '/dashboard': dashboardRoutes(deps),
    '/check-ins': checkInRoutes(deps)
  };
  for (const [path, router] of Object.entries(routers)) {
    app.use([path, `/api${path}`], router);
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
