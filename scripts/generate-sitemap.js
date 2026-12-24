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

function normalizeImageUrl(url, baseUrl) {
  if (!url || typeof url !== 'string') return '';
  let clean = url.trim().replace(/&amp;/g, '&');
  if (clean.startsWith('data:') || clean.startsWith('blob:')) return '';
  if (clean.startsWith('http://demonst.vercel.app')) {
    clean = clean.replace('http://demonst.vercel.app', baseUrl);
  }
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  return `${baseUrl}${clean.startsWith('/') ? '' : '/'}${clean}`;
}

function formatDate(iso) {
  if (!iso) return new Date().toISOString().split('T')[0];
  const d = new Date(iso);
  if (isNaN(d.getTime())) return new Date().toISOString().split('T')[0];
  return d.toISOString().split('T')[0];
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

async function generate() {
  console.log('🤖 Googlebot & Googlebot-Image용 정제된 sitemap.xml & image-sitemap.xml 생성 중...');

  let products = [];
  let builders = [];
  let feedbacks = [];
  let communityPosts = [];

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const [pData, bData, fData, cData] = await Promise.all([
      fetchAllRows(supabase, 'products', '*', 'created_at'),
      fetchAllRows(supabase, 'builders', 'id, name, role, avatar, updated_at', 'updated_at'),
      fetchAllRows(supabase, 'feedbacks', 'id, product_id, content, screenshot, created_at', 'created_at'),
      fetchAllRows(supabase, 'community_posts', 'id, title, created_at', 'created_at'),
    ]);
    products = pData.filter((p) => p && p.id && p.title && !p.is_deleted && !p.is_private);
    builders = bData.filter((b) => b && b.id && b.name);
    feedbacks = fData;
    communityPosts = cData.filter((c) => c && c.id && c.title);
  } catch (err) {
    console.warn('Supabase fetch failed during sitemap generation, using local cache:', err?.message);
  }

  if (products.length === 0) {
    try {
      const localP = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/data/products.json'), 'utf8'));
      if (Array.isArray(localP)) products = localP;
    } catch {}
  }

  const today = new Date().toISOString().split('T')[0];

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <!-- 1. demonst 메인 홈 -->
  <url>
    <loc>${siteBaseUrl}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
    <image:image>
      <image:loc>${siteBaseUrl}/demon-mascot.png</image:loc>
      <image:title>demonst - 인디 메이커 앱 테스트 &amp; 런치패드</image:title>
    </image:image>
    <image:image>
      <image:loc>${siteBaseUrl}/logo.png</image:loc>
      <image:title>demonst 공식 브랜드 로고</image:title>
    </image:image>
  </url>

  <!-- 2. 주요 탭 페이지 (중복 /?tab=test 제외) -->
  <url><loc>${siteBaseUrl}/?tab=builders</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>
  <url><loc>${siteBaseUrl}/?tab=leaderboard</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.85</priority></url>
  <url><loc>${siteBaseUrl}/?tab=community</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.85</priority></url>
  <url><loc>${siteBaseUrl}/?tab=submit</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>
  <url><loc>${siteBaseUrl}/?tab=about</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>
`;

  let imgXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${siteBaseUrl}/</loc>
    <image:image><image:loc>${siteBaseUrl}/demon-mascot.png</image:loc><image:title>demonst 공식 마스코트</image:title></image:image>
    <image:image><image:loc>${siteBaseUrl}/logo.png</image:loc><image:title>demonst 공식 로고</image:title></image:image>
  </url>
`;

  let totalImages = 2;

  products.forEach((p) => {
    const pUrl = `${siteBaseUrl}/?product=${encodeURIComponent(p.id)}`;
    const lastmod = formatDate(p.bumped_at || p.created_at);
    const seen = new Set();
    let imgBlock = '';

    const addImg = (rawUrl, title, caption) => {
      const u = normalizeImageUrl(rawUrl, siteBaseUrl);
      if (!u || seen.has(u)) return;
      seen.add(u);
      totalImages++;
      imgBlock += `    <image:image>
      <image:loc>${escapeXml(u)}</image:loc>
      <image:title>${escapeXml(title)}</image:title>${caption ? `\n      <image:caption>${escapeXml(caption)}</image:caption>` : ''}
    </image:image>
`;
    };

    addImg(p.screenshot, `${p.title} 대표 스크린샷`, p.tagline || p.title);
    addImg(p.icon, `${p.title} 로고 아이콘`, `${p.title} 로고`);
    if (Array.isArray(p.gallery)) {
      p.gallery.forEach((g, idx) => addImg(g, `${p.title} 갤러리 스크린샷 #${idx + 1}`, p.tagline || p.title));
    }
    feedbacks
      .filter((fb) => fb.product_id === p.id || (p.slug && fb.product_id === p.slug))
      .forEach((fb, idx) => {
        if (fb.screenshot) addImg(fb.screenshot, `${p.title} 테스터 피드백 캡처 #${idx + 1}`, fb.content?.slice(0, 100));
      });

    xml += `  <url>
    <loc>${escapeXml(pUrl)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.95</priority>
${imgBlock}  </url>
`;
    if (imgBlock) {
      imgXml += `  <url>
    <loc>${escapeXml(pUrl)}</loc>
${imgBlock}  </url>
`;
    }
  });

  communityPosts.forEach((c) => {
    const cUrl = `${siteBaseUrl}/?post=${encodeURIComponent(c.id)}`;
    xml += `  <url>
    <loc>${escapeXml(cUrl)}</loc>
    <lastmod>${formatDate(c.created_at)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
`;
  });

  builders.forEach((b) => {
    const bUrl = `${siteBaseUrl}/builders/${encodeURIComponent(b.id)}`;
    const avatarUrl = normalizeImageUrl(b.avatar, siteBaseUrl);
    let imgBlock = '';
    if (avatarUrl) {
      totalImages++;
      imgBlock = `    <image:image>
      <image:loc>${escapeXml(avatarUrl)}</image:loc>
      <image:title>${escapeXml(b.name)} 빌더 프로필</image:title>
      <image:caption>${escapeXml(b.role || '인디 메이커')}</image:caption>
    </image:image>
`;
    }
    xml += `  <url>
    <loc>${escapeXml(bUrl)}</loc>
    <lastmod>${formatDate(b.updated_at)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
${imgBlock}  </url>
`;
    if (imgBlock) {
      imgXml += `  <url>
    <loc>${escapeXml(bUrl)}</loc>
${imgBlock}  </url>
`;
    }
  });

  xml += `</urlset>\n`;
  imgXml += `</urlset>\n`;

  fs.writeFileSync(path.join(__dirname, '../public/sitemap.xml'), xml, 'utf8');
  fs.writeFileSync(path.join(__dirname, '../public/image-sitemap.xml'), imgXml, 'utf8');
  console.log(`✅ sitemap.xml & image-sitemap.xml 생성 완료! (프로젝트: ${products.length}개, 게시글: ${communityPosts.length}개, 빌더: ${builders.length}명, 이미지: ${totalImages}개)`);
}

generate().catch((err) => {
  console.error('Sitemap generation error:', err);
});
