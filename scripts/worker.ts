import { config } from 'dotenv';
config({ path: '.env.local' });
import mongoose from 'mongoose';
import { Job } from '../models/Job';
import { processJobById } from '../lib/pipeline/processor';

const MONGODB_URI = process.env.MONGODB_URI || '';

let isProcessing = false;

async function startWorker() {
  if (!MONGODB_URI) {
    console.error("MONGODB_URI is required");
    process.exit(1);
  }

  await mongoose.connect(MONGODB_URI);
  console.log("Worker connected to MongoDB, polling for jobs...");

  setInterval(async () => {
    if (isProcessing) return;

    try {
      const job = await Job.findOneAndUpdate(
        { status: 'PENDING' },
        { status: 'PROCESSING', currentStage: 'UPLOAD' },
        { returnDocument: 'after', sort: { createdAt: 1 } }
      );

      if (job) {
        isProcessing = true;
        console.log(`[Worker] Found pending job: ${job._id} for Video: ${job.videoId}`);
        try {
          await processJobById(job._id.toString());
        } catch (err) {
          console.error(`[Worker] Job error for ${job._id}:`, err);
        } finally {
          isProcessing = false;
        }
      }
    } catch (err) {
      console.error("Worker polling error:", err);
      isProcessing = false;
    }
  }, 4000);
}

startWorker();

