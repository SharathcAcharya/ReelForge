import { google } from "googleapis";
import dbConnect from "@/lib/mongodb";
import { User } from "@/models/User";
import { decryptToken, encryptToken } from "@/lib/auth/tokenVault";

export async function getYouTubeClientForUser(userId: string) {
  await dbConnect();
  const user = await User.findById(userId).select("youtubeTokens");
  const encryptedRefreshToken = user?.youtubeTokens?.refreshTokenEncrypted;
  if (!user || !encryptedRefreshToken) throw new Error("YouTube account is not connected");

  const client = new google.auth.OAuth2(
    process.env.YOUTUBE_CLIENT_ID,
    process.env.YOUTUBE_CLIENT_SECRET,
    process.env.NEXT_PUBLIC_APP_URL
      ? `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/youtube/callback`
      : "http://localhost:3000/api/auth/youtube/callback"
  );
  client.setCredentials({ refresh_token: decryptToken(encryptedRefreshToken) });

  const accessToken = await client.getAccessToken();
  if (!accessToken.token) throw new Error("Unable to refresh YouTube access token");

  const updates: Record<string, unknown> = {
    "youtubeTokens.accessTokenEncrypted": encryptToken(accessToken.token),
    "youtubeTokens.expiresAt": client.credentials.expiry_date ? new Date(client.credentials.expiry_date) : undefined,
  };
  if (client.credentials.refresh_token) {
    updates["youtubeTokens.refreshTokenEncrypted"] = encryptToken(client.credentials.refresh_token);
  }
  await User.updateOne({ _id: user._id }, { $set: updates });
  return client;
}
