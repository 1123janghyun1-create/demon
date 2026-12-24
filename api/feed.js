// api/feed.js
// Dynamic RSS 2.0 + Media RSS Feed (/feed.xml) with live Supabase products, community posts & builders
// Uses .range() pagination so new and existing items are included automatically.

import { createClient } from '@supabase/supabase-js';
import {
  SITE_URL,
  SUPABASE_URL,
  SUPABASE_KEY,
  fetchAllRows,
  escapeXml,
  normalizeImageUrl,
  isPublicRecord,
  isValidId,
  builderProfileUrl,
  productDetailUrl,
  communityPostUrl,
} from './_seo-helpers.js';

export default async function handler(req, res) {
  let products = [];
  let builders = [];
  let communityPosts = [];

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
    const [pData, bData, cData] = await Promise.all([
      fetchAllRows(supabase, 'products', '*', 'created_at', false),
      fetchAllRows(supabase, 'builders', 'id, name, role, bio, avatar, updated_at', 'updated_at', false),
      fetchAllRows(supabase, 'community_posts', 'id, title, content, tag, author, avatar, created_at', 'created_at', false),
    ]);
    products = pData.filter((p) => isPublicRecord(p) && isValidId(p.id) && p.title);
    builders = bData.filter((b) => isPublicRecord(b) && isValidId(b.id) && b.name);
    communityPosts = cData.filter((c) => isPublicRecord(c) && isValidId(c.id) && c.title);
  } catch (err) {
    console.warn('feed.js supabase warning:', err?.message);
  }

  const nowRfc = new Date().toUTCString();

  let rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
     xmlns:atom="http://www.w3.org/2005/Atom"
     xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>demonst — 인디 메이커 앱 테스트 &amp; 런치패드</title>
    <link>${SITE_URL}/</link>
    <description>사이드 프로젝트와 인디 메이커를 위한 무료 앱 테스트, 베타 피드백, 10초 런치패드 실시간 피드</description>
    <language>ko-KR</language>
    <lastBuildDate>${nowRfc}</lastBuildDate>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
    <image>
      <url>${SITE_URL}/demon-mascot.png</url>
      <title>demonst</title>
      <link>${SITE_URL}/</link>
    </image>
`;

  for (const p of products) {
    const link = productDetailUrl(p.id);
    const pubDate = p.bumped_at || p.created_at ? new Date(p.bumped_at || p.created_at).toUTCString() : nowRfc;
    const shot = normalizeImageUrl(p.screenshot) || normalizeImageUrl(p.icon) || `${SITE_URL}/demon-mascot.png`;
    const desc = `${p.tagline || ''} — ${(p.description || p.instructions || '').slice(0, 400)}`;

    rss += `    <item>
      <title>${escapeXml(`[신규 앱] ${p.title} — ${p.tagline || p.category || '사이드 프로젝트'}`)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${escapeXml(p.category || '사이드프로젝트')}</category>
      <description>${escapeXml(desc)}</description>
      <media:content url="${escapeXml(shot)}" medium="image" />
      <media:thumbnail url="${escapeXml(normalizeImageUrl(p.icon) || shot)}" />
    </item>
`;
  }

  for (const c of communityPosts) {
    const link = communityPostUrl(c.id);
    const pubDate = c.created_at ? new Date(c.created_at).toUTCString() : nowRfc;
    const avatar = normalizeImageUrl(c.avatar) || `${SITE_URL}/demon-mascot.png`;

    rss += `    <item>
      <title>${escapeXml(`[커뮤니티/${c.tag || '잡담'}] ${c.title}`)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${escapeXml(c.tag || '커뮤니티')}</category>
      <description>${escapeXml((c.content || '').slice(0, 400))}</description>
      <media:content url="${escapeXml(avatar)}" medium="image" />
    </item>
`;
  }

  for (const b of builders) {
    const link = builderProfileUrl(b.id);
    const pubDate = b.updated_at ? new Date(b.updated_at).toUTCString() : nowRfc;
    const avatar = normalizeImageUrl(b.avatar) || `${SITE_URL}/demon-mascot.png`;

    rss += `    <item>
      <title>${escapeXml(`[인디 메이커] ${b.name} (${b.role || '빌더'})`)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>인디메이커</category>
      <description>${escapeXml(b.bio || 'demonst에서 활동 중인 인디 메이커입니다.')}</description>
      <media:content url="${escapeXml(avatar)}" medium="image" />
    </item>
`;
  }

  rss += `  </channel>
</rss>
`;

  res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  res.status(200).send(rss);
}
