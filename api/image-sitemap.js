// api/image-sitemap.js
// Dedicated Google Image Sitemap (/image-sitemap.xml) for Googlebot-Image
// Uses .range() pagination so ALL brand, product, gallery, feedback, and builder images are included.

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
} from './_seo-helpers.js';

export default async function handler(req, res) {
  let products = [];
  let builders = [];
  let feedbacks = [];

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
    const [pData, bData, fData] = await Promise.all([
      fetchAllRows(supabase, 'products', '*', 'created_at', false),
      fetchAllRows(supabase, 'builders', 'id, name, role, bio, avatar', 'updated_at', false),
      fetchAllRows(supabase, 'feedbacks', 'id, product_id, author, content, screenshot', 'created_at', false),
    ]);
    products = pData.filter((p) => isPublicRecord(p) && isValidId(p.id) && p.title);
    builders = bData.filter((b) => isPublicRecord(b) && isValidId(b.id) && b.name);
    feedbacks = fData.filter((f) => isPublicRecord(f));
  } catch (err) {
    console.warn('image-sitemap supabase fetch warning:', err?.message);
  }

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n`;
  xml += `        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n`;
  xml += `  <url>\n`;
  xml += `    <loc>${SITE_URL}/</loc>\n`;
  xml += `    <image:image>\n      <image:loc>${SITE_URL}/demon-mascot.png</image:loc>\n      <image:title>demonst 공식 마스코트</image:title>\n      <image:caption>인디 메이커 앱 테스트 &amp; 런치패드 demonst 마스코트</image:caption>\n    </image:image>\n`;
  xml += `    <image:image>\n      <image:loc>${SITE_URL}/logo.png</image:loc>\n      <image:title>demonst 공식 로고</image:title>\n      <image:caption>사이드 프로젝트 런칭 및 베타 테스터 커뮤니티 demonst 로고</image:caption>\n    </image:image>\n`;
  xml += `  </url>\n`;

  const feedbacksByProd = new Map();
  for (const fb of feedbacks) {
    if (!fb.product_id || !fb.screenshot) continue;
    if (!feedbacksByProd.has(fb.product_id)) feedbacksByProd.set(fb.product_id, []);
    feedbacksByProd.get(fb.product_id).push(fb);
  }

  for (const p of products) {
    const pUrl = productDetailUrl(p.id);
    const seen = new Set();
    const imgEntries = [];

    const addImg = (rawUrl, title, caption) => {
      const u = normalizeImageUrl(rawUrl);
      if (!u || seen.has(u)) return;
      seen.add(u);
      imgEntries.push({ url: u, title, caption });
    };

    addImg(p.screenshot, `${p.title} 대표 스크린샷`, p.tagline || p.title);
    addImg(p.icon, `${p.title} 앱 아이콘 로고`, `${p.title} (${p.category || '웹앱'}) 공식 로고`);

    if (Array.isArray(p.gallery)) {
      p.gallery.forEach((gUrl, idx) => {
        addImg(gUrl, `${p.title} 서비스 화면 갤러리 #${idx + 1}`, `${p.title} - ${p.tagline || '미리보기 스크린샷'}`);
      });
    }

    const fbList = [
      ...(feedbacksByProd.get(p.id) || []),
      ...(p.slug && p.slug !== p.id ? feedbacksByProd.get(p.slug) || [] : []),
    ];
    fbList.forEach((fb, idx) => {
      addImg(fb.screenshot, `${p.title} 테스터 ${fb.author || '유저'} 리뷰 캡처 #${idx + 1}`, fb.content?.slice(0, 120) || p.title);
    });

    if (imgEntries.length > 0) {
      xml += `  <url>\n    <loc>${escapeXml(pUrl)}</loc>\n`;
      for (const img of imgEntries) {
        xml += `    <image:image>\n      <image:loc>${escapeXml(img.url)}</image:loc>\n      <image:title>${escapeXml(img.title)}</image:title>\n      <image:caption>${escapeXml(img.caption)}</image:caption>\n    </image:image>\n`;
      }
      xml += `  </url>\n`;
    }
  }

  for (const b of builders) {
    const avatarUrl = normalizeImageUrl(b.avatar);
    if (!avatarUrl) continue;
    xml += `  <url>\n    <loc>${escapeXml(builderProfileUrl(b.id))}</loc>\n    <image:image>\n      <image:loc>${escapeXml(avatarUrl)}</image:loc>\n      <image:title>${escapeXml(b.name)} 빌더 프로필 사진</image:title>\n      <image:caption>${escapeXml(b.name)} (${escapeXml(b.role || '인디 메이커')}) - ${escapeXml(b.bio || 'demonst 메이커')}</image:caption>\n    </image:image>\n  </url>\n`;
  }

  xml += `</urlset>\n`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'index, follow');
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  res.status(200).send(xml);
}
