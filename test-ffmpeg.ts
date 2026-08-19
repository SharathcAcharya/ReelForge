import { processVideo } from "./lib/video/ffmpeg";
import path from "path";

async function run() {
  try {
    const inputPath = path.join(process.cwd(), "public", "uploads", "1782450581943_2.5_ವರ್ಷ..._ಒಂದೂ_ರೂಪಾಯಿ_ಲಾಭ_ಇಲ್ಲ!_FD_ಮಾಡಿದ್ದರೆ_ಚೆನ್ನಾಗಿತ್ತು!_😳_720p.mp4");
    console.log("Processing", inputPath);
    const out = await processVideo(inputPath, [{start: 0, end: 5}], [{word: "Hello", start: 0, end: 1}]);
    console.log("Success!", out);
  } catch (err) {
    console.error("Test Error:", err);
  }
}

run();
