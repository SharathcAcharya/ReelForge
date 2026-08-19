import { NextResponse } from "next/server";
import { oauth2Client } from "@/lib/youtube";
import dbConnect from "@/lib/mongodb";
import { User } from "@/models/User";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const userId = searchParams.get("state"); // We passed the User ID in the state param
    const error = searchParams.get("error");

    if (error) {
      console.error("YouTube OAuth Error from Google:", error);
      return NextResponse.redirect(new URL("/dashboard?error=youtube_auth_failed", request.url));
    }

    if (!code || !userId) {
      return NextResponse.json({ error: "Missing code or state" }, { status: 400 });
    }

    // Exchange the authorization code for an access token and refresh token
    const { tokens } = await oauth2Client.getToken(code);
    
    // Save the tokens to MongoDB
    await dbConnect();
    
    // Note: Google only sends a refresh_token on the FIRST authorization (when prompt=consent).
    // If the user authorizes again, tokens.refresh_token might be undefined.
    // We should only update it if it exists so we don't overwrite a valid one with undefined.
    
    const updateData: any = {
      youtube_access_token: tokens.access_token,
    };
    
    if (tokens.refresh_token) {
      updateData.youtube_refresh_token = tokens.refresh_token;
    }

    await User.findByIdAndUpdate(userId, {
      $set: updateData
    });

    // Redirect the user back to the dashboard with a success message
    return NextResponse.redirect(new URL("/dashboard?success=youtube_connected", request.url));

  } catch (error: any) {
    console.error("YouTube Callback Error:", error.message);
    return NextResponse.redirect(new URL("/dashboard?error=youtube_callback_error", request.url));
  }
}
