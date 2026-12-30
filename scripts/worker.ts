import { config } from 'dotenv';
config({ path: '.env.local' });
import mongoose from 'mongoose';
import { Job } from '../models/Job';
import { processJobById, reapExhaustedJobs } from '../lib/pipeline/processor';

const MONGODB_URI = process.env.MONGODB_URI || '';

let isProcessing = false;
const pollIntervalMs = Number.parseInt(process.env.WORKER_POLL_INTERVAL_MS || '4000', 10);
const maxAttempts = Number.parseInt(process.env.WORKER_MAX_ATTEMPTS || '3', 10);

async function startWorker() {
  if (!MONGODB_URI) {
    console.error("MONGODB_URI is required");
    process.exit(1);
  }

  await mongoose.connect(MONGODB_URI);
  console.log("Worker connected to MongoDB, polling for jobs...");

  const poll = async () => {
    if (isProcessing) return;
    isProcessing = true;

    try {
      await reapExhaustedJobs();
      const now = new Date();
      const job = await Job.findOne({
        $or: [
          { status: 'PENDING', availableAt: { $lte: now } },
          { status: 'PROCESSING', leaseUntil: { $lt: now }, attempts: { $lt: maxAttempts } },
        ],
      }).sort({ availableAt: 1, createdAt: 1 });

      if (job) {
        console.log(`[Worker] Found pending job: ${job._id} for Video: ${job.videoId}`);
        try {
          await processJobById(job._id.toString());
        } catch (err) {
          console.error(JSON.stringify({ event: 'worker_job_error', jobId: job._id.toString(), error: err instanceof Error ? err.message : 'unknown' }));
        }
      }
    } catch (err) {
      console.error(JSON.stringify({ event: 'worker_poll_error', error: err instanceof Error ? err.message : 'unknown' }));
    } finally {
      isProcessing = false;
    }
  };

  void poll();
  setInterval(() => void poll(), Number.isFinite(pollIntervalMs) && pollIntervalMs > 0 ? pollIntervalMs : 4000);
}

startWorker();

