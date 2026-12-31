const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const swaggerUi = require('swagger-ui-express');
const { env } = require('./config/env');
const { setCsrfToken, csrfProtection } = require('./middleware/csrf');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const studentRoutes = require('./routes/studentRoutes');
const parentRoutes = require('./routes/parentRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { openapi } = require('./docs/openapi');
const mongoose = require('mongoose');
const { randomUUID } = require('node:crypto');

const productionFrontendOrigin = 'https://mindtrace-bjkq.onrender.com';
const allowedFrontendOrigins = new Set([...env.FRONTEND_URL, productionFrontendOrigin]);

function createApp() {
  const app = express();
  if (env.TRUST_PROXY_HOPS > 0) app.set('trust proxy', env.TRUST_PROXY_HOPS);
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    req.requestId = randomUUID();
    res.setHeader('X-Request-ID', req.requestId);
    next();
  });
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"], baseUri: ["'self'"], fontSrc: ["'self'", 'https:', 'data:'],
        scriptSrc: ["'self'", "'unsafe-inline'"], styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'], connectSrc: ["'self'", 'https:'], objectSrc: ["'none'"],
        frameAncestors: ["'none'"], upgradeInsecureRequests: env.NODE_ENV === 'production' ? [] : null,
      },
    },
    crossOriginEmbedderPolicy: false,
  }));
  app.use(cors({
    origin: (requestOrigin, callback) => {
      if (!requestOrigin) return callback(null, false);
      return callback(null, allowedFrontendOrigins.has(requestOrigin) ? requestOrigin : false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  }));
  app.use(express.json({ limit: '16mb', type: 'application/json' }));
  app.use(express.urlencoded({ extended: false, limit: '8kb' }));
  app.use(cookieParser());
  app.use(csrfProtection);

  app.get('/api/v1/health', (_req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.status(ready ? 200 : 503).json({ data: { status: ready ? 'ok' : 'unavailable', database: ready ? 'connected' : 'disconnected', timestamp: new Date().toISOString() } });
  });
  app.get('/api/v1/auth/csrf', setCsrfToken);
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/students', studentRoutes);
  app.use('/api/v1/parents', parentRoutes);
  app.use('/api/v1/admin', adminRoutes);
  app.use('/api/student', studentRoutes);
  app.use('/api/parent', parentRoutes);
  app.use('/api/admin', adminRoutes);
  app.get('/api-docs/openapi.json', (_req, res) => res.json(openapi));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi, { explorer: true }));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
