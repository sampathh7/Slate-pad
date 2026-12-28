import { jsPDF } from 'jspdf';
import {
  FULL_ESP32_SKETCH,
  HARDWARE_BOM_ITEMS,
  HARDWARE_BUILD_STEPS,
  HARDWARE_WIRING_TABLE,
  TROUBLESHOOTING_TIPS,
} from '../data/hardwareBuildGuide';

async function imageUrlToJpegDataUrl(url: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        // Keep PDF file size nimble while remaining crisp for printing
        const targetW = 960;
        const targetH = Math.round((img.height / img.width) * targetW);
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * Generates and downloads a print-ready multi-page PDF hardware build manual
 * with step photos, parts list, wiring pinout table, ESP32 sketch, Python bridge, and troubleshooting.
 */
export async function exportHardwareGuidePdf(relayUrl: string): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentW = pageW - margin * 2;

  const images = await Promise.all(
    HARDWARE_BUILD_STEPS.map((s) => imageUrlToJpegDataUrl(s.image))
  );

  const addFooter = (pageNum: number, totalPages: number) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 112, 106);
    doc.text('Slate Practice Pad  ·  Hardware Build Guide', margin, pageH - 9);
    doc.text(`Page ${pageNum} of ${totalPages}`, pageW - margin, pageH - 9, {
      align: 'right',
    });
  };

  // ---------------- PAGE 1: COVER ----------------
  doc.setFillColor(20, 35, 28);
  doc.rect(0, 0, pageW, 118, 'F');

  doc.setTextColor(232, 196, 104);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('SLATE PRACTICE PAD  ·  STEP-BY-STEP MANUAL', margin, 28);

  doc.setTextColor(245, 241, 230);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.text('Build Your Physical', margin, 50);
  doc.text('Chalkboard Hardware', margin, 62);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.setTextColor(210, 222, 214);
  const intro = doc.splitTextToSize(
    'A complete beginner-friendly guide to building a tactile 4-button ESP32 desk controller with feedback LED, stylus tablet setup, USB Serial & Wi-Fi relay pairing, and printable firmware.',
    contentW
  );
  doc.text(intro, margin, 76);

  const heroImg = images[images.length - 1];
  if (heroImg) {
    doc.addImage(heroImg, 'JPEG', margin, 102, contentW, (contentW * 9) / 16);
  }

  // Summary strip below hero
  const infoY = 216;
  doc.setFillColor(242, 245, 243);
  doc.roundedRect(margin, infoY, contentW, 28, 3, 3, 'F');

  const specs = [
    ['Build Time', '30 – 45 min'],
    ['Core Parts Cost', '$18 – $28'],
    ['Skill Level', 'Beginner'],
    ['Transports', 'USB · Wi-Fi · BLE'],
  ];
  const colW = contentW / specs.length;
  specs.forEach(([label, val], idx) => {
    const x = margin + idx * colW + 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(92, 106, 99);
    doc.text(label, x, infoY + 10);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(24, 40, 33);
    doc.text(val, x, infoY + 19);
  });

  // Contents preview
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(24, 40, 33);
  doc.text('Inside This Guide', margin, 258);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(70, 82, 76);
  doc.text(
    'Page 2: Parts List (BOM) & ESP32 Wiring Table   ·   Pages 3–5: Steps 1–6 with Photos   ·   Pages 6–7: Full Code & Troubleshooting',
    margin,
    266
  );

  // ---------------- PAGE 2: BOM & WIRING ----------------
  doc.addPage();
  let y = 20;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(24, 40, 33);
  doc.text('1. Bill of Materials (Parts List)', margin, y);
  y += 8;

  // BOM header
  doc.setFillColor(24, 40, 33);
  doc.rect(margin, y, contentW, 8, 'F');
  doc.setFontSize(8.5);
  doc.setTextColor(232, 196, 104);
  doc.text('Component', margin + 2, y + 5.5);
  doc.text('Qty', margin + 62, y + 5.5);
  doc.text('Specification', margin + 74, y + 5.5);
  doc.text('Est. Cost', margin + 144, y + 5.5);
  doc.text('Type', margin + 164, y + 5.5);
  y += 8;

  HARDWARE_BOM_ITEMS.forEach((b, i) => {
    if (i % 2 === 1) {
      doc.setFillColor(244, 247, 245);
      doc.rect(margin, y, contentW, 8.5, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.3);
    doc.setTextColor(24, 40, 33);
    doc.text(b.item, margin + 2, y + 5.7);
    doc.setFont('helvetica', 'normal');
    doc.text(b.qty, margin + 62, y + 5.7);
    doc.setTextColor(70, 82, 76);
    doc.text(b.spec, margin + 74, y + 5.7);
    doc.text(b.approxCost, margin + 144, y + 5.7);
    doc.text(b.required ? 'Required' : 'Optional', margin + 164, y + 5.7);
    y += 8.5;
  });

  y += 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(24, 40, 33);
  doc.text('2. ESP32 Wiring & Pinout Table', margin, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(80, 92, 86);
  doc.text(
    'All push buttons use the ESP32 internal INPUT_PULLUP resistor—connect one leg to the GPIO pin and the other leg directly to GND.',
    margin,
    y + 4
  );
  y += 9;

  doc.setFillColor(24, 40, 33);
  doc.rect(margin, y, contentW, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(232, 196, 104);
  doc.text('Component', margin + 2, y + 5.5);
  doc.text('Part Pin', margin + 44, y + 5.5);
  doc.text('ESP32 Pin', margin + 78, y + 5.5);
  doc.text('Wire Color', margin + 104, y + 5.5);
  doc.text('Action', margin + 132, y + 5.5);
  y += 8;

  HARDWARE_WIRING_TABLE.forEach((row, i) => {
    if (i % 2 === 1) {
      doc.setFillColor(244, 247, 245);
      doc.rect(margin, y, contentW, 10, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.3);
    doc.setTextColor(24, 40, 33);
    doc.text(row.component, margin + 2, y + 6.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(70, 82, 76);
    doc.text(row.componentPin, margin + 44, y + 6.5);
    doc.setFont('courier', 'bold');
    doc.setTextColor(22, 92, 130);
    doc.text(row.esp32Pin, margin + 78, y + 6.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(40, 105, 65);
    doc.text(row.wireColor, margin + 104, y + 6.5);
    doc.setTextColor(65, 76, 70);
    const lines = doc.splitTextToSize(row.purpose, 44);
    doc.text(lines[0] || row.purpose, margin + 132, y + 6.5);
    y += 10;
  });

  // Clean schematic box (simple vector wiring legend)
  y += 12;
  doc.setDrawColor(190, 205, 196);
  doc.setFillColor(248, 250, 249);
  doc.roundedRect(margin, y, contentW, 46, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(24, 40, 33);
  doc.text('Quick Schematic Flow', margin + 6, y + 9);

  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(44, 62, 54);
  doc.text('[Button: CHECK]  ---> GPIO 4  \\', margin + 6, y + 18);
  doc.text('[Button: CLEAR]  ---> GPIO 5   |--> ESP32 DevKit ---> USB Serial (115200 baud)', margin + 6, y + 24);
  doc.text('[Button: UNDO ]  ---> GPIO 18  |         or Wi-Fi WebSocket Relay', margin + 6, y + 30);
  doc.text('[Button: NEXT ]  ---> GPIO 19 /          GND rail shared by all buttons + LED (-)', margin + 6, y + 36);
  doc.text('[Status LED (+) ] <-- 220 ohm <-- GPIO 2', margin + 6, y + 42);

  // ---------------- PAGES 3-5: STEP BY STEP (2 steps per page) ----------------
  for (let i = 0; i < HARDWARE_BUILD_STEPS.length; i += 2) {
    doc.addPage();
    const pair = HARDWARE_BUILD_STEPS.slice(i, i + 2);

    pair.forEach((step, slot) => {
      const topY = slot === 0 ? 16 : 150;
      const imgData = images[i + slot];

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(170, 125, 25);
      doc.text(`STEP ${step.number} OF ${HARDWARE_BUILD_STEPS.length}`, margin, topY + 4);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.setTextColor(24, 40, 33);
      doc.text(step.title, margin, topY + 12);

      const imgH = 54;
      const imgW = (imgH * 16) / 9;
      if (imgData) {
        doc.addImage(imgData, 'JPEG', margin, topY + 16, imgW, imgH);
      }

      const textX = margin + imgW + 6;
      const textW = contentW - imgW - 6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.2);
      doc.setTextColor(55, 66, 60);
      const summaryLines = doc.splitTextToSize(step.summary, textW);
      doc.text(summaryLines, textX, topY + 21);

      let cy = topY + 21 + summaryLines.length * 4.5 + 4;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      doc.setTextColor(24, 40, 33);
      doc.text('Checklist', textX, cy);
      cy += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.3);
      doc.setTextColor(65, 76, 70);
      step.checklist.forEach((item) => {
        const lines = doc.splitTextToSize(`[ ] ${item}`, textW);
        doc.text(lines, textX, cy);
        cy += lines.length * 4 + 1.2;
      });

      // Callout bar below photo
      const tipY = topY + 78;
      doc.setFillColor(238, 245, 239);
      doc.roundedRect(margin, tipY, contentW, 13, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(35, 92, 55);
      const tipLines = doc.splitTextToSize(`Tip: ${step.callout}`, contentW - 8);
      doc.text(tipLines, margin + 4, tipY + 6);

      if (slot === 0) {
        doc.setDrawColor(215, 224, 219);
        doc.line(margin, 140, pageW - margin, 140);
      }
    });
  }

  // ---------------- PAGE 6: FULL ESP32 SKETCH ----------------
  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(24, 40, 33);
  doc.text('3. Complete ESP32 / Arduino Firmware', margin, 22);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(80, 92, 86);
  doc.text(
    'Upload this sketch using Arduino IDE with your ESP32 board selected. Baud rate: 115200.',
    margin,
    29
  );

  doc.setFillColor(245, 247, 246);
  doc.roundedRect(margin, 34, contentW, 210, 3, 3, 'F');
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(28, 42, 36);
  const codeLines = FULL_ESP32_SKETCH.split('\n');
  let codeY = 41;
  for (const line of codeLines) {
    if (codeY > 238) break;
    doc.text(line.slice(0, 102), margin + 4, codeY);
    codeY += 3.55;
  }

  // ---------------- PAGE 7: WI-FI BRIDGE & TROUBLESHOOTING ----------------
  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(24, 40, 33);
  doc.text('4. Python / Raspberry Pi Wi-Fi Bridge', margin, 22);

  const pythonCode = `# pip install websocket-client
import json, time, websocket

WS_URL = "${relayUrl}"
ws = websocket.create_connection(WS_URL)
ws.send(json.dumps({"type": "hello", "device": "RPi-Slate-Bridge"}))

# Trigger chalkboard actions: check | clear | undo | next | prev | voice
ws.send(json.dumps({"type": "button", "action": "check"}))

# Stream drawing points (scaled via Connect Hardware -> Calibration)
ws.send(json.dumps({"type": "stroke_start", "color": "#E8C468"}))
for x in range(100, 500, 25):
    ws.send(json.dumps({"type": "point", "x": x, "y": 240, "penDown": True}))
    time.sleep(0.02)
ws.send(json.dumps({"type": "stroke_end"}))`;

  doc.setFillColor(245, 247, 246);
  doc.roundedRect(margin, 28, contentW, 66, 3, 3, 'F');
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(28, 42, 36);
  let py = 35;
  pythonCode.split('\n').forEach((line) => {
    doc.text(line.slice(0, 100), margin + 4, py);
    py += 3.85;
  });

  let ty = 110;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(24, 40, 33);
  doc.text('5. Troubleshooting Checklist', margin, ty);
  ty += 10;

  TROUBLESHOOTING_TIPS.forEach((tip, i) => {
    if (i % 2 === 1) {
      doc.setFillColor(244, 247, 245);
      doc.rect(margin, ty - 4, contentW, 18, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(24, 40, 33);
    doc.text(tip.issue, margin + 3, ty + 2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(70, 82, 76);
    const lines = doc.splitTextToSize(tip.fix, contentW - 6);
    doc.text(lines, margin + 3, ty + 8);
    ty += 20;
  });

  // Add page numbers across all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    addFooter(p, totalPages);
  }

  doc.save('slate-hardware-build-guide.pdf');
}
