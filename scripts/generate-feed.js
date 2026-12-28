// scripts/generate-feed.js
// Generates public/feed.xml (RSS 2.0 + Media RSS) from live Supabase data via .range() pagination
// Falls back to local JSON only if Supabase is unreachable.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://vwtlhgqmndrshjcekhii.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_It2EcGB26YzpEj6vbZQ5-g_GorZe1C5';
const siteBaseUrl = 'https://demonst.vercel.app';

function escapeXml(unsafe) {
  if (!unsafe) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  let clean = url.trim().replace(/&amp;/g, '&');
  if (!clean || clean.startsWith('data:') || clean.startsWith('blob:')) return '';
  clean = clean.replace(/http:\/\/demonst\.vercel\.app/g, siteBaseUrl);
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  return `${siteBaseUrl}${clean.startsWith('/') ? '' : '/'}${clean}`;
}

async function fetchAllRows(supabase, table, select = '*', orderCol = null) {
  const PAGE_SIZE = 1000;
  const rows = [];
  let from = 0;
  while (true) {
    let q = supabase.from(table).select(select).range(from, from + PAGE_SIZE - 1);
    if (orderCol) q = q.order(orderCol, { ascending: false });
    const { data, error } = await q;
    if (error || !Array.isArray(data) || data.length === 0) break;
    rows.push(...data);
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }
  return rows;
}

async function generateRssFeed() {
  console.log('📡 Googlebot & 검색엔진 자동 크롤링용 RSS Feed (feed.xml) 생성 중...');

  let products = [];
  let builders = [];
  let communityPosts = [];

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const [pData, bData, cData] = await Promise.all([
      fetchAllRows(supabase, 'products', '*', 'created_at'),
      fetchAllRows(supabase, 'builders', 'id, name, role, bio, avatar, updated_at', 'updated_at'),
      fetchAllRows(supabase, 'community_posts', 'id, title, content, tag, author, avatar, created_at', 'created_at'),
    ]);
    products = pData.filter((p) => p && p.id && p.title && !p.is_deleted && !p.is_private);
    builders = bData.filter((b) => b && b.id && b.name);
    communityPosts = cData.filter((c) => c && c.id && c.title);
  } catch (err) {
    console.warn('Supabase fetch fallback during feed generation:', err?.message);
  }

  if (products.length === 0) {
    try {
      const productsPath = path.join(__dirname, '../src/data/products.json');
      if (fs.existsSync(productsPath)) {
        products = JSON.parse(fs.readFileSync(productsPath, 'utf8'));
      }
    } catch {}
  }
  if (builders.length === 0) {
    try {
      const buildersPath = path.join(__dirname, '../src/data/builders_data.json');
      if (fs.existsSync(buildersPath)) {
        builders = JSON.parse(fs.readFileSync(buildersPath, 'utf8'));
      }
    } catch {}
  }

  const buildDate = new Date().toUTCString();

  let rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
     xmlns:atom="http://www.w3.org/2005/Atom"
     xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>demonst — 인디 메이커 앱 테스트 &amp; 런치패드</title>
    <link>${siteBaseUrl}/</link>
    <description>사이드 프로젝트와 인디 메이커를 위한 무료 앱 테스트, 베타 피드백, 10초 런치패드 실시간 피드</description>
    <language>ko-KR</language>
    <lastBuildDate>${buildDate}</lastBuildDate>
    <atom:link href="${siteBaseUrl}/feed.xml" rel="self" type="application/rss+xml" />
    <image>
      <url>${siteBaseUrl}/demon-mascot.png</url>
      <title>demonst</title>
      <link>${siteBaseUrl}/</link>
    </image>
`;

  for (const p of products) {
    const pUrl = `${siteBaseUrl}/?product=${encodeURIComponent(p.id)}`;
    const pubDate = p.bumped_at || p.created_at ? new Date(p.bumped_at || p.created_at).toUTCString() : buildDate;
    const shot = normalizeImageUrl(p.screenshot) || normalizeImageUrl(p.icon) || `${siteBaseUrl}/demon-mascot.png`;
    rss += `    <item>
      <title>${escapeXml(`[신규 앱] ${p.title} — ${p.tagline || p.category || '사이드 프로젝트'}`)}</title>
      <link>${escapeXml(pUrl)}</link>
      <guid isPermaLink="true">${escapeXml(pUrl)}</guid>
      <description>${escapeXml((p.description || p.tagline || '').slice(0, 400))}</description>
      <category>${escapeXml(p.category || '사이드프로젝트')}</category>
      <pubDate>${pubDate}</pubDate>
      <media:content url="${escapeXml(shot)}" medium="image" />
    </item>
`;
  }

  for (const c of communityPosts) {
    const cUrl = `${siteBaseUrl}/?post=${encodeURIComponent(c.id)}`;
    const pubDate = c.created_at ? new Date(c.created_at).toUTCString() : buildDate;
    rss += `    <item>
      <title>${escapeXml(`[커뮤니티/${c.tag || '잡담'}] ${c.title}`)}</title>
      <link>${escapeXml(cUrl)}</link>
      <guid isPermaLink="true">${escapeXml(cUrl)}</guid>
      <description>${escapeXml((c.content || '').slice(0, 400))}</description>
      <category>${escapeXml(c.tag || '커뮤니티')}</category>
      <pubDate>${pubDate}</pubDate>
    </item>
`;
  }

  for (const b of builders) {
    const bUrl = `${siteBaseUrl}/builders/${encodeURIComponent(b.id)}`;
    const pubDate = b.updated_at ? new Date(b.updated_at).toUTCString() : buildDate;
    const avatar = normalizeImageUrl(b.avatar) || `${siteBaseUrl}/demon-mascot.png`;
    rss += `    <item>
      <title>${escapeXml(`[인디 메이커] ${b.name} (${b.role || '빌더'})`)}</title>
      <link>${escapeXml(bUrl)}</link>
      <guid isPermaLink="true">${escapeXml(bUrl)}</guid>
      <description>${escapeXml(b.bio || 'demonst에서 활동 중인 인디 메이커입니다.')}</description>
      <category>인디메이커</category>
      <pubDate>${pubDate}</pubDate>
      <media:content url="${escapeXml(avatar)}" medium="image" />
    </item>
`;
  }

  rss += `  </channel>\n</rss>\n`;

  const outputPath = path.join(__dirname, '../public/feed.xml');
  fs.writeFileSync(outputPath, rss, 'utf8');
  console.log(`✅ feed.xml 생성 완료! (프로젝트: ${products.length}개, 게시글: ${communityPosts.length}개, 빌더: ${builders.length}명)`);
}

generateRssFeed().catch((err) => {
  console.error('Feed generation error:', err);
});
