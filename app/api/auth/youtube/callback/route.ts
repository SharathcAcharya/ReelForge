import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { oauth2Client } from "@/lib/youtube";
import dbConnect from "@/lib/mongodb";
import { User } from "@/models/User";
import { OAuthState } from "@/models/OAuthState";
import { encryptToken } from "@/lib/auth/tokenVault";
import { verifyYouTubeOAuthState } from "@/lib/auth/youtubeState";

function oauthRedirect(request: Request, result: string) {
  const response = NextResponse.redirect(new URL(`/dashboard?${result}`, request.url));
  response.cookies.set("youtube_oauth_nonce", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/youtube/callback",
    maxAge: 0,
  });
  return response;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const error = searchParams.get("error");

    if (error) {
      console.error("YouTube OAuth Error from Google:", error);
      return oauthRedirect(request, "error=youtube_auth_failed");
    }

    if (!code || !state) return oauthRedirect(request, "error=youtube_invalid_state");
    const payload = verifyYouTubeOAuthState(state);
    if (!payload) return oauthRedirect(request, "error=youtube_invalid_state");
    const nonceCookie = request.headers.get("cookie")?.split(";")
      .map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith("youtube_oauth_nonce="))
      ?.slice("youtube_oauth_nonce=".length);
    if (!nonceCookie || nonceCookie !== payload.nonce) return oauthRedirect(request, "error=youtube_invalid_state");

    await dbConnect();
    const consumedState = await OAuthState.findOneAndDelete({
      firebaseUID: payload.firebaseUID,
      nonceHash: crypto.createHash("sha256").update(payload.nonce).digest("hex"),
      expiresAt: { $gt: new Date() },
    });
    if (!consumedState) return oauthRedirect(request, "error=youtube_invalid_state");

    const user = await User.findOne({ firebaseUID: payload.firebaseUID });
    if (!user) return oauthRedirect(request, "error=youtube_user_missing");
    const { tokens } = await oauth2Client.getToken(code);
    if (!tokens.access_token) throw new Error("YouTube did not return an access token");

    const refreshTokenEncrypted = tokens.refresh_token
      ? encryptToken(tokens.refresh_token)
      : user.youtubeTokens?.refreshTokenEncrypted;
    if (!refreshTokenEncrypted) throw new Error("YouTube did not return a refresh token");

    await User.updateOne(
      { _id: user._id },
      { $set: {
        "youtubeTokens.accessTokenEncrypted": encryptToken(tokens.access_token),
        "youtubeTokens.refreshTokenEncrypted": refreshTokenEncrypted,
        "youtubeTokens.expiresAt": tokens.expiry_date ? new Date(tokens.expiry_date) : undefined,
      } }
    );

    return oauthRedirect(request, "success=youtube_connected");

  } catch (error) {
    console.error(JSON.stringify({ event: "youtube_oauth_callback_failed", error: error instanceof Error ? error.message : "unknown" }));
    return oauthRedirect(request, "error=youtube_callback_error");
  }
}
