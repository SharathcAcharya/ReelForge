import axios from "axios";
import fs from "fs";
import path from "path";
import os from "os";

interface PexelsVideoFile {
  quality: string;
  link: string;
}

interface PexelsVideo {
  video_files: PexelsVideoFile[];
}

interface PexelsSearchResponse {
  videos: PexelsVideo[];
}

export async function fetchBRollVideo(keyword: string): Promise<string | null> {
  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey) {
    console.warn("PEXELS_API_KEY is not set. Skipping B-Roll generation.");
    return null;
  }

  try {
    // 1. Search Pexels for a portrait (9:16) video matching the keyword
    const searchRes = await axios.get<PexelsSearchResponse>(`https://api.pexels.com/videos/search?query=${encodeURIComponent(keyword)}&orientation=portrait&per_page=1`, {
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
    const videoFile = video.video_files.find((file) => file.quality === 'hd') || video.video_files[0];
    if (!videoFile || !videoFile.link) {
      return null;
    }

    // 2. Download the video file to tmp directory
    console.log(`Downloading B-Roll for keyword "${keyword}"...`);
    const downloadRes = await axios.get(videoFile.link, { responseType: 'arraybuffer' });
    
    const tmpFilePath = path.join(os.tmpdir(), `broll_${Date.now()}.mp4`);
    fs.writeFileSync(tmpFilePath, downloadRes.data);
    
    return tmpFilePath;
  } catch (error: unknown) {
    console.error("Failed to fetch B-Roll from Pexels:", error instanceof Error ? error.message : "unknown");
    return null;
  }
}
