import ffmpeg from "fluent-ffmpeg";
import path from "path";
import fs from "fs";

/**
 * Applies a 9:16 crop to the video.
 * For MVP, this applies a center crop.
 * In the future, this can be integrated with MediaPipe to track faces
 * and generate dynamic cropping filters (e.g., sliding crop).
 */
export async function reframeToVertical(inputPath: string, outputPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    ffmpeg(inputPath)
      .complexFilter([
        {
          filter: 'scale',
          options: '1080:1920:force_original_aspect_ratio=increase',
          inputs: '0:v',
          outputs: 'scaled'
        },
        {
          filter: 'crop',
          options: '1080:1920',
          inputs: 'scaled',
          outputs: 'cropped'
        }
      ])
      .outputOptions([
        '-map [cropped]',
        '-map 0:a?',
        '-c:v libx264',
        '-preset fast',
        '-crf 23',
        '-c:a aac',
        '-b:a 128k'
      ])
      .save(outputPath)
      .on('end', () => resolve(outputPath))
      .on('error', (err) => reject(err));
  });
}
