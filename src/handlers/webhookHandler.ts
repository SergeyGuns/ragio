// ragio/src/handlers/webhookHandler.ts

import { Request, Response } from 'express';
import crypto from 'crypto';
import { envConfig } from '../config/environment';
import { gitService } from '../services/gitService';
import { logger } from '../utils/logger';

/**
 * Handles GitHub webhook events.
 *
 * Supports the `push` event for the default branch (master/main). On a push,
 * the repository is synced via {@link gitService.syncRepo}. The handler
 * verifies the HMAC SHA‑256 signature using the secret defined in
 * `WEBHOOK_SECRET`.
 */
export async function webhookHandler(req: Request, res: Response): Promise<void> {
  const signatureHeader = req.headers['x-hub-signature-256'];
  if (!signatureHeader || typeof signatureHeader !== 'string') {
    logger.warn('Missing or invalid X-Hub-Signature-256 header');
    return res.status(400).send('Bad Request: missing signature');
  }

  // GitHub sends the raw request body; ensure express parses it as Buffer
  const payload = req.body;
  if (!payload || typeof payload !== 'object') {
    logger.warn('Invalid webhook payload');
    return res.status(400).send('Bad Request: invalid payload');
  }

  const hmac = crypto.createHmac('sha256', envConfig.WEBHOOK_SECRET);
  const bodyString =
    typeof payload === 'string' ? payload : JSON.stringify(payload);
  hmac.update(bodyString, 'utf8');
  const computedSignature = `sha256=${hmac.digest('hex')}`;

  if (!crypto.timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(computedSignature))) {
    logger.warn('Webhook signature mismatch');
    return res.status(401).send('Unauthorized: invalid signature');
  }

  // Only handle push events
  const event = req.headers['x-github-event'];
  if (event !== 'push') {
    logger.info(`Ignoring non‑push event: ${String(event)}`);
    return res.sendStatus(200);
  }

  const repoFullName = payload.repository?.full_name;
  if (!repoFullName || typeof repoFullName !== 'string') {
    logger.warn('Missing repository name in push payload');
    return res.status(400).send('Bad Request: missing repository info');
  }

  try {
    await gitService.syncRepo(repoFullName);
    logger.info(`Processed push for ${repoFullName}`);
    res.sendStatus(200);
  } catch (err) {
    logger.error(`Error syncing repo ${repoFullName}:`, err);
    res.status(500).send('Internal Server Error');
  }
}
