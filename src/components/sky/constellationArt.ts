/**
 * Stellarium-inspired luminous ethereal constellation artwork engine.
 * Each constellation's mythological figure (line art + translucent shaded silhouette)
 * is drawn in normalized local space (-1..+1) and fitted to the constellation's
 * live projected star bounding box and orientation.
 */

type DrawArtFn = (ctx: CanvasRenderingContext2D, stroke: string, fill: string) => void;

function drawPoly(ctx: CanvasRenderingContext2D, pts: Array<[number, number]>, close = false) {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  if (close) ctx.closePath();
}

const ART_DRAWERS: Record<string, DrawArtFn> = {
  // Orion: Hunter with raised club, shield/lion skin, belt & sword
  ori: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    // Shoulders & torso tunic
    drawPoly(ctx, [[-0.42, -0.52], [0.42, -0.52], [0.28, 0.08], [0.36, 0.52], [-0.36, 0.52], [-0.28, 0.08]], true);
    ctx.fill();
    ctx.stroke();
    // Head & helmet crest
    ctx.beginPath();
    ctx.arc(0, -0.7, 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Raised right arm + club
    drawPoly(ctx, [[-0.42, -0.48], [-0.66, -0.76], [-0.52, -0.98], [-0.42, -0.92], [-0.52, -0.72]]);
    ctx.stroke();
    // Left arm + bow/shield arc
    ctx.beginPath();
    ctx.arc(0.76, -0.25, 0.36, Math.PI * 0.68, Math.PI * 1.38);
    ctx.stroke();
    // Belt & sword
    drawPoly(ctx, [[-0.28, 0.06], [0.28, 0.06]]);
    ctx.stroke();
    drawPoly(ctx, [[0.02, 0.08], [0.06, 0.42]]);
    ctx.stroke();
    // Legs striding
    drawPoly(ctx, [[-0.24, 0.52], [-0.42, 0.92]]);
    ctx.stroke();
    drawPoly(ctx, [[0.24, 0.52], [0.46, 0.88]]);
    ctx.stroke();
  },

  // Ursa Major: Great Bear silhouette around Big Dipper
  uma: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.moveTo(-0.85, -0.15); // snout
    ctx.quadraticCurveTo(-0.62, -0.42, -0.25, -0.45); // head/neck
    ctx.quadraticCurveTo(0.2, -0.5, 0.52, -0.22); // back
    ctx.quadraticCurveTo(0.82, -0.18, 0.92, -0.02); // tail
    ctx.quadraticCurveTo(0.72, 0.16, 0.45, 0.25); // hindquarters
    ctx.lineTo(0.42, 0.68); // rear leg
    ctx.lineTo(0.24, 0.68);
    ctx.lineTo(0.22, 0.34);
    ctx.quadraticCurveTo(-0.08, 0.38, -0.34, 0.3); // belly
    ctx.lineTo(-0.42, 0.66); // front leg
    ctx.lineTo(-0.6, 0.66);
    ctx.lineTo(-0.64, 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Bear ear
    ctx.beginPath();
    ctx.arc(-0.56, -0.36, 0.09, Math.PI, Math.PI * 2);
    ctx.stroke();
  },

  // Ursa Minor: Little Bear
  umi: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.moveTo(-0.78, 0.2);
    ctx.quadraticCurveTo(-0.45, -0.3, 0.05, -0.25);
    ctx.quadraticCurveTo(0.55, -0.18, 0.85, -0.45); // long curled tail
    ctx.quadraticCurveTo(0.55, 0.08, 0.25, 0.35);
    ctx.quadraticCurveTo(-0.22, 0.52, -0.78, 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  },

  // Cassiopeia: Queen on ornate celestial throne
  cas: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    // Throne back
    drawPoly(ctx, [[-0.68, 0.45], [-0.52, -0.62], [0.05, -0.82], [0.58, -0.58], [0.72, 0.48]], true);
    ctx.fill();
    ctx.stroke();
    // Crowned queen silhouette
    ctx.beginPath();
    ctx.arc(0, -0.28, 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawPoly(ctx, [[-0.14, -0.42], [-0.08, -0.58], [0, -0.46], [0.08, -0.58], [0.14, -0.42]]);
    ctx.stroke();
    drawPoly(ctx, [[-0.36, 0.42], [-0.18, -0.1], [0.18, -0.1], [0.36, 0.42]]);
    ctx.stroke();
  },

  // Cygnus: Graceful Swan soaring along Milky Way
  cyg: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    // Neck & head
    ctx.moveTo(0, -0.92);
    ctx.quadraticCurveTo(0.14, -0.5, 0.12, -0.16);
    // Right wing
    ctx.quadraticCurveTo(0.55, -0.35, 0.94, -0.05);
    ctx.quadraticCurveTo(0.68, 0.2, 0.2, 0.18);
    // Tail
    ctx.lineTo(0.12, 0.78);
    ctx.lineTo(0, 0.9);
    ctx.lineTo(-0.12, 0.78);
    // Left wing
    ctx.lineTo(-0.2, 0.18);
    ctx.quadraticCurveTo(-0.68, 0.2, -0.94, -0.05);
    ctx.quadraticCurveTo(-0.55, -0.35, -0.12, -0.16);
    ctx.quadraticCurveTo(-0.14, -0.5, 0, -0.92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  },

  // Lyra: Ancient Greek Harp / Lyre
  lyr: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.arc(0, 0.46, 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Curved arms
    ctx.beginPath();
    ctx.moveTo(-0.3, 0.26);
    ctx.bezierCurveTo(-0.68, -0.15, -0.56, -0.68, -0.38, -0.78);
    ctx.lineTo(0.38, -0.78);
    ctx.bezierCurveTo(0.56, -0.68, 0.68, -0.15, 0.3, 0.26);
    ctx.stroke();
    // Strings
    for (const sx of [-0.18, 0, 0.18]) {
      drawPoly(ctx, [[sx, -0.78], [sx * 0.7, 0.24]]);
      ctx.stroke();
    }
  },

  // Aquila: Soaring Eagle
  aql: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.moveTo(0, -0.75);
    ctx.lineTo(0.22, -0.32);
    ctx.lineTo(0.95, -0.18);
    ctx.lineTo(0.68, 0.18);
    ctx.lineTo(0.24, 0.22);
    ctx.lineTo(0.34, 0.76);
    ctx.lineTo(0, 0.56);
    ctx.lineTo(-0.34, 0.76);
    ctx.lineTo(-0.24, 0.22);
    ctx.lineTo(-0.68, 0.18);
    ctx.lineTo(-0.95, -0.18);
    ctx.lineTo(-0.22, -0.32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  },

  // Leo: Majestic Lion
  leo: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.moveTo(-0.78, -0.45); // muzzle
    ctx.quadraticCurveTo(-0.65, -0.82, -0.22, -0.65); // mane
    ctx.quadraticCurveTo(0.08, -0.35, 0.52, -0.26); // back
    ctx.quadraticCurveTo(0.84, -0.12, 0.88, -0.42); // tufted tail
    ctx.quadraticCurveTo(0.75, 0.16, 0.45, 0.34); // haunch
    ctx.lineTo(0.42, 0.72);
    ctx.lineTo(0.24, 0.72);
    ctx.lineTo(0.2, 0.32);
    ctx.lineTo(-0.35, 0.32);
    ctx.lineTo(-0.46, 0.72);
    ctx.lineTo(-0.64, 0.72);
    ctx.lineTo(-0.66, 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  },

  // Scorpius: Scorpion with claws & curved stinger
  sco: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    // Segmented curving body + stinger tail
    ctx.beginPath();
    ctx.moveTo(-0.55, -0.58);
    ctx.quadraticCurveTo(-0.15, -0.22, -0.05, 0.12);
    ctx.quadraticCurveTo(0.08, 0.68, 0.48, 0.72);
    ctx.quadraticCurveTo(0.82, 0.68, 0.74, 0.22);
    ctx.quadraticCurveTo(0.68, 0.02, 0.52, 0.06);
    ctx.stroke();
    // Carapace oval
    ctx.beginPath();
    ctx.ellipse(-0.32, -0.34, 0.28, 0.18, 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Claws
    ctx.beginPath();
    ctx.arc(-0.74, -0.7, 0.18, 0.4, Math.PI * 1.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-0.38, -0.78, 0.16, 0.8, Math.PI * 1.9);
    ctx.stroke();
  },

  // Sagittarius: Centaur Archer / Teapot
  sgr: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    // Bow arc
    ctx.beginPath();
    ctx.arc(-0.35, -0.1, 0.58, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    // Arrow
    drawPoly(ctx, [[-0.82, -0.1], [0.55, -0.1]]);
    ctx.stroke();
    // Archer torso
    drawPoly(ctx, [[0.08, -0.55], [0.35, -0.55], [0.3, 0.18], [0.05, 0.18]], true);
    ctx.fill();
    ctx.stroke();
    // Horse body hint
    ctx.beginPath();
    ctx.ellipse(0.32, 0.36, 0.42, 0.22, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  },

  // Taurus: Charging Bull with curved horns
  tau: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    // Bull head & shoulders
    ctx.beginPath();
    ctx.ellipse(0, 0.12, 0.46, 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Sweeping horns
    ctx.beginPath();
    ctx.moveTo(-0.3, -0.12);
    ctx.quadraticCurveTo(-0.78, -0.35, -0.82, -0.78);
    ctx.moveTo(0.3, -0.12);
    ctx.quadraticCurveTo(0.78, -0.35, 0.82, -0.78);
    ctx.stroke();
  },

  // Gemini: The Twins holding hands
  gem: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    for (const cx of [-0.34, 0.34]) {
      ctx.beginPath();
      ctx.arc(cx, -0.62, 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawPoly(ctx, [[cx - 0.16, -0.44], [cx + 0.16, -0.44], [cx + 0.14, 0.32], [cx - 0.14, 0.32]], true);
      ctx.fill();
      ctx.stroke();
      drawPoly(ctx, [[cx - 0.1, 0.32], [cx - 0.18, 0.82]]);
      ctx.stroke();
      drawPoly(ctx, [[cx + 0.1, 0.32], [cx + 0.18, 0.82]]);
      ctx.stroke();
    }
    // Joined hands
    drawPoly(ctx, [[-0.18, -0.18], [0.18, -0.18]]);
    ctx.stroke();
  },

  // Canis Major: Great Dog
  cma: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.moveTo(-0.72, -0.42);
    ctx.lineTo(-0.28, -0.62);
    ctx.lineTo(0.35, -0.2);
    ctx.lineTo(0.75, 0.1);
    ctx.lineTo(0.56, 0.72);
    ctx.lineTo(0.28, 0.35);
    ctx.lineTo(-0.25, 0.32);
    ctx.lineTo(-0.48, 0.72);
    ctx.lineTo(-0.56, 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  },

  // Canis Minor: Little Dog
  cmi: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.62, 0.3, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  },

  // Auriga: Charioteer pentagon shield
  aur: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    drawPoly(ctx, [[0, -0.78], [0.68, -0.2], [0.46, 0.68], [-0.46, 0.68], [-0.68, -0.2]], true);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -0.12, 0.28, 0, Math.PI * 2);
    ctx.stroke();
  },

  // Pegasus: Winged Horse
  peg: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    // Great square torso
    drawPoly(ctx, [[-0.5, -0.35], [0.48, -0.35], [0.48, 0.42], [-0.5, 0.42]], true);
    ctx.fill();
    ctx.stroke();
    // Spread wing
    ctx.beginPath();
    ctx.moveTo(-0.2, -0.35);
    ctx.quadraticCurveTo(0.22, -0.95, 0.85, -0.72);
    ctx.quadraticCurveTo(0.55, -0.35, 0.48, -0.35);
    ctx.fill();
    ctx.stroke();
  },

  // Andromeda: Chained Princess
  and: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.arc(-0.55, -0.5, 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawPoly(ctx, [[-0.45, -0.35], [0.55, 0.35], [0.22, 0.62], [-0.62, -0.05]], true);
    ctx.fill();
    ctx.stroke();
  },

  // Perseus: Hero with curved blade
  per: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    drawPoly(ctx, [[0, -0.78], [0.28, -0.35], [0.18, 0.4], [-0.18, 0.4], [-0.28, -0.35]], true);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0.45, -0.55, 0.28, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
  },

  // Boötes: Herdsman kite
  boo: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    drawPoly(ctx, [[0, -0.82], [0.55, -0.15], [0, 0.82], [-0.55, -0.15]], true);
    ctx.fill();
    ctx.stroke();
  },

  // Virgo: Maiden holding wheat spike
  vir: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.38, 0.72, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0.18, -0.55, 0.14, 0, Math.PI * 2);
    ctx.stroke();
  },

  // Crux: Southern Cross ornate emblem
  cru: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    drawPoly(ctx, [[0, -0.82], [0.14, -0.14], [0.72, 0], [0.14, 0.14], [0, 0.82], [-0.14, 0.14], [-0.72, 0], [-0.14, -0.14]], true);
    ctx.fill();
    ctx.stroke();
  },

  // Corona Borealis: Northern Crown
  crb: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.arc(0, 0.1, 0.68, Math.PI * 0.1, Math.PI * 0.9, false);
    ctx.lineTo(-0.76, -0.26);
    ctx.lineTo(-0.34, -0.02);
    ctx.lineTo(0, -0.45);
    ctx.lineTo(0.34, -0.02);
    ctx.lineTo(0.76, -0.26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  },

  // Aries: Ram horns silhouette
  ari: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.ellipse(0, 0.1, 0.62, 0.34, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-0.35, -0.25, 0.25, Math.PI * 0.5, Math.PI * 2.1);
    ctx.stroke();
  },

  // Triangulum: Celestial Triangle
  tri: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    drawPoly(ctx, [[0, -0.78], [0.64, 0.62], [-0.64, 0.62]], true);
    ctx.fill();
    ctx.stroke();
  },

  // Delphinus: Leaping Dolphin
  del: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.moveTo(-0.68, 0.25);
    ctx.quadraticCurveTo(-0.15, -0.75, 0.55, -0.25);
    ctx.quadraticCurveTo(0.78, 0.05, 0.65, 0.38);
    ctx.quadraticCurveTo(0.15, 0.15, -0.68, 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  },

  // Hercules: Kneeling Hero keystone shield
  her: (ctx, stroke, fill) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    drawPoly(ctx, [[-0.48, -0.58], [0.52, -0.45], [0.38, 0.58], [-0.42, 0.45]], true);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -0.76, 0.14, 0, Math.PI * 2);
    ctx.stroke();
  },
};

export function drawConstellationArt(
  ctx: CanvasRenderingContext2D,
  constellationId: string,
  pts: Array<{ x: number; y: number }>,
  alpha: number,
  colorBase = 'rgba(125, 211, 252, 0.16)'
) {
  const drawer = ART_DRAWERS[constellationId];
  if (!drawer || pts.length < 2) return;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const halfW = Math.max(38, (maxX - minX) * 0.68);
  const halfH = Math.max(38, (maxY - minY) * 0.68);

  // Soft celestial glow behind artwork
  const rGlow = Math.max(halfW, halfH) * 1.15;
  const grad = ctx.createRadialGradient(cx, cy, rGlow * 0.08, cx, cy, rGlow);
  grad.addColorStop(0, colorBase);
  grad.addColorStop(1, 'rgba(0,0,0,0)');

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, rGlow, 0, Math.PI * 2);
  ctx.fill();

  // Fit mythological artwork to star bounding box
  ctx.translate(cx, cy);
  ctx.scale(halfW, halfH);
  ctx.lineWidth = 1.6 / Math.max(halfW, halfH);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const strokeColor = 'rgba(186, 230, 253, 0.36)';
  const fillColor = 'rgba(96, 165, 250, 0.11)';
  drawer(ctx, strokeColor, fillColor);
  ctx.restore();
}
