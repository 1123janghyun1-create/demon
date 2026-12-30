import { PlanetPosition, SatelliteState } from './skyTypes';

export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

export function normDeg(deg: number): number {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

export function normRad(rad: number): number {
  const twoPi = Math.PI * 2;
  let r = rad % twoPi;
  if (r < 0) r += twoPi;
  return r;
}

export function normHours(hours: number): number {
  let h = hours % 24;
  if (h < 0) h += 24;
  return h;
}

/** Julian Date from JS Date (UTC) */
export function dateToJD(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

/** Greenwich Mean Sidereal Time in degrees (0..360) */
export function gmstDeg(jd: number): number {
  const d = jd - 2451545.0;
  const t = d / 36525.0;
  const gmst =
    280.46061837 +
    360.98564736629 * d +
    0.000387933 * t * t -
    (t * t * t) / 38710000;
  return normDeg(gmst);
}

/** Local Sidereal Time in degrees (0..360) */
export function lstDeg(jd: number, lonDeg: number): number {
  return normDeg(gmstDeg(jd) + lonDeg);
}

/** Convert RA (hours) / Dec (deg) to Horizontal Alt/Az (deg) */
export function raDecToAltAz(
  raHours: number,
  decDeg: number,
  latDeg: number,
  lonDeg: number,
  jd: number
): { alt: number; az: number } {
  const raDeg = raHours * 15;
  const lst = lstDeg(jd, lonDeg);
  const ha = normDeg(lst - raDeg) * DEG2RAD;
  const dec = decDeg * DEG2RAD;
  const lat = latDeg * DEG2RAD;

  const sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(ha);
  const altRad = Math.asin(Math.max(-1, Math.min(1, sinAlt)));

  const cosAlt = Math.cos(altRad);
  let azRad = 0;
  if (cosAlt > 1e-6) {
    const cosAz = (Math.sin(dec) - Math.sin(altRad) * Math.sin(lat)) / (cosAlt * Math.cos(lat));
    azRad = Math.acos(Math.max(-1, Math.min(1, cosAz)));
    if (Math.sin(ha) > 0) {
      azRad = 2 * Math.PI - azRad;
    }
  }

  return {
    alt: altRad * RAD2DEG,
    az: normDeg(azRad * RAD2DEG),
  };
}

/** Convert Horizontal Alt/Az (deg) back to RA (hours) / Dec (deg) */
export function altAzToRaDec(
  altDeg: number,
  azDeg: number,
  latDeg: number,
  lonDeg: number,
  jd: number
): { ra: number; dec: number } {
  const alt = altDeg * DEG2RAD;
  const az = azDeg * DEG2RAD;
  const lat = latDeg * DEG2RAD;

  const sinDec = Math.sin(alt) * Math.sin(lat) + Math.cos(alt) * Math.cos(lat) * Math.cos(az);
  const decRad = Math.asin(Math.max(-1, Math.min(1, sinDec)));
  const cosDec = Math.cos(decRad);

  let haRad = 0;
  if (cosDec > 1e-6) {
    const cosHa = (Math.sin(alt) - Math.sin(decRad) * Math.sin(lat)) / (cosDec * Math.cos(lat));
    haRad = Math.acos(Math.max(-1, Math.min(1, cosHa)));
    if (Math.sin(az) > 0) {
      haRad = 2 * Math.PI - haRad;
    }
  }

  const lst = lstDeg(jd, lonDeg);
  const raDeg = normDeg(lst - haRad * RAD2DEG);
  return {
    ra: raDeg / 15,
    dec: decRad * RAD2DEG,
  };
}

/** Convert Alt/Az to unit 3D vector in horizontal frame (x: East, y: North, z: Up) */
export function altAzToVec(altDeg: number, azDeg: number): [number, number, number] {
  const alt = altDeg * DEG2RAD;
  const az = azDeg * DEG2RAD;
  const c = Math.cos(alt);
  return [c * Math.sin(az), c * Math.cos(az), Math.sin(alt)];
}

/** Solve Kepler's equation M = E - e sin(E) via Newton-Raphson */
function solveKepler(M: number, e: number): number {
  let E = M + e * Math.sin(M) * (1 + e * Math.cos(M));
  for (let i = 0; i < 6; i++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-7) break;
  }
  return E;
}

/** Convert ecliptic cartesian (x, y, z) to equatorial RA (hours) / Dec (deg) / dist (AU) */
function eclipticToEquatorial(x: number, y: number, z: number, jd: number): {
  ra: number;
  dec: number;
  dist: number;
} {
  const d = jd - 2451545.0;
  const eps = (23.4393 - 3.563e-7 * d) * DEG2RAD;
  const xeq = x;
  const yeq = y * Math.cos(eps) - z * Math.sin(eps);
  const zeq = y * Math.sin(eps) + z * Math.cos(eps);
  const dist = Math.sqrt(xeq * xeq + yeq * yeq + zeq * zeq);
  const raDeg = normDeg(Math.atan2(yeq, xeq) * RAD2DEG);
  const decDeg = Math.atan2(zeq, Math.sqrt(xeq * xeq + yeq * yeq)) * RAD2DEG;
  return { ra: raDeg / 15, dec: decDeg, dist };
}

interface OrbitalElements {
  N: number; // longitude of ascending node (deg)
  i: number; // inclination (deg)
  w: number; // argument of perihelion (deg)
  a: number; // semi-major axis (AU)
  e: number; // eccentricity
  M: number; // mean anomaly (deg)
  n: number; // daily motion (deg/day)
}

function heliocentricEcliptic(el: OrbitalElements, d: number): [number, number, number] {
  const N = normDeg(el.N) * DEG2RAD;
  const i = el.i * DEG2RAD;
  const w = normDeg(el.w) * DEG2RAD;
  const M = normDeg(el.M + el.n * d) * DEG2RAD;
  const E = solveKepler(M, el.e);

  const xv = el.a * (Math.cos(E) - el.e);
  const yv = el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E);

  const v = Math.atan2(yv, xv);
  const r = Math.sqrt(xv * xv + yv * yv);

  const xh = r * (Math.cos(N) * Math.cos(v + w) - Math.sin(N) * Math.sin(v + w) * Math.cos(i));
  const yh = r * (Math.sin(N) * Math.cos(v + w) + Math.cos(N) * Math.sin(v + w) * Math.cos(i));
  const zh = r * (Math.sin(v + w) * Math.sin(i));
  return [xh, yh, zh];
}

function getMoonPhaseName(phase: number, elongationDeg: number, isWaxing: boolean): string {
  if (phase < 0.04) return '삭 (New Moon)';
  if (phase > 0.96) return '보름달 (Full Moon)';
  if (Math.abs(elongationDeg - 90) < 12) return isWaxing ? '상현달 (First Quarter)' : '하현달 (Last Quarter)';
  if (phase < 0.5) return isWaxing ? '초승달 (Waxing Crescent)' : '그믐달 (Waning Crescent)';
  return isWaxing ? '차오르는 달 (Waxing Gibbous)' : '기우는 달 (Waning Gibbous)';
}

/**
 * Compute real-time positions for Sun, Moon (with phase), Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune
 * Accurate to within ~0.5° for visual planetarium rendering.
 */
export function computeSolarSystem(jd: number): PlanetPosition[] {
  const d = jd - 2451543.5; // days since 2000 Jan 0.0

  // Earth/Sun heliocentric
  const sunW = normDeg(282.9404 + 4.70935e-5 * d);
  const sunE = 0.016709 - 1.151e-9 * d;
  const sunM = normDeg(356.047 + 0.9856002585 * d) * DEG2RAD;
  const sunEanom = solveKepler(sunM, sunE);
  const sunXv = Math.cos(sunEanom) - sunE;
  const sunYv = Math.sqrt(1 - sunE * sunE) * Math.sin(sunEanom);
  const sunR = Math.sqrt(sunXv * sunXv + sunYv * sunYv);
  const sunV = Math.atan2(sunYv, sunXv) * RAD2DEG;
  const sunLon = normDeg(sunV + sunW) * DEG2RAD;

  const xs = sunR * Math.cos(sunLon);
  const ys = sunR * Math.sin(sunLon);
  const sunEq = eclipticToEquatorial(xs, ys, 0, jd);

  // Moon geocentric (simplified lunar theory)
  const mN = normDeg(125.1228 - 0.0529538083 * d) * DEG2RAD;
  const mI = 5.1454 * DEG2RAD;
  const mW = normDeg(318.0634 + 0.1643573223 * d) * DEG2RAD;
  const mA = 60.2666; // Earth radii
  const mE = 0.0549;
  const mM = normDeg(115.3654 + 13.0649929509 * d) * DEG2RAD;
  const mEanom = solveKepler(mM, mE);
  const mxv = mA * (Math.cos(mEanom) - mE);
  const myv = mA * Math.sqrt(1 - mE * mE) * Math.sin(mEanom);
  const mv = Math.atan2(myv, mxv);
  const mr = Math.sqrt(mxv * mxv + myv * myv);
  const mxh = mr * (Math.cos(mN) * Math.cos(mv + mW) - Math.sin(mN) * Math.sin(mv + mW) * Math.cos(mI));
  const myh = mr * (Math.sin(mN) * Math.cos(mv + mW) + Math.cos(mN) * Math.sin(mv + mW) * Math.cos(mI));
  const mzh = mr * (Math.sin(mv + mW) * Math.sin(mI));
  const mLonDeg = normDeg(Math.atan2(myh, mxh) * RAD2DEG);
  const sunLonDeg = normDeg(sunLon * RAD2DEG);
  const elongRaw = normDeg(mLonDeg - sunLonDeg);
  const isWaxing = elongRaw < 180;
  const elong = isWaxing ? elongRaw : 360 - elongRaw;
  const moonPhase = (1 - Math.cos(elong * DEG2RAD)) / 2;
  const moonEq = eclipticToEquatorial(mxh, myh, mzh, jd);

  const planetsDef: Array<{
    id: string;
    name: string;
    koName: string;
    color: string;
    baseMag: number;
    description: string;
    el: OrbitalElements;
  }> = [
    {
      id: 'mercury',
      name: 'Mercury',
      koName: '수성',
      color: '#cbd5e1',
      baseMag: -0.4,
      description: '태양에 가장 가까운 암석 행성으로, 해 뜨기 전 동쪽이나 해 진 직후 서쪽 저고도에서 잠깐 관측됩니다.',
      el: {
        N: 48.3313 + 3.24587e-5 * d,
        i: 7.0047 + 5.0e-8 * d,
        w: 29.1241 + 1.01444e-5 * d,
        a: 0.387098,
        e: 0.205635 + 5.59e-10 * d,
        M: 168.6562,
        n: 4.0923344368,
      },
    },
    {
      id: 'venus',
      name: 'Venus',
      koName: '금성',
      color: '#fef3c7',
      baseMag: -4.2,
      description: '밤하늘에서 달 다음으로 가장 밝은 행성(샛별/개밥바라기)입니다. 망원경으로 위상 변화를 볼 수 있습니다.',
      el: {
        N: 76.6799 + 2.4659e-5 * d,
        i: 3.3946 + 2.75e-8 * d,
        w: 54.891 + 1.38374e-5 * d,
        a: 0.72333,
        e: 0.006773 - 1.302e-9 * d,
        M: 48.0052,
        n: 1.6021302244,
      },
    },
    {
      id: 'mars',
      name: 'Mars',
      koName: '화성',
      color: '#f97316',
      baseMag: -0.6,
      description: '산화철 먼지로 붉게 빛나는 행성입니다. 극관과 대협곡, 올림푸스 화산이 특징입니다.',
      el: {
        N: 49.5574 + 2.11081e-5 * d,
        i: 1.8497 - 1.78e-8 * d,
        w: 286.5016 + 2.92961e-5 * d,
        a: 1.523688,
        e: 0.093405 + 2.516e-9 * d,
        M: 18.6021,
        n: 0.5240207766,
      },
    },
    {
      id: 'jupiter',
      name: 'Jupiter',
      koName: '목성',
      color: '#fde68a',
      baseMag: -2.4,
      description: '태양계에서 가장 큰 가스 거대 행성입니다. 아름다운 줄무늬와 대적점, 갈릴레이 위성 4개가 유명합니다.',
      el: {
        N: 100.4542 + 2.76854e-5 * d,
        i: 1.303 - 1.557e-7 * d,
        w: 273.8777 + 1.64505e-5 * d,
        a: 5.20256,
        e: 0.048498 + 4.469e-9 * d,
        M: 19.895,
        n: 0.0830853001,
      },
    },
    {
      id: 'saturn',
      name: 'Saturn',
      koName: '토성',
      color: '#f3d9a4',
      baseMag: 0.5,
      description: '얼음과 암석 입자로 이루어진 웅장한 고리 시스템을 가진 행성입니다.',
      el: {
        N: 113.6634 + 2.3898e-5 * d,
        i: 2.4886 - 1.081e-7 * d,
        w: 339.3939 + 2.97661e-5 * d,
        a: 9.55475,
        e: 0.055546 - 9.499e-9 * d,
        M: 316.967,
        n: 0.0334442282,
      },
    },
    {
      id: 'uranus',
      name: 'Uranus',
      koName: '천왕성',
      color: '#93c5fd',
      baseMag: 5.7,
      description: '자전축이 거의 옆으로 누워 있는 청록빛 얼음 거대 행성입니다.',
      el: {
        N: 74.0005 + 1.3978e-5 * d,
        i: 0.7733 + 1.9e-8 * d,
        w: 96.6612 + 3.0565e-5 * d,
        a: 19.18171 - 1.55e-8 * d,
        e: 0.047318 + 7.45e-9 * d,
        M: 142.5905,
        n: 0.011725806,
      },
    },
    {
      id: 'neptune',
      name: 'Neptune',
      koName: '해왕성',
      color: '#60a5fa',
      baseMag: 7.8,
      description: '태양계 가장 바깥쪽의 짙은 푸른색 얼음 거대 행성으로, 초속 500m가 넘는 강풍이 붑니다.',
      el: {
        N: 131.7806 + 3.0173e-5 * d,
        i: 1.77 - 2.55e-7 * d,
        w: 272.8461 - 6.027e-6 * d,
        a: 30.05826 + 3.313e-8 * d,
        e: 0.008606 + 2.15e-9 * d,
        M: 260.2471,
        n: 0.005995147,
      },
    },
  ];

  const results: PlanetPosition[] = [
    {
      id: 'sun',
      name: 'Sun',
      koName: '태양',
      type: 'sun',
      ra: sunEq.ra,
      dec: sunEq.dec,
      mag: -26.74,
      distanceAu: sunEq.dist,
      angularSizeArcsec: 1920,
      color: '#fff7d6',
      description: '태양계의 중심 항성입니다. 대기 산란을 끄면 낮에도 별과 행성의 위치를 함께 볼 수 있습니다.',
    },
    {
      id: 'moon',
      name: 'Moon',
      koName: '달',
      type: 'moon',
      ra: moonEq.ra,
      dec: moonEq.dec,
      mag: -12.7 * (0.4 + 0.6 * moonPhase),
      distanceAu: (moonEq.dist * 6371) / 149597870.7,
      phase: moonPhase,
      phaseName: getMoonPhaseName(moonPhase, elong, isWaxing),
      angularSizeArcsec: 1860,
      color: '#e5e7eb',
      description: '지구의 유일한 자연 위성입니다. 현재 달의 위상을 실시간으로 계산해 표현합니다.',
    },
  ];

  for (const p of planetsDef) {
    const [xh, yh, zh] = heliocentricEcliptic(p.el, d);
    const xg = xh + xs;
    const yg = yh + ys;
    const zg = zh;
    const eq = eclipticToEquatorial(xg, yg, zg, jd);
    results.push({
      id: p.id,
      name: p.name,
      koName: p.koName,
      type: 'planet',
      ra: eq.ra,
      dec: eq.dec,
      mag: p.baseMag,
      distanceAu: eq.dist,
      color: p.color,
      description: p.description,
    });
  }

  return results;
}

/** Simulated real-time positions for major artificial satellites & constellations */
export function computeSatellites(date: Date): SatelliteState[] {
  const t = date.getTime() / 1000;
  const sat = (
    id: string,
    name: string,
    koName: string,
    periodSec: number,
    phaseHr: number,
    incDeg: number,
    decPhase: number,
    mag: number,
    altitudeKm: number,
    speedKmS: number,
    description: string
  ): SatelliteState => ({
    id,
    name,
    koName,
    ra: normHours(((t / periodSec) * 24 + phaseHr) % 24),
    dec: Math.sin((t / periodSec) * Math.PI * 2 + decPhase) * incDeg,
    mag,
    altitudeKm,
    speedKmS,
    description,
  });

  return [
    // Space Stations
    sat('iss', 'ISS (Zarya)', '국제우주정거장 (ISS)', 5560, 4.2, 51.6, 0.0, -2.8, 418, 7.66, '약 92분 주기로 지구를 공전하는 인류 최대의 우주 정거장입니다.'),
    sat('tiangong', 'Tiangong', '톈궁 우주정거장', 5500, 19.5, 41.5, 2.7, -1.6, 392, 7.68, '지구 저궤도를 공전하는 모듈형 우주정거장입니다.'),

    // Space Telescopes
    sat('hst', 'Hubble (HST)', '허블 우주망원경', 5720, 13.7, 28.5, 1.4, 2.2, 535, 7.59, '1990년 발사되어 심원 천체를 촬영하는 광학 우주망원경입니다.'),
    sat('jwst', 'JWST', '제임스 웹 우주망원경', 86400, 10.5, 12.0, 0.8, 12.0, 1500000, 0.25, '태양-지구 L2 지점에 위치한 적외선 우주망원경입니다.'),
    sat('chandra', 'Chandra', '찬드라 X선 망원경', 228000, 2.1, 28.5, 3.1, 9.5, 65000, 1.8, '블랙홀과 초신성 잔해를 관측하는 X선 우주망원경입니다.'),

    // Korean Satellites
    sat('kompsat3', 'KOMPSAT-3 (Arirang-3)', '아리랑 3호', 5910, 7.8, 98.1, 0.9, 4.8, 685, 7.51, '대한민국의 고해상도 지구관측 다목적실용위성입니다.'),
    sat('gk2a', 'GEO-KOMPSAT-2A', '천리안 2A호 (기상위성)', 86164, 8.5, 0.1, 0.0, 11.2, 35786, 3.07, '한반도 상공 정지궤도에서 기상과 우주날씨를 관측하는 대한민국 위성입니다.'),
    sat('kplo', 'Danuri (KPLO)', '다누리 (달 궤도선)', 7080, 16.4, 18.0, 2.2, 13.5, 384400, 1.62, '대한민국 최초의 달 탐사선 다누리입니다.'),

    // Starlink Formation Train (5 visible satellites moving together)
    sat('sl-1', 'Starlink-1', '스타링크 편대 #1', 5740, 11.0, 53.0, 0.5, 3.1, 550, 7.59, 'SpaceX 저궤도 통신 위성 편대의 선두 위성입니다.'),
    sat('sl-2', 'Starlink-2', '스타링크 편대 #2', 5740, 10.65, 53.0, 0.42, 3.3, 550, 7.59, 'SpaceX 저궤도 통신 위성 편대입니다.'),
    sat('sl-3', 'Starlink-3', '스타링크 편대 #3', 5740, 10.3, 53.0, 0.34, 3.4, 550, 7.59, 'SpaceX 저궤도 통신 위성 편대입니다.'),
    sat('sl-4', 'Starlink-4', '스타링크 편대 #4', 5740, 9.95, 53.0, 0.26, 3.5, 550, 7.59, 'SpaceX 저궤도 통신 위성 편대입니다.'),
    sat('sl-5', 'Starlink-5', '스타링크 편대 #5', 5740, 9.6, 53.0, 0.18, 3.6, 550, 7.59, 'SpaceX 저궤도 통신 위성 편대의 후미 위성입니다.'),

    // Earth Observation / Weather / Navigation
    sat('noaa20', 'NOAA-20', 'NOAA-20 기상위성', 6090, 22.3, 98.7, 1.7, 4.1, 824, 7.44, '전 지구 기후와 구름을 관측하는 극궤도 기상위성입니다.'),
    sat('landsat9', 'Landsat 9', '랜드샛 9호', 5930, 15.1, 98.2, 4.0, 4.5, 705, 7.50, '지구의 지표면 변화를 추적하는 지구관측 위성입니다.'),
    sat('sentinel2a', 'Sentinel-2A', '센티넬 2A호', 6030, 0.9, 98.6, 2.5, 4.2, 786, 7.46, '유럽 우주국(ESA)의 광학 지구관측 위성입니다.'),
    sat('gps1', 'GPS IIF-1', 'GPS 항법위성', 43080, 6.2, 55.0, 1.2, 6.5, 20200, 3.87, '중궤도에서 전 지구 위치 정보를 제공하는 항법위성입니다.'),
    sat('galileo26', 'Galileo-26', '갈릴레오 항법위성', 50670, 18.0, 56.0, 3.3, 6.8, 23222, 3.67, '유럽연합의 고정밀 위성 항법 시스템(GNSS) 위성입니다.'),

    // Additional Science & Korean Fleet
    sat('tess', 'TESS', '테스 외계행성 망원경', 1188000, 3.4, 37.0, 0.6, 11.5, 108000, 1.2, '지구 근처 밝은 별 주위의 외계행성을 탐색하는 우주망원경입니다.'),
    sat('gaia', 'Gaia', '가이아 우주망원경', 86400, 14.8, 10.5, 1.9, 13.0, 1500000, 0.25, '우리 은하 18억 개 이상의 별 위치와 거리를 정밀 측정합니다.'),
    sat('fermi', 'Fermi', '페르미 감마선 망원경', 5760, 21.1, 25.6, 2.8, 5.2, 540, 7.59, '초신성과 블랙홀의 고에너지 감마선을 관측합니다.'),
    sat('kompsat5', 'KOMPSAT-5', '아리랑 5호 (레이더)', 5790, 5.2, 97.6, 1.4, 5.0, 550, 7.58, '전천후 영상레이더(SAR)를 탑재한 대한민국 지구관측 위성입니다.'),
    sat('cas500', 'CAS500-1', '차세대중형위성 1호', 5680, 12.6, 97.4, 2.3, 5.4, 497, 7.61, '대한민국 독자 기술로 개발된 국토·환경 관측 위성입니다.'),
    sat('iridium', 'Iridium NEXT-114', '이리듐 NEXT 통신위성', 6030, 8.9, 86.4, 0.3, 3.8, 780, 7.46, '전 지구 극궤도 위성통신망을 구성하는 위성입니다.'),
    sat('oneweb1', 'OneWeb-1', '원웹 통신위성 #1', 6540, 17.2, 87.9, 3.1, 5.6, 1200, 7.25, '극궤도 저궤도 인터넷 통신 위성입니다.'),
    sat('oneweb2', 'OneWeb-2', '원웹 통신위성 #2', 6540, 16.85, 87.9, 2.95, 5.7, 1200, 7.25, '극궤도 저궤도 인터넷 통신 위성입니다.'),
  ];
}

/** Convert B-V color index (-0.4..+2.0) to RGB string */
export function bvToRgb(bv: number): [number, number, number] {
  const t = Math.max(-0.4, Math.min(2.0, bv));
  let r = 255;
  let g = 255;
  let b = 255;

  if (t < 0.0) {
    const f = (t + 0.4) / 0.4;
    r = 155 + f * 35;
    g = 185 + f * 35;
    b = 255;
  } else if (t < 0.4) {
    const f = t / 0.4;
    r = 190 + f * 65;
    g = 220 + f * 35;
    b = 255;
  } else if (t < 0.8) {
    const f = (t - 0.4) / 0.4;
    r = 255;
    g = 255 - f * 22;
    b = 255 - f * 58;
  } else if (t < 1.3) {
    const f = (t - 0.8) / 0.5;
    r = 255;
    g = 233 - f * 48;
    b = 197 - f * 68;
  } else {
    const f = (t - 1.3) / 0.7;
    r = 255;
    g = 185 - f * 55;
    b = 129 - f * 55;
  }

  return [Math.round(r), Math.round(g), Math.round(b)];
}

export function formatRA(raHours: number): string {
  const h = Math.floor(normHours(raHours));
  const mFull = (normHours(raHours) - h) * 60;
  const m = Math.floor(mFull);
  const s = ((mFull - m) * 60).toFixed(1);
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${s.padStart(4, '0')}s`;
}

export function formatDec(decDeg: number): string {
  const sign = decDeg >= 0 ? '+' : '-';
  const abs = Math.abs(decDeg);
  const d = Math.floor(abs);
  const mFull = (abs - d) * 60;
  const m = Math.floor(mFull);
  const s = Math.round((mFull - m) * 60);
  return `${sign}${String(d).padStart(2, '0')}° ${String(m).padStart(2, '0')}' ${String(s).padStart(2, '0')}"`;
}

export function formatAzCardinal(azDeg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(normDeg(azDeg) / 22.5) % 16;
  return `${normDeg(azDeg).toFixed(1)}° (${dirs[idx]})`;
}
