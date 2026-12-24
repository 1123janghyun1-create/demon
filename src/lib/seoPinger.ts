/**
 * Googlebot & Search Engine Auto-Crawl Pinger
 * 신규 프로젝트 / 빌더 프로필 / 커뮤니티 글 등록·수정 시 즉시 검색엔진 갱신 신호를 전송합니다.
 * INDEXNOW_KEY 미설정 시 서버에서 IndexNow 전송은 조용히 건너뜁니다.
 */

export interface PingTarget {
  productId?: string;
  builderId?: string;
  postId?: string;
}

export async function pingSearchEngines(target?: string | PingTarget): Promise<boolean> {
  const siteBaseUrl = 'https://demonst.vercel.app';
  const sitemapUrl = `${siteBaseUrl}/sitemap.xml`;

  const resolved: PingTarget =
    typeof target === 'string' ? { productId: target } : target || {};

  const productUrl = resolved.productId
    ? `${siteBaseUrl}/?product=${encodeURIComponent(resolved.productId)}`
    : undefined;
  const builderUrl = resolved.builderId
    ? `${siteBaseUrl}/builders/${encodeURIComponent(resolved.builderId)}`
    : undefined;
  const postUrl = resolved.postId
    ? `${siteBaseUrl}/?post=${encodeURIComponent(resolved.postId)}`
    : undefined;

  let success = false;

  // 1. demonst Vercel Serverless API (/api/ping) 호출
  try {
    const res = await fetch('/api/ping', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sitemapUrl, productUrl, builderUrl, postUrl }),
    });
    if (res.ok) {
      success = true;
    }
  } catch {
    // 로컬 환경 등에서는 /api/ping이 직접 지원되지 않을 수 있음
  }

  // 2. Google WebSub Hub 실시간 RSS 피드 알림 (no-cors)
  try {
    const feedBody = new URLSearchParams({
      'hub.mode': 'publish',
      'hub.url': `${siteBaseUrl}/feed.xml`,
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
