// api/sitemap.js
// Exhaustive Dynamic XML Sitemap + Google Image Sitemap Extension
// - Fetches ALL public rows via .range() pagination (no 1,000-row cap)
// - Includes static pages, ALL products (+ icon, screenshot, gallery, feedback captures),
//   ALL community posts, and ALL builder profiles (+ avatar)
// - Excludes private/deleted/invalid/duplicate URLs & data:/blob: images
// - Automatically switches to <sitemapindex> if total URLs exceed 45,000 (under Google's 50,000 limit)

import { createClient } from '@supabase/supabase-js';
import {
  SITE_URL,
  SUPABASE_URL,
  SUPABASE_KEY,
  SITEMAP_CHUNK_SIZE,
  fetchAllRows,
  escapeXml,
  normalizeImageUrl,
  isPublicRecord,
  isValidId,
  builderProfileUrl,
  productDetailUrl,
  communityPostUrl,
  formatDate,
} from './_seo-helpers.js';

function renderUrlEntry(entry) {
  let block = `  <url>\n`;
  block += `    <loc>${escapeXml(entry.loc)}</loc>\n`;
  if (entry.lastmod) block += `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>\n`;
  if (entry.changefreq) block += `    <changefreq>${entry.changefreq}</changefreq>\n`;
  if (entry.priority) block += `    <priority>${entry.priority}</priority>\n`;
  if (Array.isArray(entry.images)) {
    for (const img of entry.images) {
      block += `    <image:image>\n`;
      block += `      <image:loc>${escapeXml(img.loc)}</image:loc>\n`;
      if (img.title) block += `      <image:title>${escapeXml(img.title)}</image:title>\n`;
      if (img.caption) block += `      <image:caption>${escapeXml(img.caption)}</image:caption>\n`;
      block += `    </image:image>\n`;
    }
  }
  block += `  </url>\n`;
  return block;
}

export default async function handler(req, res) {
  let products = [];
  let builders = [];
  let feedbacks = [];
  let communityPosts = [];

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
    const [pData, bData, fData, cData] = await Promise.all([
      fetchAllRows(supabase, 'products', '*', 'created_at', false),
      fetchAllRows(supabase, 'builders', 'id, name, role, avatar, updated_at', 'updated_at', false),
      fetchAllRows(supabase, 'feedbacks', 'id, product_id, content, screenshot, created_at', 'created_at', false),
      fetchAllRows(supabase, 'community_posts', 'id, title, content, tag, created_at', 'created_at', false),
    ]);

    products = pData.filter((p) => isPublicRecord(p) && isValidId(p.id) && p.title);
    builders = bData.filter((b) => isPublicRecord(b) && isValidId(b.id) && b.name);
    feedbacks = fData.filter((f) => isPublicRecord(f));
    communityPosts = cData.filter((c) => isPublicRecord(c) && isValidId(c.id) && c.title);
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

  const entries = [];
  const seenLocs = new Set();
  const pushEntry = (entry) => {
    if (!entry.loc || seenLocs.has(entry.loc)) return;
    seenLocs.add(entry.loc);
    entries.push(entry);
  };

  // 1. 홈 & 대표 브랜드 이미지
  pushEntry({
    loc: `${SITE_URL}/`,
    lastmod: latestProductDate,
    changefreq: 'daily',
    priority: '1.0',
    images: [
      {
        loc: `${SITE_URL}/demon-mascot.png`,
        title: 'demonst - 인디 메이커 앱 테스트 & 런치패드',
        caption: '인디 메이커와 1인 개발자를 위한 사이드 프로젝트 피드백 & 테스트 플랫폼',
      },
      {
        loc: `${SITE_URL}/logo.png`,
        title: 'demonst 공식 브랜드 로고',
      },
    ],
  });

  // 2. 정적/디렉토리 페이지 (중복 /?tab=test 제외)
  pushEntry({ loc: `${SITE_URL}/?tab=builders`, lastmod: latestBuilderDate, changefreq: 'daily', priority: '0.9' });
  pushEntry({ loc: `${SITE_URL}/?tab=leaderboard`, lastmod: latestProductDate, changefreq: 'daily', priority: '0.85' });
  pushEntry({ loc: `${SITE_URL}/?tab=community`, lastmod: latestPostDate, changefreq: 'daily', priority: '0.85' });
  pushEntry({ loc: `${SITE_URL}/?tab=submit`, lastmod: latestProductDate, changefreq: 'monthly', priority: '0.7' });
  pushEntry({ loc: `${SITE_URL}/?tab=about`, lastmod: latestProductDate, changefreq: 'weekly', priority: '0.8' });
  pushEntry({
    loc: `${SITE_URL}/sky`,
    lastmod: latestProductDate,
    changefreq: 'weekly',
    priority: '0.9',
    images: [
      {
        loc: `${SITE_URL}/demonst-sky-logo.png`,
        title: 'demonstSKY 로고',
        caption: 'demonstSKY — 실시간 별자리 및 천체 관측 웹 플라네타리움',
      },
    ],
  });

  // Index feedbacks by product_id / slug for O(1) lookup
  const feedbacksByProd = new Map();
  for (const fb of feedbacks) {
    if (!fb.product_id || !fb.screenshot) continue;
    if (!feedbacksByProd.has(fb.product_id)) feedbacksByProd.set(fb.product_id, []);
    feedbacksByProd.get(fb.product_id).push(fb);
  }

  // 3. DB 공개 프로젝트 전체 + 모든 공개 이미지
  for (const p of products) {
    const seenImgs = new Set();
    const images = [];
    const addImg = (rawUrl, title, caption) => {
      const u = normalizeImageUrl(rawUrl);
      if (!u || seenImgs.has(u)) return;
      seenImgs.add(u);
      images.push({ loc: u, title, caption });
    };

    addImg(p.icon, `${p.title} 로고`, `${p.title} 공식 앱 아이콘 로고`);
    addImg(p.screenshot, `${p.title} 대표 소개 이미지`, p.tagline || p.title);

    if (Array.isArray(p.gallery)) {
      p.gallery.forEach((gUrl, i) => {
        addImg(gUrl, `${p.title} 소개 이미지 #${i + 1}`, p.tagline || p.title);
      });
    }

    const fbList = [
      ...(feedbacksByProd.get(p.id) || []),
      ...(p.slug && p.slug !== p.id ? feedbacksByProd.get(p.slug) || [] : []),
    ];
    fbList.forEach((fb, i) => {
      addImg(fb.screenshot, `${p.title} 테스터 피드백 스크린샷 #${i + 1}`, fb.content?.slice(0, 100));
    });

    pushEntry({
      loc: productDetailUrl(p.id),
      lastmod: formatDate(p.bumped_at || p.updated_at || p.created_at),
      changefreq: 'daily',
      priority: '0.95',
      images,
    });
  }

  // 4. DB 공개 커뮤니티 게시글 전체
  for (const post of communityPosts) {
    pushEntry({
      loc: communityPostUrl(post.id),
      lastmod: formatDate(post.updated_at || post.created_at),
      changefreq: 'weekly',
      priority: '0.8',
    });
  }

  // 5. DB 공개 빌더 프로필 전체 (/builders/:id) + 프로필 이미지
  for (const b of builders) {
    const avatarUrl = normalizeImageUrl(b.avatar);
    pushEntry({
      loc: builderProfileUrl(b.id),
      lastmod: formatDate(b.updated_at || b.created_at),
      changefreq: 'weekly',
      priority: '0.8',
      images: avatarUrl
        ? [
            {
              loc: avatarUrl,
              title: `${b.name} 빌더 프로필`,
              caption: b.role || '인디 메이커',
            },
          ]
        : [],
    });
  }

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'index, follow');
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');

  // 6. 50,000개 초과 시 Sitemap Index 자동 분리 (?page=N)
  const parsedUrl = new URL(req.url || '/sitemap.xml', SITE_URL);
  const rawPage = (req.query && req.query.page) || parsedUrl.searchParams.get('page');
  const pageNum = rawPage ? parseInt(String(rawPage), 10) : 0;

  if (entries.length > SITEMAP_CHUNK_SIZE && !pageNum) {
    const totalPages = Math.ceil(entries.length / SITEMAP_CHUNK_SIZE);
    let indexXml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    indexXml += `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
    for (let i = 1; i <= totalPages; i++) {
      indexXml += `  <sitemap>\n`;
      indexXml += `    <loc>${escapeXml(`${SITE_URL}/sitemap.xml?page=${i}`)}</loc>\n`;
      indexXml += `    <lastmod>${latestProductDate}</lastmod>\n`;
      indexXml += `  </sitemap>\n`;
    }
    indexXml += `</sitemapindex>\n`;
    return res.status(200).send(indexXml);
  }

  const sliceEntries =
    pageNum >= 1
      ? entries.slice((pageNum - 1) * SITEMAP_CHUNK_SIZE, pageNum * SITEMAP_CHUNK_SIZE)
      : entries;

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n`;
  xml += `        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n`;
  for (const entry of sliceEntries) {
    xml += renderUrlEntry(entry);
  }
  xml += `</urlset>\n`;

  return res.status(200).send(xml);
}
