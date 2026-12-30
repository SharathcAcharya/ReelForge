import ffmpeg from "fluent-ffmpeg";
import path from "path";
import fs from "fs";
import os from "os";

import axios from "axios";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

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

import { generateAssFile } from './captions';
import { EXPORT_PRESETS, type ExportPresetId } from './exportPresets';

export async function processVideo(
  inputPath: string,
  segments: Segment[] | null,
  words: { word: string; start: number; end: number; }[],
  voiceoverPath?: string,
  bRollPath?: string | null,
  isPreCropped?: boolean,
  exportPresetId: ExportPresetId = "REELS_9_16",
  watermark = false
): Promise<string> {
  return new Promise(async (resolve, reject) => {
    const temporaryFiles: string[] = [];
    let finalOutputPath = "";
    const cleanup = (removeOutput = false) => {
      for (const file of temporaryFiles) {
        try { if (fs.existsSync(file)) fs.unlinkSync(file); } catch {}
      }
      if (removeOutput && finalOutputPath) {
        try { if (fs.existsSync(finalOutputPath)) fs.unlinkSync(finalOutputPath); } catch {}
      }
    };
    try {
      const outputDir = path.dirname(inputPath);
      const filename = path.basename(inputPath, path.extname(inputPath));
      finalOutputPath = path.join(outputDir, `${filename}_final.mp4`);
      const preset = EXPORT_PRESETS[exportPresetId];
      const frameSize = `${preset.width}:${preset.height}`;
      
      // Probe metadata to get duration & audio presence
      const probeData = await new Promise<ffmpeg.FfprobeData>((res, rej) => {
        ffmpeg.ffprobe(inputPath, (err, metadata) => {
          if (err) return rej(err);
          res(metadata);
        });
      });

      const duration = probeData.format.duration || 0;
      const hasAudio = (probeData.streams || []).some(s => s.codec_type === 'audio');

      // If we don't have proper segments from AI, generate dynamic segments based on video duration
      if (!segments || segments.length === 0) {
        if (duration > 40) {
          segments = [
            { start: duration * 0.15, end: Math.min(duration, (duration * 0.15) + 15) },
            { start: duration * 0.6, end: Math.min(duration, (duration * 0.6) + 15) }
          ];
        } else if (duration > 15) {
          segments = [{ start: 0, end: 15 }];
        } else {
          segments = [{ start: 0, end: Math.max(1, duration) }];
        }
      } else {
        // Clamp segments to video duration
        segments = segments.map(s => ({
          start: Math.max(0, s.start),
          end: duration > 0 ? Math.min(s.end, duration) : s.end
        })).filter(s => s.end > s.start);
      }

      if (segments.length === 0) {
        segments = [{ start: 0, end: Math.max(1, duration || 10) }];
      }

      // Step 1: Extract segments
      const segmentFiles: string[] = [];
      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        const segFile = path.join(outputDir, `${filename}_seg${i}.mp4`);
        temporaryFiles.push(segFile);
        await extractSegment(inputPath, segFile, seg.start, Math.max(0.5, seg.end - seg.start));
        segmentFiles.push(segFile);
      }

      // Step 2: Concat segments
      const mergedFile = path.join(outputDir, `${filename}_merged.mp4`);
      temporaryFiles.push(mergedFile);
      await mergeSegments(segmentFiles, mergedFile);

      // Step 3: Dynamic Captions (.ass)
      // Put the .ass file in process.cwd() so FFmpeg can refer to it with clean relative filename
      const safeAssFilename = `subs_${Date.now()}_${Math.floor(Math.random()*1000)}.ass`;
      const assPathAbs = path.join(process.cwd(), safeAssFilename);
      temporaryFiles.push(assPathAbs);
      generateAssFile(words, assPathAbs, { ...preset, duration, watermark });
      const safeAssPath = safeAssFilename;

      // Step 4: Background Music & Audio Mixing
      const bgMusicPath = path.join(process.cwd(), 'public', 'audio', 'bg_music_1.mp3');

      let command = ffmpeg(mergedFile);
      let inputCount = 1; // 0 = merged video

      let bgMusicInputIdx = -1;
      if (fs.existsSync(bgMusicPath)) {
        command = command.input(bgMusicPath);
        bgMusicInputIdx = inputCount;
        inputCount++;
      }

      let voiceoverInputIdx = -1;
      if (voiceoverPath && fs.existsSync(voiceoverPath)) {
        command = command.input(voiceoverPath);
        voiceoverInputIdx = inputCount;
        inputCount++;
      }

      let bRollInputIndex = -1;
      if (bRollPath && fs.existsSync(bRollPath)) {
        command = command.input(bRollPath);
        bRollInputIndex = inputCount;
        inputCount++;
      }

      // Construct dynamic complex filter
      const filterGraph: ffmpeg.FilterSpecification[] = [];
      let finalVideoOut = '0:v';

      // 1. Scale and Crop main video
      if (!isPreCropped) {
        filterGraph.push({ filter: 'scale', options: `${frameSize}:force_original_aspect_ratio=increase`, inputs: '0:v', outputs: 'scaled' });
        filterGraph.push({ filter: 'crop', options: frameSize, inputs: 'scaled', outputs: 'cropped' });
        finalVideoOut = 'cropped';
      }

      // 2. Add B-Roll if exists
      if (bRollInputIndex !== -1) {
        filterGraph.push({ filter: 'scale', options: `${frameSize}:force_original_aspect_ratio=increase`, inputs: `${bRollInputIndex}:v`, outputs: 'broll_scaled' });
        filterGraph.push({ filter: 'crop', options: frameSize, inputs: 'broll_scaled', outputs: 'broll_cropped' });
        filterGraph.push({ filter: 'overlay', options: "enable='between(t,2,5)'", inputs: [finalVideoOut, 'broll_cropped'], outputs: 'with_broll' });
        finalVideoOut = 'with_broll';
      }

      // 3. Subtitles
      filterGraph.push({ filter: 'subtitles', options: safeAssPath, inputs: finalVideoOut, outputs: 'v_out' });

      // 4. Audio Mixing
      if (voiceoverInputIdx !== -1) {
        if (bgMusicInputIdx !== -1) {
          filterGraph.push({ filter: 'volume', options: '0.15', inputs: `${bgMusicInputIdx}:a`, outputs: 'bg_vol' });
          filterGraph.push({ filter: 'amix', options: 'inputs=2:duration=first:dropout_transition=2', inputs: [`${voiceoverInputIdx}:a`, 'bg_vol'], outputs: 'a_out' });
        } else {
          filterGraph.push({ filter: 'aformat', options: 'sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo', inputs: `${voiceoverInputIdx}:a`, outputs: 'a_out' });
        }
      } else if (hasAudio) {
        if (bgMusicInputIdx !== -1) {
          filterGraph.push({ filter: 'volume', options: '0.2', inputs: `${bgMusicInputIdx}:a`, outputs: 'bg_vol' });
          filterGraph.push({ filter: 'amix', options: 'inputs=2:duration=first:dropout_transition=2', inputs: ['0:a', 'bg_vol'], outputs: 'a_out' });
        } else {
          filterGraph.push({ filter: 'aformat', options: 'sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo', inputs: '0:a', outputs: 'a_out' });
        }
      } else if (bgMusicInputIdx !== -1) {
        filterGraph.push({ filter: 'volume', options: '0.8', inputs: `${bgMusicInputIdx}:a`, outputs: 'a_out' });
      }

      const hasAudioOutput = voiceoverInputIdx !== -1 || hasAudio || bgMusicInputIdx !== -1;

      const outputOpts = [
        '-map [v_out]',
        '-c:v libx264',
        '-preset fast',
        '-crf 23',
      ];

      if (hasAudioOutput) {
        outputOpts.push('-map [a_out]', '-c:a aac', '-b:a 128k');
      }

      command.complexFilter(filterGraph)
        .outputOptions(outputOpts)
        .save(finalOutputPath)
        .on('end', () => {
          cleanup();
          resolve(finalOutputPath);
        })
        .on('error', (err) => {
          console.error("FFmpeg final render error:", err);
          cleanup(true);
          reject(err);
        });

    } catch (err) {
      cleanup(true);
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
      .on('error', (err: Error) => {
        console.error("FFmpeg extract error:", err);
        reject(err);
      });
  });
}

function mergeSegments(files: string[], output: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (files.length === 1) {
      // Direct copy for single segment
      fs.copyFileSync(files[0], output);
      return resolve();
    }

    const listFile = output + ".txt";
    const fileContent = files.map(f => `file '${f.replace(/\\/g, "/")}'`).join('\n');
    fs.writeFileSync(listFile, fileContent);

    ffmpeg()
      .input(listFile)
      .inputOptions(['-f concat', '-safe 0'])
      .outputOptions(['-c copy'])
      .save(output)
      .on('end', () => {
        try { if (fs.existsSync(listFile)) fs.unlinkSync(listFile); } catch {}
        resolve();
      })
      .on('error', (err) => {
        console.error("FFmpeg merge error:", err);
        try { if (fs.existsSync(listFile)) fs.unlinkSync(listFile); } catch {}
        reject(err);
      });
  });
}

export async function getVideoDuration(inputPath: string): Promise<number> {
  const metadata = await new Promise<ffmpeg.FfprobeData>((resolve, reject) => {
    ffmpeg.ffprobe(inputPath, (error, result) => error ? reject(error) : resolve(result));
  });
  return metadata.format.duration || 0;
}

export async function downloadVideo(url: string, outputPath: string, maxBytes: number): Promise<string> {
  const parsedUrl = new URL(url);
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  if (
    parsedUrl.protocol !== 'https:' ||
    parsedUrl.hostname !== 'res.cloudinary.com' ||
    (cloudName && !parsedUrl.pathname.startsWith(`/${cloudName}/video/upload/`))
  ) {
    throw new Error('Video source is not an allowed Cloudinary asset');
  }

  const response = await axios({
    url: parsedUrl.toString(),
    method: 'GET',
    responseType: 'stream',
    timeout: 60000,
    maxContentLength: maxBytes,
    maxBodyLength: maxBytes,
  });
  const contentLength = Number(response.headers['content-length'] || 0);
  if (contentLength > maxBytes) {
    response.data.destroy();
    throw new Error('Video exceeds the configured download limit');
  }

  let receivedBytes = 0;
  const sizeGuard = new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      receivedBytes += chunk.length;
      if (receivedBytes > maxBytes) callback(new Error('Video exceeds the configured download limit'));
      else callback(null, chunk);
    },
  });

  try {
    await pipeline(response.data, sizeGuard, fs.createWriteStream(outputPath, { flags: 'wx' }));
    return outputPath;
  } catch (error) {
    try { fs.unlinkSync(outputPath); } catch {}
    throw error;
  }
}

