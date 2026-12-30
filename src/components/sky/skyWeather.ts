import { PlanetPosition, StarEntry, DsoEntry } from './skyTypes';
import { DEG2RAD, raDecToAltAz } from './astronomy';

export interface HourlyWeather {
  time: string;
  cloudTotal: number;
  cloudLow: number;
  cloudMid: number;
  cloudHigh: number;
  humidity: number;
  windKmh: number;
  transparency: number; // 1..5
  seeing: number; // 1..5
}

export interface SkyWeatherData {
  updatedAt: string;
  current: HourlyWeather;
  hourly: HourlyWeather[];
  source: 'open-meteo' | 'fallback';
}

function estimateSeeing(windKmh: number, cloudHigh: number): number {
  let score = 5;
  if (windKmh > 30) score -= 2.2;
  else if (windKmh > 18) score -= 1.2;
  else if (windKmh > 10) score -= 0.5;
  if (cloudHigh > 60) score -= 0.8;
  return Math.max(1, Math.min(5, Math.round(score)));
}

function estimateTransparency(cloudTotal: number, humidity: number): number {
  let score = 5;
  if (cloudTotal > 75) score -= 3;
  else if (cloudTotal > 45) score -= 2;
  else if (cloudTotal > 20) score -= 1;
  if (humidity > 85) score -= 1;
  else if (humidity > 72) score -= 0.5;
  return Math.max(1, Math.min(5, Math.round(score)));
}

export async function fetchSkyWeather(lat: number, lon: number): Promise<SkyWeatherData> {
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
      `&hourly=cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,relative_humidity_2m,wind_speed_10m` +
      `&forecast_days=2&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Weather API failed');
    const json = await res.json();
    const h = json?.hourly;
    if (!h || !Array.isArray(h.time) || h.time.length === 0) {
      throw new Error('Empty hourly data');
    }

    const hourly: HourlyWeather[] = h.time.slice(0, 24).map((t: string, i: number) => {
      const cloudTotal = Math.round(Number(h.cloud_cover?.[i] ?? 20));
      const cloudLow = Math.round(Number(h.cloud_cover_low?.[i] ?? 10));
      const cloudMid = Math.round(Number(h.cloud_cover_mid?.[i] ?? 10));
      const cloudHigh = Math.round(Number(h.cloud_cover_high?.[i] ?? 10));
      const humidity = Math.round(Number(h.relative_humidity_2m?.[i] ?? 55));
      const windKmh = Math.round(Number(h.wind_speed_10m?.[i] ?? 8));
      return {
        time: String(t),
        cloudTotal,
        cloudLow,
        cloudMid,
        cloudHigh,
        humidity,
        windKmh,
        transparency: estimateTransparency(cloudTotal, humidity),
        seeing: estimateSeeing(windKmh, cloudHigh),
      };
    });

    const nowHour = new Date().getHours();
    const current = hourly[Math.min(nowHour, hourly.length - 1)] || hourly[0];

    return {
      updatedAt: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
      current,
      hourly,
      source: 'open-meteo',
    };
  } catch {
    const fallbackCurrent: HourlyWeather = {
      time: new Date().toISOString(),
      cloudTotal: 18,
      cloudLow: 5,
      cloudMid: 8,
      cloudHigh: 12,
      humidity: 54,
      windKmh: 9,
      transparency: 4,
      seeing: 4,
    };
    return {
      updatedAt: '오프라인 추정',
      current: fallbackCurrent,
      hourly: [fallbackCurrent],
      source: 'fallback',
    };
  }
}

/** Angular separation in degrees between two RA (hours) / Dec (deg) points */
export function angularSeparationDeg(ra1H: number, dec1D: number, ra2H: number, dec2D: number): number {
  const a1 = ra1H * 15 * DEG2RAD;
  const d1 = dec1D * DEG2RAD;
  const a2 = ra2H * 15 * DEG2RAD;
  const d2 = dec2D * DEG2RAD;
  const cosSep = Math.sin(d1) * Math.sin(d2) + Math.cos(d1) * Math.cos(d2) * Math.cos(a1 - a2);
  return (Math.acos(Math.max(-1, Math.min(1, cosSep))) * 180) / Math.PI;
}

export type EquipmentMode = 'naked' | 'binocular' | 'telescope';

export function getLimitingMagnitude(bortle: number, equipment: EquipmentMode, moonPhase = 0): number {
  const baseNaked = 6.8 - (bortle - 1) * 0.32 - moonPhase * 0.7;
  if (equipment === 'naked') return Math.max(2.5, Math.min(6.8, baseNaked));
  if (equipment === 'binocular') return Math.max(5.5, Math.min(9.5, baseNaked + 2.8));
  return Math.max(8.5, Math.min(13.5, baseNaked + 6.0));
}

export interface PlannedTarget {
  id: string;
  type: 'planet' | 'moon' | 'sun' | 'star' | 'dso';
  name: string;
  koName: string;
  ra: number;
  dec: number;
  alt: number;
  az: number;
  mag: number;
  moonSepDeg: number;
  score: number; // 0..100
  bestTime: string;
  tip: string;
}

export function buildTonightPlan(
  solar: PlanetPosition[],
  stars: StarEntry[],
  dsos: DsoEntry[],
  lat: number,
  lon: number,
  jd: number,
  bortle: number,
  equipment: EquipmentMode,
  cloudTotal: number,
  startHour: number
): PlannedTarget[] {
  const moon = solar.find((p) => p.id === 'moon');
  const limitMag = getLimitingMagnitude(bortle, equipment, moon?.phase ?? 0);
  const candidates: PlannedTarget[] = [];

  const scoreItem = (alt: number, mag: number, moonSep: number, isPlanetOrMoon: boolean): number => {
    if (alt < 6) return 0;
    let s = 35;
    s += Math.min(35, (alt / 65) * 35);
    s += mag <= limitMag ? 18 : -15;
    if (!isPlanetOrMoon && moon && (moon.phase ?? 0) > 0.35 && moonSep < 35) {
      s -= 14;
    } else if (moonSep > 60) {
      s += 6;
    }
    if (cloudTotal > 65) s -= 20;
    else if (cloudTotal > 35) s -= 8;
    if (isPlanetOrMoon) s += 8;
    return Math.max(5, Math.min(99, Math.round(s)));
  };

  for (const p of solar) {
    if (p.id === 'sun') continue;
    const { alt, az } = raDecToAltAz(p.ra, p.dec, lat, lon, jd);
    if (alt < 8) continue;
    const mSep = moon && p.id !== 'moon' ? angularSeparationDeg(p.ra, p.dec, moon.ra, moon.dec) : 180;
    candidates.push({
      id: p.id,
      type: p.type,
      name: p.name,
      koName: p.koName,
      ra: p.ra,
      dec: p.dec,
      alt,
      az,
      mag: p.mag,
      moonSepDeg: mSep,
      score: scoreItem(alt, p.mag, mSep, true),
      bestTime: `${String(startHour % 24).padStart(2, '0')}:00`,
      tip: p.id === 'moon' ? '달의 분화구와 명암 경계선을 보세요.' : p.id === 'saturn' ? '고리 구조를 확대해보세요.' : p.id === 'jupiter' ? '줄무늬와 4대 위성을 찾아보세요.' : '밝고 찾기 쉬운 행성입니다.',
    });
  }

  for (const d of dsos) {
    if (d.mag > limitMag + 0.8) continue;
    const { alt, az } = raDecToAltAz(d.ra, d.dec, lat, lon, jd);
    if (alt < 12) continue;
    const mSep = moon ? angularSeparationDeg(d.ra, d.dec, moon.ra, moon.dec) : 180;
    candidates.push({
      id: d.id,
      type: 'dso',
      name: `${d.catalog} ${d.name}`,
      koName: `${d.catalog} ${d.koName}`,
      ra: d.ra,
      dec: d.dec,
      alt,
      az,
      mag: d.mag,
      moonSepDeg: mSep,
      score: scoreItem(alt, d.mag, mSep, false),
      bestTime: `${String((startHour + 1) % 24).padStart(2, '0')}:00`,
      tip: `${d.typeLabel} · 달과 ${Math.round(mSep)}° 떨어짐`,
    });
  }

  for (const st of stars.filter((x) => x.mag <= 1.2)) {
    const { alt, az } = raDecToAltAz(st.ra, st.dec, lat, lon, jd);
    if (alt < 15) continue;
    const mSep = moon ? angularSeparationDeg(st.ra, st.dec, moon.ra, moon.dec) : 180;
    candidates.push({
      id: st.id,
      type: 'star',
      name: st.name,
      koName: st.koName,
      ra: st.ra,
      dec: st.dec,
      alt,
      az,
      mag: st.mag,
      moonSepDeg: mSep,
      score: scoreItem(alt, st.mag, mSep, false),
      bestTime: `${String((startHour + 2) % 24).padStart(2, '0')}:00`,
      tip: `${st.constellation || ''} 1등성`,
    });
  }

  return candidates
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map((item, idx) => ({
      ...item,
      bestTime: `${String((startHour + Math.floor(idx / 2)) % 24).padStart(2, '0')}:${idx % 2 === 0 ? '00' : '30'}`,
    }));
}
