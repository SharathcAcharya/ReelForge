import fs from "fs";

interface WordTimestamp {
  word: string;
  start: number;
  end: number;
}

function formatAssTime(seconds: number): string {
  const d = new Date(seconds * 1000);
  const h = Math.floor(seconds / 3600);
  const m = d.getUTCMinutes().toString().padStart(2, '0');
  const s = d.getUTCSeconds().toString().padStart(2, '0');
  const cs = Math.floor((seconds % 1) * 100).toString().padStart(2, '0');
  return `${h}:${m}:${s}.${cs}`;
}

export function generateAssFile(words: WordTimestamp[], outputPath: string) {
  // Advanced SubStation Alpha header
  // Note: PlayResX/Y matches our FFmpeg scale to ensure text is properly sized
  let assContent = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,110,&H00FFFFFF,&H000000FF,&H00000000,&H99000000,-1,0,0,0,100,100,0,0,3,15,0,5,50,50,600,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  // Group words into short chunks (e.g., 3-5 words) to create karaoke-style highlights
  // For true Hormozi style, we just flash 1-3 words at a time. Let's do 2 words per line.
  
  for (let i = 0; i < words.length; i += 2) {
    const chunk = words.slice(i, i + 2);
    if (chunk.length === 0) continue;
    
    const startAss = formatAssTime(chunk[0].start);
    const endAss = formatAssTime(chunk[chunk.length - 1].end);
    
    // Create text with a slight rotation and yellow color for impact
    const text = chunk.map(w => w.word.toUpperCase()).join(" ");
    
    // Add some ASS tags: {\c&H00FFFF&} is yellow in ASS (BGR format: Blue=00, Green=FF, Red=FF)
    const styledText = `{\\c&H00FFFF&}{\\fs130}${text}`;
    
    assContent += `Dialogue: 0,${startAss},${endAss},Default,,0,0,0,,${styledText}\n`;
  }

  fs.writeFileSync(outputPath, assContent, "utf8");
}
