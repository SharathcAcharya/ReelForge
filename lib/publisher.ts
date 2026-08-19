import { google } from "googleapis";
import { YOUTUBE_SCOPES } from "./youtube";
import fs from "fs";

export async function publishToYouTube(
  youtubeRefreshToken: string,
  videoFilePath: string,
  title: string,
  description: string,
  tags: string[]
) {
  const CLIENT_ID = process.env.YOUTUBE_CLIENT_ID || "";
  const CLIENT_SECRET = process.env.YOUTUBE_CLIENT_SECRET || "";

  // Initialize a new OAuth2 client just for this request
  const oauth2Client = new google.auth.OAuth2(
    CLIENT_ID,
    CLIENT_SECRET
  );

  // Set the refresh token. Googleapis will automatically use this to get a fresh access_token
  oauth2Client.setCredentials({
    refresh_token: youtubeRefreshToken
  });

  const youtube = google.youtube({
    version: "v3",
    auth: oauth2Client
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
