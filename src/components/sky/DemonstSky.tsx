import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  Search,
  MapPin,
  Clock,
  Menu,
  X,
  Compass,
  Grid,
  Globe,
  Mountain,
  CloudSun,
  Sparkles,
  Eye,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  Rewind,
  FastForward,
  RotateCcw,
  Navigation,
  Satellite,
  Tag,
  Star,
  Orbit,
  ChevronLeft,
  Crosshair,
  Sliders,
  Bot,
  Box,
  Wrench,
} from 'lucide-react';
import {
  SkySettings,
  ObserverLocation,
  SelectedSkyObject,
  SearchableSkyObject,
} from './skyTypes';
import {
  DEG2RAD,
  dateToJD,
  raDecToAltAz,
  altAzToVec,
  computeSolarSystem,
  computeSatellites,
  bvToRgb,
  formatRA,
  formatDec,
  formatAzCardinal,
  normDeg,
} from './astronomy';
import {
  PRESET_LOCATIONS,
  STARS_CATALOG,
  CONSTELLATIONS_CATALOG,
  DSO_CATALOG,
  generateBackgroundStars,
  MILKY_WAY_NODES,
} from './skyCatalog';
import {
  fetchSkyWeather,
  SkyWeatherData,
  EquipmentMode,
  buildTonightPlan,
} from './skyWeather';
import {
  CULTURAL_LORE_MAP,
  CAMERA_SENSORS,
  FILTER_PRESETS,
  GuidedTour,
} from './skyExtras';
import {
  SkyToolboxPanel,
  ToolboxTab,
  MosaicConfig,
  ObservationLogEntry,
  SkyAiMessage,
} from './SkyToolboxModal';
import { SolarSystem3DModal } from './SolarSystem3DModal';
import { EclipseSimulatorModal } from './EclipseSimulatorModal';
import { drawConstellationArt } from './constellationArt';
import { supabase } from '../../lib/supabase';

interface DemonstSkyProps {
  onBackHome: () => void;
}

interface HitTarget {
  x: number;
  y: number;
  radius: number;
  obj: SelectedSkyObject;
  priority: number;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

const DEFAULT_SETTINGS: SkySettings = {
  constellations: true,
  constellationArt: true,
  atmosphere: true,
  landscape: true,
  azimuthalGrid: false,
  equatorialGrid: false,
  ecliptic: true,
  meridian: false,
  dsos: true,
  nightMode: false,
  satellites: true,
  labels: true,
  bortle: 4,
  starScale: 1.0,
};

const TIME_SPEEDS = [-10000, -1000, -100, -10, -1, 0, 1, 10, 100, 1000, 10000];

const STAR_MAP = new Map(STARS_CATALOG.map((s) => [s.id, s]));
const BACKGROUND_STARS = generateBackgroundStars(8500);

function getHorizonHeightOffset(azDeg: number): number {
  const a = azDeg * DEG2RAD;
  return (
    1.8 +
    Math.sin(a * 2 + 0.4) * 1.4 +
    Math.sin(a * 5 + 1.2) * 0.8 +
    Math.sin(a * 11 + 2.1) * 0.45 +
    Math.sin(a * 23 + 0.7) * 0.2
  );
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatDateTimePill(date: Date): { dateStr: string; timeStr: string } {
  return {
    dateStr: `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`,
    timeStr: `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`,
  };
}

function toDatetimeLocalValue(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(
    date.getHours()
  )}:${pad2(date.getMinutes())}`;
}

export const DemonstSky: React.FC<DemonstSkyProps> = ({ onBackHome }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [settings, setSettings] = useState<SkySettings>(() => {
    try {
      const raw = localStorage.getItem('demonst_sky_settings');
      if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {}
    return DEFAULT_SETTINGS;
  });

  const [location, setLocation] = useState<ObserverLocation>(() => {
    try {
      const raw = localStorage.getItem('demonst_sky_location');
      if (raw) return JSON.parse(raw);
    } catch {}
    return PRESET_LOCATIONS[0]; // Seoul
  });

  // Simulation time state (starts at local evening or current time)
  const [simTime, setSimTime] = useState<Date>(() => new Date());
  const simTimeRef = useRef<number>(simTime.getTime());
  const [timeSpeed, setTimeSpeed] = useState<number>(1);
  const timeSpeedRef = useRef<number>(1);

  // Camera state stored in refs for silky-smooth 60fps animation
  const viewRef = useRef({
    az: 180, // Looking South by default
    alt: 26,
    fov: 76, // degrees
    velAz: 0,
    velAlt: 0,
    targetAz: null as number | null,
    targetAlt: null as number | null,
    targetFov: null as number | null,
  });

  const dragRef = useRef({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    startX: 0,
    startY: 0,
  });

  const hitTargetsRef = useRef<HitTarget[]>([]);
  const meteorsRef = useRef<Meteor[]>([]);
  const selectedRef = useRef<SelectedSkyObject | null>(null);
  const settingsRef = useRef<SkySettings>(settings);
  const locationRef = useRef<ObserverLocation>(location);
  const lockSelectedRef = useRef<boolean>(false);

  // UI state
  const [selected, setSelected] = useState<SelectedSkyObject | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [timePopoverOpen, setTimePopoverOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [customLat, setCustomLat] = useState(String(location.lat));
  const [customLon, setCustomLon] = useState(String(location.lon));
  const [customCity, setCustomCity] = useState(location.koName);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fovDisplay, setFovDisplay] = useState(76);
  const [viewHud, setViewHud] = useState({ az: 180, alt: 26 });

  // Advanced demonstSKY suite states
  const [toolboxOpen, setToolboxOpen] = useState(false);
  const [toolboxTab, setToolboxTab] = useState<ToolboxTab>('weather');
  const [show3DModal, setShow3DModal] = useState(false);
  const [showEclipseModal, setShowEclipseModal] = useState(false);
  const [weather, setWeather] = useState<SkyWeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [showCloudOverlay, setShowCloudOverlay] = useState(true);
  const [equipment, setEquipment] = useState<EquipmentMode>('naked');
  const [horizonPhotoUrl, setHorizonPhotoUrl] = useState<string | null>(null);
  const horizonImgRef = useRef<HTMLImageElement | null>(null);
  const [cultureMode, setCultureMode] = useState<'western' | 'eastern'>('western');
  const [uiMode, setUiMode] = useState<'beginner' | 'expert'>('beginner');
  const [lowPower, setLowPower] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [bigTouch, setBigTouch] = useState(false);
  const [radarGuide, setRadarGuide] = useState(false);
  const [arEnabled, setArEnabled] = useState(false);
  const [arCalOffsetAz, setArCalOffsetAz] = useState(0);
  const [lang, setLang] = useState<'ko' | 'en'>(() => {
    try {
      return localStorage.getItem('demonst_sky_lang') === 'en' ? 'en' : 'ko';
    } catch {
      return 'ko';
    }
  });
  const [selectedCountry, setSelectedCountry] = useState<string>(() => location.country || 'KR');
  const langRef = useRef<'ko' | 'en'>(lang);

  useEffect(() => {
    langRef.current = lang;
    try {
      localStorage.setItem('demonst_sky_lang', lang);
    } catch {}
  }, [lang]);

  const adjustSimTime = useCallback((unit: 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second', delta: number) => {
    const d = new Date(simTimeRef.current);
    if (unit === 'year') d.setFullYear(d.getFullYear() + delta);
    else if (unit === 'month') d.setMonth(d.getMonth() + delta);
    else if (unit === 'day') d.setDate(d.getDate() + delta);
    else if (unit === 'hour') d.setHours(d.getHours() + delta);
    else if (unit === 'minute') d.setMinutes(d.getMinutes() + delta);
    else if (unit === 'second') d.setSeconds(d.getSeconds() + delta);
    simTimeRef.current = d.getTime();
    setSimTime(d);
  }, []);

  const [mosaic, setMosaic] = useState<MosaicConfig>({
    enabled: false,
    sensorId: 'ff',
    focalLengthMm: 200,
    cols: 2,
    rows: 2,
    overlapPct: 15,
    filterId: 'broadband',
  });

  const [logs, setLogs] = useState<ObservationLogEntry[]>(() => {
    try {
      const saved = localStorage.getItem('demonst_sky_logs');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  // Guided audio tour state
  const [activeTourId, setActiveTourId] = useState<string | null>(null);
  const [tourStopIdx, setTourStopIdx] = useState(0);
  const tourTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Star party realtime state (Supabase Realtime Broadcast)
  const [partyRoom, setPartyRoom] = useState('DEMO-SKY');
  const [partyConnected, setPartyConnected] = useState(false);
  const [partyIsHost, setPartyIsHost] = useState(false);
  const [partyMembersCount, setPartyMembersCount] = useState(0);
  const partyChannelRef = useRef<any>(null);
  const laserTargetRef = useRef<{ ra: number; dec: number; until: number } | null>(null);

  // Gemini 2.5 Flash AI assistant state
  const [aiMessages, setAiMessages] = useState<SkyAiMessage[]>([
    {
      role: 'assistant',
      text: '안녕하세요! demonstSKY AI 하늘 도우미입니다. 지금 위치의 날씨·광해·보이는 천체를 바탕으로 질문에 답해드립니다. 무엇이 궁금하신가요?',
    },
  ]);
  const [aiLoading, setAiLoading] = useState(false);

  // Refs synced for the 60fps canvas loop
  const weatherRef = useRef<SkyWeatherData | null>(null);
  const showCloudOverlayRef = useRef<boolean>(true);
  const mosaicRef = useRef<MosaicConfig>(mosaic);
  const cultureModeRef = useRef<'western' | 'eastern'>('western');
  const lowPowerRef = useRef<boolean>(false);
  const arCalOffsetAzRef = useRef<number>(0);

  useEffect(() => { weatherRef.current = weather; }, [weather]);
  useEffect(() => { showCloudOverlayRef.current = showCloudOverlay; }, [showCloudOverlay]);
  useEffect(() => { mosaicRef.current = mosaic; }, [mosaic]);
  useEffect(() => { cultureModeRef.current = cultureMode; }, [cultureMode]);
  useEffect(() => { lowPowerRef.current = lowPower; }, [lowPower]);
  useEffect(() => { arCalOffsetAzRef.current = arCalOffsetAz; }, [arCalOffsetAz]);

  useEffect(() => {
    if (!horizonPhotoUrl) {
      horizonImgRef.current = null;
      return;
    }
    const img = new Image();
    img.onload = () => { horizonImgRef.current = img; };
    img.src = horizonPhotoUrl;
  }, [horizonPhotoUrl]);

  const loadWeather = useCallback(async (lat: number, lon: number) => {
    setWeatherLoading(true);
    try {
      const data = await fetchSkyWeather(lat, lon);
      setWeather(data);
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWeather(location.lat, location.lon);
  }, [location.lat, location.lon, loadWeather]);

  // Persist logs
  useEffect(() => {
    try {
      localStorage.setItem('demonst_sky_logs', JSON.stringify(logs));
    } catch {}
  }, [logs]);

  // AR Compass / Gyro sensor listener
  useEffect(() => {
    if (!arEnabled) return;
    const onOrient = (e: DeviceOrientationEvent) => {
      if (typeof e.alpha === 'number') {
        const heading = (360 - e.alpha + arCalOffsetAzRef.current) % 360;
        viewRef.current.az = normDeg(heading);
      }
      if (typeof e.beta === 'number') {
        viewRef.current.alt = Math.max(-20, Math.min(88, e.beta - 90 + 25));
      }
    };
    window.addEventListener('deviceorientation', onOrient);
    return () => window.removeEventListener('deviceorientation', onOrient);
  }, [arEnabled]);

  // Audio / Haptic radar guide toward selected target
  useEffect(() => {
    if (!radarGuide || !selected) return;
    const iv = setInterval(() => {
      const s = selectedRef.current;
      if (!s) return;
      const v = viewRef.current;
      let dAz = s.az - v.az;
      if (dAz > 180) dAz -= 360;
      if (dAz < -180) dAz += 360;
      const dist = Math.hypot(dAz, s.alt - v.alt);
      if (dist < 22) {
        try {
          if (typeof navigator.vibrate === 'function') {
            navigator.vibrate(dist < 6 ? 90 : 35);
          }
          const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioCtx) {
            const ac = new AudioCtx();
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            osc.frequency.value = dist < 6 ? 880 : 480 + (22 - dist) * 14;
            gain.gain.value = 0.04;
            osc.connect(gain);
            gain.connect(ac.destination);
            osc.start();
            osc.stop(ac.currentTime + 0.07);
            setTimeout(() => ac.close().catch(() => {}), 150);
          }
        } catch {}
      }
    }, 900);
    return () => clearInterval(iv);
  }, [radarGuide, selected]);

  useEffect(() => {
    settingsRef.current = settings;
    try {
      localStorage.setItem('demonst_sky_settings', JSON.stringify(settings));
    } catch {}
  }, [settings]);

  useEffect(() => {
    locationRef.current = location;
    setCustomLat(location.lat.toFixed(4));
    setCustomLon(location.lon.toFixed(4));
    setCustomCity(location.koName);
    try {
      localStorage.setItem('demonst_sky_location', JSON.stringify(location));
    } catch {}
  }, [location]);

  useEffect(() => {
    timeSpeedRef.current = timeSpeed;
  }, [timeSpeed]);

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    lockSelectedRef.current = isLocked;
  }, [isLocked]);

  // Update document title & meta for demonstSKY
  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'demonstSKY — 실시간 별자리 & 천체 시뮬레이터 | demonst';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Desktop keyboard shortcuts (+ / - zoom, Space play/pause, R reset, N night mode, Esc close)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '+' || e.key === '=') {
        viewRef.current.targetFov = Math.max(10, viewRef.current.fov * 0.78);
      } else if (e.key === '-' || e.key === '_') {
        viewRef.current.targetFov = Math.min(125, viewRef.current.fov * 1.28);
      } else if (e.key === ' ') {
        e.preventDefault();
        setTimeSpeed((sp) => (sp === 0 ? 1 : 0));
      } else if (e.key.toLowerCase() === 'r') {
        viewRef.current.targetAz = 180;
        viewRef.current.targetAlt = 26;
        viewRef.current.targetFov = 76;
        setIsLocked(false);
      } else if (e.key.toLowerCase() === 'n') {
        setSettings((p) => ({ ...p, nightMode: !p.nightMode }));
      } else if (e.key === 'Escape') {
        setSelected(null);
        setSearchOpen(false);
        setTimePopoverOpen(false);
        setDrawerOpen(false);
        setShow3DModal(false);
        setShowEclipseModal(false);
        setLocationModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const pinchDistRef = useRef<number | null>(null);

  const toggleSetting = useCallback((key: keyof SkySettings) => {
    setSettings((prev) => {
      const val = prev[key];
      if (typeof val === 'boolean') {
        return { ...prev, [key]: !val };
      }
      return prev;
    });
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const resetView = useCallback(() => {
    viewRef.current.targetAz = 180;
    viewRef.current.targetAlt = 26;
    viewRef.current.targetFov = 76;
    setIsLocked(false);
  }, []);

  const jumpToNow = useCallback(() => {
    const now = new Date();
    simTimeRef.current = now.getTime();
    setSimTime(now);
    setTimeSpeed(1);
  }, []);

  const applyTimePreset = useCallback((hour: number, minute = 0) => {
    const d = new Date(simTimeRef.current);
    d.setHours(hour, minute, 0, 0);
    simTimeRef.current = d.getTime();
    setSimTime(d);
    setTimeSpeed(1);
  }, []);

  // Build searchable catalog with live planet positions
  const searchableObjects = useMemo<SearchableSkyObject[]>(() => {
    const jd = dateToJD(simTime);
    const solar = computeSolarSystem(jd);
    const items: SearchableSkyObject[] = [];

    for (const p of solar) {
      items.push({
        id: p.id,
        type: p.type,
        name: p.name,
        koName: p.koName,
        subtitle: p.type === 'sun' ? '항성 (태양)' : p.type === 'moon' ? p.phaseName || '위성' : '태양계 행성',
        ra: p.ra,
        dec: p.dec,
        mag: p.mag,
        searchKey: `${p.name} ${p.koName}`.toLowerCase(),
      });
    }

    for (const c of CONSTELLATIONS_CATALOG) {
      items.push({
        id: `con-${c.id}`,
        type: 'constellation',
        name: c.name,
        koName: c.koName,
        subtitle: `별자리 (${c.abbr})`,
        ra: c.ra,
        dec: c.dec,
        searchKey: `${c.name} ${c.koName} ${c.abbr}`.toLowerCase(),
      });
    }

    for (const s of STARS_CATALOG) {
      items.push({
        id: s.id,
        type: 'star',
        name: s.name,
        koName: s.koName,
        subtitle: `${s.bayer || '항성'} · ${s.constellation || ''}`,
        ra: s.ra,
        dec: s.dec,
        mag: s.mag,
        searchKey: `${s.name} ${s.koName} ${s.bayer || ''} ${s.constellation || ''}`.toLowerCase(),
      });
    }

    for (const dso of DSO_CATALOG) {
      items.push({
        id: dso.id,
        type: 'dso',
        name: `${dso.catalog} ${dso.name}`,
        koName: `${dso.catalog} ${dso.koName}`,
        subtitle: `${dso.typeLabel} · ${dso.constellation || ''}`,
        ra: dso.ra,
        dec: dso.dec,
        mag: dso.mag,
        searchKey: `${dso.catalog} ${dso.name} ${dso.koName} ${dso.typeLabel}`.toLowerCase(),
      });
    }

    return items;
  }, [Math.floor(simTime.getTime() / 60000)]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return searchableObjects.slice(0, 12);
    return searchableObjects.filter((it) => it.searchKey.includes(q)).slice(0, 12);
  }, [searchQuery, searchableObjects]);

  // Tonight's Highlights (planets + top DSOs above horizon)
  const currentMoonPhase = useMemo(() => {
    const jd = dateToJD(simTime);
    const solar = computeSolarSystem(jd);
    return solar.find((p) => p.id === 'moon')?.phase ?? 0;
  }, [Math.floor(simTime.getTime() / 60000)]);

  const tonightPlan = useMemo(() => {
    const jd = dateToJD(simTime);
    const solar = computeSolarSystem(jd);
    return buildTonightPlan(
      solar,
      STARS_CATALOG,
      DSO_CATALOG,
      location.lat,
      location.lon,
      jd,
      settings.bortle,
      equipment,
      weather?.current.cloudTotal ?? 20,
      simTime.getHours()
    );
  }, [Math.floor(simTime.getTime() / 60000), location.lat, location.lon, settings.bortle, equipment, weather?.current.cloudTotal]);

  const highlights = useMemo(() => {
    const jd = dateToJD(simTime);
    const solar = computeSolarSystem(jd);
    const items: Array<{ id: string; type: SelectedSkyObject['type']; koName: string; name: string; alt: number; az: number; ra: number; dec: number; mag: number }> = [];

    for (const p of solar) {
      const { alt, az } = raDecToAltAz(p.ra, p.dec, location.lat, location.lon, jd);
      items.push({ id: p.id, type: p.type, koName: p.koName, name: p.name, alt, az, ra: p.ra, dec: p.dec, mag: p.mag });
    }
    for (const d of DSO_CATALOG.slice(0, 6)) {
      const { alt, az } = raDecToAltAz(d.ra, d.dec, location.lat, location.lon, jd);
      items.push({ id: d.id, type: 'dso', koName: `${d.catalog} ${d.koName}`, name: d.name, alt, az, ra: d.ra, dec: d.dec, mag: d.mag });
    }
    return items.sort((a, b) => b.alt - a.alt);
  }, [Math.floor(simTime.getTime() / 60000), location.lat, location.lon]);

  // Select and smoothly slew camera to an object
  const focusObject = useCallback((target: SearchableSkyObject | { id: string; type: SelectedSkyObject['type']; name: string; koName: string; ra: number; dec: number; mag?: number; subtitle?: string }) => {
    const nowDate = new Date(simTimeRef.current);
    const jd = dateToJD(nowDate);
    const { alt, az } = raDecToAltAz(target.ra, target.dec, locationRef.current.lat, locationRef.current.lon, jd);

    let fullObj: SelectedSkyObject = {
      id: target.id,
      type: target.type,
      name: target.name,
      koName: target.koName,
      subtitle: target.subtitle || target.type,
      ra: target.ra,
      dec: target.dec,
      az,
      alt,
      mag: target.mag,
    };

    if (target.type === 'star') {
      const st = STAR_MAP.get(target.id);
      if (st) {
        fullObj = {
          ...fullObj,
          subtitle: `${st.bayer || '항성'} · ${st.constellation || ''}`,
          spectral: st.spectral,
          constellation: st.constellation,
          distance: st.distanceLy ? `${st.distanceLy.toLocaleString()} 광년` : undefined,
          description: st.description || `${st.constellation || ''}에 위치한 밝은 항성입니다.`,
        };
      }
    } else if (target.type === 'dso') {
      const d = DSO_CATALOG.find((x) => x.id === target.id);
      if (d) {
        fullObj = {
          ...fullObj,
          subtitle: `${d.typeLabel} · ${d.constellation || ''}`,
          constellation: d.constellation,
          distance: d.distanceLy,
          description: d.description,
          color: d.color,
        };
      }
    } else if (target.type === 'constellation') {
      const c = CONSTELLATIONS_CATALOG.find((x) => `con-${x.id}` === target.id || x.id === target.id);
      if (c) {
        fullObj = {
          ...fullObj,
          subtitle: `별자리 (${c.abbr})`,
          description: c.description,
        };
      }
    } else if (target.type === 'sun' || target.type === 'moon' || target.type === 'planet') {
      const solar = computeSolarSystem(jd);
      const p = solar.find((x) => x.id === target.id);
      if (p) {
        fullObj = {
          ...fullObj,
          subtitle: p.type === 'sun' ? '중심 항성' : p.type === 'moon' ? p.phaseName || '자연 위성' : '태양계 행성',
          distance:
            p.type === 'moon'
              ? `${Math.round(p.distanceAu * 149597870.7).toLocaleString()} km`
              : `${p.distanceAu.toFixed(3)} AU`,
          phase: p.phase,
          phaseName: p.phaseName,
          description: p.description,
          color: p.color,
        };
      }
    }

    setSelected(fullObj);
    setSearchOpen(false);
    setSearchQuery('');

    viewRef.current.targetAz = az;
    viewRef.current.targetAlt = Math.max(-10, Math.min(88, alt));
    if (target.type === 'planet' || target.type === 'moon' || target.type === 'sun') {
      viewRef.current.targetFov = Math.min(viewRef.current.fov, 42);
    } else if (target.type === 'dso') {
      viewRef.current.targetFov = Math.min(viewRef.current.fov, 35);
    } else if (target.type === 'constellation') {
      viewRef.current.targetFov = 68;
    }
  }, []);

  // Stop / start Korean Web Speech audio tour
  const stopTour = useCallback(() => {
    if (tourTimerRef.current) {
      clearTimeout(tourTimerRef.current);
      tourTimerRef.current = null;
    }
    setActiveTourId(null);
    setTourStopIdx(0);
    try { window.speechSynthesis?.cancel(); } catch {}
  }, []);

  const startTour = useCallback((tour: GuidedTour) => {
    stopTour();
    setActiveTourId(tour.id);
    setTourStopIdx(0);

    const playStop = (idx: number) => {
      if (idx >= tour.stops.length) {
        setActiveTourId(null);
        return;
      }
      setTourStopIdx(idx);
      const stop = tour.stops[idx];
      const match =
        searchableObjects.find((x) => x.id === stop.targetId) ||
        searchableObjects.find((x) => x.koName.includes(stop.label));
      if (match) {
        focusObject(match);
      }
      try {
        window.speechSynthesis?.cancel();
        const isEn = langRef.current === 'en';
        const utter = new SpeechSynthesisUtterance(isEn ? stop.enNarration : stop.narration);
        utter.lang = isEn ? 'en-US' : 'ko-KR';
        utter.rate = isEn ? 1.0 : 0.98;
        utter.onend = () => {
          tourTimerRef.current = setTimeout(() => playStop(idx + 1), 1200);
        };
        window.speechSynthesis?.speak(utter);
      } catch {
        tourTimerRef.current = setTimeout(() => playStop(idx + 1), 6500);
      }
    };

    playStop(0);
  }, [focusObject, searchableObjects, stopTour]);

  const jumpToEvent = useCallback((dateIso: string, targetId?: string) => {
    const parsed = new Date(dateIso);
    if (!isNaN(parsed.getTime())) {
      simTimeRef.current = parsed.getTime();
      setSimTime(parsed);
      setTimeSpeed(0);
    }
    if (targetId) {
      const match =
        searchableObjects.find((x) => x.id === targetId || x.id === `con-${targetId}`);
      if (match) {
        setTimeout(() => focusObject(match), 80);
      }
    }
  }, [focusObject, searchableObjects]);

  // Star party Supabase Realtime Broadcast handlers
  const leaveParty = useCallback(() => {
    if (partyChannelRef.current && supabase) {
      try { supabase.removeChannel(partyChannelRef.current); } catch {}
      partyChannelRef.current = null;
    }
    setPartyConnected(false);
    setPartyIsHost(false);
    setPartyMembersCount(0);
  }, []);

  const joinParty = useCallback((room: string, asHost: boolean) => {
    leaveParty();
    const cleanRoom = room.trim().toUpperCase() || 'DEMO-SKY';
    setPartyRoom(cleanRoom);
    setPartyIsHost(asHost);
    if (!supabase) {
      setPartyConnected(true);
      setPartyMembersCount(1);
      return;
    }
    const ch = supabase.channel(`sky_party:${cleanRoom}`, {
      config: { broadcast: { self: false } },
    });
    ch.on('broadcast', { event: 'laser' }, (payload: any) => {
      const data = payload?.payload;
      if (!data) return;
      const jd = dateToJD(new Date(simTimeRef.current));
      const { alt, az } = raDecToAltAz(data.ra, data.dec, locationRef.current.lat, locationRef.current.lon, jd);
      viewRef.current.targetAz = az;
      viewRef.current.targetAlt = Math.max(-10, Math.min(88, alt));
      laserTargetRef.current = { ra: data.ra, dec: data.dec, until: Date.now() + 8000 };
    });
    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        setPartyConnected(true);
        setPartyMembersCount(1);
      }
    });
    partyChannelRef.current = ch;
  }, [leaveParty]);

  const broadcastLaser = useCallback(() => {
    const ch = partyChannelRef.current;
    if (!ch) return;
    const sel = selectedRef.current;
    const targetRa = sel ? sel.ra : (viewRef.current.az / 15) % 24;
    const targetDec = sel ? sel.dec : Math.max(-60, Math.min(85, viewRef.current.alt));
    laserTargetRef.current = { ra: targetRa, dec: targetDec, until: Date.now() + 8000 };
    ch.send({
      type: 'broadcast',
      event: 'laser',
      payload: { ra: targetRa, dec: targetDec },
    }).catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      if (tourTimerRef.current) clearTimeout(tourTimerRef.current);
      try { window.speechSynthesis?.cancel(); } catch {}
      if (partyChannelRef.current && supabase) {
        try { supabase.removeChannel(partyChannelRef.current); } catch {}
      }
    };
  }, []);

  // Ask Gemini 2.5 Flash AI Assistant
  const askSkyAi = useCallback(async (question: string) => {
    const q = question.trim();
    if (!q) return;
    setAiMessages((prev) => [...prev, { role: 'user', text: q }]);
    setAiLoading(true);
    try {
      const visibleNames = tonightPlan.slice(0, 6).map((t) => `${t.koName}(고도 ${Math.round(t.alt)}°)`);
      const res = await fetch('/api/sky-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          context: {
            locationName: location.koName,
            lat: location.lat,
            lon: location.lon,
            timeStr: simTime.toLocaleString('ko-KR'),
            bortle: settings.bortle,
            weatherSummary: weather
              ? `구름 ${weather.current.cloudTotal}%(하${weather.current.cloudLow}/중${weather.current.cloudMid}/상${weather.current.cloudHigh}), 습도 ${weather.current.humidity}%, 바람 ${weather.current.windKmh}km/h`
              : '정보 없음',
            visibleObjects: visibleNames,
            selectedName: selected ? `${selected.koName} (${selected.name})` : undefined,
          },
        }),
      });
      const json = await res.json();
      setAiMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: json?.answer || '답변을 생성하지 못했습니다. 다시 질문해주세요.',
          fallback: Boolean(json?.fallback),
        },
      ]);
    } catch {
      setAiMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: '네트워크 연결이 불안정합니다. 상단 검색창이나 [날씨·플래너] 탭으로 오늘 밤 천체를 바로 찾아보세요!',
          fallback: true,
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  }, [location, simTime, settings.bortle, weather, tonightPlan, selected]);

  // Main real-time planetarium render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastFrameTime = performance.now();
    let lastUiSync = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const drawFrame = (now: number) => {
      // Low-power battery saver: cap frame rate to ~20fps
      if (lowPowerRef.current && now - lastFrameTime < 48) {
        animId = requestAnimationFrame(drawFrame);
        return;
      }
      const dt = Math.min((now - lastFrameTime) / 1000, 0.1);
      lastFrameTime = now;

      // Advance simulation time
      const spd = timeSpeedRef.current;
      if (spd !== 0) {
        simTimeRef.current += dt * 1000 * spd;
      }

      const simDate = new Date(simTimeRef.current);
      const jd = dateToJD(simDate);
      const s = settingsRef.current;
      const loc = locationRef.current;
      const v = viewRef.current;

      // Lock camera on selected object if enabled
      const sel = selectedRef.current;
      if (lockSelectedRef.current && sel && !dragRef.current.active) {
        const eq = raDecToAltAz(sel.ra, sel.dec, loc.lat, loc.lon, jd);
        v.az = eq.az;
        v.alt = Math.max(-20, Math.min(89, eq.alt));
      }

      // Smooth slew-to animation
      if (v.targetAz !== null && v.targetAlt !== null) {
        let dAz = v.targetAz - v.az;
        if (dAz > 180) dAz -= 360;
        if (dAz < -180) dAz += 360;
        const dAlt = v.targetAlt - v.alt;
        const lerp = 1 - Math.exp(-dt * 5.5);
        v.az = normDeg(v.az + dAz * lerp);
        v.alt += dAlt * lerp;
        if (Math.abs(dAz) < 0.08 && Math.abs(dAlt) < 0.08) {
          v.az = v.targetAz;
          v.alt = v.targetAlt;
          v.targetAz = null;
          v.targetAlt = null;
        }
      } else if (!dragRef.current.active) {
        // Inertia damping
        v.az = normDeg(v.az + v.velAz * dt);
        v.alt = Math.max(-25, Math.min(89.5, v.alt + v.velAlt * dt));
        const damp = Math.exp(-dt * 6.5);
        v.velAz *= damp;
        v.velAlt *= damp;
        if (Math.abs(v.velAz) < 0.05) v.velAz = 0;
        if (Math.abs(v.velAlt) < 0.05) v.velAlt = 0;
      }

      if (v.targetFov !== null) {
        const dFov = v.targetFov - v.fov;
        v.fov += dFov * (1 - Math.exp(-dt * 6));
        if (Math.abs(dFov) < 0.15) {
          v.fov = v.targetFov;
          v.targetFov = null;
        }
      }

      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2;
      const cy = h / 2;
      const minDim = Math.min(w, h);
      const scale = (minDim * 0.52) / Math.max(0.08, Math.tan((v.fov * DEG2RAD) / 4) * 2);

      // Build camera orthonormal basis (East, North, Up)
      const fwd = altAzToVec(v.alt, v.az);
      // right = normalize(cross(fwd, [0, 0, 1])) = normalize([fwd[1], -fwd[0], 0])
      let rx0 = fwd[1];
      let ry0 = -fwd[0];
      const rLen = Math.hypot(rx0, ry0) || 1;
      const right: [number, number, number] = [rx0 / rLen, ry0 / rLen, 0];
      // up = cross(right, fwd)
      const up: [number, number, number] = [
        right[1] * fwd[2] - right[2] * fwd[1],
        right[2] * fwd[0] - right[0] * fwd[2],
        right[0] * fwd[1] - right[1] * fwd[0],
      ];

      const projectAltAz = (altDeg: number, azDeg: number): { x: number; y: number; rz: number } | null => {
        const vec = altAzToVec(altDeg, azDeg);
        const rz = vec[0] * fwd[0] + vec[1] * fwd[1] + vec[2] * fwd[2];
        if (rz < -0.92) return null;
        const k = 2 / (1 + rz);
        const px = vec[0] * right[0] + vec[1] * right[1] + vec[2] * right[2];
        const py = vec[0] * up[0] + vec[1] * up[1] + vec[2] * up[2];
        const x = cx + px * k * scale;
        const y = cy - py * k * scale;
        return { x, y, rz };
      };

      const projectRaDec = (raHours: number, decDeg: number): { x: number; y: number; alt: number; az: number; rz: number } | null => {
        const { alt, az } = raDecToAltAz(raHours, decDeg, loc.lat, loc.lon, jd);
        const p = projectAltAz(alt, az);
        if (!p) return null;
        return { ...p, alt, az };
      };

      // Solar system positions (needed for sky daylight/twilight atmosphere color!)
      const solar = computeSolarSystem(jd);
      const sunObj = solar[0];
      const sunHoriz = raDecToAltAz(sunObj.ra, sunObj.dec, loc.lat, loc.lon, jd);
      const sunAlt = sunHoriz.alt;

      // Sky brightness factor (0 = full night, 1 = full daylight)
      const daylight = s.atmosphere
        ? Math.max(0, Math.min(1, (sunAlt + 12) / 24))
        : 0;
      const twilight = s.atmosphere
        ? Math.max(0, 1 - Math.abs(sunAlt + 3) / 11)
        : 0;

      // 1. Background Sky Gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      if (s.atmosphere && sunAlt > -18) {
        if (sunAlt > 8) {
          // Daylight clear blue sky
          skyGrad.addColorStop(0, '#134e9c');
          skyGrad.addColorStop(0.55, '#3b82d6');
          skyGrad.addColorStop(1, '#93c5fd');
        } else {
          // Smooth twilight blend
          const t = Math.max(0, Math.min(1, (sunAlt + 18) / 26));
          const rTop = Math.round(2 + t * 18);
          const gTop = Math.round(6 + t * 44);
          const bTop = Math.round(22 + t * 100);
          const rBot = Math.round(11 + twilight * 165 + t * 50);
          const gBot = Math.round(22 + twilight * 78 + t * 70);
          const bBot = Math.round(52 + twilight * 30 + t * 110);
          skyGrad.addColorStop(0, `rgb(${rTop},${gTop},${bTop})`);
          skyGrad.addColorStop(0.62, `rgb(${Math.round((rTop + rBot) * 0.45)},${Math.round((gTop + gBot) * 0.48)},${Math.round((bTop + bBot) * 0.6)})`);
          skyGrad.addColorStop(1, `rgb(${Math.min(255, rBot)},${Math.min(255, gBot)},${Math.min(255, bBot)})`);
        }
      } else {
        // Deep crisp night sky (Stellarium aesthetic)
        skyGrad.addColorStop(0, '#01030b');
        skyGrad.addColorStop(0.5, '#04091a');
        skyGrad.addColorStop(1, '#0d1934');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle atmospheric horizon sunset/sunrise glow near Sun azimuth
      if (s.atmosphere && sunAlt > -18 && sunAlt < 16) {
        const sunProj = projectAltAz(Math.max(-4, sunAlt), sunHoriz.az);
        if (sunProj) {
          const glowR = minDim * 0.72;
          const sunGlow = ctx.createRadialGradient(sunProj.x, sunProj.y, 10, sunProj.x, sunProj.y, glowR);
          const alpha = 0.45 * Math.max(0, 1 - Math.abs(sunAlt + 2) / 18);
          sunGlow.addColorStop(0, `rgba(255, 196, 110, ${alpha})`);
          sunGlow.addColorStop(0.4, `rgba(249, 115, 22, ${alpha * 0.4})`);
          sunGlow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = sunGlow;
          ctx.fillRect(0, 0, w, h);
        }
      }

      // Visibility factor for stars & Milky Way (dimmed by daylight & Bortle light pollution)
      const bortlePenalty = (s.bortle - 1) / 8; // 0..1
      const starVis = Math.max(0, 1 - daylight * 1.15);
      const magLimit = 6.6 - bortlePenalty * 2.1 + Math.max(0, (75 - v.fov) / 45) * 0.7;

      // 2. Milky Way Galactic Band
      if (starVis > 0.12 && bortlePenalty < 0.88) {
        const mwAlphaScale = starVis * (1 - bortlePenalty * 0.78);
        for (const node of MILKY_WAY_NODES) {
          const p = projectRaDec(node.ra, node.dec);
          if (!p || p.alt < -8) continue;
          if (p.x < -300 || p.x > w + 300 || p.y < -300 || p.y > h + 300) continue;
          const r = node.radiusDeg * (minDim / Math.max(35, v.fov)) * 0.85;
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          const a = node.intensity * mwAlphaScale * 1.45;
          grad.addColorStop(0, `rgba(176, 198, 255, ${a})`);
          grad.addColorStop(0.45, `rgba(116, 146, 214, ${a * 0.5})`);
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Coordinate Grids (Azimuthal / Equatorial)
      ctx.save();
      ctx.lineWidth = 1;
      if (s.azimuthalGrid) {
        ctx.strokeStyle = 'rgba(110, 231, 183, 0.22)';
        // Altitude rings
        for (let altLine = 0; altLine <= 75; altLine += 15) {
          ctx.beginPath();
          let started = false;
          for (let azLine = 0; azLine <= 360; azLine += 4) {
            const p = projectAltAz(altLine, azLine);
            if (!p) { started = false; continue; }
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          }
          ctx.stroke();
        }
        // Azimuth spokes
        for (let azLine = 0; azLine < 360; azLine += 30) {
          ctx.beginPath();
          let started = false;
          for (let altLine = 0; altLine <= 88; altLine += 3) {
            const p = projectAltAz(altLine, azLine);
            if (!p) { started = false; continue; }
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          }
          ctx.stroke();
        }
      }

      if (s.equatorialGrid) {
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
        // Declination circles
        for (let decLine = -75; decLine <= 75; decLine += 15) {
          ctx.beginPath();
          let started = false;
          for (let raLine = 0; raLine <= 24; raLine += 0.25) {
            const p = projectRaDec(raLine, decLine);
            if (!p) { started = false; continue; }
            if (p.x < -100 || p.x > w + 100 || p.y < -100 || p.y > h + 100) { started = false; continue; }
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          }
          ctx.stroke();
        }
        // Hour circles
        for (let raLine = 0; raLine < 24; raLine += 2) {
          ctx.beginPath();
          let started = false;
          for (let decLine = -84; decLine <= 84; decLine += 3) {
            const p = projectRaDec(raLine, decLine);
            if (!p) { started = false; continue; }
            if (p.x < -100 || p.x > w + 100 || p.y < -100 || p.y > h + 100) { started = false; continue; }
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          }
          ctx.stroke();
        }
      }
      // 3b. Ecliptic Line (황도선) & Meridian (자오선)
      if (s.ecliptic) {
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
        ctx.lineWidth = 1.3;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        let started = false;
        const eps = 23.4393 * DEG2RAD;
        for (let lon = 0; lon <= 360; lon += 3) {
          const lRad = lon * DEG2RAD;
          const raRad = Math.atan2(Math.sin(lRad) * Math.cos(eps), Math.cos(lRad));
          const decRad = Math.asin(Math.sin(lRad) * Math.sin(eps));
          const raH = ((raRad * 180) / Math.PI + 360) % 360 / 15;
          const decD = (decRad * 180) / Math.PI;
          const p = projectRaDec(raH, decD);
          if (!p || p.alt < -4 || p.x < -100 || p.x > w + 100 || p.y < -100 || p.y > h + 100) {
            started = false;
            continue;
          }
          if (!started) { ctx.moveTo(p.x, p.y); started = true; }
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      if (s.meridian) {
        ctx.save();
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.36)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        for (const azM of [0, 180]) {
          ctx.beginPath();
          let started = false;
          for (let altM = -2; altM <= 90; altM += 2) {
            const p = projectAltAz(altM, azM);
            if (!p) { started = false; continue; }
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.restore();
      }
      ctx.restore();

      const hits: HitTarget[] = [];

      // 4. Deep Sky Objects (Messier / NGC) — rich procedural morphologies
      if (s.dsos && starVis > 0.08) {
        ctx.save();
        for (const dso of DSO_CATALOG) {
          const p = projectRaDec(dso.ra, dso.dec);
          if (!p || p.alt < -4 || p.x < -60 || p.x > w + 60 || p.y < -60 || p.y > h + 60) continue;

          const baseR = Math.max(7, Math.min(34, (dso.sizeArcmin / 60) * (minDim / Math.max(18, v.fov)) * 0.78));
          const alpha = starVis * (dso.mag < 6 ? 0.88 : 0.68);

          // Multi-layered morphological glow
          if (dso.type === 'galaxy') {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(0.55);
            const g = ctx.createRadialGradient(0, 0, 1, 0, 0, baseR * 2.1);
            g.addColorStop(0, '#fff7eddd');
            g.addColorStop(0.28, dso.color + '88');
            g.addColorStop(0.65, '#93c5fd33');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.globalAlpha = alpha * 0.9;
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.ellipse(0, 0, baseR * 2.0, baseR * 0.72, 0, 0, Math.PI * 2);
            ctx.fill();
            // Subtle spiral arms hint when zoomed in
            if (v.fov < 65) {
              ctx.strokeStyle = 'rgba(191,219,254,0.38)';
              ctx.lineWidth = 1.2;
              for (const dir of [0, Math.PI]) {
                ctx.beginPath();
                for (let t = 0.2; t < 3.2; t += 0.25) {
                  const rx = Math.cos(t + dir) * t * baseR * 0.52;
                  const ry = Math.sin(t + dir) * t * baseR * 0.2;
                  if (t === 0.2) ctx.moveTo(rx, ry);
                  else ctx.lineTo(rx, ry);
                }
                ctx.stroke();
              }
            }
            ctx.restore();
          } else if (dso.type === 'planetary') {
            const g = ctx.createRadialGradient(p.x, p.y, baseR * 0.35, p.x, p.y, baseR * 1.4);
            g.addColorStop(0, 'rgba(255,255,255,0.2)');
            g.addColorStop(0.55, dso.color + 'cc');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.globalAlpha = alpha;
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(p.x, p.y, baseR * 1.4, 0, Math.PI * 2);
            ctx.fill();
          } else if (dso.type === 'cluster') {
            const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, baseR * 1.5);
            g.addColorStop(0, dso.color + '88');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.globalAlpha = alpha * 0.72;
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(p.x, p.y, baseR * 1.5, 0, Math.PI * 2);
            ctx.fill();
            // Resolved cluster stars
            ctx.fillStyle = dso.color;
            for (let si = 0; si < 9; si++) {
              const ang = si * 2.39996;
              const sr = Math.sqrt(si + 0.5) * baseR * 0.36;
              ctx.beginPath();
              ctx.arc(p.x + Math.cos(ang) * sr, p.y + Math.sin(ang) * sr, 1.15, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, baseR * 2.0);
            g.addColorStop(0, '#ffffffcc');
            g.addColorStop(0.32, dso.color + '99');
            g.addColorStop(0.68, dso.color + '2e');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.globalAlpha = alpha * 0.9;
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(p.x, p.y, baseR * 1.85, 0, Math.PI * 2);
            ctx.fill();
          }

          // Subtle catalog marker
          ctx.globalAlpha = Math.min(1, alpha * 0.9);
          ctx.strokeStyle = dso.type === 'galaxy' ? '#fde68a' : dso.type === 'cluster' ? '#93c5fd' : '#f472b6';
          ctx.lineWidth = 1;
          ctx.beginPath();
          if (dso.type === 'galaxy') {
            ctx.ellipse(p.x, p.y, 7, 3.8, 0.55, 0, Math.PI * 2);
          } else if (dso.type === 'cluster') {
            ctx.setLineDash([2, 2]);
            ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
            ctx.setLineDash([]);
          } else {
            ctx.rect(p.x - 4.5, p.y - 4.5, 9, 9);
          }
          ctx.stroke();

          if (s.labels && (v.fov < 95 || dso.mag < 5)) {
            ctx.font = '500 10.5px Pretendard, system-ui, sans-serif';
            ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
            ctx.fillText(`${dso.catalog} ${dso.koName}`, p.x + 10, p.y + 3);
          }

          hits.push({
            x: p.x,
            y: p.y,
            radius: Math.max(14, baseR),
            priority: 3,
            obj: {
              id: dso.id,
              type: 'dso',
              name: `${dso.catalog} ${dso.name}`,
              koName: `${dso.catalog} ${dso.koName}`,
              subtitle: `${dso.typeLabel} · ${dso.constellation || ''}`,
              ra: dso.ra,
              dec: dso.dec,
              az: p.az,
              alt: p.alt,
              mag: dso.mag,
              distance: dso.distanceLy,
              constellation: dso.constellation,
              description: dso.description,
              color: dso.color,
            },
          });
        }
        ctx.restore();
      }

      // 5. Constellation Lines, Soft Art Glow & Labels
      if (starVis > 0.08 && (s.constellations || s.constellationArt || s.labels)) {
        const starProjCache = new Map<string, { x: number; y: number; alt: number; az: number; rz: number } | null>();
        const getStarProj = (id: string) => {
          if (starProjCache.has(id)) return starProjCache.get(id)!;
          const st = STAR_MAP.get(id);
          if (!st) { starProjCache.set(id, null); return null; }
          const p = projectRaDec(st.ra, st.dec);
          starProjCache.set(id, p);
          return p;
        };

        for (const con of CONSTELLATIONS_CATALOG) {
          // Stellarium-style luminous mythological constellation artwork overlay
          if (s.constellationArt) {
            const pts: Array<{ x: number; y: number }> = [];
            const seen = new Set<string>();
            for (const [aId, bId] of con.lines) {
              for (const id of [aId, bId]) {
                if (seen.has(id)) continue;
                seen.add(id);
                const p = getStarProj(id);
                if (p && p.alt > -6) pts.push({ x: p.x, y: p.y });
              }
            }
            if (pts.length >= 2) {
              drawConstellationArt(ctx, con.id, pts, starVis * 0.92, con.artColor || 'rgba(147, 197, 253, 0.14)');
            }
          }

          // Glowing constellation stick lines
          if (s.constellations) {
            ctx.save();
            ctx.strokeStyle = `rgba(147, 197, 253, ${0.42 * starVis})`;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            for (const [aId, bId] of con.lines) {
              const pa = getStarProj(aId);
              const pb = getStarProj(bId);
              if (!pa || !pb) continue;
              if (pa.alt < -8 && pb.alt < -8) continue;
              if (Math.hypot(pa.x - pb.x, pa.y - pb.y) > w * 1.2) continue;
              ctx.moveTo(pa.x, pa.y);
              ctx.lineTo(pb.x, pb.y);
            }
            ctx.stroke();
            ctx.restore();
          }

          // Constellation label (Western IAU vs East Asian/Korean Traditional!)
          if (s.labels && (s.constellations || s.constellationArt)) {
            const anchor = projectRaDec(con.ra, con.dec);
            if (anchor && anchor.alt > 2 && anchor.x > 0 && anchor.x < w && anchor.y > 0 && anchor.y < h) {
              const eastLore = cultureModeRef.current === 'eastern' ? CULTURAL_LORE_MAP[con.id] : undefined;
              const primaryLabel = eastLore ? eastLore.koreanName : con.koName;
              const secondaryLabel = eastLore ? `${eastLore.system} · ${con.koName}` : con.name.toUpperCase();
              ctx.save();
              ctx.font = '600 11.5px Pretendard, system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillStyle = eastLore ? `rgba(253, 224, 71, ${0.84 * starVis})` : `rgba(186, 230, 253, ${0.68 * starVis})`;
              ctx.fillText(primaryLabel, anchor.x, anchor.y);
              ctx.font = '400 9.5px Pretendard, system-ui, sans-serif';
              ctx.fillStyle = `rgba(148, 163, 184, ${0.52 * starVis})`;
              ctx.fillText(secondaryLabel, anchor.x, anchor.y + 12);
              ctx.restore();

              hits.push({
                x: anchor.x,
                y: anchor.y,
                radius: 26,
                priority: 1,
                obj: {
                  id: `con-${con.id}`,
                  type: 'constellation',
                  name: con.name,
                  koName: primaryLabel,
                  subtitle: eastLore ? `${eastLore.system} · 별자리` : `별자리 (${con.abbr})`,
                  ra: con.ra,
                  dec: con.dec,
                  az: anchor.az,
                  alt: anchor.alt,
                  description: eastLore ? `${eastLore.meaning} (${con.description || ''})` : con.description,
                },
              });
            }
          }
        }
      }

      // 6. Procedural Background Starfield (twinkling + Bortle aware)
      if (starVis > 0.05) {
        const twinkleT = now * 0.0022;
        for (let i = 0; i < BACKGROUND_STARS.length; i++) {
          const st = BACKGROUND_STARS[i];
          if (st.mag > magLimit) continue;
          const p = projectRaDec(st.ra, st.dec);
          if (!p || p.alt < -2 || p.x < -4 || p.x > w + 4 || p.y < -4 || p.y > h + 4) continue;

          const twinkle = 0.85 + 0.15 * Math.sin(twinkleT + st.phase);
          const alpha = Math.max(0.08, Math.min(1, ((magLimit - st.mag) / 3.4) * starVis * twinkle));
          const rad = Math.max(0.55, (2.2 - (st.mag - 3.0) * 0.45) * s.starScale);
          const [r, g, b] = bvToRgb(st.bv);
          ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
          if (rad < 1.15) {
            ctx.fillRect(p.x - rad * 0.5, p.y - rad * 0.5, rad * 1.4, rad * 1.4);
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 7. Real Bright Named Stars Catalog
      if (starVis > 0.04) {
        const twinkleT = now * 0.003;
        for (const st of STARS_CATALOG) {
          const p = projectRaDec(st.ra, st.dec);
          if (!p || p.alt < -2 || p.x < -30 || p.x > w + 30 || p.y < -30 || p.y > h + 30) continue;

          const [r, g, b] = bvToRgb(st.bv);
          const twinkle = 0.92 + 0.08 * Math.sin(twinkleT + st.ra * 5.3);
          const baseRadius = Math.max(1.2, (4.3 - st.mag * 0.78) * s.starScale);
          const glowRadius = baseRadius * (st.mag < 1.2 ? 4.8 : 3.2);

          // Soft halo glow
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowRadius);
          grad.addColorStop(0, `rgba(255,255,255,${Math.min(1, 0.95 * starVis * twinkle)})`);
          grad.addColorStop(0.28, `rgba(${r},${g},${b},${0.68 * starVis * twinkle})`);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, glowRadius, 0, Math.PI * 2);
          ctx.fill();

          // Diffraction spikes for brightest stars (mag < 1.0)
          if (st.mag < 1.0 && starVis > 0.25) {
            ctx.save();
            ctx.strokeStyle = `rgba(${r},${g},${b},${0.35 * starVis})`;
            ctx.lineWidth = 1;
            const sp = baseRadius * 4.2;
            ctx.beginPath();
            ctx.moveTo(p.x - sp, p.y);
            ctx.lineTo(p.x + sp, p.y);
            ctx.moveTo(p.x, p.y - sp);
            ctx.lineTo(p.x, p.y + sp);
            ctx.stroke();
            ctx.restore();
          }

          // Bright core
          ctx.fillStyle = `rgba(255,255,255,${Math.min(1, starVis)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(1.1, baseRadius * 0.65), 0, Math.PI * 2);
          ctx.fill();

          // Star label
          if (s.labels && (st.mag < 1.8 || (v.fov < 58 && st.mag < 3.0))) {
            ctx.font = '500 11px Pretendard, system-ui, sans-serif';
            ctx.fillStyle = `rgba(241, 245, 249, ${0.86 * starVis})`;
            ctx.fillText(st.koName, p.x + baseRadius + 5, p.y + 3.5);
          }

          hits.push({
            x: p.x,
            y: p.y,
            radius: Math.max(12, baseRadius * 2.4),
            priority: 4,
            obj: {
              id: st.id,
              type: 'star',
              name: st.name,
              koName: st.koName,
              subtitle: `${st.bayer || '항성'} · ${st.constellation || ''}`,
              ra: st.ra,
              dec: st.dec,
              az: p.az,
              alt: p.alt,
              mag: st.mag,
              spectral: st.spectral,
              constellation: st.constellation,
              distance: st.distanceLy ? `${st.distanceLy.toLocaleString()} 광년` : undefined,
              description: st.description || `${st.constellation || ''}에 위치한 항성입니다.`,
              color: `rgb(${r},${g},${b})`,
            },
          });
        }
      }

      // 8. Artificial Satellites (ISS, HST, Tiangong)
      if (s.satellites && starVis > 0.1) {
        const sats = computeSatellites(simDate);
        for (const sat of sats) {
          const p = projectRaDec(sat.ra, sat.dec);
          if (!p || p.alt < 0 || p.x < -30 || p.x > w + 30 || p.y < -30 || p.y > h + 30) continue;

          ctx.save();
          ctx.fillStyle = '#38bdf8';
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          if (s.labels) {
            ctx.font = '600 10.5px Pretendard, system-ui, sans-serif';
            ctx.fillStyle = 'rgba(125, 211, 252, 0.9)';
            ctx.fillText(sat.name, p.x + 8, p.y - 6);
          }

          hits.push({
            x: p.x,
            y: p.y,
            radius: 15,
            priority: 5,
            obj: {
              id: sat.id,
              type: 'satellite',
              name: sat.name,
              koName: sat.koName,
              subtitle: '인공위성 (LEO)',
              ra: sat.ra,
              dec: sat.dec,
              az: p.az,
              alt: p.alt,
              mag: sat.mag,
              altitudeKm: sat.altitudeKm,
              speedKmS: sat.speedKmS,
              description: sat.description,
              color: '#38bdf8',
            },
          });
        }
      }

      // 9. Solar System Bodies (Sun, Moon with real phase, Planets with zoom detail!)
      for (const body of solar) {
        const p = projectRaDec(body.ra, body.dec);
        if (!p || p.alt < -5 || p.x < -80 || p.x > w + 80 || p.y < -80 || p.y > h + 80) continue;

        const zoomScale = Math.max(1, 55 / Math.max(12, v.fov));

        if (body.type === 'sun') {
          const sunR = Math.min(28, 12 * zoomScale);
          const corona = ctx.createRadialGradient(p.x, p.y, sunR * 0.5, p.x, p.y, sunR * 4.5);
          corona.addColorStop(0, 'rgba(255, 253, 232, 1)');
          corona.addColorStop(0.25, 'rgba(254, 240, 138, 0.85)');
          corona.addColorStop(0.55, 'rgba(251, 191, 36, 0.25)');
          corona.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = corona;
          ctx.beginPath();
          ctx.arc(p.x, p.y, sunR * 4.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fffef0';
          ctx.beginPath();
          ctx.arc(p.x, p.y, sunR, 0, Math.PI * 2);
          ctx.fill();
        } else if (body.type === 'moon') {
          const moonR = Math.min(26, 11 * zoomScale);
          // Subtle moonlight glow
          const mglow = ctx.createRadialGradient(p.x, p.y, moonR * 0.8, p.x, p.y, moonR * 3.4);
          mglow.addColorStop(0, 'rgba(226, 232, 240, 0.45)');
          mglow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = mglow;
          ctx.beginPath();
          ctx.arc(p.x, p.y, moonR * 3.4, 0, Math.PI * 2);
          ctx.fill();

          // Dark side of Moon with subtle Earthshine
          ctx.save();
          ctx.beginPath();
          ctx.arc(p.x, p.y, moonR, 0, Math.PI * 2);
          ctx.clip();
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(p.x - moonR, p.y - moonR, moonR * 2, moonR * 2);

          // Illuminated crescent/gibbous phase
          const ph = body.phase ?? 0.5;
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.arc(p.x, p.y, moonR, -Math.PI / 2, Math.PI / 2);
          const rx = Math.abs(Math.cos(ph * Math.PI)) * moonR;
          ctx.ellipse(p.x, p.y, rx, moonR, 0, Math.PI / 2, -Math.PI / 2, ph > 0.5);
          ctx.fill();

          // Detailed lunar maria (dark basalt basins) & craters
          ctx.fillStyle = 'rgba(71,85,105,0.28)';
          ctx.beginPath();
          ctx.arc(p.x - moonR * 0.28, p.y - moonR * 0.22, moonR * 0.26, 0, Math.PI * 2);
          ctx.arc(p.x + moonR * 0.14, p.y - moonR * 0.28, moonR * 0.19, 0, Math.PI * 2);
          ctx.arc(p.x + moonR * 0.26, p.y + moonR * 0.08, moonR * 0.2, 0, Math.PI * 2);
          ctx.arc(p.x - moonR * 0.08, p.y + moonR * 0.28, moonR * 0.14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(51,65,85,0.22)';
          ctx.beginPath();
          ctx.arc(p.x - moonR * 0.12, p.y + moonR * 0.52, moonR * 0.08, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          // Planet with Stellarium-grade zoomed surface & moon details
          const pR = Math.max(3.4, Math.min(18, (body.id === 'jupiter' ? 6.4 : body.id === 'saturn' ? 5.6 : body.id === 'venus' ? 4.8 : body.id === 'mars' ? 4.2 : 3.8) * zoomScale * 0.92));
          const pGlow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, pR * 3.8);
          pGlow.addColorStop(0, body.color);
          pGlow.addColorStop(0.35, body.color + '88');
          pGlow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = pGlow;
          ctx.beginPath();
          ctx.arc(p.x, p.y, pR * 3.8, 0, Math.PI * 2);
          ctx.fill();

          // Saturn multi-band ring with Cassini Division + Titan moon
          if (body.id === 'saturn') {
            ctx.save();
            ctx.strokeStyle = 'rgba(243, 217, 164, 0.88)';
            ctx.lineWidth = Math.max(1.8, pR * 0.42);
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, pR * 2.55, pR * 0.78, -0.32, 0, Math.PI * 2);
            ctx.stroke();
            // Cassini Division dark gap
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.62)';
            ctx.lineWidth = Math.max(0.8, pR * 0.11);
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, pR * 2.15, pR * 0.65, -0.32, 0, Math.PI * 2);
            ctx.stroke();
            // Inner bright C/B ring
            ctx.strokeStyle = 'rgba(254, 243, 199, 0.52)';
            ctx.lineWidth = Math.max(0.9, pR * 0.16);
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, pR * 1.65, pR * 0.5, -0.32, 0, Math.PI * 2);
            ctx.stroke();
            // Titan moon when zoomed in
            if (v.fov < 58) {
              const tAng = now * 0.00025 + 1.1;
              const tx = p.x + Math.cos(tAng) * pR * 3.9;
              const ty = p.y + Math.sin(tAng) * pR * 1.1;
              ctx.fillStyle = '#fbbf24';
              ctx.beginPath();
              ctx.arc(tx, ty, 1.8, 0, Math.PI * 2);
              ctx.fill();
              if (s.labels) {
                ctx.font = '500 9.5px Pretendard, system-ui, sans-serif';
                ctx.fillStyle = 'rgba(253,230,138,0.8)';
                ctx.fillText('타이탄', tx + 4, ty + 3);
              }
            }
            ctx.restore();
          }

          // 3D lit sphere shading on planet
          const sGrad = ctx.createRadialGradient(p.x - pR * 0.3, p.y - pR * 0.3, pR * 0.1, p.x, p.y, pR);
          sGrad.addColorStop(0, '#ffffff');
          sGrad.addColorStop(0.28, body.color);
          sGrad.addColorStop(1, '#1f2937');
          ctx.fillStyle = sGrad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, pR, 0, Math.PI * 2);
          ctx.fill();

          // Jupiter cloud bands, Great Red Spot & 4 Galilean Moons!
          if (body.id === 'jupiter') {
            if (pR > 5) {
              ctx.save();
              ctx.beginPath();
              ctx.arc(p.x, p.y, pR, 0, Math.PI * 2);
              ctx.clip();
              ctx.fillStyle = 'rgba(180, 100, 50, 0.5)';
              ctx.fillRect(p.x - pR, p.y - pR * 0.42, pR * 2, pR * 0.22);
              ctx.fillRect(p.x - pR, p.y + pR * 0.1, pR * 2, pR * 0.24);
              ctx.fillStyle = 'rgba(194, 65, 12, 0.72)';
              ctx.beginPath();
              ctx.ellipse(p.x + pR * 0.22, p.y + pR * 0.22, pR * 0.24, pR * 0.12, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            if (v.fov < 58) {
              const jMoons = [
                { name: '이오', dist: 1.9, sp: 0.0012, col: '#facc15', ph: 0.3 },
                { name: '유로파', dist: 2.6, sp: 0.00075, col: '#e0f2fe', ph: 2.1 },
                { name: '가니메데', dist: 3.4, sp: 0.00045, col: '#cbd5e1', ph: 4.0 },
                { name: '칼리스토', dist: 4.3, sp: 0.00028, col: '#94a3b8', ph: 5.2 },
              ];
              for (const jm of jMoons) {
                const ang = jm.ph + now * jm.sp;
                const mx = p.x + Math.cos(ang) * pR * jm.dist;
                const my = p.y - Math.cos(ang) * pR * 0.12;
                ctx.fillStyle = jm.col;
                ctx.beginPath();
                ctx.arc(mx, my, 1.6, 0, Math.PI * 2);
                ctx.fill();
                if (s.labels && v.fov < 42) {
                  ctx.font = '500 9px Pretendard, system-ui, sans-serif';
                  ctx.fillStyle = 'rgba(226,232,240,0.75)';
                  ctx.fillText(jm.name, mx + 3, my - 3);
                }
              }
            }
          }

          // Mars white polar ice cap when zoomed in
          if (body.id === 'mars' && pR > 5) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(p.x, p.y, pR, 0, Math.PI * 2);
            ctx.clip();
            ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
            ctx.beginPath();
            ctx.ellipse(p.x, p.y - pR * 0.85, pR * 0.45, pR * 0.24, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        if (s.labels) {
          ctx.font = '700 12px Pretendard, system-ui, sans-serif';
          ctx.fillStyle = body.type === 'sun' ? '#fef08a' : body.type === 'moon' ? '#f8fafc' : '#fde68a';
          ctx.fillText(body.koName, p.x + 12, p.y + 4);
        }

        hits.push({
          x: p.x,
          y: p.y,
          radius: body.type === 'sun' || body.type === 'moon' ? 28 : 18,
          priority: 6,
          obj: {
            id: body.id,
            type: body.type,
            name: body.name,
            koName: body.koName,
            subtitle: body.type === 'sun' ? '중심 항성' : body.type === 'moon' ? body.phaseName || '자연 위성' : '태양계 행성',
            ra: body.ra,
            dec: body.dec,
            az: p.az,
            alt: p.alt,
            mag: body.mag,
            distance:
              body.type === 'moon'
                ? `${Math.round(body.distanceAu * 149597870.7).toLocaleString()} km`
                : `${body.distanceAu.toFixed(3)} AU`,
            phase: body.phase,
            phaseName: body.phaseName,
            description: body.description,
            color: body.color,
          },
        });
      }

      // 10. Occasional Shooting Star (Meteor) in dark sky
      if (starVis > 0.55) {
        if (Math.random() < dt * 0.22 && meteorsRef.current.length < 2) {
          meteorsRef.current.push({
            x: Math.random() * w * 0.8 + w * 0.1,
            y: Math.random() * h * 0.4,
            vx: -260 - Math.random() * 180,
            vy: 140 + Math.random() * 120,
            life: 0,
            maxLife: 0.75 + Math.random() * 0.55,
          });
        }
        meteorsRef.current = meteorsRef.current.filter((m) => {
          m.life += dt;
          if (m.life >= m.maxLife) return false;
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          const a = Math.sin((m.life / m.maxLife) * Math.PI);
          const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 0.18, m.y - m.vy * 0.18);
          grad.addColorStop(0, `rgba(255,255,255,${a * 0.9})`);
          grad.addColorStop(1, 'rgba(125,211,252,0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(m.x - m.vx * 0.18, m.y - m.vy * 0.18);
          ctx.stroke();
          return true;
        });
      }

      // 11. Selected Object Reticle (Stellarium Web signature pulsing 4-corner brackets!)
      if (sel) {
        const sp = projectRaDec(sel.ra, sel.dec);
        if (sp && sp.x > -40 && sp.x < w + 40 && sp.y > -40 && sp.y < h + 40) {
          const pulse = 1 + 0.12 * Math.sin(now * 0.005);
          const r = 18 * pulse;
          const arm = 6;
          ctx.save();
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          // TL
          ctx.moveTo(sp.x - r, sp.y - r + arm); ctx.lineTo(sp.x - r, sp.y - r); ctx.lineTo(sp.x - r + arm, sp.y - r);
          // TR
          ctx.moveTo(sp.x + r - arm, sp.y - r); ctx.lineTo(sp.x + r, sp.y - r); ctx.lineTo(sp.x + r, sp.y - r + arm);
          // BR
          ctx.moveTo(sp.x + r, sp.y + r - arm); ctx.lineTo(sp.x + r, sp.y + r); ctx.lineTo(sp.x + r - arm, sp.y + r);
          // BL
          ctx.moveTo(sp.x - r + arm, sp.y + r); ctx.lineTo(sp.x - r, sp.y + r); ctx.lineTo(sp.x - r, sp.y + r - arm);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 11b. Live Cloud Veil Overlay (from Open-Meteo real-time cloud cover)
      const wData = weatherRef.current;
      if (showCloudOverlayRef.current && wData && wData.current.cloudTotal > 8) {
        const cloudOpacity = Math.min(0.42, (wData.current.cloudTotal / 100) * 0.42);
        const drift = (now * 0.004) % (w * 1.4);
        ctx.save();
        for (let ci = 0; ci < 6; ci++) {
          const cloudX = ((ci * w * 0.28 + drift) % (w * 1.3)) - w * 0.15;
          const cloudY = h * (0.14 + (ci % 3) * 0.14);
          const cg = ctx.createRadialGradient(cloudX, cloudY, 20, cloudX, cloudY, 190 + (ci % 2) * 70);
          cg.addColorStop(0, `rgba(148, 163, 184, ${cloudOpacity})`);
          cg.addColorStop(1, 'rgba(148, 163, 184, 0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.ellipse(cloudX, cloudY, 220, 72, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 11c. Astrophotography Filter Preview Tint + Mosaic FOV Frame
      const mos = mosaicRef.current;
      const activeFilter = FILTER_PRESETS.find((f) => f.id === mos.filterId);
      if (activeFilter && activeFilter.tint !== 'transparent') {
        ctx.fillStyle = activeFilter.tint;
        ctx.fillRect(0, 0, w, h);
      }
      if (mos.enabled) {
        const sens = CAMERA_SENSORS.find((cs) => cs.id === mos.sensorId) || CAMERA_SENSORS[0];
        const sFovW = (2 * Math.atan(sens.widthMm / (2 * mos.focalLengthMm)) * 180) / Math.PI;
        const sFovH = (2 * Math.atan(sens.heightMm / (2 * mos.focalLengthMm)) * 180) / Math.PI;
        const pxPerDeg = minDim / Math.max(10, v.fov);
        const panelW = Math.max(24, sFovW * pxPerDeg);
        const panelH = Math.max(18, sFovH * pxPerDeg);
        const stepX = panelW * (1 - mos.overlapPct / 100);
        const stepY = panelH * (1 - mos.overlapPct / 100);
        const totalW = panelW + stepX * (mos.cols - 1);
        const totalH = panelH + stepY * (mos.rows - 1);
        const startX = cx - totalW / 2;
        const startY = cy - totalH / 2;

        ctx.save();
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 3]);
        for (let rIdx = 0; rIdx < mos.rows; rIdx++) {
          for (let cIdx = 0; cIdx < mos.cols; cIdx++) {
            const fx = startX + cIdx * stepX;
            const fy = startY + rIdx * stepY;
            ctx.strokeRect(fx, fy, panelW, panelH);
          }
        }
        ctx.setLineDash([]);
        ctx.font = '700 10.5px Pretendard, system-ui, sans-serif';
        ctx.fillStyle = '#fca5a5';
        ctx.fillText(
          `${sens.label} · ${mos.focalLengthMm}mm (${mos.cols}×${mos.rows} 모자이크)`,
          startX,
          Math.max(22, startY - 6)
        );
        ctx.restore();
      }

      // 11d. Star Party Host Laser Pointer
      const laser = laserTargetRef.current;
      if (laser && Date.now() < laser.until) {
        const lp = projectRaDec(laser.ra, laser.dec);
        if (lp) {
          ctx.save();
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.9)';
          ctx.lineWidth = 2.4;
          ctx.shadowColor = '#f43f5e';
          ctx.shadowBlur = 16;
          ctx.beginPath();
          ctx.moveTo(cx, h);
          ctx.lineTo(lp.x, lp.y);
          ctx.stroke();
          ctx.fillStyle = '#fda4af';
          ctx.beginPath();
          ctx.arc(lp.x, lp.y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 12. Horizon Landscape Silhouette + Panoramic Photo Overlay + Glowing Compass Directions
      if (s.landscape) {
        ctx.save();
        // Distant mountain silhouette
        ctx.beginPath();
        let first = true;
        const pts: Array<{ x: number; y: number }> = [];
        for (let azStep = 0; azStep <= 360; azStep += 3) {
          const hAlt = getHorizonHeightOffset(azStep);
          const p = projectAltAz(hAlt, azStep);
          if (!p) continue;
          pts.push(p);
          if (first) {
            ctx.moveTo(p.x, p.y);
            first = false;
          } else if (pts.length > 1 && Math.hypot(p.x - pts[pts.length - 2].x, p.y - pts[pts.length - 2].y) < w * 0.45) {
            ctx.lineTo(p.x, p.y);
          } else {
            ctx.moveTo(p.x, p.y);
          }
        }
        // Simple robust ground fill along horizon arc across screen width
        ctx.beginPath();
        ctx.moveTo(-20, h + 20);
        for (let sx = -20; sx <= w + 20; sx += 16) {
          // Raycast screen X to approximate az using camera right/forward
          const nx = (sx - cx) / (scale * 2);
          // Estimate horizontal angle offset
          const dAz = Math.atan(nx * Math.max(0.25, Math.cos(v.alt * DEG2RAD))) * (180 / Math.PI) * 1.45;
          const azSample = normDeg(v.az + dAz);
          const hAlt = getHorizonHeightOffset(azSample);
          const hp = projectAltAz(hAlt, azSample);
          if (hp) {
            ctx.lineTo(sx, hp.y);
          } else {
            ctx.lineTo(sx, h + 20);
          }
        }
        ctx.lineTo(w + 20, h + 20);
        ctx.closePath();

        const groundGrad = ctx.createLinearGradient(0, h * 0.6, 0, h);
        if (s.atmosphere && sunAlt > 4) {
          groundGrad.addColorStop(0, '#1e293b');
          groundGrad.addColorStop(1, '#090d16');
        } else {
          groundGrad.addColorStop(0, '#070b14');
          groundGrad.addColorStop(1, '#020409');
        }
        ctx.fillStyle = groundGrad;
        ctx.fill();

        // Optional user-uploaded panoramic horizon obstacle photo
        if (horizonImgRef.current) {
          ctx.save();
          ctx.globalAlpha = 0.42;
          ctx.drawImage(horizonImgRef.current, 0, h * 0.68, w, h * 0.32);
          ctx.restore();
        }

        // Subtle rim glow on horizon crest
        ctx.strokeStyle = twilight > 0.15 ? 'rgba(251, 146, 60, 0.35)' : 'rgba(100, 116, 139, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      // Cardinal compass direction markers (always visible like Stellarium Web!)
      const cardinals = [
        { label: 'N', az: 0, main: true },
        { label: 'NE', az: 45, main: false },
        { label: 'E', az: 90, main: true },
        { label: 'SE', az: 135, main: false },
        { label: 'S', az: 180, main: true },
        { label: 'SW', az: 225, main: false },
        { label: 'W', az: 270, main: true },
        { label: 'NW', az: 315, main: false },
      ];
      ctx.save();
      ctx.textAlign = 'center';
      for (const c of cardinals) {
        const p = projectAltAz(0, c.az);
        if (!p || p.x < -20 || p.x > w + 20 || p.y < 10 || p.y > h - 10) continue;
        ctx.font = c.main ? '800 15px Pretendard, system-ui, sans-serif' : '600 11px Pretendard, system-ui, sans-serif';
        ctx.fillStyle = c.main ? 'rgba(248, 113, 113, 0.92)' : 'rgba(252, 165, 165, 0.65)';
        ctx.shadowColor = 'rgba(220, 38, 38, 0.65)';
        ctx.shadowBlur = 8;
        ctx.fillText(c.label, p.x, p.y - 4);
      }
      ctx.restore();

      hitTargetsRef.current = hits;

      // Sync React HUD state at ~4Hz (no jank!)
      if (now - lastUiSync > 250) {
        lastUiSync = now;
        setSimTime(simDate);
        setFovDisplay(Math.round(v.fov));
        setViewHud({ az: Math.round(v.az), alt: Math.round(v.alt) });
        if (sel) {
          const updatedPos = raDecToAltAz(sel.ra, sel.dec, loc.lat, loc.lon, jd);
          setSelected((prev) =>
            prev && prev.id === sel.id
              ? { ...prev, az: updatedPos.az, alt: updatedPos.alt }
              : prev
          );
        }
      }

      animId = requestAnimationFrame(drawFrame);
    };

    animId = requestAnimationFrame(drawFrame);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Pointer & Wheel Handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = {
      active: true,
      moved: false,
      lastX: e.clientX,
      lastY: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
    };
    viewRef.current.targetAz = null;
    viewRef.current.targetAlt = null;
    viewRef.current.velAz = 0;
    viewRef.current.velAlt = 0;
    setIsLocked(false);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    if (Math.hypot(e.clientX - dragRef.current.startX, e.clientY - dragRef.current.startY) > 5) {
      dragRef.current.moved = true;
    }

    const v = viewRef.current;
    const sens = v.fov / Math.max(window.innerWidth, 400);
    const dAz = -dx * sens * 0.95;
    const dAlt = dy * sens * 0.95;
    v.az = normDeg(v.az + dAz);
    v.alt = Math.max(-25, Math.min(89.5, v.alt + dAlt));
    v.velAz = dAz * 26;
    v.velAlt = dAlt * 26;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasClick = !dragRef.current.moved;
    dragRef.current.active = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);

    if (wasClick) {
      const x = e.clientX;
      const y = e.clientY;
      let best: HitTarget | null = null;
      let bestScore = Infinity;

      for (const ht of hitTargetsRef.current) {
        const d = Math.hypot(ht.x - x, ht.y - y);
        if (d <= ht.radius) {
          const score = d - ht.priority * 4;
          if (score < bestScore) {
            bestScore = score;
            best = ht;
          }
        }
      }

      if (best) {
        setSelected(best.obj);
      } else {
        setSelected(null);
        setIsLocked(false);
      }
      setSearchOpen(false);
      setTimePopoverOpen(false);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const v = viewRef.current;
    v.targetFov = null;
    const factor = e.deltaY > 0 ? 1.12 : 0.89;
    v.fov = Math.max(10, Math.min(125, v.fov * factor));
  };

  const handleUseGeolocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          name: 'My Location',
          koName: '내 위치',
          country: 'GPS',
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        });
        setLocationModalOpen(false);
      },
      () => {}
    );
  };

  const handleSaveCustomLocation = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = parseFloat(customLat);
    const lon = parseFloat(customLon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    setLocation({
      name: customCity || 'Custom',
      koName: customCity || '사용자 지정',
      country: 'CUSTOM',
      lat: Math.max(-90, Math.min(90, lat)),
      lon: Math.max(-180, Math.min(180, lon)),
    });
    setLocationModalOpen(false);
  };

  const stepTimeSpeed = (dir: -1 | 1) => {
    const idx = TIME_SPEEDS.indexOf(timeSpeed);
    if (idx === -1) {
      setTimeSpeed(dir > 0 ? 10 : -10);
      return;
    }
    const nextIdx = Math.max(0, Math.min(TIME_SPEEDS.length - 1, idx + dir));
    setTimeSpeed(TIME_SPEEDS[nextIdx]);
  };

  const { dateStr, timeStr } = formatDateTimePill(simTime);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[100] bg-black text-slate-100 select-none overflow-hidden font-sans"
      style={
        settings.nightMode
          ? { filter: 'sepia(1) hue-rotate(-52deg) saturate(3.2) brightness(0.82)' }
          : highContrast
          ? { filter: 'contrast(1.38) saturate(1.15)' }
          : undefined
      }
    >
      {/* Fullscreen Interactive Sky Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        onTouchStart={(e) => {
          if (e.touches.length === 2) {
            dragRef.current.active = false;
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
            const ratio = pinchDistRef.current / Math.max(10, dist);
            viewRef.current.targetFov = null;
            viewRef.current.fov = Math.max(10, Math.min(125, viewRef.current.fov * ratio));
            pinchDistRef.current = dist;
          }
        }}
        onTouchEnd={() => {
          pinchDistRef.current = null;
        }}
        className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
      />

      {/* TOP BAR (Stellarium Web style floating translucent pills, mobile-compact) */}
      <div className="pointer-events-none fixed top-0 left-0 right-0 z-20 flex items-start justify-between gap-1.5 sm:gap-2 p-2.5 sm:p-4">
        {/* Top-Left: Menu + demonstSKY Logo */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            className="h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center rounded-full bg-slate-950/65 border border-white/15 backdrop-blur-md text-slate-100 hover:bg-slate-900/85 hover:border-sky-400/50 transition-all shadow-lg cursor-pointer"
            title="메뉴 열기"
            aria-label="demonstSKY 메뉴 열기"
          >
            <Menu className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
          </button>

          <button
            type="button"
            onClick={resetView}
            className="h-9 sm:h-10 p-1 sm:pl-1.5 sm:pr-3.5 flex items-center gap-2 rounded-full bg-slate-950/65 border border-white/15 backdrop-blur-md hover:bg-slate-900/85 hover:border-sky-400/50 transition-all shadow-lg cursor-pointer"
            title="demonstSKY — 시야 초기화 (R)"
          >
            <img
              src="/demonst-sky-logo.png"
              alt="demonstSKY 로고"
              className="w-7 h-7 rounded-full object-cover ring-1 ring-sky-300/40"
            />
            <span className="hidden sm:inline text-sm font-extrabold tracking-tight text-white">
              demonst<span className="text-sky-300">SKY</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="hidden sm:inline-flex h-10 px-3 items-center gap-1 rounded-full bg-slate-950/55 border border-white/10 backdrop-blur-md text-xs font-semibold text-slate-300 hover:text-white hover:border-white/30 transition-all shadow-lg cursor-pointer"
            title="demonst 메인으로 돌아가기"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>demonst</span>
          </button>
        </div>

        {/* Top-Center: Search Bar */}
        <div className="pointer-events-auto relative flex-1 max-w-[380px] mx-1">
          <div className="flex items-center h-10 rounded-full bg-slate-950/70 border border-white/15 backdrop-blur-md px-3.5 shadow-lg focus-within:border-sky-400/60 transition-colors">
            <Search className="w-4 h-4 text-slate-400 shrink-0 mr-2" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="별, 별자리, 행성, 성운 검색..."
              className="w-full bg-transparent text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {searchOpen && (
            <div className="mt-2 rounded-2xl bg-slate-950/90 border border-white/15 backdrop-blur-xl shadow-2xl overflow-hidden max-h-[340px] overflow-y-auto">
              {searchResults.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400">
                  검색 결과가 없습니다.
                </div>
              ) : (
                searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => focusObject(item)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-sky-500/15 border-b border-white/5 last:border-b-0 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center shrink-0 text-sky-300">
                        {item.type === 'planet' || item.type === 'sun' || item.type === 'moon' ? (
                          <Orbit className="w-3.5 h-3.5" />
                        ) : item.type === 'dso' ? (
                          <Sparkles className="w-3.5 h-3.5 text-pink-300" />
                        ) : item.type === 'constellation' ? (
                          <Compass className="w-3.5 h-3.5 text-indigo-300" />
                        ) : (
                          <Star className="w-3.5 h-3.5 text-amber-200" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{item.koName}</div>
                        <div className="text-[10.5px] text-slate-400 truncate">
                          {item.name} · {item.subtitle}
                        </div>
                      </div>
                    </div>
                    {typeof item.mag === 'number' && (
                      <span className="text-[10px] font-mono text-sky-200/80 shrink-0">
                        {item.mag.toFixed(1)}m
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Top-Right: Quick Suite Actions + Language (KO/EN) + FOV badge & Fullscreen */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setLang((l) => (l === 'ko' ? 'en' : 'ko'))}
            className="h-9 sm:h-10 px-2.5 flex items-center gap-1 rounded-full bg-slate-950/65 border border-white/15 backdrop-blur-md text-[11px] font-extrabold text-sky-200 hover:bg-sky-500/20 hover:border-sky-400/50 transition-all shadow-lg cursor-pointer"
            title={lang === 'en' ? 'Switch language (KO/EN)' : '언어 전환 (한국어 / English)'}
          >
            <span>{lang === 'ko' ? 'KO' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowEclipseModal(true)}
            className="h-9 sm:h-10 px-2.5 sm:px-3 flex items-center gap-1.5 rounded-full bg-slate-950/65 border border-amber-400/35 backdrop-blur-md text-xs font-bold text-amber-200 hover:bg-amber-500/20 hover:border-amber-300/60 transition-all shadow-lg cursor-pointer"
            title={lang === 'en' ? '3D Eclipse, Lunar & Transit Simulator' : '3D 일식·월식·엄폐 시뮬레이터'}
          >
            <CloudSun className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">{lang === 'en' ? 'Eclipse' : '일식·월식'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShow3DModal(true)}
            className="h-9 sm:h-10 px-2.5 sm:px-3 flex items-center gap-1.5 rounded-full bg-slate-950/65 border border-white/15 backdrop-blur-md text-xs font-bold text-indigo-200 hover:bg-indigo-500/25 hover:border-indigo-400/50 transition-all shadow-lg cursor-pointer"
            title="3D 우주 탐색기"
          >
            <Box className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">3D</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setToolboxTab('ai');
              setToolboxOpen(true);
            }}
            className="h-10 px-2.5 sm:px-3 flex items-center gap-1.5 rounded-full bg-slate-950/65 border border-sky-400/35 backdrop-blur-md text-xs font-bold text-sky-200 hover:bg-sky-500/25 transition-all shadow-lg cursor-pointer"
            title="Gemini 2.5 Flash AI 하늘 도우미"
          >
            <Bot className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">AI</span>
          </button>

          <button
            type="button"
            onClick={() => setToolboxOpen((o) => !o)}
            className={`h-10 px-2.5 sm:px-3 flex items-center gap-1.5 rounded-full border backdrop-blur-md text-xs font-bold transition-all shadow-lg cursor-pointer ${
              toolboxOpen
                ? 'bg-sky-500 text-slate-950 border-sky-300'
                : 'bg-slate-950/65 border-white/15 text-slate-100 hover:bg-slate-900/85 hover:border-sky-400/50'
            }`}
            title="날씨·플래너·천체사진·관측일지·스타파티 도구함"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">도구함</span>
          </button>

          {uiMode === 'expert' && (
            <div className="hidden xl:flex h-10 px-3 items-center gap-2 rounded-full bg-slate-950/65 border border-white/15 backdrop-blur-md text-[11px] font-mono text-slate-300 shadow-lg">
              <span>FOV {fovDisplay}°</span>
              <span className="text-white/20">|</span>
              <span>Az {viewHud.az}°</span>
              <span>Alt {viewHud.alt}°</span>
            </div>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/65 border border-white/15 backdrop-blur-md text-slate-200 hover:bg-slate-900/85 hover:border-sky-400/50 transition-all shadow-lg cursor-pointer"
            title={isFullscreen ? '전체화면 종료' : '전체화면'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* LEFT SLIDE-OUT DRAWER (Menu + Settings + Tonight's Highlights) */}
      {drawerOpen && (
        <div className="fixed inset-y-0 left-0 z-40 w-[300px] max-w-[86vw] bg-slate-950/92 border-r border-white/15 backdrop-blur-xl shadow-2xl flex flex-col">
          <div className="p-4 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img
                src="/demonst-sky-logo.png"
                alt="demonstSKY"
                className="w-9 h-9 rounded-xl object-cover ring-1 ring-sky-300/40"
              />
              <div>
                <div className="text-sm font-extrabold text-white">
                  demonst<span className="text-sky-300">SKY</span>
                </div>
                <div className="text-[11px] text-slate-400">실시간 웹 플라네타리움</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {/* View Sliders */}
            <div className="space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5" />
                <span>관측 환경 설정</span>
              </div>

              <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">광해 등급 (Bortle)</span>
                  <span className="font-mono font-bold text-sky-300">Level {settings.bortle}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={9}
                  step={1}
                  value={settings.bortle}
                  onChange={(e) => setSettings((p) => ({ ...p, bortle: Number(e.target.value) }))}
                  className="w-full accent-sky-400"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>1 (완벽한 밤하늘)</span>
                  <span>9 (도심 한가운데)</span>
                </div>
              </div>

              <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">별 밝기 스케일</span>
                  <span className="font-mono font-bold text-sky-300">{settings.starScale.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.6}
                  step={0.1}
                  value={settings.starScale}
                  onChange={(e) => setSettings((p) => ({ ...p, starScale: Number(e.target.value) }))}
                  className="w-full accent-sky-400"
                />
              </div>
            </div>

            {/* Tonight's Highlights */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>지금 하늘의 주요 천체</span>
              </div>
              <div className="space-y-1">
                {highlights.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      focusObject(item);
                      setDrawerOpen(false);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-white/5 hover:bg-sky-500/15 border border-white/5 hover:border-sky-400/30 flex items-center justify-between text-left transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{item.koName}</div>
                      <div className="text-[10px] text-slate-400">{item.name}</div>
                    </div>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                        item.alt >= 0
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-700/60 text-slate-400'
                      }`}
                    >
                      {item.alt >= 0 ? `고도 ${item.alt.toFixed(0)}°` : '지평선 아래'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-white/10">
            <button
              type="button"
              onClick={onBackHome}
              className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>demonst 메인으로 돌아가기</span>
            </button>
          </div>
        </div>
      )}

      {/* SELECTED OBJECT CARD (Desktop: Left Floating Card / Mobile: Sleek Bottom Sheet) */}
      {selected && (
        <div className="fixed left-3 right-3 bottom-24 max-h-[46vh] overflow-y-auto sm:bottom-auto sm:right-auto sm:left-4 sm:top-20 sm:w-[320px] sm:max-h-[calc(100vh-140px)] z-30 rounded-2xl bg-slate-950/88 border border-white/15 backdrop-blur-xl shadow-2xl animate-in fade-in duration-200">
          <div className="p-4 border-b border-white/10 flex items-start justify-between gap-2 bg-gradient-to-r from-sky-500/10 to-transparent">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-0.5">
                {selected.subtitle}
              </div>
              <h2 className="text-lg font-extrabold text-white leading-tight truncate">
                {selected.koName}
              </h2>
              <div className="text-xs text-slate-400 truncate">{selected.name}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                setIsLocked(false);
              }}
              className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              aria-label="정보 창 닫기"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              {typeof selected.mag === 'number' && (
                <div className="rounded-xl bg-white/5 p-2.5 border border-white/5">
                  <div className="text-[10px] text-slate-400">겉보기 등급</div>
                  <div className="font-mono font-bold text-white mt-0.5">{selected.mag.toFixed(2)}</div>
                </div>
              )}
              {selected.distance && (
                <div className="rounded-xl bg-white/5 p-2.5 border border-white/5">
                  <div className="text-[10px] text-slate-400">거리</div>
                  <div className="font-mono font-bold text-white mt-0.5 truncate">{selected.distance}</div>
                </div>
              )}
              <div className="rounded-xl bg-white/5 p-2.5 border border-white/5">
                <div className="text-[10px] text-slate-400">방위각 (Az)</div>
                <div className="font-mono font-bold text-sky-200 mt-0.5">{formatAzCardinal(selected.az)}</div>
              </div>
              <div className="rounded-xl bg-white/5 p-2.5 border border-white/5">
                <div className="text-[10px] text-slate-400">고도 (Alt)</div>
                <div className={`font-mono font-bold mt-0.5 ${selected.alt >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {selected.alt.toFixed(1)}° {selected.alt >= 0 ? '(관측 가능)' : '(지평선 아래)'}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-white/5 p-2.5 border border-white/5 space-y-1 font-mono text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400 font-sans">적경 (RA)</span>
                <span className="text-slate-200">{formatRA(selected.ra)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-sans">적위 (Dec)</span>
                <span className="text-slate-200">{formatDec(selected.dec)}</span>
              </div>
              {selected.spectral && (
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">분광형</span>
                  <span className="text-amber-200">{selected.spectral}</span>
                </div>
              )}
              {selected.phaseName && (
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">달의 위상</span>
                  <span className="text-sky-200 font-sans">
                    {selected.phaseName} ({Math.round((selected.phase || 0) * 100)}%)
                  </span>
                </div>
              )}
              {typeof selected.altitudeKm === 'number' && (
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">궤도 고도 / 속도</span>
                  <span className="text-sky-300">{selected.altitudeKm}km · {selected.speedKmS}km/s</span>
                </div>
              )}
            </div>

            {selected.description && (
              <p className="text-[11.5px] text-slate-300 leading-relaxed">{selected.description}</p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const next = !isLocked;
                  setIsLocked(next);
                  viewRef.current.targetAz = selected.az;
                  viewRef.current.targetAlt = Math.max(-15, Math.min(88, selected.alt));
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  isLocked
                    ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    : 'bg-sky-500/20 text-sky-200 border border-sky-400/40 hover:bg-sky-500/30'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>{isLocked ? '추적 고정 중' : '중앙 추적 고정'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM BAR (Responsive: Mobile stacked compact / Desktop classic Stellarium 3-zone) */}
      <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-20 flex flex-col sm:flex-row items-center justify-between gap-1.5 sm:gap-2 p-2.5 sm:p-4">
        {/* Bottom-Left: Observing Location Pill */}
        <button
          type="button"
          onClick={() => setLocationModalOpen(true)}
          className="pointer-events-auto self-start sm:self-auto h-9 sm:h-10 px-3 sm:px-3.5 rounded-full bg-slate-950/70 border border-white/15 backdrop-blur-md hover:bg-slate-900/90 hover:border-sky-400/50 transition-all shadow-lg flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-slate-100 cursor-pointer"
          title="관측 위치 변경"
        >
          <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span className="font-bold">{location.koName}</span>
          <span className="text-[10.5px] font-mono text-slate-400 hidden md:inline">
            {location.lat.toFixed(2)}°, {location.lon.toFixed(2)}°
          </span>
        </button>

        {/* Bottom-Center: Iconic Stellarium Translucent Toolbar */}
        <div className="pointer-events-auto flex items-center gap-1 p-1.5 rounded-full bg-slate-950/72 border border-white/15 backdrop-blur-xl shadow-2xl overflow-x-auto max-w-[96vw]">
          {[
            { key: 'constellations' as const, icon: <Star className="w-4 h-4" />, label: '별자리 선' },
            { key: 'constellationArt' as const, icon: <Sparkles className="w-4 h-4" />, label: '별자리 효과' },
            { key: 'labels' as const, icon: <Tag className="w-4 h-4" />, label: '이름 라벨' },
            { key: 'atmosphere' as const, icon: <CloudSun className="w-4 h-4" />, label: '대기 산란' },
            { key: 'landscape' as const, icon: <Mountain className="w-4 h-4" />, label: '지평선 풍경' },
            { key: 'azimuthalGrid' as const, icon: <Compass className="w-4 h-4" />, label: '지평 좌표계' },
            { key: 'equatorialGrid' as const, icon: <Grid className="w-4 h-4" />, label: '적도 좌표계' },
            { key: 'ecliptic' as const, icon: <Globe className="w-4 h-4 text-amber-300" />, label: '황도선 (Ecliptic)' },
            { key: 'meridian' as const, icon: <Crosshair className="w-4 h-4 text-rose-300" />, label: '자오선 (Meridian)' },
            { key: 'dsos' as const, icon: <Orbit className="w-4 h-4" />, label: '심원 천체 (DSO)' },
            { key: 'satellites' as const, icon: <Satellite className="w-4 h-4" />, label: '인공위성' },
            { key: 'nightMode' as const, icon: <Eye className="w-4 h-4" />, label: '야간 적색 모드' },
          ].map((btn) => {
            const active = settings[btn.key];
            return (
              <button
                key={btn.key}
                type="button"
                onClick={() => toggleSetting(btn.key)}
                title={btn.label}
                aria-label={btn.label}
                className={`${bigTouch ? 'h-12 w-12' : 'h-9 w-9'} shrink-0 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  active
                    ? btn.key === 'nightMode'
                      ? 'bg-rose-600/80 text-white shadow-inner ring-1 ring-rose-300/50'
                      : 'bg-sky-500/30 text-sky-200 ring-1 ring-sky-400/60 shadow-inner'
                    : 'text-slate-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {btn.icon}
              </button>
            );
          })}
          <div className="w-px h-5 bg-white/15 mx-0.5 shrink-0" />
          <button
            type="button"
            onClick={resetView}
            title="시야 초기화 (남쪽)"
            className="h-9 w-9 shrink-0 rounded-full flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Bottom-Right: Date & Time Control Pill */}
        <div className="pointer-events-auto relative">
          {timePopoverOpen && (
            <div className="absolute bottom-12 right-0 w-[290px] rounded-2xl bg-slate-950/92 border border-white/15 backdrop-blur-xl shadow-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-sky-400" />
                  <span>관측 시간 조절</span>
                </span>
                <button
                  type="button"
                  onClick={jumpToNow}
                  className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 hover:bg-sky-500/30 cursor-pointer"
                >
                  지금 (Now)
                </button>
              </div>

              <input
                type="datetime-local"
                value={toDatetimeLocalValue(simTime)}
                onChange={(e) => {
                  const parsed = new Date(e.target.value);
                  if (!isNaN(parsed.getTime())) {
                    simTimeRef.current = parsed.getTime();
                    setSimTime(parsed);
                  }
                }}
                className="w-full rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-sky-400"
              />

              {/* Stellarium-style individual Year/Month/Day/Hour/Min/Sec steppers */}
              <div className="grid grid-cols-6 gap-1 text-center font-mono text-[10px]">
                {[
                  { unit: 'year' as const, label: lang === 'en' ? 'YR' : '년', val: simTime.getFullYear() },
                  { unit: 'month' as const, label: lang === 'en' ? 'MO' : '월', val: pad2(simTime.getMonth() + 1) },
                  { unit: 'day' as const, label: lang === 'en' ? 'DY' : '일', val: pad2(simTime.getDate()) },
                  { unit: 'hour' as const, label: lang === 'en' ? 'HR' : '시', val: pad2(simTime.getHours()) },
                  { unit: 'minute' as const, label: lang === 'en' ? 'MI' : '분', val: pad2(simTime.getMinutes()) },
                  { unit: 'second' as const, label: lang === 'en' ? 'SC' : '초', val: pad2(simTime.getSeconds()) },
                ].map((cell) => (
                  <div key={cell.unit} className="rounded-lg bg-white/5 border border-white/10 py-1 flex flex-col items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => adjustSimTime(cell.unit, 1)}
                      className="w-full text-sky-300 hover:bg-white/10 rounded cursor-pointer font-bold"
                    >
                      +
                    </button>
                    <span className="text-white font-bold leading-none">{cell.val}</span>
                    <span className="text-[9px] text-slate-400 font-sans leading-none">{cell.label}</span>
                    <button
                      type="button"
                      onClick={() => adjustSimTime(cell.unit, -1)}
                      className="w-full text-sky-300 hover:bg-white/10 rounded cursor-pointer font-bold"
                    >
                      −
                    </button>
                  </div>
                ))}
              </div>

              {/* Speed Controls */}
              <div className="flex items-center justify-between gap-1 bg-white/5 rounded-xl p-1.5 border border-white/10">
                <button
                  type="button"
                  onClick={() => stepTimeSpeed(-1)}
                  className="p-2 rounded-lg hover:bg-white/10 text-slate-200 cursor-pointer"
                  title="시간 역행/감속"
                >
                  <Rewind className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setTimeSpeed((sp) => (sp === 0 ? 1 : 0))}
                  className="p-2 rounded-lg bg-sky-500/25 hover:bg-sky-500/40 text-sky-200 cursor-pointer"
                  title={timeSpeed === 0 ? '재생' : '일시정지'}
                >
                  {timeSpeed === 0 ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
                <span className="font-mono text-xs font-bold text-white min-w-[60px] text-center">
                  {timeSpeed === 0 ? '정지' : `${timeSpeed}x`}
                </span>
                <button
                  type="button"
                  onClick={() => stepTimeSpeed(1)}
                  className="p-2 rounded-lg hover:bg-white/10 text-slate-200 cursor-pointer"
                  title="시간 가속"
                >
                  <FastForward className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Time Presets */}
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { label: '일몰 후 (19:30)', h: 19, m: 30 },
                  { label: '한밤중 (00:00)', h: 0, m: 0 },
                  { label: '새벽 (04:30)', h: 4, m: 30 },
                  { label: '정오 (12:00)', h: 12, m: 0 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyTimePreset(preset.h, preset.m)}
                    className="py-1.5 px-2 rounded-lg bg-white/5 hover:bg-sky-500/20 border border-white/10 text-[11px] font-medium text-slate-200 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setTimePopoverOpen((o) => !o)}
            className="h-10 px-3.5 rounded-full bg-slate-950/70 border border-white/15 backdrop-blur-md hover:bg-slate-900/90 hover:border-sky-400/50 transition-all shadow-lg flex items-center gap-2 font-mono text-xs cursor-pointer"
            title="관측 시간 및 배속 설정"
          >
            <Clock className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="text-slate-300 hidden sm:inline">{dateStr}</span>
            <span className="font-bold text-white">{timeStr}</span>
            {timeSpeed !== 1 && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-sans font-bold">
                {timeSpeed === 0 ? '정지' : `${timeSpeed}x`}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* RIGHT-EDGE FLOATING ZOOM (+/-) & FOV CONTROL (Stellarium Web polish) */}
      {!toolboxOpen && (
        <div className="pointer-events-auto fixed right-3 sm:right-4 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              viewRef.current.targetFov = Math.max(10, viewRef.current.fov * 0.72);
            }}
            className="w-9 h-9 rounded-full bg-slate-950/70 border border-white/15 backdrop-blur-md text-white text-lg font-bold flex items-center justify-center hover:bg-sky-500/25 hover:border-sky-400/50 transition-all shadow-lg cursor-pointer"
            title="확대 (Zoom In)"
            aria-label="하늘 확대"
          >
            +
          </button>
          <span className="px-2 py-0.5 rounded-full bg-black/60 border border-white/10 text-[10px] font-mono text-sky-200">
            {fovDisplay}°
          </span>
          <button
            type="button"
            onClick={() => {
              viewRef.current.targetFov = Math.min(125, viewRef.current.fov * 1.35);
            }}
            className="w-9 h-9 rounded-full bg-slate-950/70 border border-white/15 backdrop-blur-md text-white text-lg font-bold flex items-center justify-center hover:bg-sky-500/25 hover:border-sky-400/50 transition-all shadow-lg cursor-pointer"
            title="축소 (Zoom Out)"
            aria-label="하늘 축소"
          >
            −
          </button>
        </div>
      )}

      {/* ADVANCED SUITE TOOLBOX PANEL */}
      {toolboxOpen && (
        <SkyToolboxPanel
          tab={toolboxTab}
          onChangeTab={setToolboxTab}
          onClose={() => setToolboxOpen(false)}
          location={location}
          settings={settings}
          onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
          weather={weather}
          weatherLoading={weatherLoading}
          onRefreshWeather={() => loadWeather(location.lat, location.lon)}
          equipment={equipment}
          onChangeEquipment={setEquipment}
          moonPhase={currentMoonPhase}
          tonightPlan={tonightPlan}
          onFocusTarget={(target) => focusObject(target)}
          horizonPhotoUrl={horizonPhotoUrl}
          onUploadHorizonPhoto={setHorizonPhotoUrl}
          showCloudOverlay={showCloudOverlay}
          onToggleCloudOverlay={() => setShowCloudOverlay((v) => !v)}
          mosaic={mosaic}
          onChangeMosaic={setMosaic}
          selected={selected}
          cultureMode={cultureMode}
          onChangeCultureMode={setCultureMode}
          onJumpToEvent={jumpToEvent}
          activeTourId={activeTourId}
          tourStopIdx={tourStopIdx}
          onStartTour={startTour}
          onStopTour={stopTour}
          logs={logs}
          onAddLog={(entry) => {
            const newLog: ObservationLogEntry = {
              id: 'log-' + Date.now(),
              date: new Date().toLocaleDateString('ko-KR'),
              ...entry,
            };
            setLogs((prev) => [newLog, ...prev]);
          }}
          onDeleteLog={(id) => setLogs((prev) => prev.filter((x) => x.id !== id))}
          partyRoom={partyRoom}
          partyConnected={partyConnected}
          partyIsHost={partyIsHost}
          partyMembersCount={partyMembersCount}
          onJoinParty={joinParty}
          onLeaveParty={leaveParty}
          onBroadcastLaser={broadcastLaser}
          aiMessages={aiMessages}
          aiLoading={aiLoading}
          onAskAi={askSkyAi}
          uiMode={uiMode}
          onChangeUiMode={setUiMode}
          lowPower={lowPower}
          onToggleLowPower={() => setLowPower((v) => !v)}
          highContrast={highContrast}
          onToggleHighContrast={() => setHighContrast((v) => !v)}
          bigTouch={bigTouch}
          onToggleBigTouch={() => setBigTouch((v) => !v)}
          radarGuide={radarGuide}
          onToggleRadarGuide={() => setRadarGuide((v) => !v)}
          arEnabled={arEnabled}
          onToggleAr={() => setArEnabled((v) => !v)}
          arCalOffsetAz={arCalOffsetAz}
          onCalibrateAr={() => {
            if (selected) {
              setArCalOffsetAz(normDeg(selected.az - viewRef.current.az));
            }
          }}
        />
      )}

      {/* 3D SOLAR SYSTEM & NEARBY STARS EXPLORER */}
      {show3DModal && <SolarSystem3DModal onClose={() => setShow3DModal(false)} lang={lang} />}

      {/* 3D ECLIPSE, LUNAR, TRANSIT, OCCULTATION & METEOR STREAM SIMULATOR */}
      {showEclipseModal && (
        <EclipseSimulatorModal
          onClose={() => setShowEclipseModal(false)}
          locationName={lang === 'en' ? location.name : location.koName}
          lang={lang}
        />
      )}

      {/* LOCATION PICKER MODAL */}
      {locationModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-950/95 border border-white/15 shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Globe className="w-4 h-4 text-sky-400" />
                <span>관측 위치 선택</span>
              </div>
              <button
                type="button"
                onClick={() => setLocationModalOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 max-h-[75vh] overflow-y-auto">
              <button
                type="button"
                onClick={handleUseGeolocation}
                className="w-full py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-xs font-bold text-sky-200 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>현재 내 GPS 위치 자동 감지</span>
              </button>

              {/* Country tabs -> Regions within selected country */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  { code: 'KR', label: lang === 'en' ? 'Korea' : '대한민국' },
                  { code: 'JP', label: lang === 'en' ? 'Japan' : '일본' },
                  { code: 'US', label: lang === 'en' ? 'USA' : '미국' },
                  { code: 'GB', label: lang === 'en' ? 'UK' : '영국' },
                  { code: 'FR', label: lang === 'en' ? 'France' : '프랑스' },
                  { code: 'AU', label: lang === 'en' ? 'Australia' : '호주' },
                  { code: 'CL', label: lang === 'en' ? 'Chile' : '칠레' },
                  { code: 'IS', label: lang === 'en' ? 'Iceland' : '아이슬란드' },
                ].map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setSelectedCountry(c.code)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition-colors ${
                      selectedCountry === c.code
                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                        : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {PRESET_LOCATIONS.filter((loc) => loc.country === selectedCountry).map((loc) => (
                  <button
                    key={`${loc.name}-${loc.country}`}
                    type="button"
                    onClick={() => {
                      setLocation(loc);
                      setLocationModalOpen(false);
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      location.name === loc.name && location.country === loc.country
                        ? 'bg-sky-500/25 border-sky-400 text-white'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <div className="text-xs font-bold">{lang === 'en' ? loc.name : loc.koName}</div>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                      {loc.lat.toFixed(2)}°, {loc.lon.toFixed(2)}°
                    </div>
                  </button>
                ))}
              </div>

              <form onSubmit={handleSaveCustomLocation} className="pt-2 border-t border-white/10 space-y-2">
                <div className="text-[11px] font-bold text-slate-300">직접 좌표 입력</div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="지역명"
                    value={customCity}
                    onChange={(e) => setCustomCity(e.target.value)}
                    className="rounded-lg bg-white/10 border border-white/15 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-400"
                  />
                  <input
                    type="number"
                    step="0.0001"
                    placeholder="위도"
                    value={customLat}
                    onChange={(e) => setCustomLat(e.target.value)}
                    className="rounded-lg bg-white/10 border border-white/15 px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-sky-400"
                  />
                  <input
                    type="number"
                    step="0.0001"
                    placeholder="경도"
                    value={customLon}
                    onChange={(e) => setCustomLon(e.target.value)}
                    className="rounded-lg bg-white/10 border border-white/15 px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold text-white cursor-pointer"
                >
                  좌표 적용하기
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
