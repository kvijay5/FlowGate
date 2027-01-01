import { randomUUID, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { createApp } from './main';
import { OutboxPublisherService } from './outbox/outbox-publisher.service';
import { NotificationsProcessor } from './notifications/notifications.processor';
import { WebhooksProcessor } from './webhooks/webhooks.processor';
import { EscalationsProcessor } from './escalations/escalations.processor';

let startup: Promise<INestApplication> | undefined;
async function initialize() {
  const app = await createApp();
  await app.init();
  return app;
}

// Drain a bounded number of ready jobs without a blocking Redis polling loop.
async function drain(app: INestApplication) {
  const deadline = Date.now() + 20000;
  await app.get(OutboxPublisherService).processBatch();
  const processors = [
    app.get(NotificationsProcessor),
    app.get(WebhooksProcessor),
    app.get(EscalationsProcessor),
  ];
  await Promise.all(
    processors.map(async ({ worker }) => {
      for (let n = 0; n < 20 && Date.now() < deadline; n++) {
        const token = randomUUID();
        const job = await worker.getNextJob(token, { block: false });
        if (!job) break;
        await worker.processJob(job, token, () => false);
      }
    }),
  );
}

export function authorized(header?: string) {
  const secret = process.env.FLOWGATE_JOB_SECRET;
  if (!secret || !header) return false;
  const actual = Buffer.from(header);
  const expected = Buffer.from('Bearer ' + secret);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function handle(req: IncomingMessage, res: ServerResponse) {
  const sweep = req.url?.split('?')[0] === '/internal/jobs';
  if (sweep && (req.method !== 'POST' || !authorized(req.headers.authorization))) {
    res.writeHead(403).end();
    return;
  }
  const app = await (startup ??= initialize().catch((error) => {
    startup = undefined;
    throw error;
  }));
  if (sweep) {
    await drain(app);
    res.writeHead(204).end();
    return;
  }
  await new Promise<void>((resolve) => {
    res.once('finish', resolve);
    res.once('close', resolve);
    app.getHttpAdapter().getInstance()(req, res);
  });
  if (
    res.statusCode < 300 &&
    /^\/api\/v1\//.test(req.url || '') &&
    ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method || '') &&
    !req.url?.startsWith('/api/v1/auth/')
  ) {
    // The authenticated scheduler retries durable work if the runtime suspends here.
    await drain(app).catch(() => console.error('Queue sweep deferred'));
  }
}
