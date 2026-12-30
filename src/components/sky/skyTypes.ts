export type CelestialType =
  | 'star'
  | 'planet'
  | 'sun'
  | 'moon'
  | 'dso'
  | 'constellation'
  | 'satellite';

export interface StarEntry {
  id: string;
  name: string;
  koName: string;
  bayer?: string;
  constellation?: string;
  ra: number; // Right Ascension in hours (0..24)
  dec: number; // Declination in degrees (-90..+90)
  mag: number; // Apparent visual magnitude
  bv: number; // B-V color index (-0.4 blue .. +2.0 red)
  spectral?: string;
  distanceLy?: number;
  description?: string;
}

export interface ConstellationEntry {
  id: string;
  abbr: string;
  name: string; // Latin/English
  koName: string;
  ra: number; // Label anchor RA (hours)
  dec: number; // Label anchor Dec (degrees)
  lines: [string, string][]; // pairs of StarEntry IDs
  artColor?: string;
  description?: string;
}

export interface DsoEntry {
  id: string;
  catalog: string; // e.g. 'M31', 'M42'
  name: string;
  koName: string;
  type: 'galaxy' | 'nebula' | 'cluster' | 'planetary' | 'supernova';
  typeLabel: string;
  ra: number; // hours
  dec: number; // degrees
  mag: number;
  sizeArcmin: number;
  distanceLy?: string;
  constellation?: string;
  color: string;
  description: string;
}

export interface PlanetPosition {
  id: string;
  name: string;
  koName: string;
  type: 'sun' | 'moon' | 'planet';
  ra: number; // hours
  dec: number; // degrees
  mag: number;
  distanceAu: number;
  phase?: number; // 0..1 illumination
  phaseName?: string;
  angularSizeArcsec?: number;
  color: string;
  description: string;
  radiusPx?: number;
}

export interface SatelliteState {
  id: string;
  name: string;
  koName: string;
  ra: number;
  dec: number;
  mag: number;
  altitudeKm: number;
  speedKmS: number;
  description: string;
}

export interface ObserverLocation {
  name: string;
  koName: string;
  country: string;
  lat: number; // degrees (-90..90)
  lon: number; // degrees (-180..180)
  elevation?: number;
}

export interface SkySettings {
  constellations: boolean;
  constellationArt: boolean;
  atmosphere: boolean;
  landscape: boolean;
  azimuthalGrid: boolean;
  equatorialGrid: boolean;
  ecliptic: boolean;
  meridian: boolean;
  dsos: boolean;
  nightMode: boolean;
  satellites: boolean;
  labels: boolean;
  bortle: number; // 1 (darkest) .. 9 (inner city)
  starScale: number; // 0.6 .. 1.6
}

export interface SelectedSkyObject {
  id: string;
  type: CelestialType;
  name: string;
  koName: string;
  subtitle: string;
  ra: number;
  dec: number;
  az: number;
  alt: number;
  mag?: number;
  distance?: string;
  spectral?: string;
  constellation?: string;
  phase?: number;
  phaseName?: string;
  altitudeKm?: number;
  speedKmS?: number;
  description?: string;
  color?: string;
}

export interface SearchableSkyObject {
  id: string;
  type: CelestialType;
  name: string;
  koName: string;
  subtitle: string;
  ra: number;
  dec: number;
  mag?: number;
  searchKey: string;
}
