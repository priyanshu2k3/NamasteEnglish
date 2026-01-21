# Vocabulary Video Generator

An object-oriented Node.js application that generates educational vocabulary videos by combining audio files with definitions and examples.

## Setup Instructions

1. **Create the JSON file**: Add your vocabulary data to `input/input.json`
2. **Add audio files**: Place corresponding `.wav` audio files in the `input/` folder
3. **Run the generator**: Execute `node index.js`

## Required JSON Structure

Create `input/input.json` with the following format:

```json
[
  {
    "word": "abate",
    "part_of_speech": "v.",
    "definition": "to reduce, lessen",
    "example": "The rain poured down for a while, then abated."
  },
  {
    "word": "adamant",
    "part_of_speech": "adj.",
    "definition": "impervious, immovable, unyielding",
    "example": "Though public pressure was intense, the President remained adamant about his proposal."
  }
]
```

### Required Fields:
- `word`: The vocabulary word (string)
- `part_of_speech`: Grammar type like "v.", "n.", "adj." (string)
- `definition`: Word definition (string)
- `example`: Example sentence using the word (string)

## Audio Files

- Place audio files in `input/` folder
- Name format: `{word}.wav` (e.g., `abate.wav`, `adamant.wav`)
- Audio duration determines video length

## Output

Generated videos are saved to `output/` folder with `.mp4` extension.

## Usage

```bash
node index.js
```

The system automatically:
1. Reads all `.wav` files from `input/` folder
2. Matches each audio file with JSON data
3. Creates videos with definition (blue) and example (black) text
4. Saves videos to `output/` folder