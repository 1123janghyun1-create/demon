// api/sky-ai.js
// Conversational AI Sky Assistant powered by Gemini 2.5 Flash (server-side proxy).
// Set GEMINI_API_KEY in Vercel Environment Variables. Falls back cleanly if unavailable.

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }

  const { question, context } = body || {};
  const promptText = String(question || '').trim();
  if (!promptText) {
    return res.status(400).json({ error: '질문을 입력해주세요.' });
  }

  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();

  const sysContext = context
    ? `현재 관측 정보:
- 위치: ${context.locationName || '서울'} (위도 ${context.lat ?? 37.57}, 경도 ${context.lon ?? 126.98})
- 관측 시간: ${context.timeStr || ''}
- 광해 등급: Bortle ${context.bortle ?? 4}
- 날씨/구름량: ${context.weatherSummary || '정보 없음'}
- 현재 지평선 위 주요 천체: ${(context.visibleObjects || []).join(', ') || '계산 중'}
- 현재 선택된 천체: ${context.selectedName || '없음'}`
    : '';

  const systemInstruction = `당신은 'demonstSKY' 웹 플라네타리움의 친절하고 전문적인 한국어 AI 천문 관측 도우미입니다.
사용자의 질문에 간결하고 정확하게 한국어로 답하세요(3~6문장 권장).
답변에 특정 천체가 포함되면 정확한 한글/영문 이름과 대략적인 방향·고도·관측 팁을 알려주세요.
${sysContext}`;

  if (!apiKey) {
    return res.status(200).json({
      success: true,
      fallback: true,
      answer: buildFallbackAnswer(promptText, context),
    });
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemInstruction }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: promptText }],
          },
        ],
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 512,
        },
      }),
    });

    if (!response.ok) {
      return res.status(200).json({
        success: true,
        fallback: true,
        answer: buildFallbackAnswer(promptText, context),
      });
    }

    const json = await response.json();
    const text =
      json?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim() || '';

    if (!text) {
      return res.status(200).json({
        success: true,
        fallback: true,
        answer: buildFallbackAnswer(promptText, context),
      });
    }

    return res.status(200).json({
      success: true,
      fallback: false,
      model: 'gemini-2.5-flash',
      answer: text,
    });
  } catch {
    return res.status(200).json({
      success: true,
      fallback: true,
      answer: buildFallbackAnswer(promptText, context),
    });
  }
}

function buildFallbackAnswer(question, context) {
  const q = question.toLowerCase();
  const visible = Array.isArray(context?.visibleObjects) ? context.visibleObjects : [];
  if (q.includes('주황') || q.includes('붉은') || q.includes('빨간')) {
    return '밤하늘에서 주황색·붉은색으로 밝게 보이는 천체는 주로 화성(행성), 오리온자리의 베텔게우스(적색 초거성), 전갈자리의 안타레스, 목동자리의 아크투루스, 황소자리의 알데바란입니다. 상단 검색창이나 오늘 밤 추천 플래너에서 고도가 높은 순서로 바로 이동해보세요!';
  }
  if (q.includes('초보') || q.includes('맨눈') || q.includes('추천')) {
    const top = visible.slice(0, 4).join(', ') || '달, 목성, 금성, 오리온자리';
    return `현재 위치(${context?.locationName || '서울'})에서 입문자가 맨눈으로 보기 좋은 후보: ${top}. 도심(광해 Bortle ${context?.bortle ?? 4})에서는 달과 밝은 행성, 1등성 별자리부터 찾아보시는 것을 추천합니다. 하단 [플래너] 탭에서 최적의 관측 시간표를 바로 생성할 수 있어요!`;
  }
  if (q.includes('날씨') || q.includes('구름') || q.includes('관측')) {
    return `현재 관측 조건: ${context?.weatherSummary || 'Open-Meteo 실시간 날씨 데이터를 불러오는 중입니다.'} 상·중·하층운이 적고 달빛 방해가 덜한 시간대가 가장 좋습니다.`;
  }
  return `질문 감사합니다! 현재 하늘(${context?.locationName || '서울'})에 떠 있는 주요 천체는 ${visible.slice(0, 5).join(', ') || '별자리와 행성들'}입니다. 원하는 천체 이름을 상단 검색창에 입력하거나 [투어] 버튼으로 음성 별자리 가이드를 시작해보세요. (참고: Vercel 환경변수 GEMINI_API_KEY를 설정하면 Gemini 2.5 Flash 실시간 답변이 활성화됩니다.)`;
}
