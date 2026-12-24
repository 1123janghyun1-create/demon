// api/_seo-helpers.js
// Shared server-side SEO utilities for sitemap, image-sitemap, feed, ping, and seo-render.
// Uses .range() pagination so Supabase's default 1,000-row cap never omits any record.

export const SITE_URL = 'https://demonst.vercel.app';
export const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL || 'https://vwtlhgqmndrshjcekhii.supabase.co';
export const SUPABASE_KEY =
  process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_It2EcGB26YzpEj6vbZQ5-g_GorZe1C5';

// Safe margin under Google's 50,000 URLs-per-sitemap limit
export const SITEMAP_CHUNK_SIZE = 45000;

/**
 * Fetches EVERY row from a Supabase table using .range() pagination.
 * Never silently truncates at 100 / 500 / 1,000 rows.
 */
export async function fetchAllRows(supabase, table, select = '*', orderCol = null, ascending = false) {
  const PAGE_SIZE = 1000;
  const rows = [];
  let from = 0;

  while (true) {
    let query = supabase.from(table).select(select).range(from, from + PAGE_SIZE - 1);
    if (orderCol) {
      query = query.order(orderCol, { ascending });
    }
    const { data, error } = await query;
    if (error) {
      console.warn(`[seo] fetchAllRows(${table}) range ${from} warning:`, error.message);
      break;
    }
    if (!Array.isArray(data) || data.length === 0) break;
    rows.push(...data);
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return rows;
}

export function escapeXml(unsafe) {
  if (!unsafe) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function normalizeImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  let clean = url.trim().replace(/&amp;/g, '&');
  if (!clean) return '';
  if (clean.startsWith('data:') || clean.startsWith('blob:')) return '';
  clean = clean.replace(/http:\/\/demonst\.vercel\.app/g, SITE_URL);
  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    try {
      const u = new URL(clean);
      if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString();
    } catch {
      return '';
    }
    return '';
  }
  return `${SITE_URL}${clean.startsWith('/') ? '' : '/'}${clean}`;
}

export function normalizeExternalUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(withProto);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString();
  } catch {
    return '';
  }
  return '';
}

export function isPublicRecord(row) {
  if (!row || !row.id) return false;
  if (row.is_deleted === true || row.deleted === true || row.deleted_at) return false;
  if (row.is_private === true || row.is_public === false || row.visibility === 'private') return false;
  return true;
}

export function isValidId(id) {
  if (id === null || id === undefined) return false;
  const trimmed = String(id).trim();
  if (!trimmed || trimmed.length > 200) return false;
  return !/[\s<>"{}|\\^`]/.test(trimmed);
}

export function builderProfileUrl(builderId) {
  return `${SITE_URL}/builders/${encodeURIComponent(String(builderId).trim())}`;
}

export function productDetailUrl(productId) {
  return `${SITE_URL}/?product=${encodeURIComponent(String(productId).trim())}`;
}

export function communityPostUrl(postId) {
  return `${SITE_URL}/?post=${encodeURIComponent(String(postId).trim())}`;
}

export function formatDate(iso) {
  if (!iso) return new Date().toISOString().split('T')[0];
  const d = new Date(iso);
  if (isNaN(d.getTime())) return new Date().toISOString().split('T')[0];
  return d.toISOString().split('T')[0];
}
