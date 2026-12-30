// api/seo-render.js
// Server-Side Dynamic HTML Renderer for Search Engine Bots (Googlebot, Googlebot-Image, Bingbot, Yeti, Daumoa, Social Crawlers)
// Renders full semantic HTML, page-specific OpenGraph / Twitter / canonical metadata, and Schema.org JSON-LD:
// - Products (/?product=...) -> SoftwareApplication + BreadcrumbList
// - Builders (/builders/:id, /profile/:id, /?builder=...) -> ProfilePage + Person (strict ID match, zero email leak)
// - Community posts (/?post=...) -> DiscussionForumPosting + BreadcrumbList + real comments
// - Missing product/builder/post -> HTTP 404 with noindex, nofollow (prevents soft-404s)

import { createClient } from '@supabase/supabase-js';
import {
  SITE_URL,
  SUPABASE_URL,
  SUPABASE_KEY,
  fetchAllRows,
} from './_seo-helpers.js';

const supabaseUrl = SUPABASE_URL;
const supabaseKey = SUPABASE_KEY;

const SITE_CATEGORIES = [
  '생산성', 'AI', '개발자 도구', '교육 / 학습', '커뮤니티 / 소셜',
  '라이프스타일 / 건강', '금융 / 핀테크', '게임 / 엔터', '유틸리티 / 도구',
];

function stripMd(str) {
  if (!str) return '';
  return String(str)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#*`>_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function clampDesc(str, maxLen = 155) {
  const clean = stripMd(str);
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen - 1).trimEnd() + '…';
}

function esc(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

function normalizeImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  let clean = url.trim().replace(/&amp;/g, '&');
  if (clean.startsWith('data:') || clean.startsWith('blob:')) return '';
  if (clean.startsWith('http://demonst.vercel.app')) {
    clean = clean.replace('http://demonst.vercel.app', 'https://demonst.vercel.app');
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
  return `${SITE_URL}${clean.startsWith('/') ? '' : '/'}${clean}`;
}

function normalizeExternalUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^javascript:/i.test(trimmed) || /^data:/i.test(trimmed)) return '';
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(withProto);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString();
  } catch {
    return '';
  }
  return '';
}

function mdToHtml(md) {
  if (!md) return '';
  return esc(md)
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br/>');
}

function builderProfileUrl(builderId) {
  return `${SITE_URL}/builders/${encodeURIComponent(builderId)}`;
}

function isPublicRecord(row) {
  if (!row || !row.id) return false;
  if (row.is_deleted === true || row.deleted === true || row.deleted_at) return false;
  if (row.is_private === true || row.is_public === false || row.visibility === 'private') return false;
  return true;
}

export default async function handler(req, res) {
  const supabase = createClient(supabaseUrl, supabaseKey);

  let products = [];
  let builders = [];
  let feedbacks = [];
  let communityPosts = [];
  let communityComments = [];
  let productUpvotes = [];

  try {
    const [pData, bData, fData, cData, ccData, uData] = await Promise.all([
      fetchAllRows(supabase, 'products', '*', 'created_at', false),
      fetchAllRows(supabase, 'builders', '*', 'updated_at', false),
      fetchAllRows(supabase, 'feedbacks', '*', 'created_at', false),
      fetchAllRows(supabase, 'community_posts', '*', 'created_at', false),
      fetchAllRows(supabase, 'community_comments', '*', 'created_at', true),
      fetchAllRows(supabase, 'product_upvotes', 'user_id, product_id'),
    ]);

    products = pData.filter(isPublicRecord);
    builders = bData.filter(isPublicRecord);
    feedbacks = fData.filter(isPublicRecord);
    communityPosts = cData.filter(isPublicRecord);
    communityComments = ccData;
    productUpvotes = uData;
  } catch (err) {
    console.warn('seo-render supabase warning:', err?.message);
  }

  const parsedUrl = new URL(req.url || '/', SITE_URL);
  const query = req.query || {};
  const firstParam = (v) => (Array.isArray(v) ? String(v[0] || '') : v ? String(v) : '');
  const isSkyPage = /^\/sky\/?$/i.test(parsedUrl.pathname || '');

  let productParam = firstParam(query.product) || parsedUrl.searchParams.get('product') || '';
  if (!productParam) {
    const pathMatch = parsedUrl.pathname.match(/^\/(?:product|p)\/([^/?#]+)/i);
    if (pathMatch) productParam = decodeURIComponent(pathMatch[1]);
  }

  let builderParam = firstParam(query.builder) || parsedUrl.searchParams.get('builder') || '';
  if (!builderParam) {
    const bPathMatch = parsedUrl.pathname.match(/^\/(?:builders|profile)\/([^/?#]+)/i);
    if (bPathMatch) builderParam = decodeURIComponent(bPathMatch[1]);
  }

  let postParam = firstParam(query.post) || parsedUrl.searchParams.get('post') || '';
  if (!postParam) {
    const cPathMatch = parsedUrl.pathname.match(/^\/community\/([^/?#]+)/i);
    if (cPathMatch) postParam = decodeURIComponent(cPathMatch[1]);
  }

  const tabParam = firstParam(query.tab) || parsedUrl.searchParams.get('tab') || '';
  const qParam = firstParam(query.q) || parsedUrl.searchParams.get('q') || '';

  // Helper to resolve a product's author builder strictly by ID/email (never display name!)
  const findBuilderByAuthorId = (authorId) => {
    if (!authorId) return null;
    const norm = String(authorId).trim().toLowerCase();
    return (
      builders.find((b) => b.id === authorId) ||
      builders.find((b) => b.email && b.email.toLowerCase() === norm) ||
      null
    );
  };

  // Collect unique images across platform for home/directory ImageGallery
  const allImageObjects = [
    {
      url: `${SITE_URL}/demon-mascot.png`,
      name: 'demonst 공식 마스코트 로고',
      caption: '인디 메이커 앱 테스트 및 런치패드 demonst 공식 대표 이미지',
    },
    {
      url: `${SITE_URL}/logo.png`,
      name: 'demonst 브랜드 로고',
      caption: 'demonst 인디 메이커 런치패드 로고',
    },
  ];

  let statusCode = 200;
  let robotsDirective = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  let pageTitle = 'demonst — 인디 메이커 앱 테스트 & 10초 런치패드 | 사이드 프로젝트 피드백 플랫폼';
  let pageDesc = `링크 하나만 넣으면 10초 만에 사이드 프로젝트를 런칭하고, 실제 테스터와 인디 메이커에게 실시간 피드백과 업보트를 받는 무료 런치패드 demonst. 현재 ${products.length}개 프로젝트와 ${builders.length}명의 빌더가 활동 중입니다.`;
  let canonicalUrl = `${SITE_URL}/`;
  let ogImage = `${SITE_URL}/demon-mascot.png`;
  let ogImageAlt = 'demonst 인디 메이커 앱 테스트 및 런치패드 공식 로고';
  let ogType = 'website';
  let publishedTime = '';
  let modifiedTime = '';
  let mainHtml = '';
  const structuredDataList = [];

  const targetProduct = productParam
    ? products.find((p) => p.id === productParam || p.slug === productParam)
    : null;
  const targetBuilder = builderParam
    ? builders.find((b) => b.id === builderParam)
    : null;
  const targetPost = postParam
    ? communityPosts.find((c) => c.id === postParam)
    : null;

  // 0. demonstSKY Planetarium Page (/sky)
  if (isSkyPage) {
    pageTitle = 'demonstSKY — 실시간 별자리 & 천체 시뮬레이터 | demonst';
    pageDesc = '브라우저에서 바로 체험하는 실시간 웹 플라네타리움 demonstSKY. 실제 천문 계산으로 오늘 밤하늘의 별자리, 태양계 행성, 달의 위상, 은하수, 성운·은하(DSO), 인공위성(ISS)을 탐색하세요.';
    canonicalUrl = `${SITE_URL}/sky`;
    ogImage = `${SITE_URL}/demonst-sky-logo.png`;
    ogImageAlt = 'demonstSKY 실시간 별자리 & 천체 시뮬레이터 로고';
    structuredDataList.push({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'demonstSKY',
      url: `${SITE_URL}/sky`,
      image: `${SITE_URL}/demonst-sky-logo.png`,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Web',
      description: pageDesc,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' },
    });
    mainHtml = `
      <article>
        <img src="${SITE_URL}/demonst-sky-logo.png" alt="demonstSKY 로고" width="128" height="128" />
        <h1>demonstSKY — 실시간 별자리 &amp; 천체 시뮬레이터</h1>
        <p>${esc(pageDesc)}</p>
        <ul>
          <li>실시간 별자리 22종 (선 · 효과 · 이름 라벨 토글)</li>
          <li>태양, 달(실시간 위상), 수성~해왕성 정밀 궤도 계산</li>
          <li>메시에/NGC 심원 천체 (안드로메다 은하 M31, 오리온 대성운 M42, 플레이아데스 M45 등)</li>
          <li>관측 위치 변경 (서울·부산·제주·전 세계 도시 및 GPS) · 시간 배속 시뮬레이션</li>
          <li>야간 적색 모드 · 지평/적도 좌표계 · 대기 산란 · 광해(Bortle) 조절 · ISS 인공위성 추적</li>
        </ul>
      </article>
    `;
  } else if (productParam) {
    if (targetProduct) {
      const pIcon = normalizeImageUrl(targetProduct.icon) || `${SITE_URL}/demon-mascot.png`;
      const pShot = normalizeImageUrl(targetProduct.screenshot);
      const pGallery = Array.isArray(targetProduct.gallery)
        ? targetProduct.gallery.map(normalizeImageUrl).filter(Boolean)
        : [];
      const pFeedbacks = feedbacks.filter((f) => f.product_id === targetProduct.id || (targetProduct.slug && f.product_id === targetProduct.slug));
      const uniqueImgs = Array.from(new Set([pShot, ...pGallery, pIcon].filter(Boolean)));
      const authorBuilder = findBuilderByAuthorId(targetProduct.author_id);

      pageTitle = `${targetProduct.title} | demonst`;
      pageDesc = clampDesc(
        `${targetProduct.title}${targetProduct.tagline ? ` — ${targetProduct.tagline}` : ''} (${targetProduct.category || '웹 서비스'}). ${stripMd(targetProduct.description || '').slice(0, 120)}`
      );
      canonicalUrl = `${SITE_URL}/?product=${encodeURIComponent(targetProduct.id)}`;
      ogImage = pShot || pGallery[0] || pIcon;
      ogImageAlt = `${targetProduct.title} — ${targetProduct.tagline || 'demonst 사이드 프로젝트'}`;
      ogType = 'article';
      publishedTime = targetProduct.created_at || '';
      modifiedTime = targetProduct.bumped_at || targetProduct.updated_at || targetProduct.created_at || '';

      const ratedFeedbacks = pFeedbacks.filter((fb) => typeof fb.rating === 'number' && fb.rating >= 1 && fb.rating <= 5);
      const avgRating = ratedFeedbacks.length > 0
        ? Math.round((ratedFeedbacks.reduce((s, fb) => s + fb.rating, 0) / ratedFeedbacks.length) * 10) / 10
        : null;

      structuredDataList.push(
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'demonst', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: targetProduct.category || '사이드 프로젝트', item: `${SITE_URL}/?q=${encodeURIComponent(targetProduct.category || '사이드프로젝트')}` },
            { '@type': 'ListItem', position: 3, name: targetProduct.title, item: canonicalUrl },
          ],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: targetProduct.title,
          headline: targetProduct.tagline || targetProduct.title,
          description: clampDesc(targetProduct.tagline || targetProduct.description || targetProduct.title, 280),
          url: canonicalUrl,
          sameAs: normalizeExternalUrl(targetProduct.url) || undefined,
          applicationCategory: targetProduct.category || 'WebApplication',
          operatingSystem: 'Web, iOS, Android',
          ...(publishedTime ? { datePublished: publishedTime } : {}),
          ...(modifiedTime ? { dateModified: modifiedTime } : {}),
          logo: {
            '@type': 'ImageObject',
            contentUrl: pIcon,
            url: pIcon,
            name: `${targetProduct.title} 공식 로고`,
            caption: `${targetProduct.title} 로고 아이콘`,
          },
          image: uniqueImgs.map((imgUrl, idx) => ({
            '@type': 'ImageObject',
            contentUrl: imgUrl,
            url: imgUrl,
            name: imgUrl === pIcon ? `${targetProduct.title} 로고` : `${targetProduct.title} 소개 이미지 #${idx + 1}`,
            caption: `${targetProduct.title} — ${targetProduct.tagline || 'demonst 사이드 프로젝트'}`,
          })),
          author: {
            '@type': 'Person',
            name: authorBuilder?.name || targetProduct.author || '인디 메이커',
            url: authorBuilder ? builderProfileUrl(authorBuilder.id) : undefined,
          },
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'KRW',
          },
          ...(avgRating !== null
            ? {
                aggregateRating: {
                  '@type': 'AggregateRating',
                  ratingValue: avgRating,
                  ratingCount: ratedFeedbacks.length,
                  bestRating: 5,
                  worstRating: 1,
                },
              }
            : {}),
          interactionStatistic: [
            {
              '@type': 'InteractionCounter',
              interactionType: 'https://schema.org/LikeAction',
              userInteractionCount: targetProduct.upvotes || 0,
            },
            {
              '@type': 'InteractionCounter',
              interactionType: 'https://schema.org/ViewAction',
              userInteractionCount: targetProduct.views || 0,
            },
          ],
          ...(pFeedbacks.length > 0
            ? {
                review: pFeedbacks.slice(0, 20).map((fb) => ({
                  '@type': 'Review',
                  author: { '@type': 'Person', name: fb.author || '테스터' },
                  reviewRating: { '@type': 'Rating', ratingValue: fb.rating || 5, bestRating: 5 },
                  reviewBody: fb.content,
                })),
              }
            : {}),
        }
      );

      const galleryHtml = uniqueImgs
        .map(
          (imgUrl, i) => {
            const isLogo = imgUrl === pIcon;
            const imgLabel = isLogo
              ? `${targetProduct.title} 공식 로고`
              : `${targetProduct.title} 소개 이미지 #${i + 1}`;
            return `
          <figure>
            <img src="${esc(imgUrl)}" alt="${esc(imgLabel)} - ${esc(targetProduct.tagline || targetProduct.category || '웹 서비스')}" title="${esc(imgLabel)}" loading="eager"${i === 0 ? ' fetchpriority="high"' : ''} />
            <figcaption>${esc(imgLabel)}</figcaption>
          </figure>`;
          }
        )
        .join('');

      const fbHtml = pFeedbacks
        .map((fb) => {
          const fbImg = normalizeImageUrl(fb.screenshot);
          return `
            <article>
              <h4>${esc(fb.author)} (평점 ${fb.rating || 5}/5 · ${esc(fb.device_info || 'Web')})</h4>
              <p>${esc(fb.content)}</p>
              ${fbImg ? `<figure><img src="${esc(fbImg)}" alt="${esc(targetProduct.title)} 테스터 ${esc(fb.author)} 리뷰 스크린샷" loading="eager" /></figure>` : ''}
            </article>`;
        })
        .join('');

      const pComments = communityComments.filter(
        (c) => c.post_id === `product:${targetProduct.id}`
      );
      const pCommentsHtml = pComments
        .map(
          (c) => `
            <article>
              <h4>${esc(c.author || '인디 테스터')}</h4>
              <p>${esc(c.content)}</p>
            </article>`
        )
        .join('');

      mainHtml = `
        <article itemscope itemtype="https://schema.org/SoftwareApplication">
          <header>
            <img src="${esc(pIcon)}" alt="${esc(targetProduct.title)} 앱 로고 아이콘" width="80" height="80" />
            <h1 itemprop="name">${esc(targetProduct.title)}</h1>
            <p itemprop="description">${esc(targetProduct.tagline)}</p>
            <p>카테고리: ${esc(targetProduct.category || '생산성')} | 메이커: ${
              authorBuilder
                ? `<a href="${esc(builderProfileUrl(authorBuilder.id))}">${esc(authorBuilder.name)}</a>`
                : esc(targetProduct.author || '인디 메이커')
            } | 업보트: ${targetProduct.upvotes || 0} | 조회수: ${targetProduct.views || 0}</p>
            ${normalizeExternalUrl(targetProduct.url) ? `<p><a href="${esc(normalizeExternalUrl(targetProduct.url))}" rel="noopener noreferrer">공식 웹사이트 방문하기 (${esc(targetProduct.url)})</a></p>` : ''}
          </header>
          <section>
            <h2>서비스 스크린샷 및 갤러리 이미지</h2>
            ${galleryHtml}
          </section>
          <section>
            <h2>상세 소개 및 테스트 가이드</h2>
            <div><p>${mdToHtml(targetProduct.description || targetProduct.instructions || '')}</p></div>
          </section>
          <section>
            <h2>테스터 피드백 및 리뷰 (${pFeedbacks.length}건)</h2>
            ${fbHtml || '<p>아직 등록된 피드백이 없습니다. 첫 번째 테스터가 되어주세요!</p>'}
          </section>
          ${
            pComments.length > 0
              ? `<section><h2>프로젝트 댓글 (${pComments.length}건)</h2>${pCommentsHtml}</section>`
              : ''
          }
        </article>
      `;
    } else {
      statusCode = 404;
      robotsDirective = 'noindex, nofollow';
      pageTitle = '프로젝트를 찾을 수 없습니다 | demonst';
      pageDesc = '요청하신 프로젝트가 존재하지 않거나 삭제되었습니다.';
      canonicalUrl = `${SITE_URL}/`;
      mainHtml = `<section><h1>404 — 프로젝트를 찾을 수 없습니다</h1><p>요청하신 프로젝트가 존재하지 않거나 삭제되었습니다.</p><p><a href="${SITE_URL}/">demonst 홈으로 돌아가기</a></p></section>`;
    }
  } else if (builderParam) {
    // 2. Specific Builder Profile Page (/builders/:id, /profile/:id, /?builder=:id)
    if (targetBuilder) {
      const bAvatar = normalizeImageUrl(targetBuilder.avatar) || `${SITE_URL}/demon-mascot.png`;
      const bEmailNorm = targetBuilder.email ? String(targetBuilder.email).trim().toLowerCase() : '';
      const matchesBuilder = (authorId) => {
        if (!authorId) return false;
        const aNorm = String(authorId).trim().toLowerCase();
        return authorId === targetBuilder.id || (Boolean(bEmailNorm) && aNorm === bEmailNorm);
      };

      const bProducts = products.filter((p) => matchesBuilder(p.author_id));
      const bPosts = communityPosts.filter((c) => matchesBuilder(c.author_id));
      const likedIds = new Set(
        productUpvotes
          .filter((u) => u.user_id && matchesBuilder(u.user_id))
          .map((u) => u.product_id)
      );
      const bLikedProducts = products.filter((p) => likedIds.has(p.id) || (p.slug && likedIds.has(p.slug)));
      const socialLinks = [
        normalizeExternalUrl(targetBuilder.website),
        normalizeExternalUrl(targetBuilder.github),
        normalizeExternalUrl(targetBuilder.twitter),
        normalizeExternalUrl(targetBuilder.youtube),
        normalizeExternalUrl(targetBuilder.instagram),
        normalizeExternalUrl(targetBuilder.threads),
        normalizeExternalUrl(targetBuilder.linkedin),
      ].filter(Boolean);

      const projectTitlesSnippet = bProducts.slice(0, 2).map((p) => p.title).join(', ');
      pageTitle = `${targetBuilder.name}'s profile (${targetBuilder.role || '인디 메이커'}) | demonst`;
      pageDesc = clampDesc(
        `${targetBuilder.name} (${targetBuilder.role || '인디 메이커'}) — ${targetBuilder.bio || 'demonst 인디 메이커입니다.'}${projectTitlesSnippet ? ` 대표 프로젝트: ${projectTitlesSnippet}.` : ''} 프로젝트 ${bProducts.length}개 · 팔로워 ${targetBuilder.followers_count || 0}명.`
      );
      canonicalUrl = builderProfileUrl(targetBuilder.id);
      ogImage = bAvatar;
      ogImageAlt = `${targetBuilder.name} 빌더 프로필 사진`;
      ogType = 'profile';
      modifiedTime = targetBuilder.updated_at || '';

      structuredDataList.push(
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'demonst', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: '빌더', item: `${SITE_URL}/?tab=builders` },
            { '@type': 'ListItem', position: 3, name: targetBuilder.name, item: canonicalUrl },
          ],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'ProfilePage',
          ...(modifiedTime ? { dateModified: modifiedTime } : {}),
          isPartOf: { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: SITE_URL, name: 'demonst' },
          mainEntity: {
            '@type': 'Person',
            name: targetBuilder.name,
            jobTitle: targetBuilder.role || '인디 메이커',
            description: targetBuilder.bio || '',
            image: bAvatar,
            url: canonicalUrl,
            ...(Array.isArray(targetBuilder.tags) && targetBuilder.tags.length > 0 ? { knowsAbout: targetBuilder.tags } : {}),
            ...(socialLinks.length > 0 ? { sameAs: socialLinks } : {}),
            interactionStatistic: {
              '@type': 'InteractionCounter',
              interactionType: 'https://schema.org/FollowAction',
              userInteractionCount: targetBuilder.followers_count || 0,
            },
          },
        }
      );

      mainHtml = `
        <article itemscope itemtype="https://schema.org/Person">
          <figure>
            <img src="${esc(bAvatar)}" alt="${esc(targetBuilder.name)} 빌더 프로필 사진" width="120" height="120" />
            <figcaption>${esc(targetBuilder.name)} (${esc(targetBuilder.role || '인디 메이커')})</figcaption>
          </figure>
          <h1 itemprop="name">${esc(targetBuilder.name)}'s profile</h1>
          <p itemprop="jobTitle">${esc(targetBuilder.role || '인디 메이커')}</p>
          <p itemprop="description">${esc(targetBuilder.bio || 'demonst에서 새로운 서비스를 만들고 있는 빌더입니다.')}</p>
          <p>팔로워 ${targetBuilder.followers_count || 0}명 · 팔로잉 ${targetBuilder.following_count || 0}명</p>
          ${Array.isArray(targetBuilder.tags) && targetBuilder.tags.length > 0 ? `<p>관심 태그: ${targetBuilder.tags.map(esc).join(', ')}</p>` : ''}
          ${socialLinks.length > 0 ? `<p>소셜 링크: ${socialLinks.map((u) => `<a href="${esc(u)}" rel="noopener noreferrer">${esc(u)}</a>`).join(' · ')}</p>` : ''}
          <section>
            <h2>My Projects (${bProducts.length})</h2>
            <ul>
              ${bProducts.map((p) => `<li><a href="${SITE_URL}/?product=${encodeURIComponent(p.id)}">${esc(p.title)}</a> — ${esc(p.tagline || '')}</li>`).join('') || '<li>아직 등록한 프로젝트가 없습니다.</li>'}
            </ul>
          </section>
          ${
            bLikedProducts.length > 0
              ? `<section><h2>Liked (${bLikedProducts.length})</h2><ul>${bLikedProducts.map((p) => `<li><a href="${SITE_URL}/?product=${encodeURIComponent(p.id)}">${esc(p.title)}</a></li>`).join('')}</ul></section>`
              : ''
          }
          ${
            bPosts.length > 0
              ? `<section><h2>Community (${bPosts.length})</h2><ul>${bPosts.map((c) => `<li><a href="${SITE_URL}/?post=${encodeURIComponent(c.id)}">${esc(c.title)}</a></li>`).join('')}</ul></section>`
              : ''
          }
        </article>
      `;
    } else {
      statusCode = 404;
      robotsDirective = 'noindex, nofollow';
      pageTitle = '빌더를 찾을 수 없습니다 | demonst';
      pageDesc = '요청하신 빌더 프로필이 존재하지 않거나 삭제되었습니다.';
      canonicalUrl = `${SITE_URL}/?tab=builders`;
      mainHtml = `<section><h1>404 — 빌더를 찾을 수 없습니다</h1><p>요청하신 빌더 프로필이 존재하지 않습니다.</p><p><a href="${SITE_URL}/?tab=builders">빌더 목록으로 이동하기</a></p></section>`;
    }
  } else if (postParam) {
    // 3. Specific Community Post Page (/?post=...)
    if (targetPost) {
      const postComments = communityComments.filter((cc) => cc.post_id === targetPost.id);
      const authorBuilder = findBuilderByAuthorId(targetPost.author_id);
      const pAvatar = normalizeImageUrl(targetPost.avatar) || `${SITE_URL}/demon-mascot.png`;
      const summary = clampDesc(targetPost.content || '', 155);

      pageTitle = `${targetPost.title} | 커뮤니티 | demonst`;
      pageDesc = summary || `${targetPost.author || '인디 메이커'}님의 demonst 커뮤니티 게시글입니다.`;
      canonicalUrl = `${SITE_URL}/?post=${encodeURIComponent(targetPost.id)}`;
      ogImage = pAvatar;
      ogImageAlt = `${targetPost.title} 작성자 프로필 이미지`;
      ogType = 'article';
      publishedTime = targetPost.created_at || '';
      modifiedTime = targetPost.updated_at || targetPost.created_at || '';

      structuredDataList.push(
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'demonst', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: '커뮤니티', item: `${SITE_URL}/?tab=community` },
            { '@type': 'ListItem', position: 3, name: targetPost.title, item: canonicalUrl },
          ],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'DiscussionForumPosting',
          headline: targetPost.title,
          articleBody: targetPost.content || '',
          url: canonicalUrl,
          datePublished: targetPost.created_at || undefined,
          author: {
            '@type': 'Person',
            name: authorBuilder?.name || targetPost.author || '인디 메이커',
            url: authorBuilder ? builderProfileUrl(authorBuilder.id) : undefined,
          },
          interactionStatistic: {
            '@type': 'InteractionCounter',
            interactionType: 'https://schema.org/LikeAction',
            userInteractionCount: targetPost.likes || 0,
          },
          ...(postComments.length > 0
            ? {
                comment: postComments.map((cc) => ({
                  '@type': 'Comment',
                  text: cc.content,
                  dateCreated: cc.created_at || undefined,
                  author: { '@type': 'Person', name: cc.author || '인디 메이커' },
                })),
              }
            : {}),
        }
      );

      mainHtml = `
        <article itemscope itemtype="https://schema.org/DiscussionForumPosting">
          <header>
            <p>[${esc(targetPost.tag || '커뮤니티')}]</p>
            <h1 itemprop="headline">${esc(targetPost.title)}</h1>
            <p>작성자: ${
              authorBuilder
                ? `<a href="${esc(builderProfileUrl(authorBuilder.id))}">${esc(authorBuilder.name)}</a>`
                : esc(targetPost.author || '인디 메이커')
            } · 추천 ${targetPost.likes || 0} · 댓글 ${postComments.length}</p>
          </header>
          <div itemprop="articleBody"><p>${mdToHtml(targetPost.content || '')}</p></div>
          <section>
            <h2>댓글 (${postComments.length})</h2>
            ${
              postComments.length > 0
                ? postComments.map((cc) => `<article><h4>${esc(cc.author || '인디 메이커')}</h4><p>${esc(cc.content)}</p></article>`).join('')
                : '<p>아직 댓글이 없습니다.</p>'
            }
          </section>
        </article>
      `;
    } else {
      statusCode = 404;
      robotsDirective = 'noindex, nofollow';
      pageTitle = '게시글을 찾을 수 없습니다 | demonst';
      pageDesc = '요청하신 커뮤니티 게시글이 존재하지 않거나 삭제되었습니다.';
      canonicalUrl = `${SITE_URL}/?tab=community`;
      mainHtml = `<section><h1>404 — 게시글을 찾을 수 없습니다</h1><p>요청하신 게시글이 존재하지 않거나 삭제되었습니다.</p><p><a href="${SITE_URL}/?tab=community">커뮤니티로 돌아가기</a></p></section>`;
    }
  } else if (qParam) {
    // 4. Internal Search Results Page (/?q=...) — Google recommends noindex, follow on internal search pages
    const ql = qParam.toLowerCase();
    const matched = products.filter(
      (p) =>
        (p.title || '').toLowerCase().includes(ql) ||
        (p.tagline || '').toLowerCase().includes(ql) ||
        (p.category || '').toLowerCase().includes(ql) ||
        (p.description || '').toLowerCase().includes(ql) ||
        (Array.isArray(p.tags) && p.tags.some((t) => String(t).toLowerCase().includes(ql)))
    );
    const displayList = matched.length > 0 ? matched : products.slice(0, 12);

    robotsDirective = 'noindex, follow';
    pageTitle = `"${qParam}" 검색 결과 | demonst`;
    pageDesc = `demonst에서 "${qParam}" 키워드와 관련된 사이드 프로젝트를 탐색하세요.`;
    canonicalUrl = `${SITE_URL}/`;

    mainHtml = `
      <section>
        <h1>#${esc(qParam)} — 사이드 프로젝트 &amp; 인디 메이커 탐색</h1>
        <p>${esc(pageDesc)}</p>
        <h2>추천 사이드 프로젝트 목록 (${displayList.length}개)</h2>
        ${displayList
          .map((p) => {
            const shot = normalizeImageUrl(p.screenshot) || normalizeImageUrl(p.icon);
            return `
              <article>
                <h3><a href="${SITE_URL}/?product=${encodeURIComponent(p.id)}">${esc(p.title)}</a></h3>
                <p>${esc(p.tagline)} (${esc(p.category || '웹 서비스')})</p>
                ${shot ? `<img src="${esc(shot)}" alt="${esc(p.title)} - ${esc(qParam)} 관련 서비스 스크린샷" />` : ''}
              </article>`;
          })
          .join('')}
      </section>
    `;
  }

  // Default / Full Site Directory HTML (includes ALL live products, logos, intro images, builders, community posts & topics)
  const allProductsHtml = products
    .map((p) => {
      const pIcon = normalizeImageUrl(p.icon) || `${SITE_URL}/demon-mascot.png`;
      const pShot = normalizeImageUrl(p.screenshot);
      const pGallery = Array.isArray(p.gallery) ? p.gallery.map(normalizeImageUrl).filter(Boolean) : [];
      // Always include logo (pIcon) FIRST, then intro screenshot & ALL gallery images (no slicing!)
      const imgs = Array.from(new Set([pIcon, pShot, ...pGallery].filter(Boolean)));
      imgs.forEach((u, idx) => {
        const isLogo = u === pIcon;
        allImageObjects.push({
          url: u,
          name: isLogo ? `${p.title} 공식 로고` : `${p.title} 소개 이미지 ${idx}`,
          caption: p.tagline || p.title,
        });
      });

      const pFeedbacks = feedbacks.filter((f) => f.product_id === p.id || (p.slug && f.product_id === p.slug));
      const authorBuilder = findBuilderByAuthorId(p.author_id);

      return `
        <article itemscope itemtype="https://schema.org/SoftwareApplication">
          <h3><a href="${SITE_URL}/?product=${encodeURIComponent(p.id)}" itemprop="url"><span itemprop="name">${esc(p.title)}</span></a></h3>
          <p itemprop="description">${esc(p.tagline)} — 카테고리: ${esc(p.category || '생산성')} · 메이커: ${
            authorBuilder
              ? `<a href="${esc(builderProfileUrl(authorBuilder.id))}">${esc(authorBuilder.name)}</a>`
              : esc(p.author || '인디 메이커')
          } · 업보트: ${p.upvotes || 0} · 피드백: ${pFeedbacks.length}건</p>
          <div>
            ${imgs
              .map((imgUrl, i) => {
                const isLogo = imgUrl === pIcon;
                const altText = isLogo
                  ? `${p.title} 로고 - ${p.tagline || p.category || '웹 서비스'}`
                  : `${p.title} 소개 이미지 ${i} - ${p.tagline || p.category || '웹 서비스'}`;
                return `<img src="${esc(imgUrl)}" alt="${esc(altText)}" title="${esc(altText)}" loading="eager"${isLogo ? ' itemprop="image"' : ''} />`;
              })
              .join('')}
          </div>
          <p>${esc((p.description || p.instructions || '').slice(0, 350))}</p>
        </article>`;
    })
    .join('');

  const allBuildersHtml = builders
    .map((b) => {
      const bAvatar = normalizeImageUrl(b.avatar) || `${SITE_URL}/demon-mascot.png`;
      allImageObjects.push({
        url: bAvatar,
        name: `${b.name} 빌더 프로필 아바타`,
        caption: `${b.name} - ${b.role || '인디 메이커'}`,
      });
      return `
        <li>
          <a href="${esc(builderProfileUrl(b.id))}">
            <img src="${esc(bAvatar)}" alt="${esc(b.name)} 인디 메이커 프로필" width="48" height="48" />
            <strong>${esc(b.name)}</strong> (${esc(b.role || '인디 메이커')}) — ${esc(b.bio || '')}
          </a>
        </li>`;
    })
    .join('');

  const allCommunityHtml = communityPosts
    .map(
      (c) => `
      <article>
        <h3><a href="${SITE_URL}/?post=${encodeURIComponent(c.id)}">[${esc(c.tag || '잡담')}] ${esc(c.title)}</a></h3>
        <p>작성자: ${esc(c.author || '메이커')} · 추천 ${c.likes || 0}</p>
        <p>${esc((c.content || '').slice(0, 300))}</p>
      </article>`
    )
    .join('');

  // Tab-specific titles
  if (!mainHtml && tabParam) {
    canonicalUrl = tabParam === 'test' ? `${SITE_URL}/` : `${SITE_URL}/?tab=${encodeURIComponent(tabParam)}`;
    if (tabParam === 'builders') {
      pageTitle = `인디 메이커 & 빌더 디렉토리 (${builders.length}명) | demonst`;
      pageDesc = `demonst에서 활동 중인 ${builders.length}명의 인디 메이커, 1인 개발자, 스타트업 빌더 프로필을 만나보고 1:1 DM으로 네트워킹하세요.`;
    } else if (tabParam === 'leaderboard') {
      pageTitle = '인디 메이커 & 베타 테스터 리더보드 랭킹 | demonst';
      pageDesc = '가장 활발하게 사이드 프로젝트를 런칭하고 양질의 테스트 피드백을 남긴 Top 빌더와 테스터 랭킹을 확인하세요.';
    } else if (tabParam === 'community') {
      pageTitle = '인디 메이커 & 사이드 프로젝트 커뮤니티 | demonst';
      pageDesc = '사이드 프로젝트 런칭 소식, 개발 팁, MVP 검증 노하우, 질문을 인디 메이커들과 자유롭게 공유하는 커뮤니티입니다.';
    } else if (tabParam === 'submit') {
      pageTitle = '10초 만에 내 앱 무료 등록하기 — AI 자동 분석 런치패드 | demonst';
      pageDesc = '웹사이트 링크만 입력하면 AI가 여러 페이지를 자동 탐색해 스크린샷, 로고, 상세 마크다운 소개를 자동 생성하고 무료로 런칭해드립니다.';
    } else if (tabParam === 'about') {
      pageTitle = 'demonst 서비스 소개 & 500개 인기 탐색 토픽 | 인디 메이커 런치패드';
      pageDesc = 'demonst는 인디 메이커와 1인 개발자가 사이드 프로젝트를 10초 만에 등록하고 실제 테스터 피드백을 받는 100% 무료 플랫폼입니다.';
    }
  }

  // Deduplicate image objects
  const seenImgUrls = new Set();
  const dedupedImages = allImageObjects.filter((img) => {
    if (!img.url || seenImgUrls.has(img.url)) return false;
    seenImgUrls.add(img.url);
    return true;
  });

  if (statusCode === 200) {
    structuredDataList.push(
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'demonst',
        alternateName: ['데몬스트', 'demonst 런치패드', 'demonst 앱 테스트'],
        url: SITE_URL,
        description: pageDesc,
        inLanguage: 'ko-KR',
        potentialAction: {
          '@type': 'SearchAction',
          target: `${SITE_URL}/?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'demonst',
        url: SITE_URL,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/demon-mascot.png`,
          width: 512,
          height: 512,
        },
        email: 'demonst1004@gmail.com',
      }
    );

    if (!targetProduct && !targetBuilder && !targetPost) {
      structuredDataList.push(
        {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'demonst 실시간 등록 사이드 프로젝트 목록',
          numberOfItems: products.length,
          itemListElement: products.map((p, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${SITE_URL}/?product=${encodeURIComponent(p.id)}`,
            name: p.title,
            image: normalizeImageUrl(p.screenshot) || normalizeImageUrl(p.icon) || `${SITE_URL}/demon-mascot.png`,
          })),
        },
        {
          '@context': 'https://schema.org',
          '@type': 'ImageGallery',
          name: 'demonst 앱 로고 및 소개 이미지 갤러리',
          associatedMedia: dedupedImages.slice(0, 500).map((img) => ({
            '@type': 'ImageObject',
            contentUrl: img.url,
            url: img.url,
            name: img.name,
            caption: img.caption,
          })),
        }
      );
    }
  }

  const jsonLdScript = structuredDataList
    .map((obj) => `<script type="application/ld+json">${safeJsonLd(obj)}</script>`)
    .join('\n  ');

  const html = `<!doctype html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(pageTitle)}</title>
  <meta name="description" content="${esc(pageDesc)}" />
  <meta name="robots" content="${esc(robotsDirective)}" />
  <meta name="googlebot" content="${esc(robotsDirective)}" />
  <meta name="googlebot-image" content="${statusCode === 404 ? 'noindex' : 'index, follow'}" />
  <meta name="bingbot" content="${esc(robotsDirective)}" />
  <meta name="google-site-verification" content="iZ6VZNowD0Vd0tA5xgO_Djd5W5j0domZLYzSkZ4ZN84" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="ko" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <link rel="alternate" type="application/rss+xml" title="demonst 최신 사이드 프로젝트 피드" href="${SITE_URL}/feed.xml" />
  <link rel="sitemap" type="application/xml" title="Sitemap" href="${SITE_URL}/sitemap.xml" />
  <link rel="sitemap" type="application/xml" title="Google Image Sitemap" href="${SITE_URL}/image-sitemap.xml" />

  <meta property="og:type" content="${ogType}" />
  <meta property="og:site_name" content="demonst" />
  <meta property="og:title" content="${esc(pageTitle)}" />
  <meta property="og:description" content="${esc(pageDesc)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:image" content="${esc(ogImage)}" />
  ${ogImage.startsWith('https://') ? `<meta property="og:image:secure_url" content="${esc(ogImage)}" />` : ''}
  <meta property="og:image:alt" content="${esc(ogImageAlt)}" />
  <meta property="og:locale" content="ko_KR" />
  ${publishedTime ? `<meta property="article:published_time" content="${esc(publishedTime)}" />` : ''}
  ${modifiedTime ? `<meta property="article:modified_time" content="${esc(modifiedTime)}" />` : ''}

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(pageTitle)}" />
  <meta name="twitter:description" content="${esc(pageDesc)}" />
  <meta name="twitter:image" content="${esc(ogImage)}" />
  <meta name="twitter:image:alt" content="${esc(ogImageAlt)}" />

  <link rel="icon" type="image/x-icon" href="${SITE_URL}/favicon.ico" />
  <link rel="apple-touch-icon" sizes="180x180" href="${SITE_URL}/apple-touch-icon.png" />
  <meta name="theme-color" content="#09090b" />

  ${jsonLdScript}
</head>
<body>
  <header>
    <a href="${SITE_URL}/">
      <img src="${SITE_URL}/demon-mascot.png" alt="demonst 인디 메이커 런치패드 마스코트 로고" width="64" height="64" />
      <strong>demonst</strong>
    </a>
    <nav aria-label="주 메뉴">
      <a href="${SITE_URL}/">테스터를 기다리는 앱</a> |
      <a href="${SITE_URL}/?tab=builders">빌더 디렉토리 (${builders.length}명)</a> |
      <a href="${SITE_URL}/?tab=leaderboard">리더보드</a> |
      <a href="${SITE_URL}/?tab=community">커뮤니티</a> |
      <a href="${SITE_URL}/?tab=submit">내 앱 10초 등록하기</a> |
      <a href="${SITE_URL}/?tab=about">demonst 소개</a> |
      <a href="${SITE_URL}/sitemap.xml">사이트맵</a> |
      <a href="${SITE_URL}/image-sitemap.xml">이미지 사이트맵</a> |
      <a href="${SITE_URL}/feed.xml">RSS 피드</a>
    </nav>
  </header>

  <main>
    ${mainHtml || `<h1>demonst — 인디 메이커 앱 테스트 &amp; 10초 런치패드</h1><p>${esc(pageDesc)}</p>`}

    ${
      targetProduct || targetBuilder || targetPost
        ? `<aside aria-label="demonst 다른 사이드 프로젝트">
      <h2>🚀 demonst 등록 프로젝트 둘러보기 (${products.length}개)</h2>
      <ul>
        ${products
          .filter((p) => !targetProduct || p.id !== targetProduct.id)
          .map((p) => `<li><a href="${SITE_URL}/?product=${encodeURIComponent(p.id)}">${esc(p.title)}</a> — ${esc(p.tagline || p.category || '사이드 프로젝트')}</li>`)
          .join('')}
      </ul>
    </aside>`
        : statusCode === 200
          ? `<section id="live-products">
      <h2>🔥 실시간 등록된 사이드 프로젝트 &amp; 베타 앱 (${products.length}개)</h2>
      ${allProductsHtml}
    </section>

    <section id="live-builders">
      <h2>👨‍💻 활동 중인 인디 메이커 &amp; 빌더 (${builders.length}명)</h2>
      <ul>${allBuildersHtml}</ul>
    </section>

    ${
      communityPosts.length > 0
        ? `<section id="live-community"><h2>💬 최신 인디 메이커 커뮤니티 게시글</h2>${allCommunityHtml}</section>`
        : ''
    }

    <section id="categories">
      <h2>카테고리별 프로젝트 탐색</h2>
      <p>
        ${SITE_CATEGORIES.map((cat) => `<a href="${SITE_URL}/?q=${encodeURIComponent(cat)}">${esc(cat)}</a>`).join(' · ')}
      </p>
    </section>`
          : ''
    }
  </main>

  <footer>
    <p>© 2026 demonst — 인디 메이커 앱 테스트 &amp; 10초 런치패드 (문의: demonst1004@gmail.com)</p>
  </footer>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Robots-Tag', robotsDirective);
  res.setHeader('Vary', 'User-Agent');
  res.setHeader('Cache-Control', statusCode === 404 ? 'no-store' : 'public, s-maxage=60, stale-while-revalidate=300');
  return res.status(statusCode).send(html);
}
