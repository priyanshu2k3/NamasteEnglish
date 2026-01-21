const fs = require("fs");
const { execSync } = require("child_process");

class VideoGenerator {
  constructor() {
    this.VIDEO_WIDTH = 1080;
    this.VIDEO_HEIGHT = 1920;
    this.BLACK_BOX_HEIGHT = 260;
    this.BOX_MARGIN_TOP = 180;
    this.WHITE_BOX_Y = this.BOX_MARGIN_TOP + this.BLACK_BOX_HEIGHT + 80;
    this.WHITE_BOX_MARGIN = 120;
    this.WHITE_BOX_HEIGHT = this.VIDEO_HEIGHT - this.WHITE_BOX_Y - this.WHITE_BOX_MARGIN;
    this.FONT_SIZE_TITLE = 140;
    this.FONT_SIZE_TEXT_MAX = 56;
  }

  wrapText(text, boxWidth, fontSize) {
    const maxChars = Math.floor(boxWidth / (fontSize * 0.6));
    const words = text.split(" ");
    const lines = [];
    let cur = "";

    for (const w of words) {
      const test = cur ? cur + " " + w : w;
      if (test.length <= maxChars) {
        cur = test;
      } else {
        lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  fitTextToBox(text, boxWidth, boxHeight, fontSizeMax) {
    let fontSize = fontSizeMax;
    let lines;

    while (fontSize > 10) {
      lines = this.wrapText(text, boxWidth, fontSize);
      if (lines.length * fontSize * 1.2 <= boxHeight) break;
      fontSize -= 2;
    }

    return { lines, fontSize };
  }

  buildAssStatic(lines, duration) {
    const text = lines.join("\\N");
    const yPos = this.WHITE_BOX_Y + this.WHITE_BOX_HEIGHT / 2;
    return `Dialogue: 0,0:00:00.00,0:00:${duration.toFixed(2)},Body,,0,0,0,,{\\an5\\pos(${this.VIDEO_WIDTH / 2},${yPos})}${text}\n`;
  }

  generateVideo(word, sentence) {
    const DURATION = Math.max(10, 5);

    const { lines, fontSize } = this.fitTextToBox(
      sentence,
      this.VIDEO_WIDTH - 2 * this.WHITE_BOX_MARGIN,
      this.WHITE_BOX_HEIGHT,
      this.FONT_SIZE_TEXT_MAX
    );

    const ass = `
[Script Info]
PlayResX: ${this.VIDEO_WIDTH}
PlayResY: ${this.VIDEO_HEIGHT}

[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,Shadow,Alignment,MarginL,MarginR,MarginV
Style: Body,Inter,${fontSize},&H00111827,1,5,0,0,0

[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
${this.buildAssStatic(lines, DURATION)}
`;

    fs.writeFileSync("static.ass", ass);

    const cmd = `
ffmpeg -y \\
-f lavfi -i color=c=#e8f2ff:s=${this.VIDEO_WIDTH}x${this.VIDEO_HEIGHT}:d=${DURATION} \\
-vf "
drawbox=x=100:y=${this.BOX_MARGIN_TOP}:w=880:h=${this.BLACK_BOX_HEIGHT}:color=black@0.9:t=fill,
drawtext=fontfile=./title.ttf:text='${word}':x=(w-text_w)/2+6:y=255+6:fontsize=${this.FONT_SIZE_TITLE}:fontcolor=black@0.4,
drawtext=fontfile=./title.ttf:text='${word}':x=(w-text_w)/2:y=255:fontsize=${this.FONT_SIZE_TITLE}:fontcolor=#ff5a5a,
drawbox=x=${this.WHITE_BOX_MARGIN}:y=${this.WHITE_BOX_Y}:w=${this.VIDEO_WIDTH - 2 * this.WHITE_BOX_MARGIN}:h=${this.WHITE_BOX_HEIGHT}:color=white@0.95:t=fill,
ass=static.ass
" \\
-r 30 output.mp4
`;

    execSync(cmd, { stdio: "inherit" });
    console.log("Generated output.mp4 with text centered inside white box");
  }
}

const WORD = "Abate";
const SENTENCE = "Page .";

const videoGen = new VideoGenerator();
videoGen.generateVideo(WORD, SENTENCE);