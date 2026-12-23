// scripts/prepare-vercel-dist.js
// Runs after `npm run build` on Vercel so:
// 1. `dist/index.html` -> `dist/spa.html`: prevents Vercel static file serving from bypassing
//    the User-Agent rewrite to `/api/seo-render` for Googlebot / social crawlers on `/` & `/?product=...`.
// 2. Deletes static `dist/sitemap.xml`, `dist/image-sitemap.xml`, `dist/feed.xml` so Vercel
//    always invokes the live Supabase-backed serverless APIs (`/api/sitemap`, `/api/image-sitemap`, `/api/feed`).

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.join(__dirname, '../dist');

const indexPath = path.join(distDir, 'index.html');
const spaPath = path.join(distDir, 'spa.html');

if (fs.existsSync(indexPath)) {
  fs.renameSync(indexPath, spaPath);
  console.log('✅ Vercel SEO 준비: dist/index.html -> dist/spa.html 이동 완료 (Googlebot SSR 라우팅 활성화)');
}

for (const filename of ['sitemap.xml', 'image-sitemap.xml', 'feed.xml']) {
  const target = path.join(distDir, filename);
  if (fs.existsSync(target)) {
    fs.unlinkSync(target);
    console.log(`✅ 정적 ${filename} 제거 완료 -> 실시간 /api/${filename.replace('.xml', '')} 활성화`);
  }
}
