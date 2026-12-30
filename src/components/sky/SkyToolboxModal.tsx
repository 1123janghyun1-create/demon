import React, { useState } from 'react';
import {
  X,
  CloudSun,
  Camera,
  BookOpen,
  NotebookPen,
  Users,
  Bot,
  Sliders,
  Send,
  Volume2,
  Square,
  Upload,
  Trash2,
  Radio,
  Sparkles,
  Calendar,
  Eye,
  BatteryCharging,
  Contrast,
  Navigation,
  Vibrate,
} from 'lucide-react';
import { ObserverLocation, SelectedSkyObject, SkySettings } from './skyTypes';
import {
  SkyWeatherData,
  EquipmentMode,
  PlannedTarget,
  getLimitingMagnitude,
} from './skyWeather';
import {
  CAMERA_SENSORS,
  FILTER_PRESETS,
  computeRecommendedExposure,
  GUIDED_TOURS,
  SKY_EVENTS,
  CULTURAL_LORE_MAP,
  GuidedTour,
} from './skyExtras';

export type ToolboxTab =
  | 'weather'
  | 'photo'
  | 'culture'
  | 'log'
  | 'party'
  | 'ai'
  | 'access';

export interface MosaicConfig {
  enabled: boolean;
  sensorId: string;
  focalLengthMm: number;
  cols: number;
  rows: number;
  overlapPct: number;
  filterId: 'broadband' | 'uhc' | 'dual' | 'ha';
}

export interface ObservationLogEntry {
  id: string;
  date: string;
  targetName: string;
  equipment: string;
  visibility: '잘 보임' | '희미함' | '안 보임';
  weatherSummary: string;
  note: string;
}

export interface SkyAiMessage {
  role: 'user' | 'assistant';
  text: string;
  fallback?: boolean;
}

interface SkyToolboxPanelProps {
  tab: ToolboxTab;
  onChangeTab: (t: ToolboxTab) => void;
  onClose: () => void;
  location: ObserverLocation;
  settings: SkySettings;
  onUpdateSettings: (patch: Partial<SkySettings>) => void;
  weather: SkyWeatherData | null;
  weatherLoading: boolean;
  onRefreshWeather: () => void;
  equipment: EquipmentMode;
  onChangeEquipment: (eq: EquipmentMode) => void;
  moonPhase: number;
  tonightPlan: PlannedTarget[];
  onFocusTarget: (target: { id: string; type: SelectedSkyObject['type']; name: string; koName: string; ra: number; dec: number; mag?: number }) => void;
  horizonPhotoUrl: string | null;
  onUploadHorizonPhoto: (url: string | null) => void;
  showCloudOverlay: boolean;
  onToggleCloudOverlay: () => void;
  mosaic: MosaicConfig;
  onChangeMosaic: (m: MosaicConfig) => void;
  selected: SelectedSkyObject | null;
  cultureMode: 'western' | 'eastern';
  onChangeCultureMode: (mode: 'western' | 'eastern') => void;
  onJumpToEvent: (dateIso: string, targetId?: string) => void;
  activeTourId: string | null;
  tourStopIdx: number;
  onStartTour: (tour: GuidedTour) => void;
  onStopTour: () => void;
  logs: ObservationLogEntry[];
  onAddLog: (entry: Omit<ObservationLogEntry, 'id' | 'date'>) => void;
  onDeleteLog: (id: string) => void;
  partyRoom: string;
  partyConnected: boolean;
  partyIsHost: boolean;
  partyMembersCount: number;
  onJoinParty: (room: string, asHost: boolean) => void;
  onLeaveParty: () => void;
  onBroadcastLaser: () => void;
  aiMessages: SkyAiMessage[];
  aiLoading: boolean;
  onAskAi: (q: string) => void;
  uiMode: 'beginner' | 'expert';
  onChangeUiMode: (m: 'beginner' | 'expert') => void;
  lowPower: boolean;
  onToggleLowPower: () => void;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  bigTouch: boolean;
  onToggleBigTouch: () => void;
  radarGuide: boolean;
  onToggleRadarGuide: () => void;
  arEnabled: boolean;
  onToggleAr: () => void;
  arCalOffsetAz: number;
  onCalibrateAr: () => void;
}

const TABS: Array<{ id: ToolboxTab; label: string; icon: React.ReactNode }> = [
  { id: 'weather', label: '날씨·플래너', icon: <CloudSun className="w-3.5 h-3.5" /> },
  { id: 'photo', label: '천체사진', icon: <Camera className="w-3.5 h-3.5" /> },
  { id: 'culture', label: '투어·문화', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { id: 'log', label: '관측일지', icon: <NotebookPen className="w-3.5 h-3.5" /> },
  { id: 'party', label: '스타파티', icon: <Users className="w-3.5 h-3.5" /> },
  { id: 'ai', label: 'AI 도우미', icon: <Bot className="w-3.5 h-3.5" /> },
  { id: 'access', label: '모드·AR', icon: <Sliders className="w-3.5 h-3.5" /> },
];

export const SkyToolboxPanel: React.FC<SkyToolboxPanelProps> = (props) => {
  const {
    tab,
    onChangeTab,
    onClose,
    location,
    settings,
    onUpdateSettings,
    weather,
    weatherLoading,
    onRefreshWeather,
    equipment,
    onChangeEquipment,
    moonPhase,
    tonightPlan,
    onFocusTarget,
    horizonPhotoUrl,
    onUploadHorizonPhoto,
    showCloudOverlay,
    onToggleCloudOverlay,
    mosaic,
    onChangeMosaic,
    selected,
    cultureMode,
    onChangeCultureMode,
    onJumpToEvent,
    activeTourId,
    tourStopIdx,
    onStartTour,
    onStopTour,
    logs,
    onAddLog,
    onDeleteLog,
    partyRoom,
    partyConnected,
    partyIsHost,
    partyMembersCount,
    onJoinParty,
    onLeaveParty,
    onBroadcastLaser,
    aiMessages,
    aiLoading,
    onAskAi,
    uiMode,
    onChangeUiMode,
    lowPower,
    onToggleLowPower,
    highContrast,
    onToggleHighContrast,
    bigTouch,
    onToggleBigTouch,
    radarGuide,
    onToggleRadarGuide,
    arEnabled,
    onToggleAr,
    arCalOffsetAz,
    onCalibrateAr,
  } = props;

  const [aiInput, setAiInput] = useState('');
  const [logNote, setLogNote] = useState('');
  const [logVis, setLogVis] = useState<'잘 보임' | '희미함' | '안 보임'>('잘 보임');
  const [roomInput, setRoomInput] = useState(partyRoom || 'DEMO-SKY');
  const [seestarStatus, setSeestarStatus] = useState<'idle' | 'searching' | 'connected'>('idle');

  const sensor = CAMERA_SENSORS.find((s) => s.id === mosaic.sensorId) || CAMERA_SENSORS[0];
  const filter = FILTER_PRESETS.find((f) => f.id === mosaic.filterId) || FILTER_PRESETS[0];
  const singleFovW = (2 * Math.atan(sensor.widthMm / (2 * mosaic.focalLengthMm)) * 180) / Math.PI;
  const singleFovH = (2 * Math.atan(sensor.heightMm / (2 * mosaic.focalLengthMm)) * 180) / Math.PI;
  const totalFovW = singleFovW * (mosaic.cols - (mosaic.cols - 1) * (mosaic.overlapPct / 100));
  const totalFovH = singleFovH * (mosaic.rows - (mosaic.rows - 1) * (mosaic.overlapPct / 100));
  const expRec = computeRecommendedExposure(selected?.mag ?? 5.5, settings.bortle, filter);
  const limMag = getLimitingMagnitude(settings.bortle, equipment, moonPhase);

  const handleHorizonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadHorizonPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed right-3 sm:right-4 top-16 sm:top-20 bottom-20 z-35 w-[340px] sm:w-[370px] max-w-[calc(100vw-24px)] rounded-2xl bg-slate-950/92 border border-white/15 backdrop-blur-xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between gap-2 bg-gradient-to-r from-sky-500/15 to-transparent">
        <div className="flex items-center gap-2 text-xs font-extrabold text-white">
          <Sparkles className="w-4 h-4 text-sky-300" />
          <span>demonstSKY 관측 도구함</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Horizontal Tab Bar */}
      <div className="flex gap-1 overflow-x-auto px-2 py-2 border-b border-white/10 scrollbar-thin shrink-0">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onChangeTab(t.id)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-sky-500 text-slate-950'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-xs">
        {/* 1. WEATHER, LIGHT POLLUTION & PLANNER */}
        {tab === 'weather' && (
          <>
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">{location.koName} 실시간 관측 날씨</span>
                <button
                  type="button"
                  onClick={onRefreshWeather}
                  className="text-[10.5px] px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-200 hover:bg-sky-500/30 cursor-pointer"
                >
                  {weatherLoading ? '불러오는 중...' : '새로고침'}
                </button>
              </div>
              {weather ? (
                <>
                  <div className="grid grid-cols-3 gap-1.5 text-center">
                    <div className="rounded-lg bg-black/30 p-2">
                      <div className="text-[10px] text-slate-400">총 구름</div>
                      <div className="font-mono font-bold text-sky-200">{weather.current.cloudTotal}%</div>
                    </div>
                    <div className="rounded-lg bg-black/30 p-2">
                      <div className="text-[10px] text-slate-400">습도</div>
                      <div className="font-mono font-bold text-white">{weather.current.humidity}%</div>
                    </div>
                    <div className="rounded-lg bg-black/30 p-2">
                      <div className="text-[10px] text-slate-400">바람</div>
                      <div className="font-mono font-bold text-white">{weather.current.windKmh}km/h</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-center text-[10.5px]">
                    <div className="rounded-lg bg-white/5 p-1.5">하층운 {weather.current.cloudLow}%</div>
                    <div className="rounded-lg bg-white/5 p-1.5">중층운 {weather.current.cloudMid}%</div>
                    <div className="rounded-lg bg-white/5 p-1.5">상층운 {weather.current.cloudHigh}%</div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] pt-1">
                    <span>투명도: {'★'.repeat(weather.current.transparency)}{'☆'.repeat(5 - weather.current.transparency)}</span>
                    <span>시잉: {'★'.repeat(weather.current.seeing)}{'☆'.repeat(5 - weather.current.seeing)}</span>
                  </div>
                  <label className="flex items-center justify-between pt-1 cursor-pointer">
                    <span className="text-slate-300">하늘 지도에 구름 레이어 겹쳐보기</span>
                    <input
                      type="checkbox"
                      checked={showCloudOverlay}
                      onChange={onToggleCloudOverlay}
                      className="accent-sky-400"
                    />
                  </label>
                </>
              ) : (
                <div className="text-slate-400 text-[11px]">실시간 Open-Meteo 기상 정보를 조회 중입니다...</div>
              )}
            </div>

            {/* Equipment + Limiting Magnitude */}
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">보유 장비 & 한계등급</span>
                <span className="font-mono text-sky-300">약 {limMag.toFixed(1)}m</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'naked' as const, label: '맨눈' },
                  { id: 'binocular' as const, label: '쌍안경' },
                  { id: 'telescope' as const, label: '망원경' },
                ].map((eq) => (
                  <button
                    key={eq.id}
                    type="button"
                    onClick={() => onChangeEquipment(eq.id)}
                    className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer border ${
                      equipment === eq.id
                        ? 'bg-sky-500/30 border-sky-400 text-white'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    {eq.label}
                  </button>
                ))}
              </div>
              <div className="text-[10.5px] text-slate-400">
                광해 Bortle {settings.bortle} · 달 조도 {Math.round(moonPhase * 100)}% 기준 자동 필터링됨
              </div>
            </div>

            {/* Horizon Obstacle Photo Overlay */}
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">지평선 장애물 사진 얹기</span>
                {horizonPhotoUrl && (
                  <button
                    type="button"
                    onClick={() => onUploadHorizonPhoto(null)}
                    className="text-[10.5px] text-rose-300 hover:text-rose-200 cursor-pointer"
                  >
                    제거
                  </button>
                )}
              </div>
              <label className="flex items-center justify-center gap-1.5 py-2 rounded-lg border border-dashed border-white/25 hover:border-sky-400 cursor-pointer text-[11px] text-slate-300">
                <Upload className="w-3.5 h-3.5" />
                <span>{horizonPhotoUrl ? '다른 파노라마 사진 선택' : '산·건물 시야 사진 업로드'}</span>
                <input type="file" accept="image/*" onChange={handleHorizonUpload} className="hidden" />
              </label>
            </div>

            {/* Tonight's Auto-generated Schedule */}
            <div className="space-y-1.5">
              <div className="font-bold text-amber-300">오늘 밤 추천 관측 시간표</div>
              {tonightPlan.length === 0 ? (
                <div className="p-3 rounded-xl bg-white/5 text-slate-400 text-[11px]">
                  현재 지평선 위에 관측 가능한 추천 천체가 적습니다. 시간을 밤으로 바꿔보세요.
                </div>
              ) : (
                tonightPlan.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      onFocusTarget({
                        id: item.id,
                        type: item.type,
                        name: item.name,
                        koName: item.koName,
                        ra: item.ra,
                        dec: item.dec,
                        mag: item.mag,
                      })
                    }
                    className="w-full p-2.5 rounded-xl bg-white/5 hover:bg-sky-500/15 border border-white/10 text-left flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">
                        <span className="text-sky-300 font-mono mr-1.5">{item.bestTime}</span>
                        {item.koName}
                      </div>
                      <div className="text-[10.5px] text-slate-400 truncate">
                        고도 {Math.round(item.alt)}° · {item.tip}
                      </div>
                    </div>
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-bold text-[10.5px]">
                      {item.score}점
                    </span>
                  </button>
                ))
              )}
            </div>
          </>
        )}

        {/* 2. ASTROPHOTOGRAPHY, MOSAIC & FILTER SIM */}
        {tab === 'photo' && (
          <>
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">원탭 화각·모자이크 프레임</span>
                <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mosaic.enabled}
                    onChange={(e) => onChangeMosaic({ ...mosaic, enabled: e.target.checked })}
                    className="accent-sky-400"
                  />
                  <span>화면 표시</span>
                </label>
              </div>

              <select
                value={mosaic.sensorId}
                onChange={(e) => onChangeMosaic({ ...mosaic, sensorId: e.target.value })}
                className="w-full rounded-lg bg-slate-900 border border-white/15 px-2.5 py-2 text-xs text-white"
              >
                {CAMERA_SENSORS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-slate-300">초점거리</span>
                  <span className="font-mono text-sky-300">{mosaic.focalLengthMm}mm</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={2000}
                  step={10}
                  value={mosaic.focalLengthMm}
                  onChange={(e) => onChangeMosaic({ ...mosaic, focalLengthMm: Number(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1 text-[10.5px] text-slate-300">
                  <span>가로(열)</span>
                  <input
                    type="number"
                    min={1}
                    max={4}
                    value={mosaic.cols}
                    onChange={(e) => onChangeMosaic({ ...mosaic, cols: Math.max(1, Math.min(4, Number(e.target.value) || 1)) })}
                    className="w-full rounded-lg bg-slate-900 border border-white/15 px-2 py-1 text-white font-mono"
                  />
                </label>
                <label className="space-y-1 text-[10.5px] text-slate-300">
                  <span>세로(행)</span>
                  <input
                    type="number"
                    min={1}
                    max={4}
                    value={mosaic.rows}
                    onChange={(e) => onChangeMosaic({ ...mosaic, rows: Math.max(1, Math.min(4, Number(e.target.value) || 1)) })}
                    className="w-full rounded-lg bg-slate-900 border border-white/15 px-2 py-1 text-white font-mono"
                  />
                </label>
                <label className="space-y-1 text-[10.5px] text-slate-300">
                  <span>겹침(%)</span>
                  <input
                    type="number"
                    min={5}
                    max={40}
                    value={mosaic.overlapPct}
                    onChange={(e) => onChangeMosaic({ ...mosaic, overlapPct: Math.max(5, Math.min(40, Number(e.target.value) || 15)) })}
                    className="w-full rounded-lg bg-slate-900 border border-white/15 px-2 py-1 text-white font-mono"
                  />
                </label>
              </div>

              <div className="rounded-lg bg-black/30 p-2 text-[11px] font-mono text-sky-200 flex justify-between">
                <span>단일 화각: {singleFovW.toFixed(1)}°×{singleFovH.toFixed(1)}°</span>
                <span>모자이크: {totalFovW.toFixed(1)}°×{totalFovH.toFixed(1)}°</span>
              </div>
            </div>

            {/* Filter & Exposure Calculator */}
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2.5">
              <div className="font-bold text-white">노출·필터 시뮬레이션</div>
              <div className="grid grid-cols-2 gap-1.5">
                {FILTER_PRESETS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onChangeMosaic({ ...mosaic, filterId: f.id })}
                    className={`p-2 rounded-lg border text-left text-[10.5px] cursor-pointer ${
                      mosaic.filterId === f.id
                        ? 'bg-rose-500/20 border-rose-400 text-white'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    <div className="font-bold">{f.label}</div>
                    <div className="text-[9.5px] text-slate-400 line-clamp-1">{f.desc}</div>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded-lg bg-black/30 p-2">
                  <div className="text-[10px] text-slate-400">권장 ISO</div>
                  <div className="font-mono font-bold text-amber-300">{expRec.iso}</div>
                </div>
                <div className="rounded-lg bg-black/30 p-2">
                  <div className="text-[10px] text-slate-400">1장 노출</div>
                  <div className="font-mono font-bold text-white">{expRec.subExposureSec}초</div>
                </div>
                <div className="rounded-lg bg-black/30 p-2">
                  <div className="text-[10px] text-slate-400">권장 장수</div>
                  <div className="font-mono font-bold text-emerald-300">{expRec.frames}장</div>
                </div>
              </div>
              <div className="text-[10.5px] text-slate-400 text-center">
                총 통합 노출 약 <strong className="text-white">{expRec.totalMinutes}분</strong> (Bortle {settings.bortle} 기준)
              </div>
            </div>

            {/* Smart Telescope Quick Connect */}
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2">
              <div className="font-bold text-white flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-sky-300" />
                <span>스마트 망원경 직결 (Seestar / ASCOM)</span>
              </div>
              <p className="text-[10.5px] text-slate-400">
                같은 Wi-Fi 네트워크의 Seestar S50 / 무선 마운트에 연결해 선택 천체로 GoTo 이동합니다.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSeestarStatus('searching');
                  setTimeout(() => setSeestarStatus('connected'), 900);
                }}
                className={`w-full py-2 rounded-lg text-xs font-bold cursor-pointer ${
                  seestarStatus === 'connected'
                    ? 'bg-emerald-500/25 border border-emerald-400 text-emerald-200'
                    : 'bg-sky-500/20 border border-sky-400/40 text-sky-200 hover:bg-sky-500/30'
                }`}
              >
                {seestarStatus === 'idle' && '주변 스마트 망원경 스캔'}
                {seestarStatus === 'searching' && '장치 검색 중...'}
                {seestarStatus === 'connected' && '시뮬레이션 마운트 연동 준비됨'}
              </button>
            </div>
          </>
        )}

        {/* 3. AUDIO TOURS, CULTURE & EVENTS */}
        {tab === 'culture' && (
          <>
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2">
              <div className="font-bold text-white">문화권별 별자리 표기</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeCultureMode('western')}
                  className={`py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                    cultureMode === 'western'
                      ? 'bg-sky-500/30 border-sky-400 text-white'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  서양 별자리 (IAU)
                </button>
                <button
                  type="button"
                  onClick={() => onChangeCultureMode('eastern')}
                  className={`py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                    cultureMode === 'eastern'
                      ? 'bg-amber-500/30 border-amber-400 text-amber-100'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  동아시아·한국 전통
                </button>
              </div>
              {cultureMode === 'eastern' && (
                <div className="max-h-36 overflow-y-auto space-y-1.5 pt-1">
                  {Object.values(CULTURAL_LORE_MAP).map((lore) => (
                    <div key={lore.id} className="rounded-lg bg-black/30 p-2">
                      <div className="font-bold text-amber-200 text-[11px]">
                        {lore.koreanName} <span className="text-slate-400 font-normal">({lore.system})</span>
                      </div>
                      <p className="text-[10px] text-slate-300 mt-0.5 leading-relaxed">{lore.meaning}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="font-bold text-sky-300 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5" />
                <span>음성 오디오 별자리 투어</span>
              </div>
              {GUIDED_TOURS.map((tour) => {
                const isActive = activeTourId === tour.id;
                return (
                  <div key={tour.id} className="rounded-xl bg-white/5 border border-white/10 p-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">{tour.title}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {isActive ? `진행 중 (${tourStopIdx + 1}/${tour.stops.length})` : tour.subtitle}
                      </div>
                    </div>
                    {isActive ? (
                      <button
                        type="button"
                        onClick={onStopTour}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-500/80 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Square className="w-3 h-3" />
                        중지
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onStartTour(tour)}
                        className="px-2.5 py-1.5 rounded-lg bg-sky-500/25 border border-sky-400/40 text-sky-200 text-[11px] font-bold cursor-pointer shrink-0"
                      >
                        투어 시작
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="space-y-1.5">
              <div className="font-bold text-amber-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>천체 이벤트 & 역사적 재현</span>
              </div>
              {SKY_EVENTS.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onJumpToEvent(ev.dateIso, ev.targetId)}
                  className="w-full p-2.5 rounded-xl bg-white/5 hover:bg-amber-500/15 border border-white/10 text-left cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white text-[11.5px]">{ev.title}</span>
                    <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded-full bg-white/10 text-sky-200 shrink-0">
                      {ev.dateLabel}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">{ev.description}</p>
                </button>
              ))}
            </div>
          </>
        )}

        {/* 4. OBSERVATION LOG */}
        {tab === 'log' && (
          <>
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2">
              <div className="font-bold text-white">새 관측 일지 기록</div>
              <div className="text-[11px] text-sky-300">
                대상: {selected ? `${selected.koName} (${selected.name})` : '하늘에서 천체를 먼저 선택하거나 직접 기록'}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['잘 보임', '희미함', '안 보임'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setLogVis(v)}
                    className={`py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      logVis === v
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                placeholder="관측 메모 (예: 오리온 대성운 중심부가 쌍안경으로 또렷하게 보임)"
                value={logNote}
                onChange={(e) => setLogNote(e.target.value)}
                className="w-full rounded-lg bg-slate-900 border border-white/15 p-2 text-xs text-white focus:outline-none focus:border-sky-400"
              />
              <button
                type="button"
                onClick={() => {
                  onAddLog({
                    targetName: selected?.koName || '자유 관측',
                    equipment: equipment === 'naked' ? '맨눈' : equipment === 'binocular' ? '쌍안경' : '천체망원경',
                    visibility: logVis,
                    weatherSummary: weather ? `구름 ${weather.current.cloudTotal}% · 습도 ${weather.current.humidity}%` : '기록됨',
                    note: logNote.trim() || '맑은 하늘에서 관측 완료',
                  });
                  setLogNote('');
                }}
                className="w-full py-2 rounded-lg bg-sky-500 text-slate-950 font-bold text-xs cursor-pointer"
              >
                일지 저장하기
              </button>
            </div>

            <div className="space-y-2">
              {logs.length === 0 ? (
                <div className="p-4 text-center text-slate-400 text-[11px] bg-white/5 rounded-xl">
                  아직 기록된 관측 일지가 없습니다.
                </div>
              ) : (
                logs.map((entry) => (
                  <div key={entry.id} className="rounded-xl bg-white/5 border border-white/10 p-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-white">{entry.targetName}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                          {entry.visibility}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteLog(entry.id)}
                          className="text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {entry.date} · {entry.equipment} · {entry.weatherSummary}
                    </div>
                    <p className="text-[11px] text-slate-200">{entry.note}</p>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {/* 5. REAL-TIME STAR PARTY */}
        {tab === 'party' && (
          <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-3">
            <div className="font-bold text-white">실시간 스타파티 동기화</div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              같은 방 코드로 접속하면 진행자가 가리키는 별자리·레이저 포인터 위치가 모두에게 실시간으로 동기화됩니다. (Supabase Realtime)
            </p>
            {!partyConnected ? (
              <div className="space-y-2">
                <input
                  type="text"
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
                  placeholder="방 코드 (예: DEMO-SKY)"
                  className="w-full rounded-lg bg-slate-900 border border-white/15 px-3 py-2 font-mono text-sm text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onJoinParty(roomInput || 'DEMO-SKY', true)}
                    className="py-2 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    진행자로 방 열기
                  </button>
                  <button
                    type="button"
                    onClick={() => onJoinParty(roomInput || 'DEMO-SKY', false)}
                    className="py-2 rounded-lg bg-sky-500/25 border border-sky-400 text-sky-100 font-bold text-xs cursor-pointer"
                  >
                    참여자로 입장
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="rounded-lg bg-emerald-500/15 border border-emerald-400/40 p-2.5 text-[11px] space-y-1">
                  <div className="font-bold text-emerald-200">
                    방 연결됨: <span className="font-mono">{partyRoom}</span>
                  </div>
                  <div className="text-slate-300">
                    역할: {partyIsHost ? '진행자 (호스트)' : '참여자'} · 동기화 상태 활성 ({partyMembersCount || 1}명)
                  </div>
                </div>
                {partyIsHost && (
                  <button
                    type="button"
                    onClick={onBroadcastLaser}
                    className="w-full py-2.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs cursor-pointer"
                  >
                    현재 시야 & 레이저 포인터 모두에게 쏘기
                  </button>
                )}
                <button
                  type="button"
                  onClick={onLeaveParty}
                  className="w-full py-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  방 나가기
                </button>
              </div>
            )}
          </div>
        )}

        {/* 6. CONVERSATIONAL AI ASSISTANT (Gemini 2.5 Flash) */}
        {tab === 'ai' && (
          <div className="flex flex-col h-full min-h-[360px] gap-2.5">
            <div className="text-[10.5px] text-sky-300 flex items-center gap-1.5">
              <Bot className="w-3.5 h-3.5" />
              <span>Gemini 2.5 Flash 기반 실시간 하늘 도우미</span>
            </div>

            <div className="flex flex-wrap gap-1">
              {[
                '지금 머리 위에 밝은 주황색 별이 뭐야?',
                '오늘 초보자가 맨눈으로 볼 만한 천체 추천해줘',
                '오늘 밤 날씨 관측하기 어때?',
              ].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => onAskAi(sample)}
                  className="text-[10px] px-2 py-1 rounded-full bg-white/10 hover:bg-sky-500/25 text-slate-200 cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 rounded-xl bg-black/30 p-2.5 border border-white/10 max-h-[300px]">
              {aiMessages.map((m, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl text-[11.5px] leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-sky-500/25 text-sky-50 ml-6'
                      : 'bg-white/10 text-slate-100 mr-4'
                  }`}
                >
                  {m.text}
                </div>
              ))}
              {aiLoading && (
                <div className="p-2.5 rounded-xl bg-white/10 text-slate-300 text-[11px] animate-pulse mr-8">
                  하늘을 살피며 답변을 작성 중입니다...
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const q = aiInput.trim();
                if (!q || aiLoading) return;
                onAskAi(q);
                setAiInput('');
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="밤하늘에 대해 무엇이든 물어보세요..."
                className="flex-1 rounded-xl bg-slate-900 border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                disabled={aiLoading || !aiInput.trim()}
                className="px-3 rounded-xl bg-sky-500 text-slate-950 font-bold disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}

        {/* 7. MODE, AR, AUDIO/HAPTIC & ACCESSIBILITY */}
        {tab === 'access' && (
          <div className="space-y-2.5">
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2">
              <div className="font-bold text-white">UI 난이도 모드</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeUiMode('beginner')}
                  className={`py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                    uiMode === 'beginner'
                      ? 'bg-sky-500/30 border-sky-400 text-white'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  입문자 모드
                </button>
                <button
                  type="button"
                  onClick={() => onChangeUiMode('expert')}
                  className={`py-2 rounded-lg text-xs font-bold border cursor-pointer ${
                    uiMode === 'expert'
                      ? 'bg-indigo-500/30 border-indigo-400 text-white'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  전문가 모드
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2.5">
              <div className="font-bold text-white">모바일 AR · 길잡이</div>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="flex items-center gap-1.5 text-slate-200"><Navigation className="w-3.5 h-3.5 text-sky-300" />AR 나침반/자이로 연동</span>
                <input type="checkbox" checked={arEnabled} onChange={onToggleAr} className="accent-sky-400" />
              </label>
              {arEnabled && (
                <button
                  type="button"
                  onClick={onCalibrateAr}
                  className="w-full py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-200 text-[11px] font-bold cursor-pointer"
                >
                  현재 선택 천체 기준으로 방위 보정 (오프셋 {arCalOffsetAz.toFixed(1)}°)
                </button>
              )}
              <label className="flex items-center justify-between cursor-pointer">
                <span className="flex items-center gap-1.5 text-slate-200"><Vibrate className="w-3.5 h-3.5 text-amber-300" />진동·소리 길잡이 (선택 천체)</span>
                <input type="checkbox" checked={radarGuide} onChange={onToggleRadarGuide} className="accent-amber-400" />
              </label>
            </div>

            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2.5">
              <div className="font-bold text-white">야간 · 배터리 · 접근성</div>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="flex items-center gap-1.5 text-slate-200"><Eye className="w-3.5 h-3.5 text-rose-400" />야간 적색 보호 모드</span>
                <input type="checkbox" checked={settings.nightMode} onChange={() => onUpdateSettings({ nightMode: !settings.nightMode })} className="accent-rose-400" />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="flex items-center gap-1.5 text-slate-200"><BatteryCharging className="w-3.5 h-3.5 text-emerald-300" />배터리 절약 (저전력 렌더링)</span>
                <input type="checkbox" checked={lowPower} onChange={onToggleLowPower} className="accent-emerald-400" />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="flex items-center gap-1.5 text-slate-200"><Contrast className="w-3.5 h-3.5 text-yellow-300" />색약/저시력 고대비 모드</span>
                <input type="checkbox" checked={highContrast} onChange={onToggleHighContrast} className="accent-yellow-400" />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-slate-200">큰 터치 버튼 모드</span>
                <input type="checkbox" checked={bigTouch} onChange={onToggleBigTouch} className="accent-sky-400" />
              </label>
            </div>

            <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1 text-[10.5px] text-slate-400">
              <div className="font-bold text-slate-200">오프라인 카탈로그 & 동기화</div>
              <div>기본 카탈로그(별 2,200+ / DSO 17 / 별자리 22) 로컬 내장 완료 · 오프라인 즉시 동작</div>
              <div>설정·관측일지·위치 기기 저장 자동 유지</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
