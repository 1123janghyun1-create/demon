// api/sitemap.js
// Clean, High-Signal Dynamic XML Sitemap + Google Image Sitemap Extensions
// Includes ONLY canonical indexable URLs (zero duplicate /?tab=test, zero thin /?q= doorway search pages!).

import { createClient } from '@supabase/supabase-js';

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
  if (clean.startsWith('data:') || clean.startsWith('blob:')) return '';
  if (clean.startsWith('http://demonst.vercel.app')) {
    clean = clean.replace('http://demonst.vercel.app', siteBaseUrl);
  }
  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    try {
      const u = new URL(clean);
      if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString();
    } catch {
      return '';
    }
    return '';
  }
  return `${siteBaseUrl}${clean.startsWith('/') ? '' : '/'}${clean}`;
}

function isPublicRecord(row) {
  if (!row || !row.id) return false;
  if (row.is_deleted === true || row.deleted === true || row.deleted_at) return false;
  if (row.is_private === true || row.is_public === false || row.visibility === 'private') return false;
  return true;
}

function isValidId(id) {
  if (!id || typeof id !== 'string') return false;
  const trimmed = id.trim();
  if (!trimmed || trimmed.length > 200) return false;
  return !/[\s<>"{}|\\^`]/.test(trimmed);
}

function formatDate(iso) {
  if (!iso) return new Date().toISOString().split('T')[0];
  const d = new Date(iso);
  if (isNaN(d.getTime())) return new Date().toISOString().split('T')[0];
  return d.toISOString().split('T')[0];
}

export default async function handler(req, res) {
  let products = [];
  let builders = [];
  let feedbacks = [];
  let communityPosts = [];

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const [pRes, bRes, fRes, cRes] = await Promise.all([
      supabase.from('products').select('*').order('created_at', { ascending: false }).limit(1000),
      supabase.from('builders').select('id, name, role, avatar, updated_at').order('updated_at', { ascending: false }).limit(1000),
      supabase.from('feedbacks').select('id, product_id, content, screenshot, created_at').order('created_at', { ascending: false }).limit(1000),
      supabase.from('community_posts').select('id, title, content, tag, created_at').order('created_at', { ascending: false }).limit(1000),
    ]);
    if (Array.isArray(pRes?.data)) products = pRes.data.filter((p) => isPublicRecord(p) && isValidId(p.id) && p.title);
    if (Array.isArray(bRes?.data)) builders = bRes.data.filter((b) => isPublicRecord(b) && isValidId(b.id) && b.name);
    if (Array.isArray(fRes?.data)) feedbacks = fRes.data.filter((f) => isPublicRecord(f));
    if (Array.isArray(cRes?.data)) communityPosts = cRes.data.filter((c) => isPublicRecord(c) && isValidId(c.id) && c.title);
  } catch (err) {
    console.warn('Supabase fetch failed during dynamic sitemap generation:', err?.message);
  }

  const latestProductDate = products[0]
    ? formatDate(products[0].bumped_at || products[0].updated_at || products[0].created_at)
    : formatDate(null);
  const latestPostDate = communityPosts[0]
    ? formatDate(communityPosts[0].updated_at || communityPosts[0].created_at)
    : latestProductDate;
  const latestBuilderDate = builders[0]
    ? formatDate(builders[0].updated_at || builders[0].created_at)
    : latestProductDate;

  const seenLocs = new Set();

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <!-- 1. demonst 메인 홈 & 브랜드 이미지 -->
  <url>
    <loc>${siteBaseUrl}/</loc>
    <lastmod>${latestProductDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
    <image:image>
      <image:loc>${siteBaseUrl}/demon-mascot.png</image:loc>
      <image:title>demonst - 인디 메이커 앱 테스트 &amp; 런치패드</image:title>
      <image:caption>인디 메이커와 1인 개발자를 위한 사이드 프로젝트 피드백 &amp; 테스트 플랫폼</image:caption>
    </image:image>
    <image:image>
      <image:loc>${siteBaseUrl}/logo.png</image:loc>
      <image:title>demonst 공식 브랜드 로고</image:title>
    </image:image>
  </url>
`;
  seenLocs.add(`${siteBaseUrl}/`);

  // 2. 주요 정적/디렉토리 페이지 (중복 /?tab=test 제외)
  const staticPages = [
    { path: '/?tab=builders', lastmod: latestBuilderDate, changefreq: 'daily', priority: '0.9' },
    { path: '/?tab=leaderboard', lastmod: latestProductDate, changefreq: 'daily', priority: '0.85' },
    { path: '/?tab=community', lastmod: latestPostDate, changefreq: 'daily', priority: '0.85' },
    { path: '/?tab=submit', lastmod: latestProductDate, changefreq: 'monthly', priority: '0.7' },
    { path: '/?tab=about', lastmod: latestProductDate, changefreq: 'weekly', priority: '0.8' },
  ];

  staticPages.forEach((sp) => {
    const loc = `${siteBaseUrl}${sp.path}`;
    if (seenLocs.has(loc)) return;
    seenLocs.add(loc);
    xml += `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${sp.lastmod}</lastmod>
    <changefreq>${sp.changefreq}</changefreq>
    <priority>${sp.priority}</priority>
  </url>
`;
  });

  // 3. DB 등록 공개 프로젝트 + 대표 스크린샷 / 로고 / 갤러리 / 피드백 캡처 이미지
  products.forEach((p) => {
    const pUrl = `${siteBaseUrl}/?product=${encodeURIComponent(p.id)}`;
    if (seenLocs.has(pUrl)) return;
    seenLocs.add(pUrl);

    const lastmod = formatDate(p.bumped_at || p.updated_at || p.created_at);
    const seenImgs = new Set();

    xml += `  <url>
    <loc>${escapeXml(pUrl)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.95</priority>
`;

    const appendImage = (rawUrl, title, caption) => {
      const u = normalizeImageUrl(rawUrl);
      if (!u || seenImgs.has(u)) return;
      seenImgs.add(u);
      xml += `    <image:image>
      <image:loc>${escapeXml(u)}</image:loc>
      <image:title>${escapeXml(title)}</image:title>${caption ? `\n      <image:caption>${escapeXml(caption)}</image:caption>` : ''}
    </image:image>
`;
    };

    appendImage(p.screenshot, `${p.title} 대표 스크린샷`, p.tagline || p.title);
    appendImage(p.icon, `${p.title} 앱 아이콘 로고`, `${p.title} 로고`);

    if (Array.isArray(p.gallery)) {
      p.gallery.forEach((gUrl, i) => {
        appendImage(gUrl, `${p.title} 갤러리 화면 #${i + 1}`, p.tagline || p.title);
      });
    }

    feedbacks
      .filter((fb) => fb.product_id === p.id || (p.slug && fb.product_id === p.slug))
      .forEach((fb, i) => {
        if (fb.screenshot) {
          appendImage(fb.screenshot, `${p.title} 테스터 피드백 스크린샷 #${i + 1}`, fb.content?.slice(0, 100));
        }
      });

    xml += `  </url>
`;
  });

  // 4. DB 등록 커뮤니티 게시글 / 토론 URL
  communityPosts.forEach((post) => {
    const cUrl = `${siteBaseUrl}/?post=${encodeURIComponent(post.id)}`;
    if (seenLocs.has(cUrl)) return;
    seenLocs.add(cUrl);

    const lastmod = formatDate(post.updated_at || post.created_at);
    xml += `  <url>
    <loc>${escapeXml(cUrl)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
`;
  });

  // 5. DB 등록 빌더 전용 프로필 URL (/builders/:id) + 프로필 이미지
  builders.forEach((b) => {
    const bUrl = `${siteBaseUrl}/builders/${encodeURIComponent(b.id)}`;
    if (seenLocs.has(bUrl)) return;
    seenLocs.add(bUrl);

    const lastmod = formatDate(b.updated_at || b.created_at);
    xml += `  <url>
    <loc>${escapeXml(bUrl)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
`;
    const avatarUrl = normalizeImageUrl(b.avatar);
    if (avatarUrl) {
      xml += `    <image:image>
      <image:loc>${escapeXml(avatarUrl)}</image:loc>
      <image:title>${escapeXml(b.name)} 빌더 프로필</image:title>
      <image:caption>${escapeXml(b.role || '인디 메이커')}</image:caption>
    </image:image>
`;
    }
    xml += `  </url>
`;
  });

  xml += `</urlset>
`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'index, follow');
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  res.status(200).send(xml);
}
