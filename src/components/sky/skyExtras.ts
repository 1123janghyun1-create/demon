export interface CulturalLore {
  id: string;
  western: string;
  koreanName: string;
  system: '삼원(三垣)' | '이십팔수(二十八宿)' | '한국 전통';
  meaning: string;
}

/** East Asian / Korean Traditional Star Lore mapping to constellation IDs */
export const CULTURAL_LORE_MAP: Record<string, CulturalLore> = {
  umi: {
    id: 'umi',
    western: 'Ursa Minor',
    koreanName: '자미원 · 북극오성',
    system: '삼원(三垣)',
    meaning: '하늘의 천자가 거처하는 궁궐인 자미원의 중심별로, 임금과 방위의 기준을 상징했습니다.',
  },
  uma: {
    id: 'uma',
    western: 'Ursa Major',
    koreanName: '북두칠성 (칠성신앙)',
    system: '한국 전통',
    meaning: '한국 전통에서 수명과 복을 관장하는 칠성(탐랑·거문·녹존·문곡·염정·무곡·파군)으로 숭배되었습니다.',
  },
  ori: {
    id: 'ori',
    western: 'Orion',
    koreanName: '삼수 (參宿 · 삼태성)',
    system: '이십팔수(二十八宿)',
    meaning: '서방 백호 칠수의 마지막 별자리로, 오리온 벨트의 세 별은 장수·복록·수명을 뜻하는 삼태성으로 불렸습니다.',
  },
  lyr: {
    id: 'lyr',
    western: 'Lyra',
    koreanName: '직녀성 (織女星)',
    system: '한국 전통',
    meaning: '칠월칠석에 은하수를 사이에 두고 견우(알타이르)와 만나는 아름다운 전설의 별입니다.',
  },
  aql: {
    id: 'aql',
    western: 'Aquila',
    koreanName: '견우성 (牽牛星)',
    system: '한국 전통',
    meaning: '소를 모는 청년의 별로, 직녀성과 함께 한국에서 가장 사랑받는 여름철 별 이야기입니다.',
  },
  sco: {
    id: 'sco',
    western: 'Scorpius',
    koreanName: '심수 · 방수 (동방 청룡)',
    system: '이십팔수(二十八宿)',
    meaning: '동방 청룡의 심장에 해당하는 별자리로 안타레스는 ‘대화(大火)’라 불리며 농사철의 기준이 되었습니다.',
  },
  sgr: {
    id: 'sgr',
    western: 'Sagittarius',
    koreanName: '두수 · 남두육성',
    system: '이십팔수(二十八宿)',
    meaning: '북두칠성이 죽음을 관장한다면 남두육성은 탄생과 삶을 기록하는 별로 여겨졌습니다.',
  },
  tau: {
    id: 'tau',
    western: 'Taurus',
    koreanName: '묘수 · 좀생이별 (플레이아데스)',
    system: '이십팔수(二十八宿)',
    meaning: '농경사회에서 좀생이별의 위치로 한 해 풍년과 흉년을 점쳤던 유서 깊은 별무리입니다.',
  },
  leo: {
    id: 'leo',
    western: 'Leo',
    koreanName: '헌원 (軒轅 · 태미원)',
    system: '삼원(三垣)',
    meaning: '봄철 밤하늘 남쪽의 중심 태미원 부근에서 왕실의 위엄과 계절의 변화를 알렸습니다.',
  },
  cas: {
    id: 'cas',
    western: 'Cassiopeia',
    koreanName: '왕량 (王良)',
    system: '한국 전통',
    meaning: '하늘의 마차를 모는 마부로 여겨졌으며, 북극성을 찾는 중요한 길잡이 별자리입니다.',
  },
  cyg: {
    id: 'cyg',
    western: 'Cygnus',
    koreanName: '천진 (天津 · 은하수 나루터)',
    system: '한국 전통',
    meaning: '은하수를 건너는 나루터(다리)로, 까치와 까마귀가 놓은 오작교를 떠올리게 합니다.',
  },
};

export interface SkyEvent {
  id: string;
  dateIso: string;
  dateLabel: string;
  title: string;
  category: '유성우' | '식·엄폐' | '행성' | '달' | '역사 재현';
  description: string;
  targetId?: string;
}

export const SKY_EVENTS: SkyEvent[] = [
  {
    id: 'quadrantids-2027',
    dateIso: '2027-01-03T23:00:00+09:00',
    dateLabel: '2027-01-03',
    title: '사분의자리 유성우 극대기',
    category: '유성우',
    description: '시간당 최대 80~120개의 유성이 떨어지는 3대 유성우 중 하나입니다.',
    targetId: 'boo',
  },
  {
    id: 'wolf-moon-2027',
    dateIso: '2027-01-22T22:00:00+09:00',
    dateLabel: '2027-01-22',
    title: '2027년 1월 보름달 (울프문)',
    category: '달',
    description: '겨울 밤하늘을 환하게 밝히는 첫 보름달입니다.',
    targetId: 'moon',
  },
  {
    id: 'jupiter-opp-2027',
    dateIso: '2027-02-11T00:00:00+09:00',
    dateLabel: '2027-02-11',
    title: '목성 충 (관측 최적기)',
    category: '행성',
    description: '지구와 목성이 가장 가까워져 밤새 가장 밝고 크게 관측됩니다.',
    targetId: 'jupiter',
  },
  {
    id: 'perseids-2027',
    dateIso: '2027-08-13T01:00:00+09:00',
    dateLabel: '2027-08-13',
    title: '페르세우스자리 유성우 극대기',
    category: '유성우',
    description: '여름 휴가철에 관측하기 가장 좋은 화려한 유성우입니다.',
    targetId: 'per',
  },
  {
    id: 'solar-eclipse-2027',
    dateIso: '2027-08-02T10:00:00Z',
    dateLabel: '2027-08-02',
    title: '2027년 개기일식 (세기의 일식)',
    category: '식·엄폐',
    description: '지중해·북아프리카를 통과하며 최대 6분 이상 지속되는 역사적인 개기일식입니다.',
    targetId: 'sun',
  },
  {
    id: 'sn1054',
    dateIso: '1054-07-04T22:00:00Z',
    dateLabel: '1054-07-04',
    title: '역사 재현: 게 성운 초신성 폭발',
    category: '역사 재현',
    description: '낮에도 맨눈으로 보였던 1054년 초신성 폭발 위치(황소자리 M1)로 이동합니다.',
    targetId: 'm1',
  },
  {
    id: 'halley-1986',
    dateIso: '1986-02-09T21:00:00Z',
    dateLabel: '1986-02-09',
    title: '역사 재현: 핼리 혜성 근일점',
    category: '역사 재현',
    description: '76년 주기로 찾아오는 핼리 혜성이 태양에 가장 가까웠던 시점입니다.',
    targetId: 'sun',
  },
];

export interface GuidedTourStop {
  targetId: string;
  label: string;
  enLabel: string;
  narration: string;
  enNarration: string;
}

export interface GuidedTour {
  id: string;
  title: string;
  enTitle: string;
  subtitle: string;
  enSubtitle: string;
  stops: GuidedTourStop[];
}

export const GUIDED_TOURS: GuidedTour[] = [
  {
    id: 'winter-highlights',
    title: '겨울철 대표 천체 5선',
    enTitle: '5 Winter Sky Highlights',
    subtitle: '오리온자리부터 시리우스, 플레이아데스까지',
    enSubtitle: 'From Orion to Sirius and the Pleiades',
    stops: [
      { targetId: 'betelgeuse', label: '베텔게우스', enLabel: 'Betelgeuse', narration: '겨울철 밤하늘의 왕자 오리온자리에서 붉게 빛나는 초거성 베텔게우스입니다. 태양보다 수백 배나 큰 거대한 별입니다.', enNarration: 'This is Betelgeuse, a huge red supergiant marking the shoulder of Orion. It is hundreds of times wider than our Sun.' },
      { targetId: 'm42', label: '오리온 대성운 (M42)', enLabel: 'Orion Nebula (M42)', narration: '오리온의 허리띠 아래에는 새로운 별들이 탄생하는 거대한 가스 구름, 오리온 대성운이 빛나고 있습니다.', enNarration: 'Just below Orion’s belt lies the Orion Nebula, a vast stellar nursery where new stars are being born.' },
      { targetId: 'sirius', label: '시리우스', enLabel: 'Sirius', narration: '밤하늘 전체에서 가장 밝은 별 시리우스입니다. 지구에서 불과 8.6광년 떨어져 있어 유난히 찬란하게 반짝입니다.', enNarration: 'Sirius is the brightest star in the entire night sky, shining just 8.6 light-years away from Earth.' },
      { targetId: 'aldebaran', label: '알데바란', enLabel: 'Aldebaran', narration: '황소자리의 붉은 눈으로 불리는 주황색 거성 알데바란입니다. 히아데스 성단과 함께 보입니다.', enNarration: 'Aldebaran is the fiery orange eye of Taurus the Bull, glowing in front of the Hyades star cluster.' },
      { targetId: 'm45', label: '플레이아데스 성단 (M45)', enLabel: 'Pleiades (M45)', narration: '한국에서는 좀생이별로 불리는 아름다운 푸른 산개성단, 플레이아데스입니다.', enNarration: 'The Pleiades, or Seven Sisters, is a dazzling open cluster of young blue stars wrapped in reflection nebulosity.' },
    ],
  },
  {
    id: 'summer-triangle',
    title: '여름철 대삼각형 & 은하수',
    enTitle: 'Summer Triangle & Milky Way',
    subtitle: '직녀성·견우성·데네브의 이야기',
    enSubtitle: 'Vega, Altair, and Deneb',
    stops: [
      { targetId: 'vega', label: '베가 (직녀성)', enLabel: 'Vega', narration: '거문고자리의 청백색 별 베가는 한국의 칠월칠석 설화에 나오는 직녀성입니다.', enNarration: 'Vega in Lyra is a brilliant blue-white star and one of the brightest beacons of summer evenings.' },
      { targetId: 'altair', label: '알타이르 (견우성)', enLabel: 'Altair', narration: '은하수 건너편 독수리자리에서 빛나는 견우성 알타이르입니다. 매우 빠르게 자전하는 별입니다.', enNarration: 'Altair in Aquila spins so fast that it is noticeably flattened at its poles.' },
      { targetId: 'deneb', label: '데네브', enLabel: 'Deneb', narration: '백조자리의 꼬리를 이루는 데네브는 지구에서 약 2,600광년 떨어져 있는데도 이렇게 밝게 빛납니다.', enNarration: 'Deneb marks the tail of Cygnus the Swan. Even at over 2,600 light-years away, it gleams brightly.' },
      { targetId: 'm57', label: '고리 성운 (M57)', enLabel: 'Ring Nebula (M57)', narration: '거문고자리 아래에는 별이 수명을 다하며 남긴 도넛 모양의 고리 성운이 숨어 있습니다.', enNarration: 'The Ring Nebula is a luminous shell of gas shed by a dying Sun-like star.' },
    ],
  },
  {
    id: 'solar-tour',
    title: '오늘 밤 태양계 투어',
    enTitle: 'Tonight’s Solar System Tour',
    subtitle: '달과 주요 행성 한눈에 보기',
    enSubtitle: 'The Moon and bright planets',
    stops: [
      { targetId: 'moon', label: '달', enLabel: 'Moon', narration: '지구의 유일한 자연 위성 달입니다. 현재 위상과 지평선 기준 고도를 확인해보세요.', enNarration: 'Our Moon is Earth’s only natural satellite. Check its current phase and altitude above the horizon.' },
      { targetId: 'venus', label: '금성', enLabel: 'Venus', narration: '달 다음으로 밝게 빛나는 샛별 금성입니다.', enNarration: 'Venus is the brightest planet in our sky, often glowing near sunrise or sunset.' },
      { targetId: 'jupiter', label: '목성', enLabel: 'Jupiter', narration: '태양계 최대의 가스 거대 행성 목성입니다. 줄무늬와 4대 위성으로 유명합니다.', enNarration: 'Jupiter is the largest planet in our Solar System, famous for its cloud bands and four Galilean moons.' },
      { targetId: 'saturn', label: '토성', enLabel: 'Saturn', narration: '아름다운 얼음 고리를 가진 행성 토성입니다.', enNarration: 'Saturn is celebrated for its magnificent icy ring system and giant moon Titan.' },
    ],
  },
];

export interface CameraSensorPreset {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
}

export const CAMERA_SENSORS: CameraSensorPreset[] = [
  { id: 'ff', label: 'Full Frame (36×24mm)', widthMm: 36, heightMm: 24 },
  { id: 'apsc', label: 'APS-C (23.6×15.6mm)', widthMm: 23.6, heightMm: 15.6 },
  { id: 'mft', label: 'Micro 4/3 (17.3×13mm)', widthMm: 17.3, heightMm: 13 },
  { id: 'imx533', label: 'ASI533 / Square (11.3×11.3mm)', widthMm: 11.3, heightMm: 11.3 },
  { id: 'seestar', label: 'Seestar S50 (5.6×3.1mm)', widthMm: 5.6, heightMm: 3.15 },
];

export interface FilterPreset {
  id: 'broadband' | 'uhc' | 'dual' | 'ha';
  label: string;
  exposureMult: number;
  tint: string;
  desc: string;
}

export const FILTER_PRESETS: FilterPreset[] = [
  { id: 'broadband', label: '광대역 (L/RGB)', exposureMult: 1, tint: 'transparent', desc: '자연스러운 별색과 은하·성단 촬영에 적합' },
  { id: 'uhc', label: '광해 차단 (UHC)', exposureMult: 2, tint: 'rgba(16, 185, 129, 0.08)', desc: '도심 나트륨·수은등 파장을 줄여 성운 대비 향상' },
  { id: 'dual', label: '듀얼 내로밴드 (Hα/OIII)', exposureMult: 3.5, tint: 'rgba(244, 63, 94, 0.1)', desc: '달빛·광해가 있어도 방출성운을 선명하게 포착' },
  { id: 'ha', label: '협대역 Hα 3nm', exposureMult: 5, tint: 'rgba(220, 38, 38, 0.14)', desc: '강한 광해 환경에서 수소 가스 구조를 극대화' },
];

export function computeRecommendedExposure(mag: number, bortle: number, filter: FilterPreset) {
  const baseSubSec = bortle >= 7 ? 30 : bortle >= 5 ? 60 : 120;
  const subExposureSec = Math.round(Math.min(300, baseSubSec * Math.min(2.5, filter.exposureMult * 0.65)));
  const iso = bortle >= 7 ? 800 : bortle >= 4 ? 1600 : 3200;
  const targetMinutes = mag > 7 ? 180 : mag > 4 ? 90 : 45;
  const frames = Math.max(12, Math.round((targetMinutes * 60) / subExposureSec));
  return {
    iso,
    subExposureSec,
    frames,
    totalMinutes: Math.round((frames * subExposureSec) / 60),
  };
}
