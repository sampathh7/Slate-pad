import { ChalkVectorStroke, renderChalkTextLine } from './chalkStrokeFont';
import { solveLinearEquation } from './mathSolver';

export interface DiagramFallbackResult {
  title: string;
  description: string;
  category: string;
  educationalInsight: string;
  stepNotes: string[];
  strokes: ChalkVectorStroke[];
}

function circlePoints(cx: number, cy: number, rx: number, ry = rx, steps = 36): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
  }
  return pts;
}

function rectPoints(x: number, y: number, w: number, h: number): { x: number; y: number }[] {
  return [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
    { x, y },
  ];
}

function addLabel(
  strokes: ChalkVectorStroke[],
  text: string,
  x: number,
  y: number,
  color = '#F5F1E6',
  charWidth = 8,
  charHeight = 12
) {
  strokes.push(
    ...renderChalkTextLine(text, x, y, {
      charWidth,
      charHeight,
      charSpacing: Math.max(1.5, charWidth * 0.22),
      color,
      width: 2.0,
      label: text,
    })
  );
}

/**
 * Generates accurate, richly labeled chalkboard vector drawings for common
 * Creative, Science, and Math prompts when Gemini is unavailable or returns empty strokes.
 */
export function generateAccurateTemplateDiagram(prompt: string): DiagramFallbackResult | null {
  const p = (prompt || '').toLowerCase();
  const strokes: ChalkVectorStroke[] = [];

  // 1. TREASURE MAP ISLAND WITH COMPASS ROSE AND X MARK
  if (p.includes('treasure') || (p.includes('island') && (p.includes('map') || p.includes('compass')))) {
    // Map parchment frame
    strokes.push({ color: '#E8C468', width: 3.5, label: 'Map Border', points: rectPoints(90, 90, 820, 680) });
    strokes.push({ color: 'rgba(232,196,104,0.45)', width: 1.5, label: 'Map Inner Border', points: rectPoints(102, 102, 796, 656) });

    // Ocean wave ripples
    for (const [wx, wy] of [[155, 220], [180, 610], [670, 635], [705, 250], [210, 420]]) {
      const wave: { x: number; y: number }[] = [];
      for (let i = 0; i <= 20; i++) {
        wave.push({ x: wx + i * 7, y: wy + Math.sin(i * 0.65) * 8 });
      }
      strokes.push({ color: '#81D4FA', width: 2.2, label: 'Ocean Wave', points: wave });
    }

    // Island shoreline contour
    const islandPts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const wobble =
        1 +
        0.16 * Math.sin(a * 3 + 0.5) +
        0.09 * Math.cos(a * 5 - 0.3) +
        0.05 * Math.sin(a * 7);
      islandPts.push({
        x: 470 + Math.cos(a) * 235 * wobble,
        y: 445 + Math.sin(a) * 165 * wobble,
      });
    }
    strokes.push({ color: '#E8C468', width: 3.5, label: 'Island Coastline', points: islandPts });

    // Inner jungle hill ridge
    strokes.push({
      color: '#8FBF8A',
      width: 2.8,
      label: 'Mountain Ridge 1',
      points: [{ x: 350, y: 400 }, { x: 400, y: 335 }, { x: 450, y: 400 }],
    });
    strokes.push({
      color: '#8FBF8A',
      width: 2.8,
      label: 'Mountain Ridge 2',
      points: [{ x: 420, y: 405 }, { x: 470, y: 350 }, { x: 520, y: 405 }],
    });

    // Palm tree
    strokes.push({
      color: '#FFB74D',
      width: 4,
      label: 'Palm Trunk',
      points: [{ x: 355, y: 520 }, { x: 345, y: 470 }, { x: 358, y: 428 }],
    });
    for (const [fx, fy] of [[318, 418], [335, 400], [385, 405], [398, 428]]) {
      strokes.push({
        color: '#8FBF8A',
        width: 3,
        label: 'Palm Leaf',
        points: [{ x: 358, y: 428 }, { x: (358 + fx) / 2, y: fy - 12 }, { x: fx, y: fy }],
      });
    }

    // Small sailboat landing dock / ship at bay
    strokes.push({
      color: '#F5F1E6',
      width: 2.6,
      label: 'Ship Hull',
      points: [{ x: 175, y: 515 }, { x: 245, y: 515 }, { x: 230, y: 540 }, { x: 190, y: 540 }, { x: 175, y: 515 }],
    });
    strokes.push({ color: '#F5F1E6', width: 2.2, label: 'Ship Mast', points: [{ x: 210, y: 515 }, { x: 210, y: 465 }] });
    strokes.push({
      color: '#F5F1E6',
      width: 2.4,
      label: 'Ship Sail',
      points: [{ x: 210, y: 468 }, { x: 245, y: 492 }, { x: 210, y: 505 }],
    });

    // Dashed treasure trail path from bay to X mark
    const trail: Array<[number, number]> = [
      [275, 510], [310, 505], [350, 520], [395, 535], [440, 518],
      [485, 495], [528, 470], [568, 448],
    ];
    for (let i = 0; i < trail.length - 1; i++) {
      const [x1, y1] = trail[i];
      const [x2, y2] = trail[i + 1];
      strokes.push({
        color: '#F5F1E6',
        width: 2.6,
        label: `Trail Dash ${i + 1}`,
        points: [{ x: x1, y: y1 }, { x: (x1 + x2) / 2, y: (y1 + y2) / 2 }],
      });
    }

    // Giant Red/Coral X Marks the Spot
    const xx = 595;
    const xy = 435;
    strokes.push({ color: '#FF8A80', width: 6, label: 'Treasure X Stroke 1', points: [{ x: xx - 24, y: xy - 24 }, { x: xx + 24, y: xy + 24 }] });
    strokes.push({ color: '#FF8A80', width: 6, label: 'Treasure X Stroke 2', points: [{ x: xx + 24, y: xy - 24 }, { x: xx - 24, y: xy + 24 }] });
    strokes.push({ color: '#E8C468', width: 2, label: 'Treasure Highlight Ring', points: circlePoints(xx, xy, 38, 38, 28) });
    addLabel(strokes, 'TREASURE!', xx - 42, xy + 48, '#FF8A80', 8, 12);

    // Compass Rose (Top-Right inside map)
    const cx = 775;
    const cy = 205;
    strokes.push({ color: '#81D4FA', width: 2.4, label: 'Compass Ring', points: circlePoints(cx, cy, 48, 48, 32) });
    strokes.push({ color: '#E8C468', width: 3.2, label: 'Compass N-S', points: [{ x: cx, y: cy - 62 }, { x: cx, y: cy + 62 }] });
    strokes.push({ color: '#E8C468', width: 3.2, label: 'Compass E-W', points: [{ x: cx - 62, y: cy }, { x: cx + 62, y: cy }] });
    // North arrowhead
    strokes.push({ color: '#FF8A80', width: 3, label: 'North Arrow', points: [{ x: cx - 9, y: cy - 42 }, { x: cx, y: cy - 62 }, { x: cx + 9, y: cy - 42 }] });
    addLabel(strokes, 'N', cx - 4, cy - 82, '#FF8A80', 9, 13);
    addLabel(strokes, 'S', cx - 4, cy + 68, '#E8C468', 9, 13);
    addLabel(strokes, 'E', cx + 68, cy - 6, '#E8C468', 9, 13);
    addLabel(strokes, 'W', cx - 80, cy - 6, '#E8C468', 9, 13);

    // Title Banner
    addLabel(strokes, 'TREASURE ISLAND MAP', 130, 126, '#E8C468', 11, 16);
    addLabel(strokes, 'SHIPWRECK BAY', 145, 558, '#81D4FA', 7, 11);

    return {
      title: 'Treasure Map Island',
      description: 'Illustrated treasure island map with shoreline contour, palm tree, mountain ridge, dashed trail, sailboat, compass rose, and X mark.',
      category: 'Creative & Diagrams',
      educationalInsight: 'Maps combine a compass rose for cardinal directions (N, E, S, W) with landmarks and paths to help you navigate.',
      stepNotes: [
        'Drew framed map border and ocean ripples',
        'Sketched island shoreline, mountains, and palm tree',
        'Added sailboat bay and dashed trail leading to X mark',
        'Placed compass rose with cardinal directions N, E, S, W',
      ],
      strokes,
    };
  }

  // 2. CUTE CARTOON CAT FACE
  if (p.includes('cat') || p.includes('kitten')) {
    const cx = 500;
    const cy = 440;
    // Head circle
    strokes.push({ color: '#F5F1E6', width: 4, label: 'Cat Head', points: circlePoints(cx, cy, 175, 155, 48) });
    // Left Ear
    strokes.push({ color: '#F5F1E6', width: 4, label: 'Left Ear', points: [{ x: cx - 140, y: cy - 85 }, { x: cx - 165, y: cy - 235 }, { x: cx - 50, y: cy - 142 }] });
    strokes.push({ color: '#FF8A80', width: 2.5, label: 'Left Inner Ear', points: [{ x: cx - 122, y: cy - 102 }, { x: cx - 142, y: cy - 196 }, { x: cx - 72, y: cy - 135 }] });
    // Right Ear
    strokes.push({ color: '#F5F1E6', width: 4, label: 'Right Ear', points: [{ x: cx + 140, y: cy - 85 }, { x: cx + 165, y: cy - 235 }, { x: cx + 50, y: cy - 142 }] });
    strokes.push({ color: '#FF8A80', width: 2.5, label: 'Right Inner Ear', points: [{ x: cx + 122, y: cy - 102 }, { x: cx + 142, y: cy - 196 }, { x: cx + 72, y: cy - 135 }] });
    // Eyes
    strokes.push({ color: '#81D4FA', width: 3.5, label: 'Left Eye', points: circlePoints(cx - 65, cy - 25, 24, 28, 24) });
    strokes.push({ color: '#F5F1E6', width: 4, label: 'Left Highlight', points: circlePoints(cx - 72, cy - 35, 6, 6, 12) });
    strokes.push({ color: '#81D4FA', width: 3.5, label: 'Right Eye', points: circlePoints(cx + 65, cy - 25, 24, 28, 24) });
    strokes.push({ color: '#F5F1E6', width: 4, label: 'Right Highlight', points: circlePoints(cx + 58, cy - 35, 6, 6, 12) });
    // Nose triangle
    strokes.push({ color: '#FF8A80', width: 3.2, label: 'Nose', points: [{ x: cx - 16, y: cy + 25 }, { x: cx + 16, y: cy + 25 }, { x: cx, y: cy + 45 }, { x: cx - 16, y: cy + 25 }] });
    // Mouth curves
    strokes.push({ color: '#F5F1E6', width: 3.2, label: 'Left Smile', points: [{ x: cx, y: cy + 45 }, { x: cx - 18, y: cy + 72 }, { x: cx - 44, y: cy + 60 }] });
    strokes.push({ color: '#F5F1E6', width: 3.2, label: 'Right Smile', points: [{ x: cx, y: cy + 45 }, { x: cx + 18, y: cy + 72 }, { x: cx + 44, y: cy + 60 }] });
    // Whiskers
    for (const [dy, yEnd] of [[-10, -25], [10, 10], [30, 48]]) {
      strokes.push({ color: '#E8C468', width: 2.5, label: 'Left Whisker', points: [{ x: cx - 105, y: cy + 25 + dy }, { x: cx - 235, y: cy + 25 + yEnd }] });
      strokes.push({ color: '#E8C468', width: 2.5, label: 'Right Whisker', points: [{ x: cx + 105, y: cy + 25 + dy }, { x: cx + 235, y: cy + 25 + yEnd }] });
    }
    addLabel(strokes, 'CUTE CAT', cx - 55, cy + 195, '#E8C468', 11, 16);

    return {
      title: 'Cute Cartoon Cat',
      description: 'Cartoon cat face with pointed ears, bright eyes, triangle nose, smiling mouth, and symmetrical whiskers.',
      category: 'Creative & Diagrams',
      educationalInsight: 'Notice the vertical line of symmetry down the center of the cat’s face—both sides mirror each other!',
      stepNotes: ['Sketched round head and pointed ears', 'Added expressive eyes and nose', 'Finished smiling mouth and symmetrical whiskers'],
      strokes,
    };
  }

  // 3. SPACE ROCKET FLYING PAST MOON AND STARS
  if (p.includes('rocket') || p.includes('spaceship')) {
    // Rocket body tilted slightly upward-right
    strokes.push({ color: '#F5F1E6', width: 4, label: 'Rocket Body', points: [{ x: 350, y: 510 }, { x: 470, y: 310 }, { x: 540, y: 355 }, { x: 420, y: 555 }, { x: 350, y: 510 }] });
    // Nose cone
    strokes.push({ color: '#FF8A80', width: 4, label: 'Nose Cone', points: [{ x: 470, y: 310 }, { x: 565, y: 220 }, { x: 540, y: 355 }] });
    // Window porthole
    strokes.push({ color: '#81D4FA', width: 3.5, label: 'Window', points: circlePoints(465, 395, 28, 28, 24) });
    // Fins
    strokes.push({ color: '#FF8A80', width: 3.5, label: 'Left Fin', points: [{ x: 355, y: 490 }, { x: 295, y: 525 }, { x: 355, y: 540 }] });
    strokes.push({ color: '#FF8A80', width: 3.5, label: 'Right Fin', points: [{ x: 425, y: 545 }, { x: 425, y: 615 }, { x: 385, y: 555 }] });
    // Flame exhaust
    strokes.push({ color: '#FFB74D', width: 4, label: 'Flame Outer', points: [{ x: 355, y: 518 }, { x: 270, y: 635 }, { x: 412, y: 555 }] });
    strokes.push({ color: '#E8C468', width: 3, label: 'Flame Inner', points: [{ x: 368, y: 528 }, { x: 318, y: 598 }, { x: 398, y: 548 }] });
    // Moon with craters
    strokes.push({ color: '#E8C468', width: 3.5, label: 'Moon', points: circlePoints(760, 235, 78, 78, 36) });
    strokes.push({ color: 'rgba(232,196,104,0.55)', width: 2, label: 'Moon Crater 1', points: circlePoints(735, 215, 16, 16, 16) });
    strokes.push({ color: 'rgba(232,196,104,0.55)', width: 2, label: 'Moon Crater 2', points: circlePoints(785, 260, 12, 12, 16) });
    // Stars
    for (const [sx, sy, r] of [[180, 190, 18], [260, 280, 12], [650, 490, 16], [820, 430, 14], [185, 420, 13], [590, 155, 14]]) {
      const star: { x: number; y: number }[] = [];
      for (let i = 0; i <= 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.42;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        star.push({ x: sx + Math.cos(a) * rad, y: sy + Math.sin(a) * rad });
      }
      strokes.push({ color: '#E8C468', width: 2.5, label: 'Star', points: star });
    }
    addLabel(strokes, 'SPACE ROCKET', 360, 665, '#81D4FA', 11, 16);

    return {
      title: 'Space Rocket & Moon',
      description: 'Space rocket launching upward past a cratered moon and glowing stars.',
      category: 'Creative & Diagrams',
      educationalInsight: 'Rockets push exhaust gas downward and backward, propelling the rocket forward (Newton’s Third Law)!',
      stepNotes: ['Built rocket fuselage, nose cone, and fins', 'Added porthole window and bright exhaust flame', 'Drew cratered moon and background stars'],
      strokes,
    };
  }

  // 4. COZY MOUNTAIN CABIN WITH PINE TREES AND SUN
  if (p.includes('cabin') || p.includes('mountain')) {
    // Mountains
    strokes.push({ color: '#81D4FA', width: 3.2, label: 'Left Peak', points: [{ x: 90, y: 520 }, { x: 290, y: 240 }, { x: 500, y: 520 }] });
    strokes.push({ color: '#81D4FA', width: 3.2, label: 'Right Peak', points: [{ x: 380, y: 520 }, { x: 640, y: 200 }, { x: 900, y: 520 }] });
    // Snow caps
    strokes.push({ color: '#F5F1E6', width: 2.6, label: 'Snow Cap L', points: [{ x: 235, y: 315 }, { x: 290, y: 240 }, { x: 345, y: 315 }, { x: 310, y: 295 }, { x: 270, y: 320 }, { x: 235, y: 315 }] });
    strokes.push({ color: '#F5F1E6', width: 2.6, label: 'Snow Cap R', points: [{ x: 572, y: 288 }, { x: 640, y: 200 }, { x: 705, y: 288 }, { x: 660, y: 265 }, { x: 615, y: 292 }, { x: 572, y: 288 }] });
    // Sun
    strokes.push({ color: '#E8C468', width: 3.5, label: 'Sun', points: circlePoints(190, 165, 42, 42, 28) });
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      strokes.push({ color: '#FFB74D', width: 2.4, label: 'Sun Ray', points: [{ x: 190 + Math.cos(a) * 52, y: 165 + Math.sin(a) * 52 }, { x: 190 + Math.cos(a) * 70, y: 165 + Math.sin(a) * 70 }] });
    }
    // Ground line
    strokes.push({ color: '#8FBF8A', width: 3, label: 'Ground', points: [{ x: 80, y: 520 }, { x: 920, y: 520 }] });
    // Cabin body, roof, door, window, chimney
    strokes.push({ color: '#FFB74D', width: 3.5, label: 'Cabin Walls', points: rectPoints(390, 465, 220, 150) });
    strokes.push({ color: '#FF8A80', width: 4, label: 'Cabin Roof', points: [{ x: 355, y: 465 }, { x: 500, y: 365 }, { x: 645, y: 465 }, { x: 355, y: 465 }] });
    strokes.push({ color: '#E8C468', width: 3, label: 'Door', points: rectPoints(478, 535, 44, 80) });
    strokes.push({ color: '#81D4FA', width: 2.6, label: 'Window L', points: rectPoints(412, 498, 42, 42) });
    strokes.push({ color: '#81D4FA', width: 2.6, label: 'Window R', points: rectPoints(546, 498, 42, 42) });
    strokes.push({ color: '#F5F1E6', width: 2.6, label: 'Chimney', points: rectPoints(555, 380, 28, 50) });
    // Pine trees
    for (const tx of [200, 270, 725, 805]) {
      strokes.push({ color: '#8FBF8A', width: 3, label: 'Pine Tree', points: [{ x: tx, y: 425 }, { x: tx - 32, y: 520 }, { x: tx + 32, y: 520 }, { x: tx, y: 425 }] });
      strokes.push({ color: '#8FBF8A', width: 2.8, label: 'Pine Top', points: [{ x: tx, y: 390 }, { x: tx - 24, y: 460 }, { x: tx + 24, y: 460 }, { x: tx, y: 390 }] });
      strokes.push({ color: '#FFB74D', width: 3.5, label: 'Tree Trunk', points: [{ x: tx, y: 520 }, { x: tx, y: 550 }] });
    }
    addLabel(strokes, 'MOUNTAIN CABIN', 385, 655, '#E8C468', 11, 16);

    return {
      title: 'Cozy Mountain Cabin',
      description: 'Snow-capped mountain peaks, bright sun, pine forest, and a wooden cabin with chimney.',
      category: 'Creative & Diagrams',
      educationalInsight: 'Notice how triangles, rectangles, and circles combine cleanly to build a landscape scene.',
      stepNotes: ['Sketched mountain peaks and snow caps', 'Added sun with rays', 'Built wooden cabin and pine trees'],
      strokes,
    };
  }

  // 5. MEDIEVAL CASTLE FORTRESS
  if (p.includes('castle') || p.includes('fortress')) {
    strokes.push({ color: '#F5F1E6', width: 3.5, label: 'Main Keep', points: rectPoints(340, 320, 320, 270) });
    strokes.push({ color: '#F5F1E6', width: 3.5, label: 'Left Tower', points: rectPoints(220, 250, 120, 340) });
    strokes.push({ color: '#F5F1E6', width: 3.5, label: 'Right Tower', points: rectPoints(660, 250, 120, 340) });
    // Conical tower roofs
    strokes.push({ color: '#FF8A80', width: 3.5, label: 'Left Roof', points: [{ x: 205, y: 250 }, { x: 280, y: 150 }, { x: 355, y: 250 }, { x: 205, y: 250 }] });
    strokes.push({ color: '#FF8A80', width: 3.5, label: 'Right Roof', points: [{ x: 645, y: 250 }, { x: 720, y: 150 }, { x: 795, y: 250 }, { x: 645, y: 250 }] });
    // Flags
    for (const fx of [280, 500, 720]) {
      const fy = fx === 500 ? 320 : 150;
      strokes.push({ color: '#E8C468', width: 2.5, label: 'Flag Pole', points: [{ x: fx, y: fy }, { x: fx, y: fy - 58 }] });
      strokes.push({ color: '#81D4FA', width: 3, label: 'Flag', points: [{ x: fx, y: fy - 58 }, { x: fx + 45, y: fy - 42 }, { x: fx, y: fy - 26 }] });
    }
    // Battlements
    const bPts: { x: number; y: number }[] = [];
    for (let x = 340; x <= 660; x += 40) {
      bPts.push({ x, y: 320 }, { x, y: 295 }, { x: Math.min(660, x + 20), y: 295 }, { x: Math.min(660, x + 20), y: 320 });
    }
    strokes.push({ color: '#F5F1E6', width: 3, label: 'Battlements', points: bPts });
    // Drawbridge gate arch
    strokes.push({ color: '#E8C468', width: 3.5, label: 'Gate Arch', points: [{ x: 450, y: 590 }, { x: 450, y: 495 }, { x: 500, y: 460 }, { x: 550, y: 495 }, { x: 550, y: 590 }] });
    strokes.push({ color: '#F5F1E6', width: 2.2, label: 'Gate Grille V', points: [{ x: 500, y: 460 }, { x: 500, y: 590 }] });
    strokes.push({ color: '#F5F1E6', width: 2.2, label: 'Gate Grille H', points: [{ x: 450, y: 530 }, { x: 550, y: 530 }] });
    // Ground
    strokes.push({ color: '#8FBF8A', width: 3, label: 'Ground', points: [{ x: 110, y: 590 }, { x: 890, y: 590 }] });
    addLabel(strokes, 'MEDIEVAL CASTLE', 370, 635, '#E8C468', 11, 16);

    return {
      title: 'Medieval Castle Fortress',
      description: 'Twin-tower medieval fortress with battlements, flags, pointed roofs, and arched drawbridge gate.',
      category: 'Creative & Diagrams',
      educationalInsight: 'Castles used tall lookout towers and battlements so defenders could see approaching threats clearly.',
      stepNotes: ['Constructed twin towers and central keep', 'Added battlements and fluttering flags', 'Drew arched fortress gate'],
      strokes,
    };
  }

  // 6. WATER CYCLE DIAGRAM
  if (p.includes('water cycle')) {
    // Sun
    strokes.push({ color: '#E8C468', width: 3.5, label: 'Sun', points: circlePoints(190, 175, 48, 48, 28) });
    addLabel(strokes, 'SUN', 168, 238, '#E8C468', 9, 13);
    // Clouds
    strokes.push({ color: '#F5F1E6', width: 3.5, label: 'Cloud 1', points: circlePoints(540, 185, 95, 38, 28) });
    strokes.push({ color: '#F5F1E6', width: 3.5, label: 'Cloud 2', points: circlePoints(725, 195, 80, 34, 28) });
    addLabel(strokes, 'CONDENSATION', 515, 118, '#F5F1E6', 9, 13);
    // Mountain
    strokes.push({ color: '#8FBF8A', width: 3.5, label: 'Land & Mountain', points: [{ x: 560, y: 560 }, { x: 740, y: 340 }, { x: 910, y: 560 }] });
    // Ocean
    const ocean: { x: number; y: number }[] = [];
    for (let x = 90; x <= 575; x += 22) {
      ocean.push({ x, y: 555 + Math.sin(x * 0.05) * 10 });
    }
    strokes.push({ color: '#81D4FA', width: 4, label: 'Ocean Surface', points: ocean });
    strokes.push({ color: '#81D4FA', width: 2.2, label: 'Ocean Basin', points: [{ x: 90, y: 565 }, { x: 90, y: 635 }, { x: 585, y: 635 }, { x: 585, y: 565 }] });
    addLabel(strokes, 'OCEAN (COLLECTION)', 210, 588, '#81D4FA', 9, 13);
    // Evaporation arrows
    for (const ex of [265, 335, 405]) {
      strokes.push({ color: '#FFB74D', width: 3, label: 'Evaporation', points: [{ x: ex, y: 525 }, { x: ex, y: 310 }] });
      strokes.push({ color: '#FFB74D', width: 3, label: 'Evap Head', points: [{ x: ex - 10, y: 325 }, { x: ex, y: 305 }, { x: ex + 10, y: 325 }] });
    }
    addLabel(strokes, 'EVAPORATION', 255, 275, '#FFB74D', 9, 13);
    // Raindrops (Precipitation)
    for (const [rx, ry] of [[650, 260], [690, 275], [730, 255], [770, 280], [670, 315], [750, 315]]) {
      strokes.push({ color: '#81D4FA', width: 3, label: 'Raindrop', points: [{ x: rx, y: ry }, { x: rx - 8, y: ry + 26 }] });
    }
    addLabel(strokes, 'PRECIPITATION', 655, 355, '#81D4FA', 9, 13);
    // Runoff arrow
    strokes.push({ color: '#8FBF8A', width: 3.2, label: 'Runoff', points: [{ x: 690, y: 440 }, { x: 595, y: 545 }] });
    addLabel(strokes, 'RUNOFF', 625, 505, '#8FBF8A', 8, 12);

    return {
      title: 'The Water Cycle',
      description: 'Complete labeled water cycle diagram showing evaporation, condensation, precipitation, runoff, and ocean collection.',
      category: 'Science',
      educationalInsight: 'Solar energy drives the water cycle continuously, moving water between oceans, atmosphere, and land.',
      stepNotes: ['Drew sun, ocean, and mountain land', 'Added upward evaporation arrows', 'Labeled condensation clouds, rain, and runoff'],
      strokes,
    };
  }

  // 7. PLANT CELL STRUCTURE
  if (p.includes('plant cell') || (p.includes('cell') && p.includes('nucleus'))) {
    // Cell Wall
    strokes.push({ color: '#8FBF8A', width: 5, label: 'Cell Wall', points: rectPoints(210, 175, 520, 400) });
    // Cell Membrane
    strokes.push({ color: '#E8C468', width: 2.5, label: 'Cell Membrane', points: rectPoints(232, 197, 476, 356) });
    // Central Vacuole
    strokes.push({ color: '#81D4FA', width: 3.2, label: 'Vacuole', points: circlePoints(520, 385, 135, 105, 36) });
    addLabel(strokes, 'VACUOLE', 475, 378, '#81D4FA', 9, 13);
    // Nucleus
    strokes.push({ color: '#FF8A80', width: 3.5, label: 'Nucleus', points: circlePoints(315, 315, 56, 56, 28) });
    strokes.push({ color: '#CE93D8', width: 2.5, label: 'Nucleolus', points: circlePoints(315, 315, 20, 20, 16) });
    addLabel(strokes, 'NUCLEUS', 278, 382, '#FF8A80', 8, 12);
    // Chloroplasts
    for (const [cx, cy] of [[310, 480], [420, 245], [645, 250], [650, 505]]) {
      strokes.push({ color: '#8FBF8A', width: 3, label: 'Chloroplast', points: circlePoints(cx, cy, 34, 17, 20) });
    }
    addLabel(strokes, 'CELL WALL', 380, 145, '#8FBF8A', 9, 13);
    addLabel(strokes, 'CHLOROPLASTS', 575, 145, '#8FBF8A', 9, 13);
    addLabel(strokes, 'CELL MEMBRANE', 360, 598, '#E8C468', 9, 13);

    return {
      title: 'Plant Cell Structure',
      description: 'Labeled cross-section of a plant cell showing cell wall, membrane, central vacuole, nucleus, and chloroplasts.',
      category: 'Science',
      educationalInsight: 'Chloroplasts capture sunlight to perform photosynthesis, while the rigid cell wall gives plants structure.',
      stepNotes: ['Outlined outer cell wall and membrane', 'Placed central vacuole and nucleus', 'Added chloroplasts and labels'],
      strokes,
    };
  }

  // 8. EARTH LAYERS
  if (p.includes('earth') && (p.includes('layer') || p.includes('crust') || p.includes('mantle') || p.includes('core'))) {
    const cx = 420;
    const cy = 415;
    strokes.push({ color: '#81D4FA', width: 4, label: 'Crust', points: circlePoints(cx, cy, 245, 245, 48) });
    strokes.push({ color: '#FF8A80', width: 3.5, label: 'Mantle', points: circlePoints(cx, cy, 222, 222, 42) });
    strokes.push({ color: '#FFB74D', width: 3.5, label: 'Outer Core', points: circlePoints(cx, cy, 135, 135, 36) });
    strokes.push({ color: '#E8C468', width: 4, label: 'Inner Core', points: circlePoints(cx, cy, 62, 62, 28) });
    // Leader lines and labels
    for (const [tx, ty, lx, ly, label, color] of [
      [cx + 165, cy - 175, 700, 210, 'CRUST', '#81D4FA'],
      [cx + 170, cy - 60, 700, 330, 'MANTLE', '#FF8A80'],
      [cx + 115, cy + 45, 700, 445, 'OUTER CORE', '#FFB74D'],
      [cx + 42, cy + 18, 700, 560, 'INNER CORE', '#E8C468'],
    ] as const) {
      strokes.push({ color, width: 2.2, label: `${label} Line`, points: [{ x: tx, y: ty }, { x: lx - 12, y: ly + 6 }] });
      addLabel(strokes, label, lx, ly, color, 9, 13);
    }

    return {
      title: 'Layers of the Earth',
      description: 'Concentric cross-section showing Earth’s crust, mantle, outer core, and solid inner core.',
      category: 'Science',
      educationalInsight: 'Temperature and pressure increase toward Earth’s center, keeping the inner core solid despite extreme heat.',
      stepNotes: ['Drew concentric Earth shells', 'Color-coded crust, mantle, outer core, and inner core', 'Added labeled callouts'],
      strokes,
    };
  }

  // 9. CONVEX LENS LIGHT RAY DIAGRAM
  if (p.includes('lens') || p.includes('focal')) {
    // Optical axis
    strokes.push({ color: '#F5F1E6', width: 2.2, label: 'Optical Axis', points: [{ x: 100, y: 400 }, { x: 900, y: 400 }] });
    // Convex lens outline
    strokes.push({ color: '#81D4FA', width: 4, label: 'Convex Lens', points: [{ x: 500, y: 205 }, { x: 536, y: 310 }, { x: 536, y: 490 }, { x: 500, y: 595 }, { x: 464, y: 490 }, { x: 464, y: 310 }, { x: 500, y: 205 }] });
    // Focal points
    strokes.push({ color: '#FF8A80', width: 6, label: 'Focus Left', points: [{ x: 338, y: 400 }, { x: 342, y: 400 }] });
    strokes.push({ color: '#FF8A80', width: 6, label: 'Focus Right', points: [{ x: 658, y: 400 }, { x: 662, y: 400 }] });
    addLabel(strokes, 'F', 335, 418, '#FF8A80', 10, 14);
    addLabel(strokes, 'F', 655, 418, '#FF8A80', 10, 14);
    // Parallel rays converging at F
    for (const ry of [275, 335, 465, 525]) {
      strokes.push({ color: '#E8C468', width: 2.8, label: 'Incoming Ray', points: [{ x: 130, y: ry }, { x: 500, y: ry }] });
      const slope = (400 - ry) / 160;
      strokes.push({ color: '#FFB74D', width: 2.8, label: 'Refracted Ray', points: [{ x: 500, y: ry }, { x: 660, y: 400 }, { x: 850, y: 400 + slope * 190 }] });
    }
    addLabel(strokes, 'CONVEX LENS & FOCAL POINT F', 300, 140, '#81D4FA', 10, 14);

    return {
      title: 'Convex Lens Ray Diagram',
      description: 'Parallel light rays refracting through a convex lens and converging at focal point F.',
      category: 'Science',
      educationalInsight: 'A convex (converging) lens bends parallel light rays inward so they meet at the focal point F.',
      stepNotes: ['Drew optical axis and convex lens', 'Marked focal points F on both sides', 'Traced parallel rays converging through F'],
      strokes,
    };
  }

  // 10. RIGHT TRIANGLE & PYTHAGOREAN THEOREM
  if (p.includes('pythagor') || p.includes('right triangle')) {
    strokes.push({ color: '#81D4FA', width: 4, label: 'Right Triangle', points: [{ x: 260, y: 540 }, { x: 640, y: 540 }, { x: 260, y: 250 }, { x: 260, y: 540 }] });
    strokes.push({ color: '#8FBF8A', width: 2.8, label: 'Right Angle Box', points: [{ x: 260, y: 508 }, { x: 292, y: 508 }, { x: 292, y: 540 }] });
    addLabel(strokes, 'a', 222, 385, '#E8C468', 13, 19);
    addLabel(strokes, 'b', 442, 560, '#E8C468', 13, 19);
    addLabel(strokes, 'c (HYPOTENUSE)', 460, 355, '#FF8A80', 10, 15);
    addLabel(strokes, 'a^2 + b^2 = c^2', 350, 150, '#E8C468', 13, 20);
    addLabel(strokes, 'EXAMPLE: 3^2 + 4^2 = 5^2', 325, 635, '#8FBF8A', 10, 15);

    return {
      title: 'Pythagorean Theorem',
      description: 'Right triangle labeled with legs a, b, hypotenuse c, right-angle symbol, and formula a² + b² = c².',
      category: 'Mathematics',
      educationalInsight: 'The sum of the squares of the two shorter legs equals the square of the hypotenuse.',
      stepNotes: ['Drew right triangle with 90° corner marker', 'Labeled legs a, b and hypotenuse c', 'Added Pythagorean formula and 3-4-5 example'],
      strokes,
    };
  }

  // 11. UNIT CIRCLE
  if (p.includes('unit circle')) {
    const cx = 500;
    const cy = 415;
    const r = 215;
    strokes.push({ color: '#F5F1E6', width: 2.2, label: 'X Axis', points: [{ x: 180, y: cy }, { x: 820, y: cy }] });
    strokes.push({ color: '#F5F1E6', width: 2.2, label: 'Y Axis', points: [{ x: cx, y: 120 }, { x: cx, y: 700 }] });
    strokes.push({ color: '#81D4FA', width: 3.8, label: 'Unit Circle', points: circlePoints(cx, cy, r, r, 48) });
    for (const [deg, color] of [[30, '#E8C468'], [45, '#8FBF8A'], [60, '#FF8A80']] as const) {
      const rad = (deg * Math.PI) / 180;
      const px = cx + Math.cos(rad) * r;
      const py = cy - Math.sin(rad) * r;
      strokes.push({ color, width: 2.8, label: `${deg} deg ray`, points: [{ x: cx, y: cy }, { x: px, y: py }] });
      strokes.push({ color, width: 6, label: `${deg} deg dot`, points: [{ x: px - 2, y: py }, { x: px + 2, y: py }] });
      addLabel(strokes, `${deg} DEG`, px + 14, py - 10, color, 8, 12);
    }
    addLabel(strokes, 'UNIT CIRCLE (R = 1)', 370, 82, '#81D4FA', 11, 16);

    return {
      title: 'Unit Circle (30°, 45°, 60°)',
      description: 'Unit circle centered at origin with X/Y axes and labeled 30°, 45°, and 60° terminal rays.',
      category: 'Mathematics',
      educationalInsight: 'On a unit circle (r = 1), every point has coordinates (cos θ, sin θ).',
      stepNotes: ['Drew X/Y axes and radius-1 circle', 'Plotted 30°, 45°, and 60° angles', 'Labeled key terminal rays'],
      strokes,
    };
  }

  // 12. BELL CURVE / NORMAL DISTRIBUTION
  if (p.includes('bell curve') || p.includes('normal distribution')) {
    strokes.push({ color: '#F5F1E6', width: 2.5, label: 'Baseline', points: [{ x: 110, y: 550 }, { x: 890, y: 550 }] });
    const curvePts: { x: number; y: number }[] = [];
    for (let x = 130; x <= 870; x += 12) {
      const z = (x - 500) / 115;
      const y = 550 - Math.exp(-0.5 * z * z) * 320;
      curvePts.push({ x, y });
    }
    strokes.push({ color: '#81D4FA', width: 4, label: 'Normal Curve', points: curvePts });
    for (const [k, label, color] of [
      [0, 'MEAN', '#E8C468'],
      [-1, '-1 SD', '#8FBF8A'],
      [1, '+1 SD', '#8FBF8A'],
      [-2, '-2 SD', '#FF8A80'],
      [2, '+2 SD', '#FF8A80'],
    ] as const) {
      const vx = 500 + k * 115;
      const z = k;
      const topY = 550 - Math.exp(-0.5 * z * z) * 320;
      strokes.push({ color, width: 2.2, label: label, points: [{ x: vx, y: 550 }, { x: vx, y: topY }] });
      addLabel(strokes, label, vx - 24, 568, color, 7, 11);
    }
    addLabel(strokes, 'NORMAL DISTRIBUTION (BELL CURVE)', 290, 145, '#E8C468', 10, 15);
    addLabel(strokes, '68% WITHIN 1 SD  |  95% WITHIN 2 SD', 300, 620, '#8FBF8A', 9, 13);

    return {
      title: 'Normal Distribution Bell Curve',
      description: 'Symmetric bell curve with mean line, ±1 and ±2 standard deviation markers, and empirical rule.',
      category: 'Mathematics',
      educationalInsight: 'About 68% of data falls within 1 standard deviation of the mean, and 95% within 2 standard deviations.',
      stepNotes: ['Drew horizontal baseline and symmetric Gaussian curve', 'Marked mean and ±1, ±2 standard deviations', 'Added 68-95-99.7 rule note'],
      strokes,
    };
  }

  // 13. PARABOLA
  if (p.includes('parabola') || p.includes('quadratic')) {
    strokes.push({ color: '#81D4FA', width: 2.8, label: 'X Axis', points: [{ x: 140, y: 450 }, { x: 860, y: 450 }] });
    strokes.push({ color: '#81D4FA', width: 2.8, label: 'Y Axis', points: [{ x: 500, y: 120 }, { x: 500, y: 690 }] });
    const pPts: { x: number; y: number }[] = [];
    for (let t = -3.1; t <= 3.1; t += 0.15) {
      const x = 500 + t * 80;
      const yVal = t * t - 4;
      const y = 450 - yVal * 48;
      if (y >= 110 && y <= 690) pPts.push({ x, y });
    }
    strokes.push({ color: '#E8C468', width: 4, label: 'Parabola Curve', points: pPts });
    strokes.push({ color: '#FF8A80', width: 7, label: 'Vertex', points: [{ x: 498, y: 642 }, { x: 502, y: 642 }] });
    addLabel(strokes, 'VERTEX (0, -4)', 518, 636, '#FF8A80', 8, 12);
    addLabel(strokes, 'Y = X^2 - 4', 560, 155, '#E8C468', 11, 16);

    return {
      title: 'Parabola y = x² - 4',
      description: 'Coordinate graph of y = x² - 4 showing vertex at (0, -4), x-intercepts at ±2, and axis of symmetry.',
      category: 'Mathematics',
      educationalInsight: 'The vertex is the lowest point on an upward-opening parabola; roots sit where y = 0 (x = -2 and x = 2).',
      stepNotes: ['Drew X and Y coordinate axes', 'Plotted symmetric parabola curve', 'Marked vertex (0, -4)'],
      strokes,
    };
  }

  // 14. BOHR ATOM MODEL
  if (p.includes('atom') || p.includes('bohr') || p.includes('electron')) {
    const cx = 500;
    const cy = 415;
    strokes.push({ color: '#FF8A80', width: 4.5, label: 'Nucleus', points: circlePoints(cx, cy, 34, 34, 24) });
    addLabel(strokes, 'P+ N0', cx - 22, cy - 6, '#F5F1E6', 7, 11);
    for (let o = 0; o < 3; o++) {
      const r = 95 + o * 72;
      const color = o === 0 ? '#81D4FA' : o === 1 ? '#E8C468' : '#8FBF8A';
      strokes.push({ color, width: 2.8, label: `Shell ${o + 1}`, points: circlePoints(cx, cy, r, r, 48) });
      const eCount = o === 0 ? 2 : 4;
      for (let e = 0; e < eCount; e++) {
        const a = (e * Math.PI * 2) / eCount + o * 0.6;
        const ex = cx + Math.cos(a) * r;
        const ey = cy + Math.sin(a) * r;
        strokes.push({ color, width: 7, label: 'Electron', points: [{ x: ex - 2, y: ey }, { x: ex + 2, y: ey }] });
      }
    }
    addLabel(strokes, 'BOHR ATOM MODEL', 385, 105, '#E8C468', 11, 16);

    return {
      title: 'Bohr Atom Model',
      description: 'Bohr atomic diagram featuring central nucleus (protons & neutrons) surrounded by 3 concentric electron shells.',
      category: 'Science',
      educationalInsight: 'Electrons orbit the nucleus in energy shells; outer shell electrons determine how atoms bond.',
      stepNotes: ['Drew nucleus at center', 'Added 3 concentric electron orbits', 'Placed electrons on each energy shell'],
      strokes,
    };
  }

  // 15. ALGEBRA PROOF (solving linear equation)
  if (p.includes('algebra') || p.includes('proof')) {
    const solved = solveLinearEquation(prompt) || solveLinearEquation('2x + 6 = 18');
    if (solved) {
      strokes.push({ color: '#E8C468', width: 3.5, label: 'Equation Box', points: rectPoints(140, 120, 720, 95) });
      addLabel(strokes, `SOLVE: ${solved.equation}`, 175, 152, '#E8C468', 13, 20);
      let cy = 265;
      solved.steps.forEach((s) => {
        addLabel(strokes, `STEP ${s.stepNumber}: ${s.title.toUpperCase()}`, 160, cy, '#81D4FA', 9, 13);
        cy += 28;
        addLabel(strokes, s.expression, 185, cy, '#F5F1E6', 12, 18);
        cy += 58;
      });
      strokes.push({ color: '#E8C468', width: 3.5, label: 'Final Box', points: rectPoints(160, cy + 10, 420, 82) });
      addLabel(strokes, 'FINAL ANSWER', 180, cy + 22, '#E8C468', 8, 12);
      addLabel(strokes, solved.answerText, 180, cy + 44, '#F5F1E6', 14, 22);
      strokes.push({ color: '#8FBF8A', width: 4.5, label: 'Checkmark', points: [{ x: 515, y: cy + 52 }, { x: 535, y: cy + 72 }, { x: 562, y: cy + 32 }] });

      return {
        title: `Algebra Proof: ${solved.equation}`,
        description: `Step-by-step solution solving ${solved.equation} to get ${solved.answerText}.`,
        category: 'Mathematics',
        educationalInsight: 'Apply the same inverse operation to both sides of the equation to isolate the variable.',
        stepNotes: solved.steps.map((s) => `Step ${s.stepNumber}: ${s.title} (${s.expression})`),
        strokes,
      };
    }
  }

  return null;
}
