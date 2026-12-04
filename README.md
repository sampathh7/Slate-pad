<p align="center">
  <img src="logo.png.png" alt="AI Slate logo" width="420">
</p>

# AI Slate

**An AI chalkboard practice pad that reads a child's handwriting, finds the mistake, and teaches by voice.**

🔗 **Live demo:** https://slate-practice-pad.ai.studio
🎥 **Demo video:** [paste link]
📊 **Pitch deck:** [paste link]

![AI Slate screenshot](screenshot.png.png)

## The problem

Children learning math often get stuck with nobody to check their handwritten work or explain where they went wrong. Text-only chatbots can't see what a child wrote, and a wall of text is hard for a young learner to follow.

## Our solution

AI Slate is an interactive chalkboard practice pad. The student writes an answer on the slate, and the AI:

1. **Reads and grades** the handwriting using Gemini vision
2. **Identifies the exact mistake** in the handwritten work
3. **Draws the correct solution** on the slate, step by step, like a teacher at a board
4. **Explains it by voice** through live voice tutoring
5. **Encourages the child** with an animated cartoon mascot, so mistakes feel safe

Seeing, hearing and writing together makes practice multi-sensory and more engaging.

## Features

- Interactive chalkboard practice pad
- Gemini AI vision grading of handwritten answers
- Handwritten mistake identification
- Autonomous AI slate drawing: the AI writes the correct working on the board
- Live voice tutoring
- Animated cartoon mascot encouragement feedback

## How it works

```
Child writes on the slate
        ↓
Handwriting image → server (API key stays private)
        ↓
Gemini vision: grade + find the mistake
        ↓
AI draws the correct solution on the slate + speaks the explanation
        ↓
Mascot reacts with encouragement
```

## Tech stack

TypeScript, Vite, Node server (`server.ts`), Google Gemini API (vision and live voice), HTML5 Canvas

## Run locally

**Prerequisites:** Node.js and a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

1. Install dependencies:
   ```
   npm install
   ```
2. Copy `.env.example` to `.env` and add your key:
   ```
   GEMINI_API_KEY=your_key_here
   ```
3. Start the app:
   ```
   npm run dev
   ```

## Who it is for

Children aged 6-12 learning math. We plan to extend it to older learners and more subjects.

## Team

Karika Varalaxmi, Kunchala Roshan Reddy, Kondapally Jashwanth Reddy, Pabbu Sampath
Guide: Rehana Farheen, VJIT (JNTUH)

## License

Released under the [MIT License](LICENSE).
