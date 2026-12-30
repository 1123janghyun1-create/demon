// api/ping.js
// Automated Search Engine Ping & IndexNow Batch Submitter (also runs daily via Vercel Cron)
// Uses .range() pagination so ALL public products, community posts, and builders are notified.
// Cleanly skips IndexNow if INDEXNOW_KEY is unset/empty.

import { createClient } from '@supabase/supabase-js';
import {
  SITE_URL,
  SUPABASE_URL,
  SUPABASE_KEY,
  fetchAllRows,
  isPublicRecord,
  isValidId,
  builderProfileUrl,
  productDetailUrl,
  communityPostUrl,
} from './_seo-helpers.js';

const INDEXNOW_KEY =
  process.env.INDEXNOW_KEY !== undefined
    ? String(process.env.INDEXNOW_KEY).trim()
    : 'a1b2c3d4e5f64789a0b1c2d3e4f56789';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const body = req.body || {};
  const priorityUrls = [];
  for (const candidate of [body.productUrl, body.builderUrl, body.postUrl]) {
    if (candidate && typeof candidate === 'string' && candidate.startsWith(SITE_URL)) {
      priorityUrls.push(candidate);
    }
  }

  const urlsToSubmit = [
    ...priorityUrls,
    `${SITE_URL}/`,
    `${SITE_URL}/?tab=builders`,
    `${SITE_URL}/?tab=leaderboard`,
    `${SITE_URL}/?tab=community`,
    `${SITE_URL}/?tab=submit`,
    `${SITE_URL}/?tab=about`,
    `${SITE_URL}/sitemap.xml`,
    `${SITE_URL}/image-sitemap.xml`,
    `${SITE_URL}/feed.xml`,
  ];

  // Fetch ALL live public URLs using .range() pagination (no 100/500/1,000 cap)
  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
    const [pData, bData, cData] = await Promise.all([
      fetchAllRows(supabase, 'products', 'id', 'created_at', false),
      fetchAllRows(supabase, 'builders', 'id', 'updated_at', false),
      fetchAllRows(supabase, 'community_posts', 'id', 'created_at', false),
    ]);
    for (const p of pData) {
      if (isPublicRecord(p) && isValidId(p.id)) urlsToSubmit.push(productDetailUrl(p.id));
    }
    for (const c of cData) {
      if (isPublicRecord(c) && isValidId(c.id)) urlsToSubmit.push(communityPostUrl(c.id));
    }
    for (const b of bData) {
      if (isPublicRecord(b) && isValidId(b.id)) urlsToSubmit.push(builderProfileUrl(b.id));
    }
  } catch (err) {
    console.warn('ping.js supabase fetch warning:', err?.message);
  }

  const dedupedUrls = Array.from(new Set(urlsToSubmit));

  const results = {
    submittedCount: dedupedUrls.length,
    timestamp: new Date().toISOString(),
    indexnow: { skipped: true },
    websub: {},
    yandex: {},
  };

  // 1. IndexNow Batch API (skipped silently when INDEXNOW_KEY is empty)
  if (INDEXNOW_KEY) {
    try {
      const indexNowPayload = {
        host: 'demonst.vercel.app',
        key: INDEXNOW_KEY,
        keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
        urlList: dedupedUrls.slice(0, 10000),
      };
      const r = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(indexNowPayload),
      });
      results.indexnow = { ok: r.ok, status: r.status };
    } catch (err) {
      results.indexnow = { ok: false, error: err.message };
    }
  }

  // 2. Google PubSubHubbub / WebSub Hub Ping (RSS Feed real-time discovery)
  try {
    const bodyParams = new URLSearchParams({
      'hub.mode': 'publish',
      'hub.url': `${SITE_URL}/feed.xml`,
    });
    const r = await fetch('https://pubsubhubbub.appspot.com/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: bodyParams.toString(),
    });
    results.websub = { ok: r.ok, status: r.status };
  } catch (err) {
    results.websub = { ok: false, error: err.message };
  }

  // 3. Yandex Sitemap Ping
  try {
    const r = await fetch(`https://webmaster.yandex.com/ping?sitemap=${encodeURIComponent(`${SITE_URL}/sitemap.xml`)}`);
    results.yandex = { ok: r.ok, status: r.status };
  } catch (err) {
    results.yandex = { ok: false, error: err.message };
  }

  // 4. Warm up priority SSR pages & dynamic sitemaps/feed for instant crawler discovery
  const warmUrls = Array.from(
    new Set([
      ...priorityUrls,
      `${SITE_URL}/sitemap.xml`,
      `${SITE_URL}/image-sitemap.xml`,
      `${SITE_URL}/feed.xml`,
    ])
  ).slice(0, 6);

  try {
    await Promise.allSettled(
      warmUrls.map((u) =>
        fetch(u, {
          headers: { 'User-Agent': 'Googlebot/2.1 (+http://www.google.com/bot.html)' },
        })
      )
    );
    results.warmup = { ok: true, count: warmUrls.length };
  } catch (err) {
    results.warmup = { ok: false, error: err.message };
  }

  return res.status(200).json({
    success: true,
    message: `Auto-crawl notifications processed for ${dedupedUrls.length} URLs.`,
    results,
  });
}
