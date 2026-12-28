# Slate — Android & Windows Desktop App Guide

This branch adds **Windows desktop (Electron `.exe`)** and **Android (Capacitor `.apk`)** packaging to `Slate-pad` while keeping all web/PWA features intact. Both packaged apps connect to a **remote `server.ts` backend URL** so `GEMINI_API_KEY` stays safely on the server.

## 1. Host the Backend (`server.ts`)
Deploy `Slate-pad` as a Node.js web service (Render, Railway, Cloud Run, Fly.io, etc.):
- **Build command:** `npm run build`
- **Start command:** `npm start`
- **Env vars:** `GEMINI_API_KEY` (required), `PORT` (optional), `ALLOWED_ORIGINS` (optional — leave empty to allow Capacitor & Electron origins)

## 2. Configure the Server URL
- **At build time:** set `VITE_API_BASE_URL="https://your-slate-server.example.com"` (or pass `api_base_url` when running the GitHub Actions workflow).
- **Inside the installed app:** open **Color & Board Settings** → **Backend Server URL** → **Save** & **Test**.

## 3. Build Automatically via GitHub Actions
Open the **Actions** tab → **Build Desktop & Android Apps** → **Run workflow** to automatically build and download:
- `slate-android-apk` (`app-debug.apk`)
- `slate-windows-exe` (NSIS installer `.exe` + portable `.exe`)

## 4. Build Locally
```bash
npm install
# Windows EXE
npm run desktop:build
# Android (generates native android/ folder)
npm run build:web
npx cap add android
npx cap sync android
npx cap open android
```
