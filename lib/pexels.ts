import axios from "axios";
import fs from "fs";
import path from "path";
import os from "os";

export async function fetchBRollVideo(keyword: string): Promise<string | null> {
  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey) {
    console.warn("PEXELS_API_KEY is not set. Skipping B-Roll generation.");
    return null;
  }

  try {
    // 1. Search Pexels for a portrait (9:16) video matching the keyword
    const searchRes = await axios.get(`https://api.pexels.com/videos/search?query=${encodeURIComponent(keyword)}&orientation=portrait&per_page=1`, {
      headers: {
        Authorization: apiKey
      }
    });

    if (searchRes.data.videos.length === 0) {
      console.warn(`No B-Roll found for keyword: ${keyword}`);
      return null;
    }

    const video = searchRes.data.videos[0];
    
    // Find the highest quality HD/SD video link (usually hd)
    const videoFile = video.video_files.find((f: any) => f.quality === 'hd') || video.video_files[0];
    if (!videoFile || !videoFile.link) {
      return null;
    }

    // 2. Download the video file to tmp directory
    console.log(`Downloading B-Roll for keyword "${keyword}"...`);
    const downloadRes = await axios.get(videoFile.link, { responseType: 'arraybuffer' });
    
    const tmpFilePath = path.join(os.tmpdir(), `broll_${Date.now()}.mp4`);
    fs.writeFileSync(tmpFilePath, downloadRes.data);
    
    return tmpFilePath;
  } catch (err: any) {
    console.error("Failed to fetch B-Roll from Pexels:", err.message);
    return null;
  }
}
