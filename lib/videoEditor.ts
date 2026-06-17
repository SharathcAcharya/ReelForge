import ffmpeg from "fluent-ffmpeg";
import path from "path";
import fs from "fs";
import os from "os";

// Fix for Next.js Turbopack messing up ffmpeg-static paths
const isWindows = os.platform() === "win32";
const ffmpegExeName = isWindows ? "ffmpeg.exe" : "ffmpeg";
const ffprobeExeName = isWindows ? "ffprobe.exe" : "ffprobe";

const ffmpegPath = path.join(process.cwd(), "node_modules", "ffmpeg-static", ffmpegExeName);
const ffprobePath = path.join(process.cwd(), "node_modules", "ffprobe-static", "bin", isWindows ? "win32" : os.platform(), process.arch, ffprobeExeName);

if (fs.existsSync(ffmpegPath)) {
  ffmpeg.setFfmpegPath(ffmpegPath);
} else {
  console.warn("FFmpeg binary not found at", ffmpegPath);
}

// Ensure ffprobe path exists, else fallback to standard path
if (fs.existsSync(ffprobePath)) {
  ffmpeg.setFfprobePath(ffprobePath);
} else {
  // alternative fallback path depending on ffprobe-static structure
  const altProbe = path.join(process.cwd(), "node_modules", "ffprobe-static", ffprobeExeName);
  if (fs.existsSync(altProbe)) {
    ffmpeg.setFfprobePath(altProbe);
  } else {
    console.warn("FFprobe binary not found at", ffprobePath);
  }
}

interface Segment {
  start: number;
  end: number;
}

import { generateAssFile } from './subtitles';

export async function processVideo(
  inputPath: string,
  segments: Segment[] | null,
  words: { word: string; start: number; end: number; }[],
  voiceoverPath?: string
): Promise<string> {
  return new Promise(async (resolve, reject) => {
    try {
      const outputDir = path.dirname(inputPath);
      const filename = path.basename(inputPath, path.extname(inputPath));
      const finalOutputPath = path.join(outputDir, `${filename}_final.mp4`);
      
      // Get video duration to generate dynamic segments
      const duration = await new Promise<number>((res, rej) => {
        ffmpeg.ffprobe(inputPath, (err, metadata) => {
          if (err) return rej(err);
          res(metadata.format.duration || 0);
        });
      });

      // If we don't have proper segments from AI, generate two 15-second dynamic segments for a ~30s reel
      if (!segments || segments.length === 0) {
        if (duration > 40) {
          segments = [
            { start: duration * 0.15, end: (duration * 0.15) + 15 },
            { start: duration * 0.6, end: (duration * 0.6) + 15 }
          ];
        } else if (duration > 15) {
          segments = [{ start: 0, end: 15 }];
        } else {
          segments = [{ start: 0, end: duration }];
        }
      }

      // Step 1: Extract segments
      const segmentFiles: string[] = [];
      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        const segFile = path.join(outputDir, `${filename}_seg${i}.mp4`);
        await extractSegment(inputPath, segFile, seg.start, seg.end - seg.start);
        segmentFiles.push(segFile);
      }

      // Step 2: Concat segments
      const mergedFile = path.join(outputDir, `${filename}_merged.mp4`);
      await mergeSegments(segmentFiles, mergedFile);

      // Step 3: Dynamic Captions (.ass)
      const assPathRel = `public/uploads/${filename}.ass`;
      const assPathAbs = path.join(process.cwd(), assPathRel);
      generateAssFile(words, assPathAbs);
      // FFmpeg subtitles filter on Windows requires forward slashes and careful escaping
      const safeAssPath = assPathRel.replace(/\\/g, '/');

      // Step 4: Background Music & Audio Mixing
      const bgMusicPath = 'public/audio/bg_music_1.mp3';

      let command = ffmpeg(mergedFile).input(bgMusicPath);
      let primaryAudioInput = '0:a';
      
      // If we have an AI Voiceover, input it and use it as primary audio
      if (voiceoverPath) {
        command = command.input(voiceoverPath);
        primaryAudioInput = '2:a'; // 0 is video, 1 is bg_music, 2 is voiceover
      }

      command.complexFilter([
          // Video: Scale and Crop to 1080x1920, then apply Subtitles
          { filter: 'scale', options: '1080:1920:force_original_aspect_ratio=increase', inputs: '0:v', outputs: 'scaled' },
          { filter: 'crop', options: '1080:1920', inputs: 'scaled', outputs: 'cropped' },
          { filter: 'subtitles', options: safeAssPath, inputs: 'cropped', outputs: 'v_out' },
          
          // Audio: Reduce BG music volume, then mix with primary audio (original or voiceover)
          { filter: 'volume', options: '0.2', inputs: '1:a', outputs: 'bg_vol' },
          { filter: 'amix', options: 'inputs=2:duration=first:dropout_transition=2', inputs: [primaryAudioInput, 'bg_vol'], outputs: 'a_out' }
        ])
        .outputOptions([
          '-map [v_out]',
          '-map [a_out]',
          '-c:v libx264',
          '-preset fast',
          '-crf 23',
          '-c:a aac',
          '-b:a 128k'
        ])
        .save(finalOutputPath)
        .on('end', () => {
          // Cleanup temp files
          [...segmentFiles, mergedFile, assPathAbs].forEach(f => {
            if (fs.existsSync(f)) fs.unlinkSync(f);
          });
          resolve(finalOutputPath);
        })
        .on('error', (err) => {
          console.error("FFmpeg final render error:", err);
          reject(err);
        });

    } catch (err) {
      reject(err);
    }
  });
}

function extractSegment(input: string, output: string, start: number, duration: number): Promise<void> {
  return new Promise((resolve, reject) => {
    ffmpeg(input)
      .setStartTime(start)
      .setDuration(duration)
      .outputOptions(['-c:v libx264', '-preset fast', '-c:a aac'])
      .save(output)
      .on('end', () => resolve())
      .on('error', (err) => {
        console.error("FFmpeg extract error:", err);
        reject(err);
      });
  });
}

function mergeSegments(files: string[], output: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const listFile = output + ".txt";
    const fileContent = files.map(f => `file '${f.replace(/\\/g, "/")}'`).join('\n');
    fs.writeFileSync(listFile, fileContent);

    ffmpeg()
      .input(listFile)
      .inputOptions(['-f concat', '-safe 0'])
      .outputOptions(['-c copy'])
      .save(output)
      .on('end', () => {
        fs.unlinkSync(listFile);
        resolve();
      })
      .on('error', (err) => {
        console.error("FFmpeg merge error:", err);
        fs.unlinkSync(listFile);
        reject(err);
      });
  });
}
