# FlowGate API on Vercel

Use a separate Vercel project for the API. Stage the repository root manifests, TypeScript configs, packages and apps/api from git in a clean directory. Copy api/, public/ and vercel.json from this folder to that directory. Link the directory to flowgate-api only. Do not copy the web project's .vercel folder or include local environment files.

The API uses the pooled Neon DATABASE_URL, TLS REDIS_URL, JWT_SECRET, JWT_EXPIRES_IN, NOTIFICATION_ENCRYPTION_KEY, WEBHOOK_HMAC_SECRET and a separate FLOWGATE_JOB_SECRET. Apply Prisma migrations with the direct Neon URL before deploying schema changes. Never reseed the migrated database.

The entrypoint disables continuous polling. Successful writes attempt a bounded queue drain. Configure Upstash QStash to POST /internal/jobs at minute 17 of each hour with an Authorization bearer token matching FLOWGATE_JOB_SECRET. The scheduled sweep recovers pending outbox events and delayed jobs during idle periods. Monitor failed jobs and free quotas. Verify /health, unauthenticated job rejection, authorized job completion, queue counts and a full demo approval before promoting a new backend.

The web project uses NEXT_PUBLIC_API_URL=https://flowgate-api.vercel.app at build time. A rollback after writes requires reconciling any new records before repointing traffic.
