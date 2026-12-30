# ReelForge

ReelForge converts uploaded videos into short-form exports using transcription, AI hook/caption suggestions, FFmpeg rendering, and Cloudinary storage. The web app and worker are separate processes: the web app accepts uploads and queues jobs; the worker claims jobs and renders them.

## Requirements

- Node.js 20.9 or newer
- MongoDB Atlas or a MongoDB replica set; multi-document transactions are required for billing fulfillment and quota release
- Firebase Authentication and Firebase Admin service-account credentials
- Cloudinary video storage
- Razorpay keys for live checkout and a configured webhook
- Optional OpenAI transcription and OpenRouter text-generation keys
- FFmpeg/FFprobe static binaries installed by their package install scripts

For large uploads, deploy on a Node.js server or container with a request-body limit and timeout compatible with `MAX_VIDEO_SIZE_MB`. Some serverless providers impose a much smaller request limit regardless of this app setting; use direct-to-Cloudinary signed uploads before deploying there.

## Local Setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and fill in the required values. Never commit `.env.local` or any other `.env*` file.
3. Start the Next.js app with `npm run dev`.
4. Start the background worker in another terminal with `npm run worker`.
5. Open `http://localhost:3000`.

The upload and generation flow requires the worker to be running. Jobs are persisted in MongoDB, claimed with a lease, retried up to `WORKER_MAX_ATTEMPTS`, and refunded after terminal failure.

## Environment Variables

See `.env.example` for the complete variable list. The most important groups are:

- Database: `MONGODB_URI`; `MONGODB_TEST_URI` is used only by optional integration tests and must point to a disposable replica set.
- Firebase: `NEXT_PUBLIC_FIREBASE_*` for the browser; `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, and `NEXT_PUBLIC_FIREBASE_PROJECT_ID` for server verification.
- Billing: `NEXT_PUBLIC_RAZORPAY_KEY_ID` is public checkout configuration; `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` are server-only. Configure Razorpay to POST captured-payment events to `/api/payments/webhook` and use the exact same webhook secret in the deployment environment.
- YouTube OAuth: `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`, `OAUTH_STATE_SECRET`, and `YOUTUBE_TOKEN_ENCRYPTION_KEY`. The encryption key must be 32 random bytes encoded as base64. Generate independent random values for the state-signing and token-encryption secrets; do not reuse provider credentials.
- AI: `OPENAI_API_KEY` enables Whisper transcription; `OPENROUTER_API_KEY` enables clip analysis and metadata generation. Missing services produce clearly marked fallback output rather than invented transcripts.
- Storage: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.
- Limits: `MAX_VIDEO_SIZE_MB`, `MAX_VIDEO_DURATION_SECONDS`, `MAX_ACTIVE_JOBS_PER_USER`, `WORKER_POLL_INTERVAL_MS`, `WORKER_MAX_ATTEMPTS`, and `JOB_LEASE_MS`.

Generate local random keys without putting the resulting output in source control. For example, use Node's `crypto.randomBytes(32)` and encode the bytes using base64 for `YOUTUBE_TOKEN_ENCRYPTION_KEY`.

## Billing and Plans

Plan IDs, credit amounts, INR amounts in paise, display prices, currency, and features are defined in `lib/billing/plans.ts`. The pricing page and Razorpay order endpoint use this catalog. Payment callbacks are authenticated and owner-checked; the webhook independently verifies Razorpay's raw-body signature. Both paths use the same transaction-safe, idempotent fulfillment helper.

MongoDB transactions require a replica set. Local single-node MongoDB must be configured as a replica set before running payment fulfillment or the database integration tests.

## Uploads and Worker

The upload endpoint accepts a raw video request body and streams it to Cloudinary with a byte cap. It validates the declared video MIME type and configured size, while the worker verifies media duration with FFprobe. Do not rely on browser MIME validation as a security boundary.

Run the web process and worker separately in production. The worker claims only ready or expired-lease jobs; set the worker variables for the expected render time and concurrency. The app persists export dimensions, caption/hook templates, and watermark settings on each job so retries keep the selected output options.

Rate limits are stored in MongoDB and key off the client IP forwarded by the hosting proxy plus Firebase UID. Deploy behind a trusted proxy that overwrites forwarding headers; do not trust arbitrary client-provided `X-Forwarded-For` values at a public origin.

## Commands and Tests

- `npm run dev`: start the app in development
- `npm run worker`: start the job worker
- `npm run lint`: run ESLint
- `npm run typecheck`: run `tsc --noEmit`
- `npm test`: run unit tests and optional integration/E2E smoke tests
- `npm run build`: create the production build

Pure unit tests run without external services. To run Mongo-backed reservation, job-claim, and payment-fulfillment tests, set `MONGODB_TEST_URI` to a disposable replica-set database. To run the live landing-page smoke test, set `E2E_BASE_URL` to a running ReelForge URL. These tests are skipped when the corresponding URL is absent.

## Troubleshooting

- Checkout is unavailable: confirm both the public Razorpay key and server key pair are set; never expose `RAZORPAY_KEY_SECRET` or `RAZORPAY_WEBHOOK_SECRET` to the browser.
- Payment webhook returns 401: verify the Razorpay webhook secret and ensure the handler receives the unmodified request body.
- OAuth cannot start: verify the Google redirect URI is `${NEXT_PUBLIC_APP_URL}/api/auth/youtube/callback` and configure both OAuth secrets. YouTube publishing remains disabled until its full upload/privacy flow is implemented.
- A job remains queued: confirm `npm run worker` is running and connected to MongoDB; inspect worker logs using the job ID.
- FFmpeg is unavailable: confirm package install scripts were permitted for `ffmpeg-static` and `ffprobe-static`, then reinstall dependencies.
- Transaction errors: confirm the MongoDB deployment is a replica set and that its user can perform transactions.

## Security Follow-up

A MongoDB Atlas credential was exposed in a previously published commit. The repository code has been changed to avoid embedding it, but code changes do not revoke an exposed credential. **Manually rotate/revoke that database user credential in Atlas, update `.env.local` and all deployment secret stores, verify the old credential no longer authenticates, and review Git history.** If your incident policy requires complete removal from history, coordinate a history rewrite with repository collaborators and invalidate affected clones. Do not paste the replacement secret into issues, chat, source code, or commits.
