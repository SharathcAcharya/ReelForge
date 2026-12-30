import { google } from "googleapis";
import fs from "fs";
import { getYouTubeClientForUser } from "@/lib/auth/youtubeClient";

export async function publishToYouTube(
  userId: string,
  videoFilePath: string,
  title: string,
  description: string,
  tags: string[]
) {
  const youtube = google.youtube({
    version: "v3",
    auth: await getYouTubeClientForUser(userId)
  });

  console.log(`Starting YouTube upload for video: ${title}`);

  // We must upload the video in chunks using MediaFileUpload (which googleapis handles under the hood with a stream)
  const res = await youtube.videos.insert({
    part: ["snippet", "status"],
    requestBody: {
      snippet: {
        title: title.substring(0, 100), // Max 100 chars
        description: description.substring(0, 5000), // Max 5000 chars
        tags: tags.slice(0, 15), // YouTube likes around 15 tags max
        categoryId: "22", // People & Blogs
      },
      status: {
        privacyStatus: "private", // Always set to private for testing. User can change to public later, or we can make it public once they verify their app.
        selfDeclaredMadeForKids: false,
      },
    },
    media: {
      body: fs.createReadStream(videoFilePath),
    },
  });

  console.log(`Successfully uploaded to YouTube. Video ID: ${res.data.id}`);
  return res.data;
}
