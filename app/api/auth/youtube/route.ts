import { NextResponse } from "next/server";
import { oauth2Client, YOUTUBE_SCOPES } from "@/lib/youtube";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId"); // We need the MongoDB User ID to know who to save the token for

  if (!userId) {
    return NextResponse.json({ error: "Missing userId" }, { status: 400 });
  }

  // Generate a url that asks permissions for YouTube scopes
  const authorizationUrl = oauth2Client.generateAuthUrl({
    access_type: "offline", // Important! This guarantees we get a refresh token
    scope: YOUTUBE_SCOPES,
    include_granted_scopes: true,
    prompt: "consent", // Force consent screen to ensure refresh token is returned
    state: userId, // Pass the User ID through the OAuth flow!
  });

  // Redirect the user to Google's OAuth consent screen
  return NextResponse.redirect(authorizationUrl);
}
