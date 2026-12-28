import {
  HARDWARE_BUILD_STEPS,
  HARDWARE_WIRING_TABLE,
} from '../data/hardwareBuildGuide';

export interface VideoExportOptions {
  onProgress?: (percent: number, label: string) => void;
  signal?: AbortSignal;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom = 1
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  if (imgRatio > boxRatio) {
    drawH = h * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = w * zoom;
    drawH = drawW / imgRatio;
  }
  const dx = x + (w - drawW) / 2;
  const dy = y + (h - drawH) / 2;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

export function canExportVideoInBrowser(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function'
  );
}

/**
 * Renders and downloads a real 1280x720 HD WebM step-by-step hardware build tutorial video.
 */
export async function exportHardwareTutorialVideo(
  options: VideoExportOptions = {}
): Promise<Blob> {
  if (!canExportVideoInBrowser()) {
    throw new Error('Your browser does not support video export. Try Chrome or Edge on desktop.');
  }

  const { onProgress, signal } = options;
  onProgress?.(2, 'Loading step visuals...');

  const images = await Promise.all(HARDWARE_BUILD_STEPS.map((s) => loadImage(s.image)));

  const width = 1280;
  const height = 720;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize video canvas.');

  const mimeCandidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const selectedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(
    stream,
    selectedMime ? { mimeType: selectedMime, videoBitsPerSecond: 3_500_000 } : undefined
  );

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  type Slide =
    | { kind: 'intro'; durationMs: number; label: string }
    | { kind: 'step'; index: number; durationMs: number; label: string }
    | { kind: 'wiring'; durationMs: number; label: string }
    | { kind: 'outro'; durationMs: number; label: string };

  const slides: Slide[] = [
    { kind: 'intro', durationMs: 2800, label: 'Title Card' },
    ...HARDWARE_BUILD_STEPS.map((step, index) => ({
      kind: 'step' as const,
      index,
      durationMs: 4200,
      label: `Step ${step.number}: ${step.title}`,
    })),
    { kind: 'wiring', durationMs: 4200, label: 'Wiring Pinout Reference' },
    { kind: 'outro', durationMs: 2600, label: 'Summary' },
  ];

  const totalMs = slides.reduce((acc, s) => acc + s.durationMs, 0);

  const renderFrame = (slide: Slide, slideT: number, globalT: number) => {
    // Background
    ctx.fillStyle = '#14231C';
    ctx.fillRect(0, 0, width, height);

    if (slide.kind === 'intro') {
      const heroImg = images[images.length - 1];
      if (heroImg) {
        ctx.save();
        ctx.globalAlpha = 0.28;
        drawCoverImage(ctx, heroImg, 0, 0, width, height, 1.0 + slideT * 0.05);
        ctx.restore();
      }
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, 'rgba(18, 31, 25, 0.92)');
      grad.addColorStop(1, 'rgba(18, 31, 25, 0.65)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#E8C468';
      ctx.font = '600 22px system-ui, sans-serif';
      ctx.fillText('Slate Practice Pad  ·  Hardware Build Guide', 96, 236);

      ctx.fillStyle = '#F5F1E6';
      ctx.font = '700 66px system-ui, sans-serif';
      ctx.fillText('Build Your Physical', 96, 326);
      ctx.fillText('Chalkboard Controller', 96, 404);

      ctx.fillStyle = 'rgba(245, 241, 230, 0.78)';
      ctx.font = '400 24px system-ui, sans-serif';
      ctx.fillText('6 Guided Steps  ·  ESP32, Buttons, LED, Stylus & Wi-Fi Relay', 96, 466);

      ctx.fillStyle = '#8FBF8A';
      ctx.fillRect(96, 512, 160 * Math.min(1, slideT * 2), 4);
    } else if (slide.kind === 'step') {
      const step = HARDWARE_BUILD_STEPS[slide.index];
      const img = images[slide.index];

      if (img) {
        drawCoverImage(ctx, img, 0, 0, width, height, 1.0 + slideT * 0.06);
      }

      // Contrast scrim on bottom & left
      const scrim = ctx.createLinearGradient(0, 0, 0, height);
      scrim.addColorStop(0, 'rgba(15, 26, 21, 0.55)');
      scrim.addColorStop(0.45, 'rgba(15, 26, 21, 0.28)');
      scrim.addColorStop(0.68, 'rgba(15, 26, 21, 0.88)');
      scrim.addColorStop(1, 'rgba(15, 26, 21, 0.96)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, width, height);

      // Top metadata line
      ctx.fillStyle = '#E8C468';
      ctx.font = '700 20px system-ui, sans-serif';
      ctx.fillText(`Step ${step.number} of ${HARDWARE_BUILD_STEPS.length}`, 64, 58);
      ctx.fillStyle = 'rgba(245, 241, 230, 0.65)';
      ctx.font = '500 18px system-ui, sans-serif';
      ctx.fillText(step.durationLabel, width - 190, 58);

      // Bottom editorial content
      const fadeAlpha = Math.min(1, slideT * 5);
      ctx.save();
      ctx.globalAlpha = fadeAlpha;

      ctx.fillStyle = '#F5F1E6';
      ctx.font = '700 42px system-ui, sans-serif';
      ctx.fillText(step.title, 64, 492);

      ctx.fillStyle = 'rgba(245, 241, 230, 0.86)';
      ctx.font = '400 22px system-ui, sans-serif';
      const summaryLines = wrapText(ctx, step.summary, width - 160, 2);
      summaryLines.forEach((line, i) => {
        ctx.fillText(line, 64, 536 + i * 32);
      });

      // Key tip
      ctx.fillStyle = '#8FBF8A';
      ctx.font = '600 19px system-ui, sans-serif';
      ctx.fillText(`Tip: ${step.callout}`, 64, 636);

      ctx.restore();
    } else if (slide.kind === 'wiring') {
      ctx.fillStyle = '#14231C';
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#E8C468';
      ctx.font = '600 20px system-ui, sans-serif';
      ctx.fillText('Pinout Reference', 72, 76);

      ctx.fillStyle = '#F5F1E6';
      ctx.font = '700 44px system-ui, sans-serif';
      ctx.fillText('ESP32 Wiring Table', 72, 130);

      // Table headers
      const cols = [72, 360, 620, 810, 990];
      const headerY = 198;
      ctx.fillStyle = '#213A30';
      ctx.fillRect(60, headerY - 30, width - 120, 44);
      ctx.fillStyle = '#E8C468';
      ctx.font = '700 18px system-ui, sans-serif';
      ['Component', 'Part Pin', 'ESP32 Pin', 'Wire Color', 'Function'].forEach((h, i) => {
        ctx.fillText(h, cols[i], headerY);
      });

      HARDWARE_WIRING_TABLE.forEach((row, idx) => {
        const y = headerY + 62 + idx * 62;
        if (idx % 2 === 1) {
          ctx.fillStyle = 'rgba(245, 241, 230, 0.04)';
          ctx.fillRect(60, y - 32, width - 120, 56);
        }
        ctx.fillStyle = '#F5F1E6';
        ctx.font = '600 19px system-ui, sans-serif';
        ctx.fillText(row.component, cols[0], y);
        ctx.fillStyle = 'rgba(245, 241, 230, 0.78)';
        ctx.font = '400 17px system-ui, sans-serif';
        ctx.fillText(row.componentPin, cols[1], y);
        ctx.fillStyle = '#81D4FA';
        ctx.font = '700 18px monospace';
        ctx.fillText(row.esp32Pin, cols[2], y);
        ctx.fillStyle = '#8FBF8A';
        ctx.font = '500 17px system-ui, sans-serif';
        ctx.fillText(row.wireColor, cols[3], y);
        ctx.fillStyle = 'rgba(245, 241, 230, 0.72)';
        ctx.font = '400 16px system-ui, sans-serif';
        const fnText = row.purpose.length > 26 ? `${row.purpose.slice(0, 26)}…` : row.purpose;
        ctx.fillText(fnText, cols[4], y);
      });
    } else if (slide.kind === 'outro') {
      const heroImg = images[images.length - 1];
      if (heroImg) {
        ctx.save();
        ctx.globalAlpha = 0.25;
        drawCoverImage(ctx, heroImg, 0, 0, width, height, 1.04);
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(18, 31, 25, 0.85)';
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#8FBF8A';
      ctx.font = '600 22px system-ui, sans-serif';
      ctx.fillText('Build Complete', 96, 250);

      ctx.fillStyle = '#F5F1E6';
      ctx.font = '700 58px system-ui, sans-serif';
      ctx.fillText('Ready to Connect & Practice', 96, 330);

      ctx.fillStyle = 'rgba(245, 241, 230, 0.82)';
      ctx.font = '400 24px system-ui, sans-serif';
      ctx.fillText('Open Options  >  Connect Hardware  to pair your device', 96, 396);
      ctx.fillStyle = '#E8C468';
      ctx.font = '600 21px system-ui, sans-serif';
      ctx.fillText('Download the companion PDF for printable wiring tables and full Arduino code.', 96, 456);
    }

    // Bottom progress bar
    ctx.fillStyle = 'rgba(245, 241, 230, 0.16)';
    ctx.fillRect(0, height - 8, width, 8);
    ctx.fillStyle = '#E8C468';
    ctx.fillRect(0, height - 8, width * Math.min(1, Math.max(0, globalT)), 8);
  };

  return new Promise<Blob>((resolve, reject) => {
    let aborted = false;

    const cleanup = () => {
      try {
        stream.getTracks().forEach((t) => t.stop());
      } catch {}
    };

    const onAbort = () => {
      aborted = true;
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      cleanup();
      reject(new Error('Video export canceled.'));
    };

    if (signal) {
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener('abort', onAbort, { once: true });
    }

    recorder.onerror = () => {
      cleanup();
      reject(new Error('Failed while recording tutorial video.'));
    };

    recorder.onstop = () => {
      cleanup();
      if (signal) signal.removeEventListener('abort', onAbort);
      if (aborted) return;
      const blob = new Blob(chunks, { type: selectedMime || 'video/webm' });
      onProgress?.(100, 'Video ready!');
      resolve(blob);
    };

    recorder.start(250);

    const startTime = performance.now();

    const tick = () => {
      if (aborted) return;
      const elapsed = performance.now() - startTime;
      if (elapsed >= totalMs) {
        renderFrame(slides[slides.length - 1], 1, 1);
        setTimeout(() => {
          if (recorder.state !== 'inactive') recorder.stop();
        }, 120);
        return;
      }

      let acc = 0;
      let activeSlide = slides[0];
      let slideT = 0;
      for (const s of slides) {
        if (elapsed < acc + s.durationMs) {
          activeSlide = s;
          slideT = (elapsed - acc) / s.durationMs;
          break;
        }
        acc += s.durationMs;
      }

      const globalT = elapsed / totalMs;
      renderFrame(activeSlide, slideT, globalT);
      onProgress?.(Math.min(99, Math.round(globalT * 100)), activeSlide.label);
      requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
