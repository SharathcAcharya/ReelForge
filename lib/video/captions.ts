import fs from "fs";

interface WordTimestamp {
  word: string;
  start: number;
  end: number;
}

interface CaptionRenderOptions {
  width: number;
  height: number;
  duration: number;
  watermark: boolean;
}

function formatAssTime(seconds: number): string {
  const d = new Date(seconds * 1000);
  const h = Math.floor(seconds / 3600);
  const m = d.getUTCMinutes().toString().padStart(2, '0');
  const s = d.getUTCSeconds().toString().padStart(2, '0');
  const cs = Math.floor((seconds % 1) * 100).toString().padStart(2, '0');
  return `${h}:${m}:${s}.${cs}`;
}

function escapeAssText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/{/g, "\\{").replace(/}/g, "\\}").replace(/[\r\n]+/g, " ");
}

export function generateAssFile(
  words: WordTimestamp[],
  outputPath: string,
  options: CaptionRenderOptions = { width: 1080, height: 1920, duration: 0, watermark: false }
) {
  const fontSize = Math.round(options.width * 0.083);
  const bottomMargin = Math.round(options.height * 0.31);
  let assContent = `[Script Info]
ScriptType: v4.00+
PlayResX: ${options.width}
PlayResY: ${options.height}

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial Black,${fontSize},&H00FFFFFF,&H000000FF,&H00000000,&H99000000,-1,0,0,0,100,100,0,0,3,12,0,5,50,50,${bottomMargin},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  if (options.watermark && options.duration > 0) {
    const watermarkX = Math.floor(options.width / 2);
    const watermarkY = Math.floor(options.height * 0.94);
    assContent += `Dialogue: 1,0:00:00.00,${formatAssTime(options.duration)},Default,,0,0,0,,{\\an2\\pos(${watermarkX},${watermarkY})\\fs${Math.round(options.width * 0.035)}\\c&HCCFFFFFF&}REELFORGE\n`;
  }

  // Group words into chunks of up to 4 words.
  const chunkSize = 4;
  for (let i = 0; i < words.length; i += chunkSize) {
    const chunk = words.slice(i, i + chunkSize);
    if (chunk.length === 0) continue;
    
    // For each chunk, create a dialogue line for each word in the chunk
    // This creates the "pop" effect where one word is highlighted at a time
    for (let j = 0; j < chunk.length; j++) {
      const activeWord = chunk[j];
      const startAss = formatAssTime(activeWord.start);
      // End timestamp is either the start of the next word, or the end of the current word
      const nextWord = chunk[j + 1];
      const endAss = formatAssTime(nextWord ? nextWord.start : activeWord.end);
      
      const styledWords = chunk.map((w, index) => {
        const text = escapeAssText(w.word.toUpperCase());
        // Remove trailing punctuation for cleaner pops, keep it for display though
        if (index === j) {
          // Highlight active word in Yellow/Cyan with slight scale pop
          // \c&H00FFFF& is Yellow. \fscx115\fscy115 scales it up by 15%. \r resets to default.
          return `{\\c&H00FFFF&}{\\fscx115\\fscy115}${text}{\\r}`;
        }
        return text;
      });
      
      assContent += `Dialogue: 0,${startAss},${endAss},Default,,0,0,0,,${styledWords.join(" ")}\n`;
    }
  }

  fs.writeFileSync(outputPath, assContent, "utf8");
}
