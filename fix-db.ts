import dbConnect from './lib/mongodb';
import { Reel } from './models/Reel';
import { Video } from './models/Video';

async function fixDB() {
  await dbConnect();
  
  const failedVideos = await Video.find({ status: 'failed' });
  const videoIds = failedVideos.map(v => v._id);
  
  await Reel.updateMany(
    { videoId: { $in: videoIds }, hook: 'Processing...' },
    { 
      $set: { 
        hook: 'Failed to Process', 
        caption: 'An error occurred during an earlier version of the pipeline. Please generate a new reel.' 
      } 
    }
  );
  
  console.log('Fixed old failed reels in DB');
  process.exit(0);
}
fixDB();
