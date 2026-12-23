/**
 * Googlebot & Search Engine Auto-Crawl Pinger
 * demonst에 신규 프로젝트나 프로필이 등록/수정될 때 구글봇에 즉시 재크롤링 신호를 전송합니다.
 */

export async function pingSearchEngines(productId?: string): Promise<boolean> {
  const sitemapUrl = 'https://demonst.vercel.app/sitemap.xml';
  const productUrl = productId ? `https://demonst.vercel.app/?product=${encodeURIComponent(productId)}` : undefined;
  console.log('🤖 [SEO] 구글봇 및 검색엔진 자동 크롤링 핑 신호 발송 중...', productUrl || '');

  let success = false;

  // 1. demonst Vercel Serverless API (/api/ping) 호출
  try {
    const res = await fetch('/api/ping', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sitemapUrl, productUrl }),
    });
    if (res.ok) {
      const data = await res.json();
      console.log('✅ [SEO] Vercel Serverless를 통한 검색엔진 핑 완료:', data);
      success = true;
    }
  } catch {
    // 로컬 환경 등에서는 /api/ping이 직접 지원되지 않을 수 있음
  }

  // 2. Google WebSub Hub 실시간 RSS 피드 알림 (no-cors)
  try {
    const feedBody = new URLSearchParams({
      'hub.mode': 'publish',
      'hub.url': 'https://demonst.vercel.app/feed.xml',
    });
    fetch('https://pubsubhubbub.appspot.com/', {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: feedBody.toString(),
    }).catch(() => {});
    success = true;
  } catch {}

  return success;
}
