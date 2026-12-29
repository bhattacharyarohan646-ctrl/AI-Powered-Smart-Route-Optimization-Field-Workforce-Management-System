import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { authenticateRequest } from './middleware/auth.js';
import {
  chatRateLimiter,
  chatRequestSchema,
  confirmationActionSchema,
  validateBody,
} from './middleware/rateLimit.js';
import { createDataAccess } from './services/dataAccess.js';
import { defaultConfirmationStore } from './agent/confirmationStore.js';
import { runAgentLoop } from './agent/agentLoop.js';
import { executeConfirmedProposal } from './agent/tools.js';
import { logError } from './utils/logger.js';

export function createApp({
  dataAccess = createDataAccess(),
  confirmationStore = defaultConfirmationStore,
  providerOptions = {},
} = {}) {
  const app = express();

  const allowedOrigins = (process.env.ALLOWED_ORIGIN || 'http://localhost:5173,http://localhost:3001')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, cb) {
        if (!origin || allowedOrigins.includes(origin)) {
          return cb(null, true);
        }
        return cb(new Error('CORS origin not allowed.'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      mode: process.env.APP_MODE || 'mock',
      provider: process.env.LLM_PROVIDER || 'gemini',
    });
  });

  app.post(
    '/api/chat',
    chatRateLimiter,
    authenticateRequest,
    validateBody(chatRequestSchema),
    async (req, res) => {
      try {
        const { message, history } = req.validatedBody;
        const result = await runAgentLoop({
          message,
          history,
          user: req.user,
          dataAccess,
          confirmationStore,
          providerOptions,
        });
        return res.json(result);
      } catch (err) {
        logError('chat_endpoint_error', err, {
          uid: req.user?.uid,
          role: req.user?.role,
          companyId: req.user?.companyId,
        });
        const status =
          err.category === 'rate_limit'
            ? 429
            : err.category === 'provider_timeout'
            ? 504
            : err.category === 'invalid_api_key' || err.category === 'provider_unavailable'
            ? 503
            : 500;
        return res.status(status).json({
          error: err.message || 'AI Assistant is temporarily unavailable.',
          category: err.category || 'server_error',
        });
      }
    }
  );

  app.post(
    '/api/chat/confirm',
    chatRateLimiter,
    authenticateRequest,
    validateBody(confirmationActionSchema),
    async (req, res) => {
      try {
        const outcome = await executeConfirmedProposal({
          token: req.validatedBody.confirmationToken,
          user: req.user,
          dataAccess,
          confirmationStore,
        });
        if (!outcome.ok) {
          return res.status(outcome.statusCode || 400).json({ error: outcome.error });
        }
        return res.json(outcome);
      } catch (err) {
        logError('confirm_endpoint_error', err, {
          uid: req.user?.uid,
          role: req.user?.role,
          companyId: req.user?.companyId,
        });
        const status = err.category === 'permission_denied' ? 403 : err.category === 'invalid_arguments' ? 400 : 500;
        return res.status(status).json({ error: err.message || 'Confirmation execution failed.' });
      }
    }
  );

  app.post(
    '/api/chat/cancel',
    chatRateLimiter,
    authenticateRequest,
    validateBody(confirmationActionSchema),
    (req, res) => {
      const outcome = confirmationStore.cancelProposal({
        token: req.validatedBody.confirmationToken,
        uid: req.user.uid,
        companyId: req.user.companyId,
      });
      if (!outcome.ok) {
        return res.status(outcome.status || 400).json({ error: outcome.error });
      }
      return res.json({ ok: true, proposalId: outcome.proposalId, status: 'cancelled' });
    }
  );

  return app;
}

const isMain = process.argv[1] && process.argv[1].endsWith('index.js');
if (isMain) {
  const port = Number(process.env.PORT || 5000);
  const app = createApp();
  app.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`RouteMind AI Server listening on port ${port} (${process.env.APP_MODE || 'mock'} mode)`);
  });
}
