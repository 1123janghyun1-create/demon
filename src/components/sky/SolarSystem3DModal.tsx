import React, { useEffect, useRef, useState } from 'react';
import { X, Orbit, Sparkles, Play, Pause, RotateCcw, Disc, Globe2 } from 'lucide-react';
import { STARS_CATALOG } from './skyCatalog';

interface SolarSystem3DModalProps {
  onClose: () => void;
  lang?: 'ko' | 'en';
}

const SPEED_OPTIONS_3D = [0.5, 1, 5, 10, 25, 50, 100];

type ExplorerMode = 'solar' | 'stars' | 'galaxy' | 'nebula' | 'exoplanet' | 'blackhole';

interface Planet3D {
  name: string;
  en: string;
  r: number;
  speed: number;
  size: number;
  color: string;
  shade: string;
  angle: number;
  inc: number; // orbital inclination (rad)
  ring?: boolean;
  moons?: Array<{ name: string; r: number; speed: number; size: number; color: string; phase: number }>;
  info: string;
}

const PLANETS_3D: Planet3D[] = [
  { name: '수성', en: 'Mercury', r: 38, speed: 4.15, size: 3.1, color: '#cbd5e1', shade: '#475569', angle: 0.4, inc: 0.08, info: '0.39 AU · 공전 88일' },
  { name: '금성', en: 'Venus', r: 58, speed: 1.62, size: 4.8, color: '#fef08a', shade: '#a16207', angle: 1.8, inc: 0.04, info: '0.72 AU · 공전 225일' },
  {
    name: '지구', en: 'Earth', r: 84, speed: 1.0, size: 5.4, color: '#38bdf8', shade: '#1e3a8a', angle: 2.9, inc: 0.0, info: '1.00 AU · 공전 365일',
    moons: [{ name: '달', r: 12, speed: 9.5, size: 1.6, color: '#e2e8f0', phase: 0.5 }],
  },
  { name: '화성', en: 'Mars', r: 112, speed: 0.53, size: 4.0, color: '#f97316', shade: '#7c2d12', angle: 4.1, inc: 0.03, info: '1.52 AU · 공전 687일' },
  {
    name: '목성', en: 'Jupiter', r: 164, speed: 0.084, size: 10.5, color: '#fde68a', shade: '#78350f', angle: 0.9, inc: 0.02, info: '5.20 AU · 공전 11.9년',
    moons: [
      { name: '이오', r: 16, speed: 14, size: 1.4, color: '#facc15', phase: 0.2 },
      { name: '유로파', r: 20, speed: 10, size: 1.3, color: '#e0f2fe', phase: 1.9 },
      { name: '가니메데', r: 25, speed: 6.5, size: 1.7, color: '#cbd5e1', phase: 3.7 },
      { name: '칼리스토', r: 30, speed: 4.2, size: 1.5, color: '#94a3b8', phase: 5.1 },
    ],
  },
  {
    name: '토성', en: 'Saturn', r: 218, speed: 0.034, size: 8.8, color: '#f3d9a4', shade: '#713f12', angle: 3.5, inc: 0.04, ring: true, info: '9.55 AU · 공전 29.5년',
    moons: [{ name: '타이탄', r: 28, speed: 5.2, size: 1.8, color: '#fbbf24', phase: 1.2 }],
  },
  { name: '천왕성', en: 'Uranus', r: 262, speed: 0.012, size: 6.0, color: '#7dd3fc', shade: '#0e7490', angle: 5.2, inc: 0.015, info: '19.2 AU · 공전 84년' },
  { name: '해왕성', en: 'Neptune', r: 298, speed: 0.006, size: 5.8, color: '#60a5fa', shade: '#1e3a8a', angle: 1.1, inc: 0.03, info: '30.1 AU · 공전 165년' },
];

const TRAPPIST1_PLANETS = [
  { name: 'b', r: 42, speed: 4.8, size: 4.2, color: '#fb923c', info: '공전 1.5일 · 뜨거운 암석' },
  { name: 'c', r: 60, speed: 3.6, size: 4.0, color: '#fdba74', info: '공전 2.4일 · 두꺼운 대기' },
  { name: 'd', r: 80, speed: 2.7, size: 3.4, color: '#fde68a', info: '공전 4.0일 · 경계 영역' },
  { name: 'e', r: 106, speed: 1.9, size: 4.1, color: '#38bdf8', info: '공전 6.1일 · 생명가능영역(지구 유사)' },
  { name: 'f', r: 132, speed: 1.4, size: 4.4, color: '#60a5fa', info: '공전 9.2일 · 생명가능영역(물 가능성)' },
  { name: 'g', r: 162, speed: 1.0, size: 4.9, color: '#93c5fd', info: '공전 12.4일 · 생명가능영역 외곽' },
  { name: 'h', r: 196, speed: 0.72, size: 3.2, color: '#cbd5e1', info: '공전 18.8일 · 얼음 행성' },
];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pre-generated 3D particles for instant 60fps
const BG_STARS_3D = (() => {
  const rand = mulberry32(4242);
  return Array.from({ length: 240 }, () => ({
    x: rand(),
    y: rand(),
    r: 0.5 + rand() * 1.4,
    a: 0.25 + rand() * 0.65,
  }));
})();

const ASTEROID_BELT = (() => {
  const rand = mulberry32(8881);
  return Array.from({ length: 420 }, () => ({
    r: 126 + rand() * 24,
    a: rand() * Math.PI * 2,
    y: (rand() - 0.5) * 8,
    speed: 0.14 + rand() * 0.08,
    size: 0.6 + rand() * 1.1,
    alpha: 0.25 + rand() * 0.5,
  }));
})();

const KUIPER_BELT = (() => {
  const rand = mulberry32(7773);
  return Array.from({ length: 260 }, () => ({
    r: 325 + rand() * 48,
    a: rand() * Math.PI * 2,
    y: (rand() - 0.5) * 18,
    size: 0.6 + rand() * 1.0,
    alpha: 0.18 + rand() * 0.35,
  }));
})();

const GALAXY_PARTICLES = (() => {
  const rand = mulberry32(202701);
  const pts: Array<{ x: number; y: number; z: number; size: number; color: string; alpha: number }> = [];
  const arms = 4;
  for (let i = 0; i < 2400; i++) {
    const isBulge = i < 420;
    if (isBulge) {
      const r = Math.pow(rand(), 1.8) * 54;
      const th = rand() * Math.PI * 2;
      const ph = (rand() - 0.5) * Math.PI;
      pts.push({
        x: r * Math.cos(th) * Math.cos(ph),
        y: r * Math.sin(ph) * 0.42,
        z: r * Math.sin(th) * Math.cos(ph),
        size: 1.0 + rand() * 1.6,
        color: rand() > 0.35 ? '#fef08a' : '#fed7aa',
        alpha: 0.45 + rand() * 0.45,
      });
    } else {
      const arm = i % arms;
      const r = 24 + Math.pow(rand(), 0.85) * 265;
      const spin = r * 0.0175;
      const spread = (rand() + rand() - 1) * (0.28 + r * 0.0009);
      const theta = (arm / arms) * Math.PI * 2 + spin + spread;
      const y = (rand() - 0.5) * (18 * Math.exp(-r / 180) + 4);
      const isHii = rand() < 0.06 && r > 70;
      const color = isHii
        ? '#f472b6'
        : r < 110
        ? '#fde68a'
        : rand() > 0.35
        ? '#93c5fd'
        : '#e2e8f0';
      pts.push({
        x: Math.cos(theta) * r,
        y,
        z: Math.sin(theta) * r,
        size: isHii ? 2.4 + rand() * 1.6 : 0.8 + rand() * 1.3,
        color,
        alpha: isHii ? 0.65 : 0.28 + rand() * 0.55,
      });
    }
  }
  return pts;
})();

const NEBULA_PARTICLES = (() => {
  const rand = mulberry32(55123);
  const pts: Array<{ x: number; y: number; z: number; r: number; color: string; alpha: number }> = [];
  // 3 sculpted Pillars-of-Creation-style dust towers + surrounding ionized gas shell
  const pillars = [
    { cx: -65, baseY: 95, h: 175, w: 30 },
    { cx: 12, baseY: 100, h: 135, w: 26 },
    { cx: 78, baseY: 98, h: 100, w: 22 },
  ];
  for (const pil of pillars) {
    for (let i = 0; i < 110; i++) {
      const f = rand();
      const spread = pil.w * (1 - f * 0.48);
      const ang = rand() * Math.PI * 2;
      const rad = rand() * spread;
      pts.push({
        x: pil.cx + Math.cos(ang) * rad,
        y: pil.baseY - f * pil.h,
        z: Math.sin(ang) * rad,
        r: 4 + rand() * 14,
        color: f > 0.72 ? '#38bdf8' : f > 0.4 ? '#f59e0b' : '#7c2d12',
        alpha: 0.14 + rand() * 0.16,
      });
    }
  }
  // Outer H-II / O-III glowing ionized envelope
  for (let i = 0; i < 120; i++) {
    const th = rand() * Math.PI * 2;
    const rad = 60 + rand() * 165;
    pts.push({
      x: Math.cos(th) * rad,
      y: (rand() - 0.5) * 185,
      z: Math.sin(th) * rad * 0.7,
      r: 10 + rand() * 24,
      color: rand() > 0.5 ? '#f472b6' : '#818cf8',
      alpha: 0.05 + rand() * 0.07,
    });
  }
  // Newborn embedded blue stars
  for (let i = 0; i < 42; i++) {
    pts.push({
      x: (rand() - 0.5) * 240,
      y: (rand() - 0.5) * 200,
      z: (rand() - 0.5) * 160,
      r: 1.4 + rand() * 2.1,
      color: '#e0f2fe',
      alpha: 0.75 + rand() * 0.25,
    });
  }
  return pts;
})();

const ACCRETION_PARTICLES = (() => {
  const rand = mulberry32(990077);
  return Array.from({ length: 420 }, () => ({
    r: 58 + Math.pow(rand(), 0.72) * 185,
    a: rand() * Math.PI * 2,
    y: (rand() - 0.5) * 7,
    size: 1.1 + rand() * 2.1,
    hot: rand(),
  }));
})();

export const SolarSystem3DModal: React.FC<SolarSystem3DModalProps> = ({ onClose, lang = 'ko' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<ExplorerMode>('solar');
  const [playing, setPlaying] = useState(true);
  const [speedMult, setSpeedMult] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [inspected, setInspected] = useState<{ title: string; detail: string } | null>(null);
  const playingRef = useRef(true);
  const speedRef = useRef(1);
  const showGridRef = useRef(true);
  const camRef = useRef({ yaw: 0.45, pitch: 0.52, zoom: 1.0, drag: false, lx: 0, ly: 0 });
  const hitBodiesRef = useRef<Array<{ x: number; y: number; r: number; title: string; detail: string }>>([]);
  const pinchDistRef = useRef<number | null>(null);

  useEffect(() => { playingRef.current = playing; }, [playing]);
  useEffect(() => { speedRef.current = speedMult; }, [speedMult]);
  useEffect(() => { showGridRef.current = showGrid; }, [showGrid]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let t = 0;

    const draw = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Deep space radial gradient
      const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.72);
      bg.addColorStop(0, '#09122a');
      bg.addColorStop(0.55, '#040814');
      bg.addColorStop(1, '#010207');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Ambient background stars
      for (const st of BG_STARS_3D) {
        ctx.fillStyle = `rgba(226,232,240,${st.a})`;
        ctx.fillRect(st.x * w, st.y * h, st.r, st.r);
      }

      const cx = w / 2;
      const cy = h / 2;
      const { yaw, pitch, zoom } = camRef.current;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      const project = (x: number, y: number, z: number) => {
        const rx = x * cosY - z * sinY;
        const rz1 = x * sinY + z * cosY;
        const ry = y * cosP - rz1 * sinP;
        const rz = y * sinP + rz1 * cosP;
        const dist = 760 / zoom;
        const s = dist / Math.max(120, dist + rz);
        return { x: cx + rx * s, y: cy + ry * s, s, rz };
      };

      const step = playingRef.current ? speedRef.current : 0;

      if (mode === 'solar') {
        t += 0.008 * step;
        if (!camRef.current.drag && playingRef.current) {
          camRef.current.yaw += 0.0006;
        }

        // Subtle 3D Ecliptic reference grid plane
        if (showGridRef.current) {
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
          ctx.lineWidth = 1;
          for (let g = -320; g <= 320; g += 80) {
            const p1 = project(g, 0, -320);
            const p2 = project(g, 0, 320);
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();

            const p3 = project(-320, 0, g);
            const p4 = project(320, 0, g);
            ctx.beginPath();
            ctx.moveTo(p3.x, p3.y);
            ctx.lineTo(p4.x, p4.y);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Ecliptic orbital rings + glowing motion trails behind each planet
        ctx.lineWidth = 1;
        for (const p of PLANETS_3D) {
          ctx.strokeStyle = p.name === '지구' ? 'rgba(56,189,248,0.42)' : 'rgba(148,163,184,0.22)';
          ctx.beginPath();
          for (let i = 0; i <= 72; i++) {
            const a = (i / 72) * Math.PI * 2;
            const pt = project(Math.cos(a) * p.r, Math.sin(a) * p.r * Math.sin(p.inc), Math.sin(a) * p.r);
            if (i === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();

          // Luminous wake trail
          const headA = p.angle + t * p.speed;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.6;
          ctx.globalAlpha = 0.35;
          ctx.beginPath();
          for (let s = 0; s <= 12; s++) {
            const a = headA - s * 0.045;
            const pt = project(Math.cos(a) * p.r, Math.sin(a) * p.r * Math.sin(p.inc), Math.sin(a) * p.r);
            if (s === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.lineWidth = 1;
        }

        // Asteroid Belt
        for (const ast of ASTEROID_BELT) {
          const a = ast.a + t * ast.speed;
          const pt = project(Math.cos(a) * ast.r, ast.y, Math.sin(a) * ast.r);
          ctx.fillStyle = `rgba(180,170,155,${ast.alpha})`;
          ctx.fillRect(pt.x, pt.y, ast.size * pt.s, ast.size * pt.s);
        }

        // Kuiper Belt
        for (const kb of KUIPER_BELT) {
          const a = kb.a + t * 0.004;
          const pt = project(Math.cos(a) * kb.r, kb.y, Math.sin(a) * kb.r);
          ctx.fillStyle = `rgba(147,197,253,${kb.alpha})`;
          ctx.fillRect(pt.x, pt.y, kb.size * pt.s, kb.size * pt.s);
        }

        // Comet with glowing tail pointing radially away from Sun
        const cometAngle = t * 0.24 + 0.6;
        const cometR = 140 + Math.cos(cometAngle * 0.7) * 90;
        const cometX = Math.cos(cometAngle) * cometR;
        const cometY = Math.sin(cometAngle) * 45;
        const cometZ = Math.sin(cometAngle) * cometR * 0.78;
        const cp = project(cometX, cometY, cometZ);
        const tailLen = 1.38;
        const tp = project(cometX * tailLen, cometY * tailLen, cometZ * tailLen);
        const tg = ctx.createLinearGradient(cp.x, cp.y, tp.x, tp.y);
        tg.addColorStop(0, 'rgba(186,230,253,0.92)');
        tg.addColorStop(0.35, 'rgba(56,189,248,0.45)');
        tg.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.strokeStyle = tg;
        ctx.lineWidth = 4 * cp.s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y);
        ctx.lineTo(tp.x, tp.y);
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 2.8 * cp.s, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '500 9.5px Pretendard, system-ui, sans-serif';
        ctx.fillStyle = '#bae6fd';
        ctx.fillText('혜성 (Comet)', cp.x + 6, cp.y - 4);

        // Sun with corona
        const sun = project(0, 0, 0);
        const sg = ctx.createRadialGradient(sun.x, sun.y, 6 * sun.s, sun.x, sun.y, 58 * sun.s);
        sg.addColorStop(0, '#fffef0');
        sg.addColorStop(0.22, 'rgba(254,240,138,0.95)');
        sg.addColorStop(0.5, 'rgba(251,146,60,0.38)');
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sun.x, sun.y, 58 * sun.s, 0, Math.PI * 2);
        ctx.fill();

        const bodies = PLANETS_3D.map((p) => {
          const a = p.angle + t * p.speed;
          const x = Math.cos(a) * p.r;
          const y = Math.sin(a) * p.r * Math.sin(p.inc);
          const z = Math.sin(a) * p.r;
          const pt = project(x, y, z);
          return { p, x, y, z, pt };
        }).sort((a, b) => b.pt.rz - a.pt.rz);

        const nextHits: Array<{ x: number; y: number; r: number; title: string; detail: string }> = [];

        for (const { p, x, y, z, pt } of bodies) {
          // Moons orbiting planet
          if (p.moons) {
            for (const m of p.moons) {
              const ma = m.phase + t * m.speed;
              const mp = project(x + Math.cos(ma) * m.r, y + Math.sin(ma) * 2.5, z + Math.sin(ma) * m.r);
              ctx.fillStyle = m.color;
              ctx.beginPath();
              ctx.arc(mp.x, mp.y, Math.max(0.9, m.size * mp.s), 0, Math.PI * 2);
              ctx.fill();
            }
          }

          if (p.ring) {
            ctx.save();
            ctx.strokeStyle = 'rgba(243,217,164,0.85)';
            ctx.lineWidth = Math.max(1.5, 3.2 * pt.s);
            ctx.beginPath();
            ctx.ellipse(pt.x, pt.y, p.size * 2.35 * pt.s, p.size * 0.72 * pt.s, -0.25, 0, Math.PI * 2);
            ctx.stroke();
            // Cassini division dark gap
            ctx.strokeStyle = 'rgba(15,23,42,0.55)';
            ctx.lineWidth = Math.max(0.8, 1.0 * pt.s);
            ctx.beginPath();
            ctx.ellipse(pt.x, pt.y, p.size * 1.92 * pt.s, p.size * 0.58 * pt.s, -0.25, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // 3D shaded sphere facing Sun
          const rad = Math.max(2.2, p.size * pt.s);
          const pg = ctx.createRadialGradient(
            pt.x - rad * 0.35,
            pt.y - rad * 0.35,
            rad * 0.15,
            pt.x,
            pt.y,
            rad
          );
          pg.addColorStop(0, '#ffffff');
          pg.addColorStop(0.28, p.color);
          pg.addColorStop(1, p.shade);
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = '600 11px Pretendard, system-ui, sans-serif';
          ctx.fillStyle = '#f1f5f9';
          ctx.fillText(p.name, pt.x + rad + 5, pt.y + 4);

          nextHits.push({
            x: pt.x,
            y: pt.y,
            r: Math.max(16, rad + 8),
            title: `${p.name} (${p.en})`,
            detail: p.moons ? `${p.info} · 주요 위성 ${p.moons.map((m) => m.name).join(', ')}` : p.info,
          });
        }
        hitBodiesRef.current = nextHits;
      } else if (mode === 'nebula') {
        if (!camRef.current.drag && playingRef.current) {
          camRef.current.yaw += 0.0028 * step;
        }
        const sortedNeb = NEBULA_PARTICLES.map((p) => ({ p, pt: project(p.x, p.y, p.z) }))
          .sort((a, b) => b.pt.rz - a.pt.rz);
        for (const { p, pt } of sortedNeb) {
          if (p.r < 4) {
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, Math.max(1.2, p.r * pt.s), 0, Math.PI * 2);
            ctx.fill();
          } else {
            const rad = p.r * pt.s * 1.4;
            const ng = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, rad);
            ng.addColorStop(0, p.color);
            ng.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = ng;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
        hitBodiesRef.current = [];
      } else if (mode === 'blackhole') {
        // Gargantua-style Supermassive Black Hole with Lensing Arc & Accretion Disk
        t += 0.016 * step;
        if (!camRef.current.drag && playingRef.current) {
          camRef.current.yaw += 0.0014;
        }
        const core = project(0, 0, 0);
        const ehR = 46 * core.s;

        // Upper/lower gravitational lensing halo
        const lens = ctx.createRadialGradient(core.x, core.y, ehR * 0.92, core.x, core.y, ehR * 2.55);
        lens.addColorStop(0, 'rgba(255,247,237,0.95)');
        lens.addColorStop(0.18, 'rgba(251,146,60,0.72)');
        lens.addColorStop(0.45, 'rgba(194,65,12,0.28)');
        lens.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lens;
        ctx.beginPath();
        ctx.arc(core.x, core.y, ehR * 2.55, 0, Math.PI * 2);
        ctx.fill();

        // Back half of swirling relativistic accretion disk
        const sortedDisk = ACCRETION_PARTICLES.map((p) => {
          const ang = p.a + t * (140 / p.r);
          const pt = project(Math.cos(ang) * p.r, p.y, Math.sin(ang) * p.r);
          const doppler = Math.max(0.35, 0.72 + Math.cos(ang) * 0.35);
          return { p, pt, doppler };
        }).sort((a, b) => b.pt.rz - a.pt.rz);

        for (const item of sortedDisk) {
          if (item.pt.rz < 0) continue;
          ctx.globalAlpha = Math.min(0.95, 0.55 * item.doppler);
          ctx.fillStyle = item.p.hot > 0.55 ? '#fef08a' : item.p.hot > 0.25 ? '#fb923c' : '#dc2626';
          ctx.beginPath();
          ctx.arc(item.pt.x, item.pt.y, Math.max(1, item.p.size * item.pt.s), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Event Horizon pitch-black shadow + razor-thin photon ring
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(core.x, core.y, ehR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,247,237,0.92)';
        ctx.lineWidth = Math.max(1.2, 2.2 * core.s);
        ctx.beginPath();
        ctx.arc(core.x, core.y, ehR + 1.5, 0, Math.PI * 2);
        ctx.stroke();

        // Front half of accretion disk passing in front of black hole
        for (const item of sortedDisk) {
          if (item.pt.rz >= 0) continue;
          ctx.globalAlpha = Math.min(1, 0.78 * item.doppler);
          ctx.fillStyle = item.p.hot > 0.5 ? '#fffbeb' : item.p.hot > 0.2 ? '#fdba74' : '#ea580c';
          ctx.beginPath();
          ctx.arc(item.pt.x, item.pt.y, Math.max(1, item.p.size * item.pt.s * 1.15), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        hitBodiesRef.current = [];
      } else if (mode === 'stars') {
        if (!camRef.current.drag && playingRef.current) {
          camRef.current.yaw += 0.0022 * step;
        }

        // Reference galactic plane rings
        for (const ring of [
          { rad: 82, label: '10 ly' },
          { rad: 164, label: '100 ly' },
          { rad: 246, label: '1,000 ly' },
        ]) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
          ctx.beginPath();
          for (let i = 0; i <= 72; i++) {
            const a = (i / 72) * Math.PI * 2;
            const pt = project(Math.cos(a) * ring.rad, 0, Math.sin(a) * ring.rad);
            if (i === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();
          const lbl = project(ring.rad, 0, 0);
          ctx.font = '500 10px monospace';
          ctx.fillStyle = 'rgba(125,211,252,0.72)';
          ctx.fillText(ring.label, lbl.x + 4, lbl.y - 4);
        }

        const origin = project(0, 0, 0);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(origin.x, origin.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.font = '700 11px Pretendard, system-ui, sans-serif';
        ctx.fillText('태양계 (0 ly)', origin.x + 8, origin.y + 4);

        const starPts = STARS_CATALOG.filter((s) => s.distanceLy && s.mag < 2.6).map((st) => {
          const distR = Math.min(275, Math.log10(Math.max(2, st.distanceLy || 10)) * 82);
          const ra = (st.ra * 15 * Math.PI) / 180;
          const dec = (st.dec * Math.PI) / 180;
          const x = distR * Math.cos(dec) * Math.cos(ra);
          const y = distR * Math.sin(dec) * -1;
          const z = distR * Math.cos(dec) * Math.sin(ra);
          return { st, pt: project(x, y, z), base: project(x, 0, z) };
        });

        for (const { st, pt, base } of starPts) {
          // Vertical drop-line to plane for unmistakable 3D depth
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
          ctx.beginPath();
          ctx.moveTo(base.x, base.y);
          ctx.lineTo(pt.x, pt.y);
          ctx.stroke();

          ctx.fillStyle = st.bv > 0.9 ? '#fdba74' : st.bv < 0.0 ? '#93c5fd' : '#f8fafc';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, Math.max(2, (4.3 - st.mag * 0.72) * pt.s), 0, Math.PI * 2);
          ctx.fill();

          if (st.mag < 1.35 || (st.distanceLy || 999) < 38) {
            ctx.font = '500 10px Pretendard, system-ui, sans-serif';
            ctx.fillStyle = 'rgba(226,232,240,0.92)';
            ctx.fillText(`${st.koName} (${st.distanceLy}ly)`, pt.x + 6, pt.y + 3);
          }
        }
      } else if (mode === 'galaxy') {
        if (!camRef.current.drag && playingRef.current) {
          camRef.current.yaw += 0.0024 * step;
        }
        // Central glowing galactic core
        const core = project(0, 0, 0);
        const cg = ctx.createRadialGradient(core.x, core.y, 2, core.x, core.y, 92 * core.s);
        cg.addColorStop(0, 'rgba(255,252,235,0.95)');
        cg.addColorStop(0.24, 'rgba(253,224,71,0.58)');
        cg.addColorStop(0.6, 'rgba(99,102,241,0.2)');
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(core.x, core.y, 92 * core.s, 0, Math.PI * 2);
        ctx.fill();

        for (const p of GALAXY_PARTICLES) {
          const pt = project(p.x, p.y, p.z);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(pt.x, pt.y, p.size * pt.s, p.size * pt.s);
        }
        ctx.globalAlpha = 1;

        // Sun marker inside Orion Spur (~130 units from center)
        const sunPos = project(112, 0, 68);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(sunPos.x, sunPos.y, 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = '700 11px Pretendard, system-ui, sans-serif';
        ctx.fillStyle = '#7dd3fc';
        ctx.fillText('태양계 위치 (26,000 ly)', sunPos.x + 10, sunPos.y + 4);
      } else {
        // TRAPPIST-1 Exoplanet System with Habitable Zone ring
        t += 0.014 * step;
        if (!camRef.current.drag && playingRef.current) {
          camRef.current.yaw += 0.0012;
        }

        // Green Habitable Zone ("Goldilocks Zone") band
        ctx.save();
        for (let r = 98; r <= 170; r += 4) {
          ctx.strokeStyle = `rgba(52, 211, 153, ${0.06})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          for (let i = 0; i <= 72; i++) {
            const a = (i / 72) * Math.PI * 2;
            const pt = project(Math.cos(a) * r, 0, Math.sin(a) * r);
            if (i === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();
        }
        ctx.restore();

        // Orbits
        ctx.lineWidth = 1;
        for (const tp of TRAPPIST1_PLANETS) {
          ctx.strokeStyle = 'rgba(148,163,184,0.28)';
          ctx.beginPath();
          for (let i = 0; i <= 64; i++) {
            const a = (i / 64) * Math.PI * 2;
            const pt = project(Math.cos(a) * tp.r, 0, Math.sin(a) * tp.r);
            if (i === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();
        }

        // Ultra-cool Red Dwarf star TRAPPIST-1
        const star = project(0, 0, 0);
        const sg = ctx.createRadialGradient(star.x, star.y, 3, star.x, star.y, 44 * star.s);
        sg.addColorStop(0, '#fff1f2');
        sg.addColorStop(0.28, 'rgba(244,63,94,0.9)');
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(star.x, star.y, 44 * star.s, 0, Math.PI * 2);
        ctx.fill();

        const hzLabel = project(136, 0, 0);
        ctx.font = '700 10.5px Pretendard, system-ui, sans-serif';
        ctx.fillStyle = '#6ee7b7';
        ctx.fillText('생명 가능 영역 (HZ)', hzLabel.x + 6, hzLabel.y - 8);

        for (let i = 0; i < TRAPPIST1_PLANETS.length; i++) {
          const tp = TRAPPIST1_PLANETS[i];
          const a = i * 1.1 + t * tp.speed * 0.5;
          const pt = project(Math.cos(a) * tp.r, 0, Math.sin(a) * tp.r);
          ctx.fillStyle = tp.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, tp.size * pt.s, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '600 10.5px Pretendard, system-ui, sans-serif';
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText(`TRAPPIST-1${tp.name}`, pt.x + tp.size * pt.s + 5, pt.y + 3);
        }
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [mode]);

  return (
    <div className="fixed inset-0 z-[120] bg-black/82 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-5xl h-[82vh] rounded-2xl border border-sky-400/35 bg-slate-950 overflow-hidden flex flex-col shadow-2xl">
        <div className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-sky-500/12 to-indigo-500/10">
          <div className="flex flex-wrap items-center gap-2">
            <Orbit className="w-5 h-5 text-sky-400" />
            <h2 className="text-sm sm:text-base font-extrabold text-white">demonstSKY 3D 우주 탐색기</h2>
            <div className="flex overflow-x-auto max-w-full rounded-full bg-white/10 p-0.5 text-[11px] font-bold">
              {[
                { id: 'solar' as const, label: '태양계', icon: <Orbit className="w-3 h-3" /> },
                { id: 'stars' as const, label: '별 3D', icon: <Sparkles className="w-3 h-3" /> },
                { id: 'galaxy' as const, label: '은하 3D', icon: <Disc className="w-3 h-3" /> },
                { id: 'nebula' as const, label: '성운 3D', icon: <Sparkles className="w-3 h-3 text-pink-300" /> },
                { id: 'blackhole' as const, label: '블랙홀', icon: <Disc className="w-3 h-3 text-orange-300" /> },
                { id: 'exoplanet' as const, label: '외계행성', icon: <Globe2 className="w-3 h-3" /> },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMode(m.id);
                    setInspected(null);
                  }}
                  className={`px-2.5 py-1 rounded-full flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    mode === m.id ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowGrid((g) => !g)}
              className={`px-2 py-1 rounded-full text-[10.5px] font-bold cursor-pointer ${
                showGrid ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40' : 'bg-white/10 text-slate-400'
              }`}
              title={lang === 'en' ? 'Toggle 3D grid' : '3D 격자 표시'}
            >
              {lang === 'en' ? 'Grid' : '격자'}
            </button>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
              title={playing ? '일시정지' : '재생'}
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                const idx = SPEED_OPTIONS_3D.indexOf(speedMult);
                setSpeedMult(SPEED_OPTIONS_3D[(idx + 1) % SPEED_OPTIONS_3D.length]);
              }}
              className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[10.5px] font-mono text-sky-200 cursor-pointer"
              title={lang === 'en' ? 'Cycle speed up to 100x' : '속도 변경 (최대 100배)'}
            >
              {speedMult}x
            </button>
            <button
              type="button"
              onClick={() => { camRef.current = { yaw: 0.45, pitch: 0.52, zoom: 1.0, drag: false, lx: 0, ly: 0 }; }}
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
              title="시점 초기화"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="relative flex-1">
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              camRef.current.drag = true;
              camRef.current.lx = e.clientX;
              camRef.current.ly = e.clientY;
            }}
            onPointerMove={(e) => {
              if (!camRef.current.drag) return;
              camRef.current.yaw += (e.clientX - camRef.current.lx) * 0.008;
              camRef.current.pitch = Math.max(-1.25, Math.min(1.42, camRef.current.pitch + (e.clientY - camRef.current.ly) * 0.008));
              camRef.current.lx = e.clientX;
              camRef.current.ly = e.clientY;
            }}
            onPointerUp={(e) => {
              camRef.current.drag = false;
              // Tap/click planet inspection
              const rect = e.currentTarget.getBoundingClientRect();
              const mx = e.clientX - rect.left;
              const my = e.clientY - rect.top;
              const hit = hitBodiesRef.current.find((b) => Math.hypot(b.x - mx, b.y - my) <= b.r);
              if (hit) {
                setInspected({ title: hit.title, detail: hit.detail });
              }
            }}
            onTouchStart={(e) => {
              if (e.touches.length === 2) {
                pinchDistRef.current = Math.hypot(
                  e.touches[0].clientX - e.touches[1].clientX,
                  e.touches[0].clientY - e.touches[1].clientY
                );
              }
            }}
            onTouchMove={(e) => {
              if (e.touches.length === 2 && pinchDistRef.current) {
                const dist = Math.hypot(
                  e.touches[0].clientX - e.touches[1].clientX,
                  e.touches[0].clientY - e.touches[1].clientY
                );
                const ratio = dist / pinchDistRef.current;
                camRef.current.zoom = Math.max(0.5, Math.min(2.8, camRef.current.zoom * ratio));
                pinchDistRef.current = dist;
              }
            }}
            onTouchEnd={() => { pinchDistRef.current = null; }}
            onWheel={(e) => {
              camRef.current.zoom = Math.max(0.5, Math.min(2.8, camRef.current.zoom * (e.deltaY > 0 ? 0.92 : 1.08)));
            }}
            className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
          />
          {inspected && (
            <div className="absolute top-3 left-3 max-w-[260px] rounded-xl bg-slate-950/85 border border-sky-400/40 backdrop-blur-md px-3 py-2 text-xs shadow-xl">
              <div className="font-extrabold text-sky-200">{inspected.title}</div>
              <div className="text-[11px] text-slate-300 mt-0.5">{inspected.detail}</div>
            </div>
          )}
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 sm:right-auto px-3 py-1.5 rounded-full bg-black/65 border border-white/10 text-[10.5px] sm:text-[11px] text-slate-300 truncate">
            {mode === 'solar' && '행성 클릭 시 상세 · 소행성대 · 카이퍼 벨트 · 목성/토성 위성 · 혜성 꼬리'}
            {mode === 'stars' && '드래그/핀치로 회전·확대 · 밝은 별들의 실제 거리(광년) 3D 분포'}
            {mode === 'galaxy' && '4개 나선팔 2,400개 항성 입자와 H-II 발광성운 우리 은하 3D'}
            {mode === 'nebula' && '창조의 기둥(M16) 스타일 입체 가스 기둥과 아기 별 탄생 성운 3D'}
            {mode === 'blackhole' && '초대질량 블랙홀 — 사건의 지평선 · 광자 고리 · 강착 원반 도플러 효과 시뮬레이션'}
            {mode === 'exoplanet' && '적색왜성 TRAPPIST-1 주위 7개 외계행성과 생명가능영역(초록 띠)'}
          </div>
        </div>
      </div>
    </div>
  );
};
