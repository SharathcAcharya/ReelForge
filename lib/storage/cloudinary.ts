import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export default cloudinary;

/**
 * Uploads a video to Cloudinary and returns a perfectly face-tracked 9:16 URL.
 * Cloudinary takes a few seconds to run the g_auto:faces AI model on large videos,
 * so we must poll or wait for it to be ready.
 */
export async function uploadAndTrackFace(localFilePath: string): Promise<string> {
  // If no credentials, just fail gracefully and fallback to normal FFmpeg pipeline
  if (!process.env.CLOUDINARY_API_KEY) {
    throw new Error("Missing Cloudinary API Key. Skipping AI Face Tracking.");
  }

  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload(
      localFilePath,
      {
        resource_type: "video",
        // Use eager transformations - g_auto:faces can only be applied as eager, not inline
        eager: [
          { width: 1080, height: 1920, crop: "fill", gravity: "auto:faces" }
        ],
        eager_async: false, // Wait for the transformation to complete before resolving
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        if (result && result.eager && result.eager[0] && result.eager[0].secure_url) {
          resolve(result.eager[0].secure_url);
        } else if (result && result.secure_url) {
          // Fallback to the original if eager is missing
          resolve(result.secure_url);
        } else {
          reject(new Error("Failed to get secure_url from Cloudinary"));
        }
      }
    );
  });
}

/**
 * Uploads a file (video or image) to Cloudinary and returns the public URL.
 * Replaces Firebase Storage to bypass bucket configuration issues.
 */
export async function uploadToCloudinary(localFilePath: string, folder: string = "reelforge"): Promise<string> {
  if (!process.env.CLOUDINARY_API_KEY) {
    throw new Error("Missing Cloudinary API Key. Cannot upload file.");
  }

  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload(
      localFilePath,
      {
        resource_type: "auto",
        folder: folder
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        if (result && result.secure_url) {
          resolve(result.secure_url);
        } else {
          reject(new Error("Failed to get secure_url from Cloudinary"));
        }
      }
    );
  });
}
