const fs = require("fs");
const { execSync } = require("child_process");
const path = require("path");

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
    this.vocabularyData = JSON.parse(fs.readFileSync('input/input.json', 'utf8'));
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

  getAudioDuration(audioPath) {
    if (!fs.existsSync(audioPath)) {
      throw new Error(`Audio file not found: ${audioPath}`);
    }
    const result = execSync(`ffprobe -v quiet -show_entries format=duration -of csv=p=0 "${audioPath}"`, { encoding: 'utf8' });
    return parseFloat(result.trim());
  }

  findWordData(wordName) {
    return this.vocabularyData.find(item => item.word === wordName);
  }

  generateVideo(audioFile) {
    const audioPath = path.join('input', audioFile);
    const wordName = audioFile.replace('.wav', '');
    
    try {
      const duration = this.getAudioDuration(audioPath);
      const wordData = this.findWordData(wordName);
      
      if (!wordData || !wordData.example) {
        console.log(`Skipping ${audioFile}: No word data or example found`);
        return;
      }
      
      const word = wordData.word.toUpperCase();
      const definition = wordData.definition;
      const sentence = wordData.example;
      const combinedText = `${definition}\n\n${sentence}`;
      
      const { lines, fontSize } = this.fitTextToBox(
        combinedText,
        this.VIDEO_WIDTH - 2 * this.WHITE_BOX_MARGIN,
        this.WHITE_BOX_HEIGHT,
        this.FONT_SIZE_TEXT_MAX
      );

      const definitionLines = this.wrapText(definition, this.VIDEO_WIDTH - 2 * this.WHITE_BOX_MARGIN, fontSize);
      const exampleLines = this.wrapText(sentence, this.VIDEO_WIDTH - 2 * this.WHITE_BOX_MARGIN, fontSize);
      
      const totalLines = definitionLines.length + exampleLines.length + 1; // +1 for spacing
      const totalTextHeight = totalLines * fontSize * 1.2;
      let yPos = this.WHITE_BOX_Y + (this.WHITE_BOX_HEIGHT - totalTextHeight) / 2;
      
      let drawTextCommands = [];
      
      // Add definition text in blue color
      definitionLines.forEach((line, index) => {
        drawTextCommands.push(`drawtext=fontfile=./body.ttf:text='${line}':x=${this.WHITE_BOX_MARGIN + 20}:y=${yPos + (index * fontSize * 1.2)}:fontsize=${fontSize}:fontcolor=#2563eb`);
      });
      
      yPos += (definitionLines.length * fontSize * 1.2) + (fontSize * 1.2);
      
      // Add example text in dark color
      exampleLines.forEach((line, index) => {
        drawTextCommands.push(`drawtext=fontfile=./body.ttf:text='${line}':x=${this.WHITE_BOX_MARGIN + 20}:y=${yPos + (index * fontSize * 1.2)}:fontsize=${fontSize}:fontcolor=#111827`);
      });
      const outputFile = path.join('output', audioFile.replace('.wav', '.mp4'));

      if (!fs.existsSync('output')) {
        fs.mkdirSync('output');
      }

      const cmd = `ffmpeg -y -f lavfi -i color=c=#e8f2ff:s=${this.VIDEO_WIDTH}x${this.VIDEO_HEIGHT}:d=${duration} -i "${audioPath}" -vf "drawbox=x=100:y=${this.BOX_MARGIN_TOP}:w=880:h=${this.BLACK_BOX_HEIGHT}:color=black@0.9:t=fill,drawtext=fontfile=./title.ttf:text='${word}':x=(w-text_w)/2+6:y=255+6:fontsize=${this.FONT_SIZE_TITLE}:fontcolor=black@0.4,drawtext=fontfile=./title.ttf:text='${word}':x=(w-text_w)/2:y=255:fontsize=${this.FONT_SIZE_TITLE}:fontcolor=#ff5a5a,drawbox=x=${this.WHITE_BOX_MARGIN}:y=${this.WHITE_BOX_Y}:w=${this.VIDEO_WIDTH - 2 * this.WHITE_BOX_MARGIN}:h=${this.WHITE_BOX_HEIGHT}:color=white@0.95:t=fill,${drawTextCommands.join(',')}" -c:v libx264 -c:a aac -shortest "${outputFile}"`;

      execSync(cmd, { stdio: "inherit" });
      console.log(`Generated ${outputFile}`);
    } catch (error) {
      console.log(`Skipping ${audioFile}: ${error.message}`);
    }
  }

  processAllFiles() {
    const audioFiles = fs.readdirSync('input').filter(file => file.endsWith('.wav'));
    
    audioFiles.forEach(audioFile => {
      this.generateVideo(audioFile);
    });
  }
}

const videoGen = new VideoGenerator();
videoGen.processAllFiles();
