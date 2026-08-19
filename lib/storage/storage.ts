import { storage } from "@/lib/auth/firebaseAdmin";
import fs from "fs";
import path from "path";

/**
 * Uploads a local file to Firebase Storage and returns the public download URL.
 * 
 * @param localFilePath The absolute path to the local file
 * @param destinationPath The path in the Firebase Storage bucket
 */
export async function uploadToFirebaseStorage(localFilePath: string, destinationPath: string): Promise<string> {
  const bucket = storage.bucket();

  await bucket.upload(localFilePath, {
    destination: destinationPath,
    metadata: {
      cacheControl: "public, max-age=31536000",
    },
  });

  // Make the file publicly accessible
  const file = bucket.file(destinationPath);
  await file.makePublic();

  return `https://storage.googleapis.com/${bucket.name}/${destinationPath}`;
}
