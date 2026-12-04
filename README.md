# AI SLATE

A voice-controlled AI math tutor with a digital writing pad. Speak a problem, and AI SLATE writes the solution step by step on a canvas while explaining each step aloud.

**Live demo:** https://slate-practice-pad.ai.studio
**Demo video:** [paste link]

![AI SLATE screenshot](screenshot.png)

## Problem
Children aged 6-12 often get stuck on math homework with no one to explain it step by step. Text-only chatbots give a wall of text that young learners can't follow.

## Solution
The student speaks a question or uploads a photo of it. AI SLATE solves it live on a canvas, handwriting each step and narrating it in sync, so the child sees and hears the same step together.

## How it works
Voice input → server (keeps the Gemini API key secret) → Gemini generates a structured step-by-step solution → canvas draws each step while speech synthesis narrates it.

## Features
- Voice input and spoken explanations
- Multilingual voice assistant
- Image/file upload for questions
- Step-by-step handwritten solutions on a canvas

## Tech stack
TypeScript, Vite, Node server (`server.ts`), Gemini API, HTML5 Canvas, Web Speech API

## Run locally
1. `npm install`
2. Copy `.env.example` to `.env` and add your Gemini API key
3. `npm run dev`

## Team
Karika Varalaxmi, Kunchala Roshan Reddy, Kondapally Jashwanth Reddy, Pabbu Sampath
Guide: Rehana Farheen, VJIT
