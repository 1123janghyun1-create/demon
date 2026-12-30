import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Play,
  Pause,
  Sun,
  Moon,
  Sparkles,
  ShieldAlert,
  ShieldCheck,
  MapPin,
  Orbit,
  Eye,
  Compass,
} from 'lucide-react';

interface EclipseSimulatorModalProps {
  onClose: () => void;
  locationName?: string;
  lang?: 'ko' | 'en';
}

const SPEED_OPTIONS_ECLIPSE = [0.5, 1, 5, 10, 25, 50, 100];

type SimMode = 'solar' | 'lunar' | 'transit' | 'occultation' | 'meteor';

const MODE_TABS: Array<{ id: SimMode; label: string; short: string }> = [
  { id: 'solar', label: '3D 일식 (우주+지상)', short: '3D 일식' },
  { id: 'lunar', label: '3D 월식 (블러드문)', short: '3D 월식' },
  { id: 'transit', label: '태양면 통과', short: '통과' },
  { id: 'occultation', label: '행성/별 엄폐', short: '엄폐' },
  { id: 'meteor', label: '유성우 먼지 띠', short: '먼지띠' },
];

// Deterministic lunar edge craters for Baily's beads realism
const LUNAR_VALLEYS = Array.from({ length: 36 }, (_, i) => {
  const ang = (i / 36) * Math.PI * 2;
  const depth = Math.sin(i * 3.7) * 0.5 + 0.5;
  return { ang, depth };
});

// Deterministic background daytime stars revealed during totality
const TOTALITY_STARS = [
  { x: 0.14, y: 0.22, name: '금성 (Venus)', r: 3.1, color: '#fef08a' },
  { x: 0.82, y: 0.3, name: '목성 (Jupiter)', r: 2.6, color: '#fde68a' },
  { x: 0.26, y: 0.72, name: '시리우스', r: 2.1, color: '#bae6fd' },
  { x: 0.74, y: 0.76, name: '레굴루스', r: 1.9, color: '#e0f2fe' },
  { x: 0.42, y: 0.16, name: '수성', r: 1.8, color: '#cbd5e1' },
  { x: 0.62, y: 0.18, name: '', r: 1.3, color: '#ffffff' },
  { x: 0.18, y: 0.5, name: '', r: 1.1, color: '#e2e8f0' },
  { x: 0.88, y: 0.58, name: '', r: 1.2, color: '#e2e8f0' },
];

function formatOffsetTime(baseHour: number, progress: number, spanMin = 160): string {
  const totalSec = Math.round(baseHour * 3600 + (progress - 0.5) * spanMin * 60);
  const norm = ((totalSec % 86400) + 86400) % 86400;
  const h = Math.floor(norm / 3600);
  const m = Math.floor((norm % 3600) / 60);
  const s = norm % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const EclipseSimulatorModal: React.FC<EclipseSimulatorModalProps> = ({
  onClose,
  locationName = '서울',
  lang = 'ko',
}) => {
  const [mode, setMode] = useState<SimMode>('solar');
  const [progress, setProgress] = useState(0.5); // 0..1 across eclipse timeline
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [moonPov, setMoonPov] = useState(false); // Reverse POV from Moon surface during lunar eclipse
  const [siteOffsetKm, setSiteOffsetKm] = useState(0); // Distance from totality centerline (km)
  const [globeYaw, setGlobeYaw] = useState(0.35);

  const spaceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const skyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef({ active: false, lx: 0 });
  const progRef = useRef(progress);
  const playingRef = useRef(playing);
  const speedRef = useRef(speed);
  const modeRef = useRef(mode);
  const moonPovRef = useRef(moonPov);
  const siteOffsetRef = useRef(siteOffsetKm);
  const yawRef = useRef(globeYaw);

  useEffect(() => { progRef.current = progress; }, [progress]);
  useEffect(() => { playingRef.current = playing; }, [playing]);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { moonPovRef.current = moonPov; }, [moonPov]);
  useEffect(() => { siteOffsetRef.current = siteOffsetKm; }, [siteOffsetKm]);
  useEffect(() => { yawRef.current = globeYaw; }, [globeYaw]);

  // Real-time eclipse metrics derived from progress + observer distance from centerline
  const distFromCenter = Math.abs(progress - 0.5) * 2; // 0 = MAX, 1 = far outside
  const latPenalty = Math.min(0.45, Math.abs(siteOffsetKm) / 420);
  const eclipseSep = Math.hypot(distFromCenter * 1.15, latPenalty * 1.05);
  const coveragePct =
    mode === 'solar'
      ? Math.max(0, Math.min(100, Math.round((1 - Math.max(0, eclipseSep - 0.04) / 0.88) * 100)))
      : mode === 'lunar'
      ? Math.max(0, Math.min(100, Math.round((1 - Math.max(0, distFromCenter - 0.08) / 0.8) * 100)))
      : Math.max(0, Math.min(100, Math.round((1 - distFromCenter) * 100)));

  const isTotality = mode === 'solar' && coveragePct >= 99 && Math.abs(siteOffsetKm) < 75;
  const isNearContact = mode === 'solar' && coveragePct >= 94 && coveragePct < 99;
  const totalityDurationSec =
    Math.abs(siteOffsetKm) < 75 ? Math.round(168 * Math.sqrt(Math.max(0, 1 - (siteOffsetKm / 75) ** 2))) : 0;

  // Dual synchronized render loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const setupCanvas = (canvas: HTMLCanvasElement | null) => {
      if (!canvas) return null;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === 0 || h === 0) return null;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { ctx, w, h };
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;

      if (playingRef.current) {
        const next = (progRef.current + dt * 0.045 * speedRef.current) % 1;
        progRef.current = next;
        setProgress(next);
      }

      const p = progRef.current;
      const m = modeRef.current;
      const offKm = siteOffsetRef.current;
      const yaw = yawRef.current;
      const dCenter = (p - 0.5) * 2; // -1..+1
      const absD = Math.abs(dCenter);

      // ========== 1. LEFT: 3D SPACE VIEW ==========
      const sp = setupCanvas(spaceCanvasRef.current);
      if (sp) {
        const { ctx, w, h } = sp;
        const bg = ctx.createRadialGradient(w * 0.3, h * 0.5, 10, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
        bg.addColorStop(0, '#0a142d');
        bg.addColorStop(1, '#02040a');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Star dust
        for (let i = 0; i < 65; i++) {
          ctx.fillStyle = `rgba(226,232,240,${0.2 + ((i * 37) % 10) * 0.06})`;
          ctx.fillRect(((i * 97) % 1000) / 1000 * w, ((i * 53) % 1000) / 1000 * h, 1.5, 1.5);
        }

        const cy = h * 0.5;
        if (m === 'solar') {
          const sunX = w * 0.08;
          const earthX = w * 0.72;
          const earthR = Math.min(w, h) * 0.19;
          const moonX = w * 0.41;
          const moonY = cy + dCenter * earthR * 1.45;
          const moonR = Math.max(10, earthR * 0.25);

          // Sun corona edge
          const sg = ctx.createRadialGradient(sunX, cy, 10, sunX, cy, 90);
          sg.addColorStop(0, '#fffef0');
          sg.addColorStop(0.35, 'rgba(254,240,138,0.85)');
          sg.addColorStop(1, 'rgba(251,146,60,0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sunX, cy, 90, 0, Math.PI * 2);
          ctx.fill();

          // Penumbra cone (outer light gray translucent)
          ctx.fillStyle = 'rgba(148,163,184,0.16)';
          ctx.beginPath();
          ctx.moveTo(moonX, moonY - moonR);
          ctx.lineTo(earthX + earthR * 0.4, moonY - earthR * 0.85);
          ctx.lineTo(earthX + earthR * 0.4, moonY + earthR * 0.85);
          ctx.lineTo(moonX, moonY + moonR);
          ctx.closePath();
          ctx.fill();

          // Umbra cone (inner sharp dark cone converging onto Earth)
          ctx.fillStyle = 'rgba(2,6,23,0.72)';
          ctx.strokeStyle = 'rgba(251,191,36,0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(moonX, moonY - moonR);
          ctx.lineTo(earthX, moonY - 5);
          ctx.lineTo(earthX, moonY + 5);
          ctx.lineTo(moonX, moonY + moonR);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Moon orbital path arc
          ctx.strokeStyle = 'rgba(125,211,252,0.32)';
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(moonX, cy - earthR * 1.9);
          ctx.lineTo(moonX, cy + earthR * 1.9);
          ctx.stroke();
          ctx.setLineDash([]);

          // Moon body
          const mg = ctx.createRadialGradient(moonX - moonR * 0.35, moonY - moonR * 0.25, 2, moonX, moonY, moonR);
          mg.addColorStop(0, '#f1f5f9');
          mg.addColorStop(0.6, '#64748b');
          mg.addColorStop(1, '#0f172a');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
          ctx.fill();

          // 3D Earth Globe
          ctx.save();
          ctx.beginPath();
          ctx.arc(earthX, cy, earthR, 0, Math.PI * 2);
          ctx.clip();
          const eg = ctx.createRadialGradient(earthX - earthR * 0.45, cy - earthR * 0.2, 6, earthX, cy, earthR * 1.2);
          eg.addColorStop(0, '#38bdf8');
          eg.addColorStop(0.5, '#1d4ed8');
          eg.addColorStop(1, '#091536');
          ctx.fillStyle = eg;
          ctx.fillRect(earthX - earthR, cy - earthR, earthR * 2, earthR * 2);

          // Continents silhouette rotating with yaw
          ctx.fillStyle = 'rgba(52, 211, 153, 0.32)';
          const cxShift = Math.sin(yaw) * earthR * 0.45;
          ctx.beginPath();
          ctx.ellipse(earthX + cxShift - earthR * 0.15, cy - earthR * 0.15, earthR * 0.38, earthR * 0.28, 0.3, 0, Math.PI * 2);
          ctx.ellipse(earthX + cxShift + earthR * 0.28, cy + earthR * 0.25, earthR * 0.25, earthR * 0.32, -0.2, 0, Math.PI * 2);
          ctx.fill();

          // Rotating cloud wisps & city lights on night hemisphere
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.beginPath();
          ctx.ellipse(earthX - cxShift * 0.6 - earthR * 0.1, cy - earthR * 0.42, earthR * 0.48, earthR * 0.1, 0.12, 0, Math.PI * 2);
          ctx.ellipse(earthX - cxShift * 0.4 + earthR * 0.18, cy + earthR * 0.38, earthR * 0.42, earthR * 0.09, -0.1, 0, Math.PI * 2);
          ctx.fill();

          // Day/night terminator shadow gradient (right hemisphere in darkness)
          const termGrad = ctx.createLinearGradient(earthX - earthR, cy, earthX + earthR, cy);
          termGrad.addColorStop(0, 'rgba(0,0,0,0)');
          termGrad.addColorStop(0.55, 'rgba(2,6,23,0.18)');
          termGrad.addColorStop(1, 'rgba(2,6,23,0.78)');
          ctx.fillStyle = termGrad;
          ctx.fillRect(earthX - earthR, cy - earthR, earthR * 2, earthR * 2);

          // Tiny golden city lights glittering on night side
          ctx.fillStyle = 'rgba(253,224,71,0.7)';
          for (let ci = 0; ci < 12; ci++) {
            const clx = earthX + earthR * (0.28 + ((ci * 17) % 10) * 0.055);
            const cly = cy + earthR * (-0.52 + ((ci * 29) % 10) * 0.11);
            ctx.fillRect(clx, cly, 1.6, 1.6);
          }

          // Totality path band across Earth
          ctx.strokeStyle = 'rgba(251,191,36,0.55)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(earthX - earthR * 0.45, cy - earthR * 0.92);
          ctx.quadraticCurveTo(earthX - earthR * 0.12, cy, earthX - earthR * 0.38, cy + earthR * 0.92);
          ctx.stroke();

          // Live black shadow spot sweeping along the path!
          const shadowY = moonY;
          const shadowX = earthX - Math.sqrt(Math.max(0, earthR * earthR - (shadowY - cy) ** 2)) * 0.35;
          if (Math.abs(shadowY - cy) < earthR) {
            const sgSpot = ctx.createRadialGradient(shadowX, shadowY, 3, shadowX, shadowY, 26);
            sgSpot.addColorStop(0, 'rgba(0,0,0,0.92)');
            sgSpot.addColorStop(0.35, 'rgba(0,0,0,0.55)');
            sgSpot.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = sgSpot;
            ctx.beginPath();
            ctx.arc(shadowX, shadowY, 26, 0, Math.PI * 2);
            ctx.fill();
          }

          // Observer site pin
          const pinY = cy + (offKm / 350) * earthR * 0.6;
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.arc(earthX - earthR * 0.22, pinY, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Atmosphere blue rim
          ctx.strokeStyle = 'rgba(125,211,252,0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(earthX, cy, earthR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.font = '600 10.5px Pretendard, system-ui, sans-serif';
          ctx.fillStyle = '#fef08a';
          ctx.fillText('태양', sunX - 10, cy + 54);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText('달 (본그림자)', moonX - 28, moonY - moonR - 10);
          ctx.fillStyle = '#7dd3fc';
          ctx.fillText('지구본 (클릭 비교)', earthX - 42, cy + earthR + 18);
        } else if (m === 'lunar') {
          const sunX = w * 0.06;
          const earthX = w * 0.34;
          const earthR = Math.min(w, h) * 0.14;
          const moonX = w * 0.72;
          const moonY = cy + dCenter * earthR * 2.25;
          const moonR = Math.max(10, earthR * 0.32);

          // Sun glow
          const sg = ctx.createRadialGradient(sunX, cy, 8, sunX, cy, 80);
          sg.addColorStop(0, '#fffef0');
          sg.addColorStop(0.4, 'rgba(250,204,21,0.75)');
          sg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sunX, cy, 80, 0, Math.PI * 2);
          ctx.fill();

          // Penumbra cone
          ctx.fillStyle = 'rgba(148,163,184,0.14)';
          ctx.beginPath();
          ctx.moveTo(earthX, cy - earthR);
          ctx.lineTo(w, cy - earthR * 2.4);
          ctx.lineTo(w, cy + earthR * 2.4);
          ctx.lineTo(earthX, cy + earthR);
          ctx.closePath();
          ctx.fill();

          // Umbra cone (red-tinted dark core)
          ctx.fillStyle = 'rgba(127,29,29,0.42)';
          ctx.strokeStyle = 'rgba(248,113,113,0.4)';
          ctx.beginPath();
          ctx.moveTo(earthX, cy - earthR);
          ctx.lineTo(w * 0.96, cy - earthR * 0.25);
          ctx.lineTo(w * 0.96, cy + earthR * 0.25);
          ctx.lineTo(earthX, cy + earthR);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Earth
          const eg = ctx.createRadialGradient(earthX - earthR * 0.3, cy, 3, earthX, cy, earthR);
          eg.addColorStop(0, '#38bdf8');
          eg.addColorStop(1, '#1e3a8a');
          ctx.fillStyle = eg;
          ctx.beginPath();
          ctx.arc(earthX, cy, earthR, 0, Math.PI * 2);
          ctx.fill();

          // Moon passing through Earth shadow (turns copper red!)
          const depth = Math.max(0, 1 - absD / 0.55);
          ctx.fillStyle = depth > 0.2 ? `rgb(${Math.round(185 + depth * 45)}, ${Math.round(160 - depth * 115)}, ${Math.round(155 - depth * 125)})` : '#e2e8f0';
          ctx.beginPath();
          ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = '600 10.5px Pretendard, system-ui, sans-serif';
          ctx.fillStyle = '#fca5a5';
          ctx.fillText('지구 본그림자 (Umbra)', w * 0.48, cy - earthR * 0.6);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText('달 궤적', moonX - 18, moonY - moonR - 10);
        } else if (m === 'transit') {
          const sunX = w * 0.14;
          const pX = w * 0.48;
          const pY = cy + dCenter * 65;
          const earthX = w * 0.82;

          ctx.strokeStyle = 'rgba(253,224,71,0.35)';
          ctx.beginPath();
          ctx.moveTo(sunX, cy);
          ctx.lineTo(earthX, cy);
          ctx.stroke();

          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(sunX, cy, 28, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(pX, pY, 8, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(earthX, cy, 18, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = '600 10.5px Pretendard, system-ui, sans-serif';
          ctx.fillStyle = '#fef08a';
          ctx.fillText('태양', sunX - 10, cy + 44);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillText('금성/수성', pX - 24, pY - 14);
          ctx.fillStyle = '#7dd3fc';
          ctx.fillText('지구', earthX - 10, cy + 32);
        } else if (m === 'occultation') {
          const moonX = w * 0.46 + dCenter * 75;
          const starX = w * 0.46;
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.arc(starX, cy, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(100,116,139,0.88)';
          ctx.beginPath();
          ctx.arc(moonX, cy, 34, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '600 11px Pretendard, system-ui, sans-serif';
          ctx.fillStyle = '#bae6fd';
          ctx.fillText('배경 행성 / 1등성', starX - 42, cy - 48);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText('달 엄폐 이동 경로', moonX - 42, cy + 52);
        } else {
          // Meteor shower comet dust stream orbit crossing Earth
          ctx.strokeStyle = 'rgba(56,189,248,0.4)';
          ctx.beginPath();
          ctx.ellipse(w * 0.5, cy, w * 0.32, h * 0.28, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(251,191,36,0.28)';
          ctx.lineWidth = 18;
          ctx.beginPath();
          ctx.ellipse(w * 0.58, cy, w * 0.28, h * 0.2, -0.45, 0, Math.PI * 2);
          ctx.stroke();
          ctx.lineWidth = 1;

          const ang = p * Math.PI * 2;
          const ex = w * 0.5 + Math.cos(ang) * w * 0.32;
          const ey = cy + Math.sin(ang) * h * 0.28;
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(ex, ey, 9, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = '600 10.5px Pretendard, system-ui, sans-serif';
          ctx.fillStyle = '#fde68a';
          ctx.fillText('혜성 먼지 띠 (유성우)', w * 0.5, h * 0.2);
          ctx.fillStyle = '#7dd3fc';
          ctx.fillText('지구', ex + 12, ey + 4);
        }
      }

      // ========== 2. RIGHT: GROUND SKY / REVERSE MOON VIEW ==========
      const sk = setupCanvas(skyCanvasRef.current);
      if (sk) {
        const { ctx, w, h } = sk;
        const cx = w / 2;
        const cy = h / 2;
        const rSun = Math.min(w, h) * 0.22;

        if (m === 'solar') {
          const cov = Math.max(0, Math.min(1, (1 - Math.max(0, Math.hypot(absD * 1.15, Math.abs(offKm) / 420) - 0.04) / 0.88)));
          const isTot = cov >= 0.99 && Math.abs(offKm) < 75;
          const isBeads = cov >= 0.93 && cov < 0.99;

          // Sky darkens dramatically as totality hits!
          const skyDark = Math.pow(cov, 2.2);
          const bg = ctx.createRadialGradient(cx, cy, rSun * 0.6, cx, cy, Math.max(w, h) * 0.8);
          bg.addColorStop(0, isTot ? '#0b1229' : `rgba(${Math.round(30 - skyDark * 25)}, ${Math.round(88 - skyDark * 78)}, ${Math.round(168 - skyDark * 135)}, 1)`);
          bg.addColorStop(1, isTot ? '#01030a' : `rgba(${Math.round(18 - skyDark * 16)}, ${Math.round(52 - skyDark * 46)}, ${Math.round(115 - skyDark * 98)}, 1)`);
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          // Bright daytime stars & planets revealed during totality!
          if (cov > 0.82) {
            const stAlpha = Math.min(1, (cov - 0.82) / 0.18);
            for (const st of TOTALITY_STARS) {
              ctx.globalAlpha = stAlpha;
              ctx.fillStyle = st.color;
              ctx.beginPath();
              ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
              ctx.fill();
              if (st.name) {
                ctx.font = '500 10px Pretendard, system-ui, sans-serif';
                ctx.fillText(st.name, st.x * w + 6, st.y * h + 3);
              }
            }
            ctx.globalAlpha = 1;
          }

          // Solar Corona streamers during totality!
          if (cov > 0.88) {
            const corA = Math.min(1, (cov - 0.88) / 0.12);
            const cg = ctx.createRadialGradient(cx, cy, rSun * 0.9, cx, cy, rSun * 2.9);
            cg.addColorStop(0, `rgba(255,253,235,${corA * 0.9})`);
            cg.addColorStop(0.28, `rgba(226,232,240,${corA * 0.55})`);
            cg.addColorStop(0.6, `rgba(148,163,184,${corA * 0.15})`);
            cg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.arc(cx, cy, rSun * 2.9, 0, Math.PI * 2);
            ctx.fill();
          }

          // Sun disk
          ctx.fillStyle = '#fff9c4';
          ctx.beginPath();
          ctx.arc(cx, cy, rSun, 0, Math.PI * 2);
          ctx.fill();

          // Moon silhouette moving across Sun
          const mDx = dCenter * rSun * 2.05;
          const mDy = (offKm / 260) * rSun * 0.85;
          ctx.fillStyle = '#03060f';
          ctx.beginPath();
          ctx.arc(cx + mDx, cy + mDy, rSun * 1.02, 0, Math.PI * 2);
          ctx.fill();

          // Baily's Beads & Diamond Ring near 2nd/3rd contact!
          if (isBeads) {
            const side = dCenter < 0 ? 1 : -1;
            const ringX = cx + side * rSun * 0.98;
            const ringY = cy + mDy * 0.5;
            const dg = ctx.createRadialGradient(ringX, ringY, 2, ringX, ringY, 34);
            dg.addColorStop(0, '#ffffff');
            dg.addColorStop(0.35, 'rgba(254,240,138,0.88)');
            dg.addColorStop(1, 'rgba(254,240,138,0)');
            ctx.fillStyle = dg;
            ctx.beginPath();
            ctx.arc(ringX, ringY, 34, 0, Math.PI * 2);
            ctx.fill();

            for (const val of LUNAR_VALLEYS.slice(0, 10)) {
              const ba = (side > 0 ? 0 : Math.PI) + (val.ang - Math.PI) * 0.14;
              ctx.fillStyle = '#fffef0';
              ctx.beginPath();
              ctx.arc(cx + Math.cos(ba) * rSun, cy + Math.sin(ba) * rSun, 1.4 + val.depth * 1.8, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else if (m === 'lunar') {
          ctx.fillStyle = '#02050d';
          ctx.fillRect(0, 0, w, h);

          if (moonPovRef.current) {
            // Reverse POV from Moon surface looking at Earth with crimson atmospheric ring!
            const er = Math.min(w, h) * 0.28;
            const eg = ctx.createRadialGradient(cx, cy, er * 0.92, cx, cy, er * 1.48);
            eg.addColorStop(0, 'rgba(249,115,22,0.95)');
            eg.addColorStop(0.25, 'rgba(220,38,38,0.68)');
            eg.addColorStop(1, 'rgba(127,29,29,0)');
            ctx.fillStyle = eg;
            ctx.beginPath();
            ctx.arc(cx, cy, er * 1.48, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#030712';
            ctx.beginPath();
            ctx.arc(cx, cy, er, 0, Math.PI * 2);
            ctx.fill();

            ctx.font = '700 12px Pretendard, system-ui, sans-serif';
            ctx.fillStyle = '#fca5a5';
            ctx.textAlign = 'center';
            ctx.fillText('달 표면에서 본 지구 — 붉은 대기 굴절 고리', cx, h - 22);
            ctx.textAlign = 'left';
          } else {
            // Blood Moon visual transition
            const depth = Math.max(0, 1 - absD / 0.55);
            const rCol = Math.round(235 - depth * 35);
            const gCol = Math.round(235 - depth * 175);
            const bCol = Math.round(235 - depth * 195);
            const mg = ctx.createRadialGradient(cx - rSun * 0.2, cy - rSun * 0.2, 6, cx, cy, rSun * 1.15);
            mg.addColorStop(0, `rgb(${Math.min(255, rCol + 25)}, ${Math.min(255, gCol + 25)}, ${Math.min(255, bCol + 20)})`);
            mg.addColorStop(1, `rgb(${Math.max(40, rCol - 70)}, ${Math.max(12, gCol - 45)}, ${Math.max(10, bCol - 40)})`);
            ctx.fillStyle = mg;
            ctx.beginPath();
            ctx.arc(cx, cy, rSun * 1.05, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (m === 'transit') {
          ctx.fillStyle = '#071630';
          ctx.fillRect(0, 0, w, h);
          const sg = ctx.createRadialGradient(cx, cy, 10, cx, cy, rSun * 1.15);
          sg.addColorStop(0, '#fef08a');
          sg.addColorStop(1, '#ea580c');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(cx, cy, rSun * 1.1, 0, Math.PI * 2);
          ctx.fill();

          const px = cx + dCenter * rSun * 1.1;
          ctx.fillStyle = '#020617';
          ctx.beginPath();
          ctx.arc(px, cy - rSun * 0.2, 7.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (m === 'occultation') {
          ctx.fillStyle = '#02050e';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.arc(cx + dCenter * rSun * 2.1, cy, rSun * 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#02050d';
          ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 24; i++) {
            const prog = ((p * 2 + i * 0.13) % 1);
            const sx = cx + Math.cos(i * 1.7) * (w * 0.45) * prog;
            const sy = cy + Math.sin(i * 2.1) * (h * 0.45) * prog;
            ctx.strokeStyle = `rgba(186,230,253,${1 - prog})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx - Math.cos(i * 1.7) * 28, sy - Math.sin(i * 2.1) * 28);
            ctx.stroke();
          }
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="fixed inset-0 z-[130] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-6xl max-h-[94vh] rounded-2xl border border-amber-400/35 bg-[#040814] text-slate-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-3.5 py-2.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-amber-500/15 to-sky-500/10">
          <div className="flex items-center gap-2 min-w-0">
            <Sun className="w-5 h-5 text-amber-300 shrink-0" />
            <h2 className="text-xs sm:text-base font-extrabold text-white truncate">
              3D 일식·월식·엄폐 시뮬레이터
            </h2>
          </div>

          <div className="flex overflow-x-auto max-w-full rounded-full bg-white/10 p-0.5 text-[11px] font-bold">
            {MODE_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setMode(t.id);
                  setProgress(0.5);
                }}
                className={`px-2.5 py-1 rounded-full whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  mode === t.id ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <span className="hidden sm:inline">{t.label}</span>
                <span className="sm:hidden">{t.short}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
            aria-label="시뮬레이터 닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Synchronized Split Screen (PC: side-by-side / Mobile: stacked) */}
        <div className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-3.5 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3">
            {/* Left: 3D Space View */}
            <div className="relative rounded-xl overflow-hidden border border-white/15 bg-black h-[220px] sm:h-[300px]">
              <canvas
                ref={spaceCanvasRef}
                onPointerDown={(e) => {
                  dragRef.current = { active: true, lx: e.clientX };
                }}
                onPointerMove={(e) => {
                  if (!dragRef.current.active) return;
                  const dx = e.clientX - dragRef.current.lx;
                  dragRef.current.lx = e.clientX;
                  setGlobeYaw((y) => y + dx * 0.015);
                }}
                onPointerUp={() => { dragRef.current.active = false; }}
                className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
              />
              <div className="pointer-events-none absolute top-2 left-2 px-2.5 py-1 rounded-full bg-black/65 border border-white/15 text-[10.5px] font-bold text-sky-200 flex items-center gap-1">
                <Orbit className="w-3 h-3" />
                <span>우주 3D 시점 (본그림자·반그림자 원뿔)</span>
              </div>
            </div>

            {/* Right: Ground / Reverse Moon View */}
            <div className="relative rounded-xl overflow-hidden border border-white/15 bg-black h-[220px] sm:h-[300px]">
              <canvas ref={skyCanvasRef} className="w-full h-full block" />
              <div className="pointer-events-none absolute top-2 left-2 px-2.5 py-1 rounded-full bg-black/65 border border-white/15 text-[10.5px] font-bold text-amber-200 flex items-center gap-1">
                <Eye className="w-3 h-3" />
                <span>
                  {mode === 'lunar' && moonPov ? '달 표면 역(逆)시점' : `${locationName} 지상 시점`}
                </span>
              </div>

              {mode === 'lunar' && (
                <button
                  type="button"
                  onClick={() => setMoonPov((v) => !v)}
                  className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-rose-500/85 hover:bg-rose-400 text-white text-[10.5px] font-bold cursor-pointer shadow-lg flex items-center gap-1"
                >
                  <Moon className="w-3 h-3" />
                  <span>{moonPov ? '지구 시점으로 복귀' : '달 표면 역(逆)시점'}</span>
                </button>
              )}

              {isTotality && (
                <div className="pointer-events-none absolute bottom-2 right-2 px-2.5 py-1 rounded-full bg-emerald-500/25 border border-emerald-400 text-emerald-200 text-[10.5px] font-bold flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  <span>개기식 코로나 · 밝은 별 출현</span>
                </div>
              )}
              {isNearContact && (
                <div className="pointer-events-none absolute bottom-2 right-2 px-2.5 py-1 rounded-full bg-amber-500/25 border border-amber-300 text-amber-100 text-[10.5px] font-bold">
                  베일리의 구슬 / 다이아몬드 링!
                </div>
              )}
            </div>
          </div>

          {/* Real-time Contact Metrics + Safety Banner */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="rounded-xl bg-white/5 border border-white/10 p-2.5">
              <div className="text-[10px] text-slate-400">가림률 / 식 깊이</div>
              <div className="text-base font-mono font-extrabold text-amber-300">{coveragePct}%</div>
            </div>
            <div className="rounded-xl bg-white/5 border border-white/10 p-2.5">
              <div className="text-[10px] text-slate-400">시뮬레이션 시각</div>
              <div className="text-base font-mono font-extrabold text-white">{formatOffsetTime(12, progress)}</div>
            </div>
            <div className="rounded-xl bg-white/5 border border-white/10 p-2.5">
              <div className="text-[10px] text-slate-400">개기 지속 예상</div>
              <div className="text-base font-mono font-extrabold text-emerald-300">
                {mode === 'solar'
                  ? totalityDurationSec > 0
                    ? `${Math.floor(totalityDurationSec / 60)}분 ${totalityDurationSec % 60}초`
                    : '부분식 지역'
                  : '최대 82분'}
              </div>
            </div>
            <div
              className={`rounded-xl border p-2.5 flex items-center gap-2 ${
                mode !== 'solar'
                  ? 'bg-sky-500/10 border-sky-400/30 text-sky-200'
                  : isTotality
                  ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                  : 'bg-rose-500/15 border-rose-400/50 text-rose-200'
              }`}
            >
              {mode === 'solar' ? (
                isTotality ? (
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                )
              ) : (
                <Sparkles className="w-4 h-4 shrink-0" />
              )}
              <div className="text-[10.5px] leading-tight">
                <div className="font-bold">
                  {mode !== 'solar'
                    ? '맨눈/망원경 안전'
                    : isTotality
                    ? '개기 구간: 필터 잠깐 제거 가능'
                    : '필수: 태양 필터 착용!'}
                </div>
                <div className="opacity-85">
                  {isTotality ? '권장 1/125s · ISO 400' : '권장 1/1000s · ISO 100'}
                </div>
              </div>
            </div>
          </div>

          {/* Synchronized Timeline Scrubber + Contact Markers (C1~C4) */}
          <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPlaying((v) => !v)}
                className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center cursor-pointer shrink-0"
                title={playing ? '일시정지' : '재생'}
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  const idx = SPEED_OPTIONS_ECLIPSE.indexOf(speed);
                  setSpeed(SPEED_OPTIONS_ECLIPSE[(idx + 1) % SPEED_OPTIONS_ECLIPSE.length]);
                }}
                className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[10.5px] font-mono text-amber-200 cursor-pointer shrink-0"
                title={lang === 'en' ? 'Speed up to 100x' : '배속 변경 (최대 100배)'}
              >
                {speed}x
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.002}
                value={progress}
                onChange={(e) => {
                  setPlaying(false);
                  setProgress(Number(e.target.value));
                }}
                className="flex-1 accent-amber-400"
              />
            </div>

            <div className="grid grid-cols-5 text-center text-[10px] font-mono">
              {[
                { label: 'C1 시작', val: 0.12 },
                { label: 'C2 개기시작', val: 0.44 },
                { label: 'MAX 최대식', val: 0.5 },
                { label: 'C3 개기종료', val: 0.56 },
                { label: 'C4 종료', val: 0.88 },
              ].map((mk) => (
                <button
                  key={mk.label}
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setProgress(mk.val);
                  }}
                  className="py-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-amber-200 cursor-pointer transition-colors"
                >
                  <div className="font-bold">{mk.label}</div>
                  <div className="text-slate-400">{formatOffsetTime(12, mk.val).slice(0, 5)}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Site Offset / Travel Recommendation for Solar Eclipse */}
          {mode === 'solar' && (
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-rose-400" />
                  <span>개기식 중심선 대비 위치 비교</span>
                </span>
                <span className="text-[11px] font-semibold text-sky-300 flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5" />
                  {Math.abs(siteOffsetKm) < 25
                    ? '최적 관측지! 최대 개기식 지속 가능'
                    : Math.abs(siteOffsetKm) < 75
                    ? `중심선으로 ${Math.abs(siteOffsetKm)}km 이동 시 개기 시간 증가`
                    : `개기식 띠까지 약 ${Math.max(10, Math.abs(siteOffsetKm) - 65)}km 이동 추천`}
                </span>
              </div>
              <input
                type="range"
                min={-250}
                max={250}
                step={5}
                value={siteOffsetKm}
                onChange={(e) => setSiteOffsetKm(Number(e.target.value))}
                className="w-full accent-rose-400"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>남쪽 -250km</span>
                <span>중심선 0km ({siteOffsetKm > 0 ? `+${siteOffsetKm}` : siteOffsetKm}km)</span>
                <span>북쪽 +250km</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
