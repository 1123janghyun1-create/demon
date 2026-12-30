import { StarEntry, ConstellationEntry, DsoEntry, ObserverLocation } from './skyTypes';

export const PRESET_LOCATIONS: ObserverLocation[] = [
  // South Korea (대한민국)
  { name: 'Seoul', koName: '서울', country: 'KR', lat: 37.5665, lon: 126.978, elevation: 38 },
  { name: 'Busan', koName: '부산', country: 'KR', lat: 35.1796, lon: 129.0756, elevation: 30 },
  { name: 'Incheon', koName: '인천', country: 'KR', lat: 37.4563, lon: 126.7052, elevation: 15 },
  { name: 'Daegu', koName: '대구', country: 'KR', lat: 35.8714, lon: 128.6014, elevation: 45 },
  { name: 'Daejeon', koName: '대전', country: 'KR', lat: 36.3504, lon: 127.3845, elevation: 60 },
  { name: 'Gwangju', koName: '광주', country: 'KR', lat: 35.1595, lon: 126.8526, elevation: 42 },
  { name: 'Ulsan', koName: '울산', country: 'KR', lat: 35.5384, lon: 129.3114, elevation: 25 },
  { name: 'Jeonju', koName: '전주', country: 'KR', lat: 35.8242, lon: 127.148, elevation: 55 },
  { name: 'Jeju', koName: '제주', country: 'KR', lat: 33.4996, lon: 126.5312, elevation: 50 },
  { name: 'Gangneung', koName: '강릉 (안반데기)', country: 'KR', lat: 37.6267, lon: 128.738, elevation: 1100 },
  { name: 'Sokcho', koName: '속초', country: 'KR', lat: 38.207, lon: 128.5918, elevation: 20 },
  { name: 'Yeongyang', koName: '영양 (반딧불이 특구)', country: 'KR', lat: 36.6667, lon: 129.1125, elevation: 340 },

  // Japan (일본)
  { name: 'Tokyo', koName: '도쿄', country: 'JP', lat: 35.6762, lon: 139.6503, elevation: 40 },
  { name: 'Osaka', koName: '오사카', country: 'JP', lat: 34.6937, lon: 135.5023, elevation: 20 },
  { name: 'Sapporo', koName: '삿포로', country: 'JP', lat: 43.0618, lon: 141.3545, elevation: 26 },
  { name: 'Fukuoka', koName: '후쿠오카', country: 'JP', lat: 33.5902, lon: 130.4017, elevation: 15 },

  // United States (미국)
  { name: 'New York', koName: '뉴욕', country: 'US', lat: 40.7128, lon: -74.006, elevation: 10 },
  { name: 'Los Angeles', koName: '로스앤젤레스', country: 'US', lat: 34.0522, lon: -118.2437, elevation: 90 },
  { name: 'San Francisco', koName: '샌프란시스코', country: 'US', lat: 37.7749, lon: -122.4194, elevation: 16 },
  { name: 'Chicago', koName: '시카고', country: 'US', lat: 41.8781, lon: -87.6298, elevation: 181 },
  { name: 'Mauna Kea', koName: '하와이 (마우나케아)', country: 'US', lat: 19.8207, lon: -155.4681, elevation: 4207 },

  // United Kingdom (영국)
  { name: 'London', koName: '런던', country: 'GB', lat: 51.5074, lon: -0.1278, elevation: 11 },
  { name: 'Edinburgh', koName: '에든버러', country: 'GB', lat: 55.9533, lon: -3.1883, elevation: 47 },
  { name: 'Manchester', koName: '맨체스터', country: 'GB', lat: 53.4808, lon: -2.2426, elevation: 38 },

  // France (프랑스)
  { name: 'Paris', koName: '파리', country: 'FR', lat: 48.8566, lon: 2.3522, elevation: 35 },
  { name: 'Lyon', koName: '리옹', country: 'FR', lat: 45.764, lon: 4.8357, elevation: 173 },
  { name: 'Nice', koName: '니스', country: 'FR', lat: 43.7102, lon: 7.262, elevation: 10 },

  // Iceland (아이슬란드)
  { name: 'Reykjavik', koName: '레이캬비크', country: 'IS', lat: 64.1466, lon: -21.9426, elevation: 14 },

  // Australia (호주)
  { name: 'Sydney', koName: '시드니', country: 'AU', lat: -33.8688, lon: 151.2093, elevation: 20 },
  { name: 'Melbourne', koName: '멜버른', country: 'AU', lat: -37.8136, lon: 144.9631, elevation: 31 },
  { name: 'Perth', koName: '퍼스', country: 'AU', lat: -31.9505, lon: 115.8605, elevation: 25 },

  // Chile (칠레)
  { name: 'Atacama', koName: '아타카마 사막', country: 'CL', lat: -23.029, lon: -67.753, elevation: 2400 },
  { name: 'Santiago', koName: '산티아고', country: 'CL', lat: -33.4489, lon: -70.6693, elevation: 570 },
];

/**
 * Real Bright Star Catalog (J2000 coordinates, visual magnitude, B-V color index)
 */
export const STARS_CATALOG: StarEntry[] = [
  // Ursa Minor (작은곰자리)
  { id: 'polaris', name: 'Polaris', koName: '북극성', bayer: 'α UMi', constellation: '작은곰자리', ra: 2.5303, dec: 89.2641, mag: 1.98, bv: 0.60, spectral: 'F7Ib', distanceLy: 433, description: '천구의 북극에 가장 가까운 밝은 별로, 항상 정북쪽 방향을 가리킵니다.' },
  { id: 'kochab', name: 'Kochab', koName: '코카브', bayer: 'β UMi', constellation: '작은곰자리', ra: 14.8451, dec: 74.1555, mag: 2.08, bv: 1.47, spectral: 'K4III', distanceLy: 131 },
  { id: 'pherkad', name: 'Pherkad', koName: '페르카드', bayer: 'γ UMi', constellation: '작은곰자리', ra: 15.3455, dec: 71.834, mag: 3.05, bv: 0.05, spectral: 'A3II', distanceLy: 487 },
  { id: 'yildun', name: 'Yildun', koName: '일둔', bayer: 'δ UMi', constellation: '작은곰자리', ra: 17.5369, dec: 86.5864, mag: 4.35, bv: 0.02, spectral: 'A1Vn', distanceLy: 172 },
  { id: 'eps_umi', name: 'Urodelus', koName: '엡실론 UMi', bayer: 'ε UMi', constellation: '작은곰자리', ra: 16.7662, dec: 82.0373, mag: 4.21, bv: 0.89, spectral: 'G5III', distanceLy: 347 },
  { id: 'zeta_umi', name: 'Alifa al Farkadain', koName: '제타 UMi', bayer: 'ζ UMi', constellation: '작은곰자리', ra: 15.7343, dec: 77.7945, mag: 4.29, bv: 0.04, spectral: 'A3Vn', distanceLy: 369 },
  { id: 'eta_umi', name: 'Anwar al Farkadain', koName: '에타 UMi', bayer: 'η UMi', constellation: '작은곰자리', ra: 16.2918, dec: 75.7553, mag: 4.95, bv: 0.37, spectral: 'F5V', distanceLy: 97 },

  // Ursa Major (큰곰자리 - 북두칠성)
  { id: 'dubhe', name: 'Dubhe', koName: '두베 (탐랑)', bayer: 'α UMa', constellation: '큰곰자리', ra: 11.0621, dec: 61.751, mag: 1.79, bv: 1.07, spectral: 'K0III', distanceLy: 123, description: '북두칠성 국자 끝의 별. 메라크와 이어 5배 연장하면 북극성을 찾을 수 있습니다.' },
  { id: 'merak', name: 'Merak', koName: '메라크 (거문)', bayer: 'β UMa', constellation: '큰곰자리', ra: 11.0307, dec: 56.3824, mag: 2.37, bv: -0.02, spectral: 'A1V', distanceLy: 79 },
  { id: 'phecda', name: 'Phecda', koName: '페크다 (녹존)', bayer: 'γ UMa', constellation: '큰곰자리', ra: 11.8972, dec: 53.6948, mag: 2.44, bv: 0.00, spectral: 'A0Ve', distanceLy: 83 },
  { id: 'megrez', name: 'Megrez', koName: '메그레즈 (문곡)', bayer: 'δ UMa', constellation: '큰곰자리', ra: 12.257, dec: 57.0326, mag: 3.31, bv: 0.08, spectral: 'A3V', distanceLy: 81 },
  { id: 'alioth', name: 'Alioth', koName: '알리오트 (염정)', bayer: 'ε UMa', constellation: '큰곰자리', ra: 12.9005, dec: 55.9598, mag: 1.77, bv: -0.02, spectral: 'A0p', distanceLy: 82 },
  { id: 'mizar', name: 'Mizar', koName: '미자르 (무곡)', bayer: 'ζ UMa', constellation: '큰곰자리', ra: 13.3988, dec: 54.9254, mag: 2.27, bv: 0.02, spectral: 'A2V', distanceLy: 83, description: '알코르와 함께 유명한 쌍성으로 맨눈 시력 테스트로도 잘 알려져 있습니다.' },
  { id: 'alkaid', name: 'Alkaid', koName: '알카이드 (파군)', bayer: 'η UMa', constellation: '큰곰자리', ra: 13.7923, dec: 49.3133, mag: 1.86, bv: -0.19, spectral: 'B3V', distanceLy: 104 },

  // Cassiopeia (카시오페이아자리)
  { id: 'caph', name: 'Caph', koName: '카프', bayer: 'β Cas', constellation: '카시오페이아자리', ra: 0.1529, dec: 59.1498, mag: 2.27, bv: 0.34, spectral: 'F2III', distanceLy: 55 },
  { id: 'schedar', name: 'Schedar', koName: '쉐다르', bayer: 'α Cas', constellation: '카시오페이아자리', ra: 0.6751, dec: 56.5373, mag: 2.23, bv: 1.17, spectral: 'K0III', distanceLy: 228 },
  { id: 'gamma_cas', name: 'Gamma Cas', koName: '감마 카시오페이아', bayer: 'γ Cas', constellation: '카시오페이아자리', ra: 0.9451, dec: 60.7167, mag: 2.47, bv: -0.15, spectral: 'B0IVe', distanceLy: 550 },
  { id: 'ruchbah', name: 'Ruchbah', koName: '루크바', bayer: 'δ Cas', constellation: '카시오페이아자리', ra: 1.4303, dec: 60.2353, mag: 2.68, bv: 0.13, spectral: 'A5III', distanceLy: 99 },
  { id: 'segin', name: 'Segin', koName: '세긴', bayer: 'ε Cas', constellation: '카시오페이아자리', ra: 1.9066, dec: 63.6701, mag: 3.38, bv: -0.15, spectral: 'B3III', distanceLy: 410 },

  // Orion (오리온자리)
  { id: 'betelgeuse', name: 'Betelgeuse', koName: '베텔게우스', bayer: 'α Ori', constellation: '오리온자리', ra: 5.9195, dec: 7.4071, mag: 0.42, bv: 1.85, spectral: 'M1-2Ia', distanceLy: 548, description: '붉은 초거성으로 오리온의 오른쪽 어깨를 이루며 겨울철 대삼각형의 한 꼭짓점입니다.' },
  { id: 'rigel', name: 'Rigel', koName: '리겔', bayer: 'β Ori', constellation: '오리온자리', ra: 5.2423, dec: -8.2016, mag: 0.13, bv: -0.03, spectral: 'B8Ia', distanceLy: 863, description: '푸른빛이 강렬한 초거성으로 태양보다 약 12만 배 밝습니다.' },
  { id: 'bellatrix', name: 'Bellatrix', koName: '벨라트릭스', bayer: 'γ Ori', constellation: '오리온자리', ra: 5.4189, dec: 6.3497, mag: 1.64, bv: -0.22, spectral: 'B2III', distanceLy: 250 },
  { id: 'mintaka', name: 'Mintaka', koName: '민타카', bayer: 'δ Ori', constellation: '오리온자리', ra: 5.5334, dec: -0.2991, mag: 2.23, bv: -0.22, spectral: 'O9.5II', distanceLy: 1200 },
  { id: 'alnilam', name: 'Alnilam', koName: '알닐람', bayer: 'ε Ori', constellation: '오리온자리', ra: 5.6036, dec: -1.2019, mag: 1.69, bv: -0.19, spectral: 'B0Ia', distanceLy: 2000 },
  { id: 'alnitak', name: 'Alnitak', koName: '알니탁', bayer: 'ζ Ori', constellation: '오리온자리', ra: 5.6793, dec: -1.9426, mag: 1.77, bv: -0.21, spectral: 'O9.5Ib', distanceLy: 1260 },
  { id: 'saiph', name: 'Saiph', koName: '사이프', bayer: 'κ Ori', constellation: '오리온자리', ra: 5.7959, dec: -9.6696, mag: 2.09, bv: -0.17, spectral: 'B0.5Ia', distanceLy: 650 },

  // Canis Major & Minor (큰개 / 작은개자리)
  { id: 'sirius', name: 'Sirius', koName: '시리우스 (천랑성)', bayer: 'α CMa', constellation: '큰개자리', ra: 6.7525, dec: -16.7161, mag: -1.46, bv: 0.00, spectral: 'A1V', distanceLy: 8.6, description: '밤하늘 전체에서 가장 밝은 항성입니다. 지구에서 불과 8.6광년 떨어져 있습니다.' },
  { id: 'adhara', name: 'Adhara', koName: '아다라', bayer: 'ε CMa', constellation: '큰개자리', ra: 6.9771, dec: -28.9721, mag: 1.50, bv: -0.21, spectral: 'B2Iab', distanceLy: 430 },
  { id: 'wezen', name: 'Wezen', koName: '웨젠', bayer: 'δ CMa', constellation: '큰개자리', ra: 7.1399, dec: -26.3932, mag: 1.83, bv: 0.67, spectral: 'F8Ia', distanceLy: 1600 },
  { id: 'mirzam', name: 'Mirzam', koName: '미르잠', bayer: 'β CMa', constellation: '큰개자리', ra: 6.3783, dec: -17.9559, mag: 1.98, bv: -0.24, spectral: 'B1II', distanceLy: 490 },
  { id: 'aludra', name: 'Aludra', koName: '알루드라', bayer: 'η CMa', constellation: '큰개자리', ra: 7.4016, dec: -29.3031, mag: 2.45, bv: -0.08, spectral: 'B5Ia', distanceLy: 2000 },
  { id: 'procyon', name: 'Procyon', koName: '프로키온', bayer: 'α CMi', constellation: '작은개자리', ra: 7.655, dec: 5.225, mag: 0.34, bv: 0.42, spectral: 'F5IV-V', distanceLy: 11.5, description: '시리우스, 베텔게우스와 함께 겨울철 대삼각형을 이룹니다.' },
  { id: 'gomeisa', name: 'Gomeisa', koName: '고메이사', bayer: 'β CMi', constellation: '작은개자리', ra: 7.4525, dec: 8.2893, mag: 2.89, bv: -0.09, spectral: 'B8Ve', distanceLy: 162 },

  // Taurus (황소자리)
  { id: 'aldebaran', name: 'Aldebaran', koName: '알데바란', bayer: 'α Tau', constellation: '황소자리', ra: 4.5987, dec: 16.5093, mag: 0.85, bv: 1.54, spectral: 'K5III', distanceLy: 65, description: '황소의 붉은 눈으로 불리는 주황색 거성입니다.' },
  { id: 'elnath', name: 'Elnath', koName: '엘나트', bayer: 'β Tau', constellation: '황소자리', ra: 5.4382, dec: 28.6075, mag: 1.65, bv: -0.13, spectral: 'B7III', distanceLy: 134 },
  { id: 'alcyone', name: 'Alcyone', koName: '알키오네 (플레이아데스)', bayer: 'η Tau', constellation: '황소자리', ra: 3.7914, dec: 24.1051, mag: 2.87, bv: -0.09, spectral: 'B7III', distanceLy: 440 },
  { id: 'tianguan', name: 'Tianguan', koName: '제타 황소', bayer: 'ζ Tau', constellation: '황소자리', ra: 5.6274, dec: 21.1425, mag: 3.00, bv: -0.19, spectral: 'B2IV', distanceLy: 440 },
  { id: 'gamma_tau', name: 'Prima Hyadum', koName: '감마 황소', bayer: 'γ Tau', constellation: '황소자리', ra: 4.3299, dec: 15.6276, mag: 3.65, bv: 0.99, spectral: 'K0III', distanceLy: 154 },

  // Gemini (쌍둥이자리)
  { id: 'pollux', name: 'Pollux', koName: '폴룩스', bayer: 'β Gem', constellation: '쌍둥이자리', ra: 7.7553, dec: 28.0262, mag: 1.14, bv: 1.00, spectral: 'K0III', distanceLy: 34 },
  { id: 'castor', name: 'Castor', koName: '카스토르', bayer: 'α Gem', constellation: '쌍둥이자리', ra: 7.5767, dec: 31.8883, mag: 1.58, bv: 0.04, spectral: 'A1V', distanceLy: 51 },
  { id: 'alhena', name: 'Alhena', koName: '알헤나', bayer: 'γ Gem', constellation: '쌍둥이자리', ra: 6.6285, dec: 16.3993, mag: 1.93, bv: 0.00, spectral: 'A0IV', distanceLy: 109 },
  { id: 'wasat', name: 'Wasat', koName: '와사트', bayer: 'δ Gem', constellation: '쌍둥이자리', ra: 7.3355, dec: 21.9823, mag: 3.53, bv: 0.34, spectral: 'F0IV', distanceLy: 60 },
  { id: 'mebsuta', name: 'Mebsuta', koName: '멥수타', bayer: 'ε Gem', constellation: '쌍둥이자리', ra: 6.7322, dec: 25.1311, mag: 2.98, bv: 1.40, spectral: 'G8Ib', distanceLy: 840 },

  // Auriga (마차부자리)
  { id: 'capella', name: 'Capella', koName: '카펠라', bayer: 'α Aur', constellation: '마차부자리', ra: 5.2782, dec: 45.998, mag: 0.08, bv: 0.80, spectral: 'G8III', distanceLy: 43, description: '북반구 겨울 밤하늘을 대표하는 황금빛 밝은 쌍성입니다.' },
  { id: 'menkalinan', name: 'Menkalinan', koName: '멘칼리난', bayer: 'β Aur', constellation: '마차부자리', ra: 5.9921, dec: 44.9474, mag: 1.90, bv: 0.03, spectral: 'A2IV', distanceLy: 81 },
  { id: 'mahasim', name: 'Mahasim', koName: '세타 마차부', bayer: 'θ Aur', constellation: '마차부자리', ra: 5.9955, dec: 37.2126, mag: 2.62, bv: -0.08, spectral: 'A0p', distanceLy: 166 },
  { id: 'hassaleh', name: 'Hassaleh', koName: '이오타 마차부', bayer: 'ι Aur', constellation: '마차부자리', ra: 4.9499, dec: 33.1661, mag: 2.69, bv: 1.53, spectral: 'K3II', distanceLy: 490 },

  // Cygnus (백조자리 - 북십자성)
  { id: 'deneb', name: 'Deneb', koName: '데네브', bayer: 'α Cyg', constellation: '백조자리', ra: 20.6905, dec: 45.2803, mag: 1.25, bv: 0.09, spectral: 'A2Ia', distanceLy: 2615, description: '여름철 대삼각형을 이루는 엄청나게 밝은 청백색 초거성입니다.' },
  { id: 'sadr', name: 'Sadr', koName: '사드르', bayer: 'γ Cyg', constellation: '백조자리', ra: 20.3705, dec: 40.2567, mag: 2.23, bv: 0.67, spectral: 'F8Ib', distanceLy: 1800 },
  { id: 'gienah_cyg', name: 'Gienah', koName: '기에나', bayer: 'ε Cyg', constellation: '백조자리', ra: 20.7702, dec: 33.9703, mag: 2.48, bv: 1.03, spectral: 'K0III', distanceLy: 72 },
  { id: 'delta_cyg', name: 'Fawaris', koName: '델타 백조', bayer: 'δ Cyg', constellation: '백조자리', ra: 19.7496, dec: 45.1308, mag: 2.87, bv: -0.03, spectral: 'B9.5IV', distanceLy: 165 },
  { id: 'albireo', name: 'Albireo', koName: '알비레오', bayer: 'β Cyg', constellation: '백조자리', ra: 19.512, dec: 27.9597, mag: 3.05, bv: 1.13, spectral: 'K3II', distanceLy: 430, description: '황금빛과 사파이어 푸른빛이 대비되는 가장 아름다운 이중성입니다.' },

  // Lyra (거문고자리)
  { id: 'vega', name: 'Vega', koName: '베가 (직녀성)', bayer: 'α Lyr', constellation: '거문고자리', ra: 18.6156, dec: 38.7837, mag: 0.03, bv: 0.00, spectral: 'A0V', distanceLy: 25, description: '칠월칠석의 직녀성으로, 여름철 대삼각형의 가장 밝은 별입니다.' },
  { id: 'sheliak', name: 'Sheliak', koName: '쉘리아크', bayer: 'β Lyr', constellation: '거문고자리', ra: 18.8347, dec: 33.3627, mag: 3.52, bv: 0.00, spectral: 'B7Ve', distanceLy: 960 },
  { id: 'sulafat', name: 'Sulafat', koName: '술라파트', bayer: 'γ Lyr', constellation: '거문고자리', ra: 18.9824, dec: 32.6896, mag: 3.25, bv: -0.05, spectral: 'B9III', distanceLy: 620 },
  { id: 'eps_lyr', name: 'Epsilon Lyr', koName: '더블 더블', bayer: 'ε Lyr', constellation: '거문고자리', ra: 18.739, dec: 39.6708, mag: 4.7, bv: 0.17, spectral: 'A4V', distanceLy: 162 },
  { id: 'zeta_lyr', name: 'Zeta Lyr', koName: '제타 거문고', bayer: 'ζ Lyr', constellation: '거문고자리', ra: 18.7462, dec: 37.6051, mag: 4.34, bv: 0.18, spectral: 'Am', distanceLy: 154 },

  // Aquila (독수리자리)
  { id: 'altair', name: 'Altair', koName: '알타이르 (견우성)', bayer: 'α Aql', constellation: '독수리자리', ra: 19.8464, dec: 8.8683, mag: 0.76, bv: 0.22, spectral: 'A7V', distanceLy: 16.7, description: '칠월칠석의 견우성으로 약 9시간마다 매우 빠르게 자전합니다.' },
  { id: 'tarazed', name: 'Tarazed', koName: '타라제드', bayer: 'γ Aql', constellation: '독수리자리', ra: 19.771, dec: 10.6133, mag: 2.72, bv: 1.52, spectral: 'K3II', distanceLy: 395 },
  { id: 'alshain', name: 'Alshain', koName: '알샤인', bayer: 'β Aql', constellation: '독수리자리', ra: 19.9219, dec: 6.4068, mag: 3.71, bv: 0.86, spectral: 'G8IV', distanceLy: 45 },
  { id: 'zeta_aql', name: 'Okab', koName: '제타 독수리', bayer: 'ζ Aql', constellation: '독수리자리', ra: 19.0902, dec: 13.8635, mag: 2.99, bv: 0.01, spectral: 'A0Vn', distanceLy: 83 },
  { id: 'theta_aql', name: 'Theta Aql', koName: '세타 독수리', bayer: 'θ Aql', constellation: '독수리자리', ra: 20.1883, dec: -0.8215, mag: 3.24, bv: -0.07, spectral: 'B9.5III', distanceLy: 287 },

  // Leo (사자자리)
  { id: 'regulus', name: 'Regulus', koName: '레굴루스', bayer: 'α Leo', constellation: '사자자리', ra: 10.1395, dec: 11.9672, mag: 1.36, bv: -0.11, spectral: 'B7V', distanceLy: 79, description: '사자의 심장에 위치한 별이자 봄철 대삼각형의 일부입니다.' },
  { id: 'denebola', name: 'Denebola', koName: '데네볼라', bayer: 'β Leo', constellation: '사자자리', ra: 11.8177, dec: 14.5721, mag: 2.14, bv: 0.09, spectral: 'A3V', distanceLy: 36 },
  { id: 'algieba', name: 'Algieba', koName: '알기에바', bayer: 'γ Leo', constellation: '사자자리', ra: 10.3329, dec: 19.8415, mag: 2.01, bv: 1.13, spectral: 'K1III', distanceLy: 130 },
  { id: 'zosma', name: 'Zosma', koName: '조스마', bayer: 'δ Leo', constellation: '사자자리', ra: 11.2351, dec: 20.5237, mag: 2.56, bv: 0.12, spectral: 'A4V', distanceLy: 58 },
  { id: 'adhafera', name: 'Adhafera', koName: '아다페라', bayer: 'ζ Leo', constellation: '사자자리', ra: 10.2782, dec: 23.4173, mag: 3.43, bv: 0.31, spectral: 'F0III', distanceLy: 260 },
  { id: 'eta_leo', name: 'Eta Leo', koName: '에타 사자', bayer: 'η Leo', constellation: '사자자리', ra: 10.1222, dec: 16.7627, mag: 3.48, bv: -0.03, spectral: 'A0Ib', distanceLy: 1270 },
  { id: 'rasalas', name: 'Rasalas', koName: '라살라스', bayer: 'μ Leo', constellation: '사자자리', ra: 9.8793, dec: 26.007, mag: 3.88, bv: 1.22, spectral: 'K2III', distanceLy: 124 },
  { id: 'chertan', name: 'Chertan', koName: '케르탄', bayer: 'θ Leo', constellation: '사자자리', ra: 11.2373, dec: 15.4296, mag: 3.33, bv: -0.01, spectral: 'A2V', distanceLy: 165 },

  // Boötes (목동자리) & Virgo (처녀자리)
  { id: 'arcturus', name: 'Arcturus', koName: '아크투루스', bayer: 'α Boo', constellation: '목동자리', ra: 14.261, dec: 19.1824, mag: -0.05, bv: 1.23, spectral: 'K1.5III', distanceLy: 37, description: '북반구 하늘에서 가장 밝은 주황색 거성입니다.' },
  { id: 'izar', name: 'Izar', koName: '이자르', bayer: 'ε Boo', constellation: '목동자리', ra: 14.7498, dec: 27.0742, mag: 2.35, bv: 0.97, spectral: 'K0II', distanceLy: 203 },
  { id: 'muphrid', name: 'Muphrid', koName: '무프리드', bayer: 'η Boo', constellation: '목동자리', ra: 13.9114, dec: 18.3977, mag: 2.68, bv: 0.58, spectral: 'G0IV', distanceLy: 37 },
  { id: 'nekkar', name: 'Nekkar', koName: '네카르', bayer: 'β Boo', constellation: '목동자리', ra: 15.0323, dec: 40.3906, mag: 3.49, bv: 0.97, spectral: 'G8III', distanceLy: 225 },
  { id: 'seginus', name: 'Seginus', koName: '세기누스', bayer: 'γ Boo', constellation: '목동자리', ra: 14.5346, dec: 38.3083, mag: 3.04, bv: 0.19, spectral: 'A7III', distanceLy: 85 },
  { id: 'spica', name: 'Spica', koName: '스피카', bayer: 'α Vir', constellation: '처녀자리', ra: 13.4199, dec: -11.1613, mag: 0.97, bv: -0.23, spectral: 'B1III-IV', distanceLy: 250, description: '봄철 대곡선의 끝에 빛나는 청백색 쌍성입니다.' },
  { id: 'porrima', name: 'Porrima', koName: '포리마', bayer: 'γ Vir', constellation: '처녀자리', ra: 12.6943, dec: -1.4494, mag: 2.74, bv: 0.36, spectral: 'F0V', distanceLy: 38 },
  { id: 'vindemiatrix', name: 'Vindemiatrix', koName: '빈데미아트릭스', bayer: 'ε Vir', constellation: '처녀자리', ra: 13.0363, dec: 10.9591, mag: 2.85, bv: 0.94, spectral: 'G8III', distanceLy: 110 },
  { id: 'heze', name: 'Heze', koName: '헤제', bayer: 'ζ Vir', constellation: '처녀자리', ra: 13.5782, dec: -0.5958, mag: 3.38, bv: 0.10, spectral: 'A3V', distanceLy: 74 },

  // Scorpius (전갈자리)
  { id: 'antares', name: 'Antares', koName: '안타레스', bayer: 'α Sco', constellation: '전갈자리', ra: 16.4901, dec: -26.432, mag: 0.96, bv: 1.83, spectral: 'M1.5Iab', distanceLy: 550, description: '전갈의 심장으로 불리는 붉은 초거성. "화성에 맞서는 자"라는 뜻입니다.' },
  { id: 'shaula', name: 'Shaula', koName: '샤울라', bayer: 'λ Sco', constellation: '전갈자리', ra: 17.5601, dec: -37.1038, mag: 1.62, bv: -0.22, spectral: 'B1.5IV', distanceLy: 570 },
  { id: 'sargas', name: 'Sargas', koName: '사르가스', bayer: 'θ Sco', constellation: '전갈자리', ra: 17.622, dec: -42.9978, mag: 1.86, bv: 0.40, spectral: 'F1II', distanceLy: 300 },
  { id: 'dschubba', name: 'Dschubba', koName: '드슈바', bayer: 'δ Sco', constellation: '전갈자리', ra: 16.0055, dec: -22.6217, mag: 2.29, bv: -0.12, spectral: 'B0.3IV', distanceLy: 490 },
  { id: 'graffias', name: 'Acrab', koName: '아크라브', bayer: 'β Sco', constellation: '전갈자리', ra: 16.0906, dec: -19.8055, mag: 2.56, bv: -0.07, spectral: 'B1V', distanceLy: 404 },
  { id: 'epsilon_sco', name: 'Larawag', koName: '라라와그', bayer: 'ε Sco', constellation: '전갈자리', ra: 16.8361, dec: -34.2932, mag: 2.29, bv: 1.15, spectral: 'K1III', distanceLy: 64 },
  { id: 'kappa_sco', name: 'Girtab', koName: '기르타브', bayer: 'κ Sco', constellation: '전갈자리', ra: 17.7081, dec: -39.03, mag: 2.39, bv: -0.22, spectral: 'B1.5III', distanceLy: 480 },

  // Pegasus & Andromeda (페가수스 / 안드로메다)
  { id: 'markab', name: 'Markab', koName: '마르카브', bayer: 'α Peg', constellation: '페가수스자리', ra: 23.0793, dec: 15.2053, mag: 2.49, bv: -0.04, spectral: 'B9III', distanceLy: 133 },
  { id: 'scheat', name: 'Scheat', koName: '쉐아트', bayer: 'β Peg', constellation: '페가수스자리', ra: 23.0629, dec: 28.0828, mag: 2.42, bv: 1.67, spectral: 'M2.5II', distanceLy: 196 },
  { id: 'algenib', name: 'Algenib', koName: '알게니브', bayer: 'γ Peg', constellation: '페가수스자리', ra: 0.2206, dec: 15.1836, mag: 2.84, bv: -0.23, spectral: 'B2IV', distanceLy: 390 },
  { id: 'alpheratz', name: 'Alpheratz', koName: '알페라츠', bayer: 'α And', constellation: '안드로메다자리', ra: 0.1398, dec: 29.0904, mag: 2.07, bv: -0.11, spectral: 'B8IVp', distanceLy: 97 },
  { id: 'mirach', name: 'Mirach', koName: '미라크', bayer: 'β And', constellation: '안드로메다자리', ra: 1.1622, dec: 35.6206, mag: 2.07, bv: 1.58, spectral: 'M0III', distanceLy: 197 },
  { id: 'almach', name: 'Almach', koName: '알마크', bayer: 'γ And', constellation: '안드로메다자리', ra: 2.065, dec: 42.3297, mag: 2.10, bv: 1.37, spectral: 'K3II', distanceLy: 355 },
  { id: 'enif', name: 'Enif', koName: '에니프', bayer: 'ε Peg', constellation: '페가수스자리', ra: 21.7364, dec: 9.875, mag: 2.38, bv: 1.53, spectral: 'K2Ib', distanceLy: 690 },

  // Perseus (페르세우스자리)
  { id: 'mirfak', name: 'Mirfak', koName: '미르파크', bayer: 'α Per', constellation: '페르세우스자리', ra: 3.4054, dec: 49.8612, mag: 1.79, bv: 0.48, spectral: 'F5Ib', distanceLy: 510 },
  { id: 'algol', name: 'Algol', koName: '알골', bayer: 'β Per', constellation: '페르세우스자리', ra: 3.1361, dec: 40.9556, mag: 2.12, bv: -0.05, spectral: 'B8V', distanceLy: 90, description: '악마의 별로 알려진 대표적인 식쌍성으로 약 2.87일마다 밝기가 변합니다.' },
  { id: 'gamma_per', name: 'Gamma Per', koName: '감마 페르세우스', bayer: 'γ Per', constellation: '페르세우스자리', ra: 3.0797, dec: 53.5064, mag: 2.91, bv: 0.70, spectral: 'G8III', distanceLy: 243 },
  { id: 'delta_per', name: 'Delta Per', koName: '델타 페르세우스', bayer: 'δ Per', constellation: '페르세우스자리', ra: 3.7155, dec: 47.7876, mag: 3.01, bv: -0.13, spectral: 'B5III', distanceLy: 520 },
  { id: 'eps_per', name: 'Epsilon Per', koName: '엡실론 페르세우스', bayer: 'ε Per', constellation: '페르세우스자리', ra: 3.9641, dec: 40.0102, mag: 2.89, bv: -0.18, spectral: 'B0.5V', distanceLy: 640 },

  // Sagittarius (궁수자리 - 주전자 모양)
  { id: 'kaus_australis', name: 'Kaus Australis', koName: '카우스 아우스트랄리스', bayer: 'ε Sgr', constellation: '궁수자리', ra: 18.4029, dec: -34.3846, mag: 1.79, bv: -0.03, spectral: 'B9.5III', distanceLy: 143 },
  { id: 'nunki', name: 'Nunki', koName: '눈키', bayer: 'σ Sgr', constellation: '궁수자리', ra: 18.9211, dec: -26.2967, mag: 2.05, bv: -0.22, spectral: 'B2.5V', distanceLy: 228 },
  { id: 'kaus_media', name: 'Kaus Media', koName: '카우스 메디아', bayer: 'δ Sgr', constellation: '궁수자리', ra: 18.3499, dec: -29.8281, mag: 2.72, bv: 1.38, spectral: 'K3III', distanceLy: 348 },
  { id: 'kaus_borealis', name: 'Kaus Borealis', koName: '카우스 보레알리스', bayer: 'λ Sgr', constellation: '궁수자리', ra: 18.466, dec: -25.4217, mag: 2.82, bv: 1.04, spectral: 'K1III', distanceLy: 78 },
  { id: 'ascella', name: 'Ascella', koName: '아셀라', bayer: 'ζ Sgr', constellation: '궁수자리', ra: 19.0434, dec: -29.8801, mag: 2.60, bv: 0.08, spectral: 'A2III', distanceLy: 88 },
  { id: 'alnasl', name: 'Alnasl', koName: '알나슬', bayer: 'γ Sgr', constellation: '궁수자리', ra: 18.0968, dec: -30.4241, mag: 2.98, bv: 1.00, spectral: 'K0III', distanceLy: 96 },
  { id: 'phi_sgr', name: 'Phi Sgr', koName: '파이 궁수', bayer: 'φ Sgr', constellation: '궁수자리', ra: 18.7609, dec: -26.9908, mag: 3.17, bv: -0.11, spectral: 'B8III', distanceLy: 239 },

  // Southern Sky Highlights (남반구 대표 별)
  { id: 'canopus', name: 'Canopus', koName: '카노푸스 (노인성)', bayer: 'α Car', constellation: '용골자리', ra: 6.3992, dec: -52.6957, mag: -0.74, bv: 0.15, spectral: 'A9II', distanceLy: 310, description: '시리우스 다음으로 밤하늘에서 두 번째로 밝은 항성입니다.' },
  { id: 'alpha_cen', name: 'Alpha Centauri', koName: '알파 센타우리', bayer: 'α Cen', constellation: '센타우루스자리', ra: 14.6601, dec: -60.8356, mag: -0.27, bv: 0.71, spectral: 'G2V', distanceLy: 4.37, description: '태양계에서 가장 가까운 항성계(프록시마 센타우리 포함)입니다.' },
  { id: 'hadar', name: 'Hadar', koName: '하다르', bayer: 'β Cen', constellation: '센타우루스자리', ra: 14.0637, dec: -60.373, mag: 0.61, bv: -0.23, spectral: 'B1III', distanceLy: 390 },
  { id: 'acrux', name: 'Acrux', koName: '아크룩스', bayer: 'α Cru', constellation: '남십자자리', ra: 12.4433, dec: -63.0991, mag: 0.77, bv: -0.24, spectral: 'B0.5IV', distanceLy: 320 },
  { id: 'mimosa', name: 'Mimosa', koName: '미모사', bayer: 'β Cru', constellation: '남십자자리', ra: 12.7953, dec: -59.6888, mag: 1.25, bv: -0.23, spectral: 'B0.5III', distanceLy: 280 },
  { id: 'gacrux', name: 'Gacrux', koName: '가크룩스', bayer: 'γ Cru', constellation: '남십자자리', ra: 12.5194, dec: -57.1132, mag: 1.63, bv: 1.59, spectral: 'M3.5III', distanceLy: 89 },
  { id: 'imai', name: 'Imai', koName: '이마이', bayer: 'δ Cru', constellation: '남십자자리', ra: 12.2524, dec: -58.7489, mag: 2.79, bv: -0.23, spectral: 'B2IV', distanceLy: 345 },
  { id: 'fomalhaut', name: 'Fomalhaut', koName: '포말하우트', bayer: 'α PsA', constellation: '남쪽물고기자리', ra: 22.9608, dec: -29.6222, mag: 1.16, bv: 0.09, spectral: 'A3V', distanceLy: 25, description: '가을 밤하늘 남쪽에 외롭게 빛나는 밝은 별입니다.' },
  { id: 'achernar', name: 'Achernar', koName: '아케르나르', bayer: 'α Eri', constellation: '에리다누스자리', ra: 1.6286, dec: -57.2368, mag: 0.46, bv: -0.16, spectral: 'B6Vep', distanceLy: 139 },
  { id: 'alphard', name: 'Alphard', koName: '알파르드', bayer: 'α Hya', constellation: '바다뱀자리', ra: 9.4598, dec: -8.6586, mag: 1.98, bv: 1.44, spectral: 'K3II-III', distanceLy: 177 },

  // Corona Borealis (북쪽왕관자리)
  { id: 'alphecca', name: 'Alphecca', koName: '알페카', bayer: 'α CrB', constellation: '북쪽왕관자리', ra: 15.5781, dec: 26.7147, mag: 2.24, bv: -0.02, spectral: 'A0V', distanceLy: 75 },
  { id: 'nusakan', name: 'Nusakan', koName: '누사칸', bayer: 'β CrB', constellation: '북쪽왕관자리', ra: 15.4639, dec: 29.1057, mag: 3.68, bv: 0.27, spectral: 'F0p', distanceLy: 112 },
  { id: 'gamma_crb', name: 'Gamma CrB', koName: '감마 북쪽왕관', bayer: 'γ CrB', constellation: '북쪽왕관자리', ra: 15.712, dec: 26.2956, mag: 3.84, bv: -0.01, spectral: 'B9IV', distanceLy: 170 },
  { id: 'delta_crb', name: 'Delta CrB', koName: '델타 북쪽왕관', bayer: 'δ CrB', constellation: '북쪽왕관자리', ra: 15.8261, dec: 26.0684, mag: 4.63, bv: 0.80, spectral: 'G3.5III', distanceLy: 165 },
  { id: 'theta_crb', name: 'Theta CrB', koName: '세타 북쪽왕관', bayer: 'θ CrB', constellation: '북쪽왕관자리', ra: 15.5484, dec: 31.3591, mag: 4.14, bv: -0.13, spectral: 'B6Vnne', distanceLy: 310 },

  // Aries (양자리)
  { id: 'hamal', name: 'Hamal', koName: '하말', bayer: 'α Ari', constellation: '양자리', ra: 2.1196, dec: 23.4624, mag: 2.00, bv: 1.15, spectral: 'K2III', distanceLy: 66 },
  { id: 'sheratan', name: 'Sheratan', koName: '쉐라탄', bayer: 'β Ari', constellation: '양자리', ra: 1.9107, dec: 20.808, mag: 2.64, bv: 0.13, spectral: 'A5V', distanceLy: 60 },
  { id: 'mesarthim', name: 'Mesarthim', koName: '메사르팀', bayer: 'γ Ari', constellation: '양자리', ra: 1.8924, dec: 19.2938, mag: 3.88, bv: -0.04, spectral: 'A1p', distanceLy: 164 },

  // Triangulum (삼각형자리)
  { id: 'mothallah', name: 'Mothallah', koName: '모탈라', bayer: 'α Tri', constellation: '삼각형자리', ra: 1.8848, dec: 29.5788, mag: 3.42, bv: 0.49, spectral: 'F6IV', distanceLy: 63 },
  { id: 'beta_tri', name: 'Beta Tri', koName: '베타 삼각형', bayer: 'β Tri', constellation: '삼각형자리', ra: 2.1592, dec: 34.9873, mag: 3.00, bv: 0.14, spectral: 'A5III', distanceLy: 127 },
  { id: 'gamma_tri', name: 'Gamma Tri', koName: '감마 삼각형', bayer: 'γ Tri', constellation: '삼각형자리', ra: 2.2886, dec: 33.8472, mag: 4.00, bv: 0.02, spectral: 'A1V', distanceLy: 112 },

  // Delphinus (돌고래자리)
  { id: 'sualocin', name: 'Sualocin', koName: '수알로킨', bayer: 'α Del', constellation: '돌고래자리', ra: 20.6606, dec: 15.9121, mag: 3.77, bv: -0.06, spectral: 'B9IV', distanceLy: 254 },
  { id: 'rotanev', name: 'Rotanev', koName: '로타네브', bayer: 'β Del', constellation: '돌고래자리', ra: 20.6258, dec: 14.5951, mag: 3.63, bv: 0.44, spectral: 'F5III', distanceLy: 101 },
  { id: 'gamma_del', name: 'Gamma Del', koName: '감마 돌고래', bayer: 'γ Del', constellation: '돌고래자리', ra: 20.7772, dec: 16.1243, mag: 4.27, bv: 1.04, spectral: 'K1IV', distanceLy: 101 },
  { id: 'delta_del', name: 'Delta Del', koName: '델타 돌고래', bayer: 'δ Del', constellation: '돌고래자리', ra: 20.7244, dec: 15.0746, mag: 4.43, bv: 0.30, spectral: 'A7IIIp', distanceLy: 223 },
  { id: 'epsilon_del', name: 'Aldulfin', koName: '알둘핀', bayer: 'ε Del', constellation: '돌고래자리', ra: 20.5535, dec: 11.3033, mag: 4.03, bv: -0.13, spectral: 'B6III', distanceLy: 330 },

  // Hercules (허큘리스자리)
  { id: 'kornephoros', name: 'Kornephoros', koName: '코르네포로스', bayer: 'β Her', constellation: '허큘리스자리', ra: 16.5036, dec: 21.4896, mag: 2.78, bv: 0.94, spectral: 'G7III', distanceLy: 139 },
  { id: 'zeta_her', name: 'Zeta Her', koName: '제타 허큘리스', bayer: 'ζ Her', constellation: '허큘리스자리', ra: 16.6881, dec: 31.6027, mag: 2.81, bv: 0.65, spectral: 'G0IV', distanceLy: 35 },
  { id: 'eta_her', name: 'Eta Her', koName: '에타 허큘리스', bayer: 'η Her', constellation: '허큘리스자리', ra: 16.7149, dec: 38.9223, mag: 3.48, bv: 0.92, spectral: 'G7III', distanceLy: 112 },
  { id: 'pi_her', name: 'Pi Her', koName: '파이 허큘리스', bayer: 'π Her', constellation: '허큘리스자리', ra: 17.2507, dec: 36.8092, mag: 3.16, bv: 1.44, spectral: 'K3II', distanceLy: 377 },
  { id: 'epsilon_her', name: 'Epsilon Her', koName: '엡실론 허큘리스', bayer: 'ε Her', constellation: '허큘리스자리', ra: 17.0046, dec: 30.9264, mag: 3.92, bv: -0.01, spectral: 'A0V', distanceLy: 155 },
];

export const CONSTELLATIONS_CATALOG: ConstellationEntry[] = [
  {
    id: 'umi', abbr: 'UMi', name: 'Ursa Minor', koName: '작은곰자리', ra: 15.2, dec: 79.0, artColor: 'rgba(125, 211, 252, 0.14)',
    description: '북극성을 품고 있는 북쪽 하늘의 대표적인 별자리입니다.',
    lines: [['polaris', 'yildun'], ['yildun', 'eps_umi'], ['eps_umi', 'zeta_umi'], ['zeta_umi', 'kochab'], ['kochab', 'pherkad'], ['pherkad', 'eta_umi'], ['eta_umi', 'zeta_umi']],
  },
  {
    id: 'uma', abbr: 'UMa', name: 'Ursa Major', koName: '큰곰자리', ra: 12.1, dec: 55.8, artColor: 'rgba(96, 165, 250, 0.14)',
    description: '북두칠성을 포함하는 가장 유명한 북쪽 하늘 별자리입니다.',
    lines: [['dubhe', 'merak'], ['merak', 'phecda'], ['phecda', 'megrez'], ['megrez', 'dubhe'], ['megrez', 'alioth'], ['alioth', 'mizar'], ['mizar', 'alkaid']],
  },
  {
    id: 'cas', abbr: 'Cas', name: 'Cassiopeia', koName: '카시오페이아자리', ra: 1.0, dec: 60.5, artColor: 'rgba(196, 181, 253, 0.14)',
    description: '뚜렷한 W(또는 M)자 형태로 북극성을 찾는 길잡이 역할을 합니다.',
    lines: [['caph', 'schedar'], ['schedar', 'gamma_cas'], ['gamma_cas', 'ruchbah'], ['ruchbah', 'segin']],
  },
  {
    id: 'ori', abbr: 'Ori', name: 'Orion', koName: '오리온자리', ra: 5.58, dec: 0.0, artColor: 'rgba(147, 197, 253, 0.16)',
    description: '겨울 밤하늘의 왕자. 삼태성(벨트)과 오리온 대성운(M42)이 유명합니다.',
    lines: [['betelgeuse', 'bellatrix'], ['betelgeuse', 'alnitak'], ['bellatrix', 'mintaka'], ['mintaka', 'alnilam'], ['alnilam', 'alnitak'], ['mintaka', 'rigel'], ['alnitak', 'saiph'], ['rigel', 'saiph']],
  },
  {
    id: 'cma', abbr: 'CMa', name: 'Canis Major', koName: '큰개자리', ra: 6.8, dec: -23.0, artColor: 'rgba(125, 211, 252, 0.13)',
    description: '가장 밝은 별 시리우스가 있는 겨울철 별자리입니다.',
    lines: [['sirius', 'mirzam'], ['sirius', 'wezen'], ['wezen', 'adhara'], ['wezen', 'aludra']],
  },
  {
    id: 'cmi', abbr: 'CMi', name: 'Canis Minor', koName: '작은개자리', ra: 7.55, dec: 6.8, artColor: 'rgba(186, 230, 253, 0.12)',
    description: '프로키온과 고메이사 두 별로 이루어진 작은 겨울철 별자리입니다.',
    lines: [['procyon', 'gomeisa']],
  },
  {
    id: 'tau', abbr: 'Tau', name: 'Taurus', koName: '황소자리', ra: 4.8, dec: 19.5, artColor: 'rgba(253, 186, 116, 0.13)',
    description: '붉은 알데바란, 히아데스 성단, 플레이아데스 성단(M45)을 품고 있습니다.',
    lines: [['alcyone', 'gamma_tau'], ['gamma_tau', 'aldebaran'], ['aldebaran', 'tianguan'], ['gamma_tau', 'elnath']],
  },
  {
    id: 'gem', abbr: 'Gem', name: 'Gemini', koName: '쌍둥이자리', ra: 7.1, dec: 23.0, artColor: 'rgba(253, 224, 71, 0.12)',
    description: '카스토르와 폴룩스 쌍둥이 별이 나란히 빛납니다.',
    lines: [['castor', 'pollux'], ['castor', 'mebsuta'], ['pollux', 'wasat'], ['wasat', 'alhena']],
  },
  {
    id: 'aur', abbr: 'Aur', name: 'Auriga', koName: '마차부자리', ra: 5.6, dec: 41.0, artColor: 'rgba(254, 240, 138, 0.12)',
    description: '오각형 형태를 이루며 황금빛 카펠라가 빛나는 겨울 별자리입니다.',
    lines: [['capella', 'menkalinan'], ['menkalinan', 'mahasim'], ['mahasim', 'elnath'], ['elnath', 'hassaleh'], ['hassaleh', 'capella']],
  },
  {
    id: 'cyg', abbr: 'Cyg', name: 'Cygnus', koName: '백조자리', ra: 20.2, dec: 38.0, artColor: 'rgba(165, 243, 252, 0.14)',
    description: '은하수를 가로질러 날아가는 모습의 북십자성 별자리입니다.',
    lines: [['deneb', 'sadr'], ['sadr', 'albireo'], ['delta_cyg', 'sadr'], ['sadr', 'gienah_cyg']],
  },
  {
    id: 'lyr', abbr: 'Lyr', name: 'Lyra', koName: '거문고자리', ra: 18.8, dec: 35.8, artColor: 'rgba(196, 181, 253, 0.14)',
    description: '직녀성 베가와 고리 성운(M57)이 있는 여름철 별자리입니다.',
    lines: [['vega', 'eps_lyr'], ['vega', 'zeta_lyr'], ['zeta_lyr', 'sheliak'], ['sheliak', 'sulafat'], ['sulafat', 'zeta_lyr']],
  },
  {
    id: 'aql', abbr: 'Aql', name: 'Aquila', koName: '독수리자리', ra: 19.75, dec: 7.5, artColor: 'rgba(147, 197, 253, 0.13)',
    description: '견우성 알타이르를 중심으로 양날개를 펼친 여름철 별자리입니다.',
    lines: [['tarazed', 'altair'], ['altair', 'alshain'], ['altair', 'zeta_aql'], ['altair', 'theta_aql']],
  },
  {
    id: 'leo', abbr: 'Leo', name: 'Leo', koName: '사자자리', ra: 10.7, dec: 18.5, artColor: 'rgba(253, 224, 71, 0.13)',
    description: '봄철 밤하늘에 거꾸로 된 물음표(낫 모양)로 뚜렷하게 나타납니다.',
    lines: [['regulus', 'eta_leo'], ['eta_leo', 'algieba'], ['algieba', 'adhafera'], ['adhafera', 'rasalas'], ['algieba', 'zosma'], ['zosma', 'denebola'], ['denebola', 'chertan'], ['chertan', 'regulus']],
  },
  {
    id: 'boo', abbr: 'Boo', name: 'Boötes', koName: '목동자리', ra: 14.5, dec: 28.0, artColor: 'rgba(251, 191, 36, 0.12)',
    description: '아크투루스를 품은 연(방패) 모양의 봄철 별자리입니다.',
    lines: [['muphrid', 'arcturus'], ['arcturus', 'izar'], ['izar', 'nekkar'], ['nekkar', 'seginus'], ['seginus', 'arcturus']],
  },
  {
    id: 'vir', abbr: 'Vir', name: 'Virgo', koName: '처녀자리', ra: 13.2, dec: 0.0, artColor: 'rgba(167, 243, 208, 0.12)',
    description: '청백색 스피카가 빛나는 봄철 황도 12궁 별자리입니다.',
    lines: [['spica', 'heze'], ['heze', 'porrima'], ['porrima', 'vindemiatrix']],
  },
  {
    id: 'sco', abbr: 'Sco', name: 'Scorpius', koName: '전갈자리', ra: 16.8, dec: -31.0, artColor: 'rgba(251, 146, 60, 0.14)',
    description: '여름 남쪽 하늘에 S자 꼬리와 붉은 안타레스가 돋보이는 별자리입니다.',
    lines: [['graffias', 'dschubba'], ['dschubba', 'antares'], ['antares', 'epsilon_sco'], ['epsilon_sco', 'sargas'], ['sargas', 'kappa_sco'], ['kappa_sco', 'shaula']],
  },
  {
    id: 'sgr', abbr: 'Sgr', name: 'Sagittarius', koName: '궁수자리', ra: 18.55, dec: -29.0, artColor: 'rgba(253, 186, 116, 0.14)',
    description: '은하수 중심부가 위치한 주전자 모양의 별자리입니다.',
    lines: [['alnasl', 'kaus_media'], ['kaus_media', 'kaus_australis'], ['kaus_australis', 'ascella'], ['ascella', 'nunki'], ['nunki', 'phi_sgr'], ['phi_sgr', 'kaus_borealis'], ['kaus_borealis', 'kaus_media'], ['kaus_media', 'phi_sgr']],
  },
  {
    id: 'peg', abbr: 'Peg', name: 'Pegasus', koName: '페가수스자리', ra: 23.4, dec: 21.5, artColor: 'rgba(165, 180, 252, 0.12)',
    description: '가을철 대사각형을 이루는 대표적인 별자리입니다.',
    lines: [['markab', 'scheat'], ['scheat', 'alpheratz'], ['alpheratz', 'algenib'], ['algenib', 'markab'], ['markab', 'enif']],
  },
  {
    id: 'and', abbr: 'And', name: 'Andromeda', koName: '안드로메다자리', ra: 1.2, dec: 35.5, artColor: 'rgba(196, 181, 253, 0.13)',
    description: '우리 은하의 이웃인 안드로메다 은하(M31)가 위치해 있습니다.',
    lines: [['alpheratz', 'mirach'], ['mirach', 'almach']],
  },
  {
    id: 'per', abbr: 'Per', name: 'Perseus', koName: '페르세우스자리', ra: 3.5, dec: 46.5, artColor: 'rgba(125, 211, 252, 0.12)',
    description: '식쌍성 알골과 8월 페르세우스자리 유성우로 유명합니다.',
    lines: [['gamma_per', 'mirfak'], ['mirfak', 'delta_per'], ['delta_per', 'eps_per'], ['mirfak', 'algol']],
  },
  {
    id: 'cru', abbr: 'Cru', name: 'Crux', koName: '남십자자리', ra: 12.45, dec: -60.0, artColor: 'rgba(147, 197, 253, 0.16)',
    description: '남반구 하늘에서 정남쪽을 가리키는 가장 작고 상징적인 별자리입니다.',
    lines: [['acrux', 'gacrux'], ['mimosa', 'imai']],
  },
  {
    id: 'crb', abbr: 'CrB', name: 'Corona Borealis', koName: '북쪽왕관자리', ra: 15.6, dec: 28.0, artColor: 'rgba(253, 224, 71, 0.11)',
    description: '반원 모양으로 둥글게 모여 빛나는 우아한 봄철 별자리입니다.',
    lines: [['theta_crb', 'nusakan'], ['nusakan', 'alphecca'], ['alphecca', 'gamma_crb'], ['gamma_crb', 'delta_crb']],
  },
  {
    id: 'ari', abbr: 'Ari', name: 'Aries', koName: '양자리', ra: 2.0, dec: 21.5, artColor: 'rgba(253, 186, 116, 0.12)',
    description: '황도 12궁의 첫 번째 별자리로, 하말과 쉐라탄이 나란히 빛납니다.',
    lines: [['hamal', 'sheratan'], ['sheratan', 'mesarthim']],
  },
  {
    id: 'tri', abbr: 'Tri', name: 'Triangulum', koName: '삼각형자리', ra: 2.1, dec: 32.8, artColor: 'rgba(125, 211, 252, 0.12)',
    description: '안드로메다자리 남쪽의 깔끔한 이등변삼각형 별자리입니다.',
    lines: [['mothallah', 'beta_tri'], ['beta_tri', 'gamma_tri'], ['gamma_tri', 'mothallah']],
  },
  {
    id: 'del', abbr: 'Del', name: 'Delphinus', koName: '돌고래자리', ra: 20.65, dec: 14.5, artColor: 'rgba(56, 189, 248, 0.14)',
    description: '여름 밤하늘 은하수 옆을 뛰어오르는 사랑스러운 작은 마름모 별자리입니다.',
    lines: [['sualocin', 'rotanev'], ['rotanev', 'delta_del'], ['delta_del', 'gamma_del'], ['gamma_del', 'sualocin'], ['rotanev', 'epsilon_del']],
  },
  {
    id: 'her', abbr: 'Her', name: 'Hercules', koName: '허큘리스자리', ra: 16.85, dec: 32.0, artColor: 'rgba(167, 139, 250, 0.13)',
    description: '웅장한 구상성단 M13을 품고 있는 쐐기돌 모양의 북쪽 하늘 별자리입니다.',
    lines: [['kornephoros', 'zeta_her'], ['zeta_her', 'eta_her'], ['eta_her', 'pi_her'], ['pi_her', 'epsilon_her'], ['epsilon_her', 'zeta_her']],
  },
];

export const DSO_CATALOG: DsoEntry[] = [
  { id: 'm31', catalog: 'M31', name: 'Andromeda Galaxy', koName: '안드로메다 은하', type: 'galaxy', typeLabel: '나선은하', ra: 0.7123, dec: 41.2688, mag: 3.44, sizeArcmin: 178, distanceLy: '253만 광년', constellation: '안드로메다자리', color: '#e2e8f0', description: '우리 은하에서 가장 가까운 대형 나선은하로, 어두운 밤하늘에서 맨눈으로도 희미하게 관측됩니다.' },
  { id: 'm42', catalog: 'M42', name: 'Orion Nebula', koName: '오리온 대성운', type: 'nebula', typeLabel: '방출성운', ra: 5.5881, dec: -5.3911, mag: 4.0, sizeArcmin: 85, distanceLy: '1,344 광년', constellation: '오리온자리', color: '#f472b6', description: '수많은 아기 별들이 탄생하고 있는 가장 밝고 화려한 별 탄생 성운입니다.' },
  { id: 'm45', catalog: 'M45', name: 'Pleiades', koName: '플레이아데스 성단 (좀생이별)', type: 'cluster', typeLabel: '산개성단', ra: 3.7836, dec: 24.1167, mag: 1.6, sizeArcmin: 110, distanceLy: '444 광년', constellation: '황소자리', color: '#93c5fd', description: '푸른 반사성운에 둘러싸인 아름다운 산개성단으로 일곱 자매 별로도 불립니다.' },
  { id: 'm13', catalog: 'M13', name: 'Hercules Globular Cluster', koName: '허큘리스 구상성단', type: 'cluster', typeLabel: '구상성단', ra: 16.695, dec: 36.4614, mag: 5.8, sizeArcmin: 20, distanceLy: '22,200 광년', constellation: '허큘리스자리', color: '#fef08a', description: '약 30만 개 이상의 늙은 별이 공 모양으로 빽빽하게 모여 있는 구상성단입니다.' },
  { id: 'm57', catalog: 'M57', name: 'Ring Nebula', koName: '고리 성운', type: 'planetary', typeLabel: '행성상성운', ra: 18.8931, dec: 33.0292, mag: 8.8, sizeArcmin: 1.5, distanceLy: '2,570 광년', constellation: '거문고자리', color: '#38bdf8', description: '별이 수명을 다하며 뿜어낸 가스가 빛나는 도넛 모양의 행성상성운입니다.' },
  { id: 'm51', catalog: 'M51', name: 'Whirlpool Galaxy', koName: '부자 은하 (소용돌이 은하)', type: 'galaxy', typeLabel: '나선은하', ra: 13.498, dec: 47.1953, mag: 8.4, sizeArcmin: 11, distanceLy: '2,300만 광년', constellation: '사냥개자리', color: '#cbd5e1', description: '완벽한 나선 팔 구조와 동반 은하 NGC 5195가 어우러진 명품 은하입니다.' },
  { id: 'm1', catalog: 'M1', name: 'Crab Nebula', koName: '게 성운', type: 'supernova', typeLabel: '초신성잔해', ra: 5.5756, dec: 22.0145, mag: 8.4, sizeArcmin: 6, distanceLy: '6,500 광년', constellation: '황소자리', color: '#fb7185', description: '1054년 폭발한 초신성의 잔해로 중심에 빠르게 회전하는 펄서가 있습니다.' },
  { id: 'm27', catalog: 'M27', name: 'Dumbbell Nebula', koName: '아령 성운', type: 'planetary', typeLabel: '행성상성운', ra: 19.9934, dec: 22.7211, mag: 7.5, sizeArcmin: 8, distanceLy: '1,360 광년', constellation: '여우자리', color: '#2dd4bf', description: '쌍안경으로도 관측 가능한 크고 밝은 행성상성운입니다.' },
  { id: 'm8', catalog: 'M8', name: 'Lagoon Nebula', koName: '석호 성운', type: 'nebula', typeLabel: '방출성운', ra: 18.0603, dec: -24.3867, mag: 6.0, sizeArcmin: 90, distanceLy: '4,100 광년', constellation: '궁수자리', color: '#fb7185', description: '은하수 중심부 궁수자리에서 붉게 빛나는 거대한 성간 가스 구름입니다.' },
  { id: 'm20', catalog: 'M20', name: 'Trifid Nebula', koName: '삼열 성운', type: 'nebula', typeLabel: '방출성운', ra: 18.0439, dec: -23.03, mag: 6.3, sizeArcmin: 28, distanceLy: '4,100 광년', constellation: '궁수자리', color: '#ec4899', description: '어두운 먼지 띠에 의해 세 갈래로 나뉜 것처럼 보이는 신비로운 성운입니다.' },
  { id: 'm16', catalog: 'M16', name: 'Eagle Nebula', koName: '독수리 성운 (창조의 기둥)', type: 'nebula', typeLabel: '방출성운', ra: 18.3133, dec: -13.8067, mag: 6.4, sizeArcmin: 35, distanceLy: '5,700 광년', constellation: '뱀자리', color: '#f59e0b', description: '허블과 제임스 웹이 촬영한 유명한 "창조의 기둥"이 있는 곳입니다.' },
  { id: 'm104', catalog: 'M104', name: 'Sombrero Galaxy', koName: '솜브레로 은하', type: 'galaxy', typeLabel: '나선은하', ra: 12.6665, dec: -11.6231, mag: 8.0, sizeArcmin: 9, distanceLy: '3,100만 광년', constellation: '처녀자리', color: '#fde68a', description: '멕시코 모자 솜브레로를 닮은 뚜렷한 먼지 띠가 인상적인 은하입니다.' },
  { id: 'm81', catalog: 'M81', name: 'Bode\'s Galaxy', koName: '보데 은하', type: 'galaxy', typeLabel: '나선은하', ra: 9.9259, dec: 69.0653, mag: 6.94, sizeArcmin: 27, distanceLy: '1,200만 광년', constellation: '큰곰자리', color: '#e2e8f0', description: '큰곰자리에 위치한 밝은 대형 나선은하입니다.' },
  { id: 'm44', catalog: 'M44', name: 'Beehive Cluster', koName: '벌집 성단 (프레세페)', type: 'cluster', typeLabel: '산개성단', ra: 8.6733, dec: 19.6667, mag: 3.7, sizeArcmin: 95, distanceLy: '577 광년', constellation: '게자리', color: '#fef9c3', description: '맨눈으로 뿌연 구름처럼 보이는 아름다운 산개성단입니다.' },
  { id: 'ngc869', catalog: 'NGC 869', name: 'Double Cluster', koName: '페르세우스 이중성단', type: 'cluster', typeLabel: '산개성단', ra: 2.3167, dec: 57.15, mag: 4.3, sizeArcmin: 30, distanceLy: '7,500 광년', constellation: '페르세우스자리', color: '#bae6fd', description: '두 개의 찬란한 산개성단이 나란히 붙어 있는 장관입니다.' },
  { id: 'lmc', catalog: 'LMC', name: 'Large Magellanic Cloud', koName: '대마젤란 은하', type: 'galaxy', typeLabel: '불규칙은하', ra: 5.3928, dec: -69.7561, mag: 0.9, sizeArcmin: 645, distanceLy: '16.3만 광년', constellation: '황새치자리', color: '#cbd5e1', description: '남반구 밤하늘에서 맨눈으로 선명하게 보이는 우리 은하의 위성은하입니다.' },
  { id: 'smc', catalog: 'SMC', name: 'Small Magellanic Cloud', koName: '소마젤란 은하', type: 'galaxy', typeLabel: '불규칙은하', ra: 0.8767, dec: -72.8003, mag: 2.7, sizeArcmin: 320, distanceLy: '20만 광년', constellation: '큰부리새자리', color: '#cbd5e1', description: '대마젤란 은하와 함께 남반구를 빛내는 대표적인 왜소은하입니다.' },
];

export interface BackgroundStar {
  ra: number;
  dec: number;
  mag: number;
  bv: number;
  phase: number;
}

/** Deterministic PRNG for consistent starfield */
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

/**
 * Generate ~2,200 realistic background stars with higher density near the galactic plane (Milky Way)
 */
export function generateBackgroundStars(count = 2200): BackgroundStar[] {
  const rand = mulberry32(20261230);
  const stars: BackgroundStar[] = [];

  for (let i = 0; i < count; i++) {
    const isGalactic = i < count * 0.42;
    let ra: number;
    let dec: number;

    if (isGalactic) {
      // Sample roughly along the galactic plane (galactic north pole: RA 12h51m, Dec +27.1°)
      const lon = rand() * Math.PI * 2;
      const lat = (rand() + rand() + rand() - 1.5) * 0.34; // Gaussian-like concentration
      const cosb = Math.cos(lat);
      const xg = cosb * Math.cos(lon);
      const yg = cosb * Math.sin(lon);
      const zg = Math.sin(lat);

      // Rotate galactic -> equatorial (approximate J2000)
      const inc = 62.87 * (Math.PI / 180);
      const node = 282.86 * (Math.PI / 180);
      const xe = xg;
      const ye = yg * Math.cos(inc) - zg * Math.sin(inc);
      const ze = yg * Math.sin(inc) + zg * Math.cos(inc);

      const xFinal = xe * Math.cos(node) - ye * Math.sin(node);
      const yFinal = xe * Math.sin(node) + ye * Math.cos(node);
      const raRad = Math.atan2(yFinal, xFinal);
      ra = ((raRad * 180) / Math.PI + 360) % 360 / 15;
      dec = (Math.asin(Math.max(-1, Math.min(1, ze))) * 180) / Math.PI;
    } else {
      ra = rand() * 24;
      dec = (Math.asin(rand() * 2 - 1) * 180) / Math.PI;
    }

    // Magnitude distribution (more faint stars than bright ones)
    const u = rand();
    const mag = 3.2 + Math.pow(u, 0.55) * 3.4;
    const bv = -0.25 + rand() * 1.75;
    stars.push({ ra, dec, mag, bv, phase: rand() * Math.PI * 2 });
  }

  return stars;
}

export const MILKY_WAY_NODES: Array<{ ra: number; dec: number; intensity: number; radiusDeg: number }> = (() => {
  const rand = mulberry32(991122);
  const nodes: Array<{ ra: number; dec: number; intensity: number; radiusDeg: number }> = [];
  const inc = 62.87 * (Math.PI / 180);
  const node = 282.86 * (Math.PI / 180);

  for (let i = 0; i < 64; i++) {
    const lon = (i / 64) * Math.PI * 2;
    const lat = (rand() - 0.5) * 0.08;
    const cosb = Math.cos(lat);
    const xg = cosb * Math.cos(lon);
    const yg = cosb * Math.sin(lon);
    const zg = Math.sin(lat);

    const xe = xg;
    const ye = yg * Math.cos(inc) - zg * Math.sin(inc);
    const ze = yg * Math.sin(inc) + zg * Math.cos(inc);
    const xFinal = xe * Math.cos(node) - ye * Math.sin(node);
    const yFinal = xe * Math.sin(node) + ye * Math.cos(node);

    const ra = (((Math.atan2(yFinal, xFinal) * 180) / Math.PI + 360) % 360) / 15;
    const dec = (Math.asin(Math.max(-1, Math.min(1, ze))) * 180) / Math.PI;
    // Brighter near galactic core (Sagittarius, lon ~ 0)
    const coreBoost = 0.55 + 0.45 * Math.pow(Math.max(0, Math.cos(lon)), 2);
    nodes.push({
      ra,
      dec,
      intensity: (0.045 + rand() * 0.03) * coreBoost,
      radiusDeg: 14 + rand() * 12,
    });
  }
  return nodes;
})();
