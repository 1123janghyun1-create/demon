// scripts/update-index-seo.js
// Keeps index.html fast and lightweight (~20-35KB instead of 300KB+):
// Injects clean semantic links to live public products & builders (NO keyword stuffing, NO 500 /?q= doorway links!).

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://vwtlhgqmndrshjcekhii.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_It2EcGB26YzpEj6vbZQ5-g_GorZe1C5';
const SITE_URL = 'https://demonst.vercel.app';

function esc(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeImg(url) {
  if (!url || typeof url !== 'string') return '';
  let clean = url.trim().replace(/&amp;/g, '&');
  if (clean.startsWith('data:') || clean.startsWith('blob:')) return '';
  if (clean.startsWith('http://demonst.vercel.app')) {
    clean = clean.replace('http://demonst.vercel.app', SITE_URL);
  }
  return clean;
}

async function run() {
  let products = [];
  let builders = [];

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const [pRes, bRes] = await Promise.all([
      supabase.from('products').select('id, title, tagline, category, author, icon, screenshot, upvotes').order('created_at', { ascending: false }).limit(50),
      supabase.from('builders').select('id, name, role').order('updated_at', { ascending: false }).limit(40),
    ]);
    if (Array.isArray(pRes?.data)) products = pRes.data.filter((p) => p && p.id && p.title);
    if (Array.isArray(bRes?.data)) builders = bRes.data.filter((b) => b && b.id && b.name);
  } catch (err) {
    console.warn('Supabase live fetch skipped during index.html update:', err?.message);
  }

  if (products.length === 0) {
    try {
      products = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/data/products.json'), 'utf8')).slice(0, 20);
    } catch {}
  }

  const indexPath = path.join(__dirname, '../index.html');
  let html = fs.readFileSync(indexPath, 'utf8');

  // Compact semantic product list (1 clean thumbnail per product, zero bloat)
  const productsHtml = products
    .slice(0, 30)
    .map((p) => {
      const thumb = safeImg(p.icon) || safeImg(p.screenshot) || '/demon-mascot.png';
      return `\n            <li><a href="/?product=${encodeURIComponent(p.id)}"><img src="${esc(thumb)}" alt="${esc(p.title)}" width="24" height="24" loading="lazy" /> <strong>${esc(p.title)}</strong> — ${esc((p.tagline || p.category || '').slice(0, 80))}</a></li>`;
    })
    .join('');

  const buildersHtml = builders
    .slice(0, 24)
    .map((b) => `\n            <li><a href="/builders/${encodeURIComponent(b.id)}"><strong>${esc(b.name)}</strong> (${esc(b.role || '인디 메이커')})</a></li>`)
    .join('');

  const mainContent = `<main style="max-width: 960px; margin: 0 auto; padding: 24px 20px;">
        <h1>demonst — 인디 메이커 앱 테스트 &amp; 런치패드</h1>
        <p>사이드 프로젝트와 1인 개발자를 위한 무료 앱 테스트 &amp; 10초 런치패드 플랫폼. 실제 테스터와 메이커의 솔직한 피드백을 모으고 함께 성장하세요.</p>
        <section id="featured-apps" style="margin-top: 20px;">
          <h2>등록된 사이드 프로젝트 (${products.length}개)</h2>
          <ul style="padding-left: 18px; line-height: 1.8;">${productsHtml}
          </ul>
        </section>
        <section id="active-builders" style="margin-top: 20px;">
          <h2>활동 중인 인디 빌더 (${builders.length}명)</h2>
          <ul style="padding-left: 18px; line-height: 1.8;">${buildersHtml}
          </ul>
        </section>
      </main>`;

  html = html.replace(/<main[\s\S]*?<\/main>/, mainContent);

  fs.writeFileSync(indexPath, html, 'utf8');
  console.log(`✅ 경량 index.html SEO 주입 완료! (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB, 프로젝트 ${Math.min(products.length, 30)}개, 빌더 ${Math.min(builders.length, 24)}명)`);
}

run().catch(console.error);
