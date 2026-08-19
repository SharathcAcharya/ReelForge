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
  // Font TheBoldFont or Montserrat Black is great for Hormozi style. We'll use Arial Black as fallback.
  let assContent = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial Black,90,&H00FFFFFF,&H000000FF,&H00000000,&H99000000,-1,0,0,0,100,100,0,0,3,12,0,5,50,50,600,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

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
        let text = w.word.toUpperCase();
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
