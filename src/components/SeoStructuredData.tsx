import React, { useEffect } from 'react';
import { useApp } from '../AppContext';
import { SEO_LONG_TAIL_FAQS } from '../data/seoKeywords';
import { getBuilderProfileUrl, getBuilderSocialLinks, sanitizeExternalUrl } from '../lib/builderUtils';

function normalizeAssetUrl(url?: string): string {
  if (!url) return 'https://demonst.vercel.app/demon-mascot.png';
  let clean = url.trim().replace(/&amp;/g, '&');
  if (clean.startsWith('http://demonst.vercel.app')) {
    clean = clean.replace('http://demonst.vercel.app', 'https://demonst.vercel.app');
  }
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  return `https://demonst.vercel.app${clean.startsWith('/') ? '' : '/'}${clean}`;
}

export const SeoStructuredData: React.FC = () => {
  const {
    products,
    builders,
    communityPosts,
    selectedProduct,
    selectedBuilderId,
    selectedCommunityPostId,
    currentTab,
  } = useApp();

  const selectedBuilder = selectedBuilderId
    ? builders.find((b) => b.id === selectedBuilderId) || null
    : null;
  const selectedPost = selectedCommunityPostId
    ? communityPosts.find((p) => p.id === selectedCommunityPostId) || null
    : null;

  useEffect(() => {
    const setMetaTag = (selector: string, attr: 'content' | 'href', value: string) => {
      let el = document.querySelector(selector);
      if (!el) {
        if (selector.startsWith('meta[')) {
          el = document.createElement('meta');
          const matchProp = selector.match(/property="([^"]+)"/);
          const matchName = selector.match(/name="([^"]+)"/);
          if (matchProp) el.setAttribute('property', matchProp[1]);
          if (matchName) el.setAttribute('name', matchName[1]);
          document.head.appendChild(el);
        } else if (selector.startsWith('link[')) {
          el = document.createElement('link');
          const matchRel = selector.match(/rel="([^"]+)"/);
          if (matchRel) el.setAttribute('rel', matchRel[1]);
          document.head.appendChild(el);
        }
      }
      if (el) {
        el.setAttribute(attr, value);
      }
    };

    let title = 'demonst — 인디 메이커 앱 테스트 & 런치패드';
    let description = '사이드 프로젝트와 인디 메이커를 위한 무료 앱 테스트 & 10초 런치패드 플랫폼. 지금 서비스를 등록하고 실제 테스터들의 피드백을 모으세요.';
    let ogImage = 'https://demonst.vercel.app/demon-mascot.png';
    let ogImageAlt = 'demonst 인디 메이커 앱 테스트 및 런치패드 공식 로고';
    let ogType = 'website';
    let canonicalUrl = 'https://demonst.vercel.app/';

    if (selectedProduct) {
      title = `${selectedProduct.title} | demonst`;
      description = `${selectedProduct.title}${selectedProduct.tagline ? ` — ${selectedProduct.tagline}` : ''}. ${
        selectedProduct.description ? selectedProduct.description.replace(/[#*`]/g, '').slice(0, 120) : 'demonst에서 실제 사용자 피드백을 확인하고 앱을 직접 테스트해보세요.'
      }`;
      ogImage = normalizeAssetUrl(selectedProduct.screenshot || selectedProduct.icon);
      ogImageAlt = `${selectedProduct.title} — ${selectedProduct.tagline || 'demonst 사이드 프로젝트'}`;
      ogType = 'article';
      canonicalUrl = `https://demonst.vercel.app/?product=${encodeURIComponent(selectedProduct.id)}`;
    } else if (selectedBuilder) {
      title = `${selectedBuilder.name}'s profile (${selectedBuilder.role || '인디 메이커'}) | demonst`;
      description = `${selectedBuilder.name}: ${selectedBuilder.bio || 'demonst에서 활동 중인 인디 메이커입니다.'}`;
      ogImage = normalizeAssetUrl(selectedBuilder.avatar);
      ogImageAlt = `${selectedBuilder.name} 빌더 프로필 사진`;
      ogType = 'profile';
      canonicalUrl = getBuilderProfileUrl(selectedBuilder.id);
    } else if (selectedPost) {
      title = `${selectedPost.title} | 커뮤니티 | demonst`;
      description = (selectedPost.content || '').replace(/\s+/g, ' ').trim().slice(0, 155) || `${selectedPost.author}님의 demonst 커뮤니티 게시글입니다.`;
      ogImage = normalizeAssetUrl(selectedPost.avatar);
      ogImageAlt = `${selectedPost.title} 작성자 프로필 이미지`;
      ogType = 'article';
      canonicalUrl = `https://demonst.vercel.app/?post=${encodeURIComponent(selectedPost.id)}`;
    } else {
      switch (currentTab) {
        case 'builders':
          title = '빌더 (Builders) — demonst 인디 메이커 & 개발자 커뮤니티';
          description = 'demonst에서 활동 중인 실제 인디 메이커, 1인 개발자, 디자이너들을 만나고 1:1 실시간 대화와 네트워킹을 나눠보세요.';
          canonicalUrl = 'https://demonst.vercel.app/?tab=builders';
          break;
        case 'leaderboard':
          title = '리더보드 (Leaderboard) — demonst AI 선정 탑 메이커 & 우수 테스터 랭킹';
          description = '실제 피드백 기여도와 런칭 활동을 AI가 실시간 분석하여 선정한 demonst 인디 메이커 종합 명예의 전당입니다.';
          canonicalUrl = 'https://demonst.vercel.app/?tab=leaderboard';
          break;
        case 'submit':
          title = '앱 등록 & 런치패드 — AI 웹사이트 심층 분석 & 초기 테스터 모집 | demonst';
          description = '링크만 넣으면 AI가 사이트맵과 뷰포트를 자동 캡처하고 분석합니다. 10초 만에 사이드 프로젝트를 런칭하고 테스터를 모집하세요.';
          canonicalUrl = 'https://demonst.vercel.app/?tab=submit';
          break;
        case 'community':
          title = '커뮤니티 (Community) — 인디 메이커 런치 & 피드백 토론장 | demonst';
          description = '사이드 프로젝트 빌딩 스토리, 런칭 소식, 개발 팁과 질문을 나누는 인디 메이커 공식 커뮤니티입니다.';
          canonicalUrl = 'https://demonst.vercel.app/?tab=community';
          break;
        case 'about':
          title = 'demonst 소개 — 사이드 프로젝트를 위한 가장 빠른 10초 런치패드';
          description = '왜 demonst인가? 인디 메이커와 1인 개발자가 초기 사용자를 만나고 진솔한 피드백을 얻을 수 있는 무료 런치패드입니다.';
          canonicalUrl = 'https://demonst.vercel.app/?tab=about';
          break;
        default:
          title = 'demonst — 인디 메이커 앱 테스트 & 런치패드';
          canonicalUrl = 'https://demonst.vercel.app/';
          break;
      }
    }

    document.title = title;
    setMetaTag('meta[name="description"]', 'content', description);
    setMetaTag('meta[property="og:type"]', 'content', ogType);
    setMetaTag('meta[property="og:title"]', 'content', title);
    setMetaTag('meta[property="og:description"]', 'content', description);
    setMetaTag('meta[property="og:image"]', 'content', ogImage);
    setMetaTag('meta[property="og:image:alt"]', 'content', ogImageAlt);
    setMetaTag('meta[property="og:url"]', 'content', canonicalUrl);
    setMetaTag('meta[name="twitter:title"]', 'content', title);
    setMetaTag('meta[name="twitter:description"]', 'content', description);
    setMetaTag('meta[name="twitter:image"]', 'content', ogImage);
    setMetaTag('meta[name="twitter:image:alt"]', 'content', ogImageAlt);
    setMetaTag('link[rel="canonical"]', 'href', canonicalUrl);
  }, [selectedProduct, selectedBuilder, selectedPost, currentTab]);

  const structuredDataGraph: any[] = [
    {
      '@type': 'WebSite',
      '@id': 'https://demonst.vercel.app/#website',
      url: 'https://demonst.vercel.app/',
      name: 'demonst',
      alternateName: ['데몬스트', 'Demonst', 'demonst.vercel.app'],
      description: '사이드 프로젝트와 인디 메이커를 위한 앱 테스트 & 런치패드 플랫폼',
      inLanguage: 'ko-KR',
      potentialAction: {
        '@type': 'SearchAction',
        target: 'https://demonst.vercel.app/?q={search_term_string}',
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'Organization',
      '@id': 'https://demonst.vercel.app/#organization',
      name: 'demonst',
      url: 'https://demonst.vercel.app/',
      logo: 'https://demonst.vercel.app/demon-mascot.png',
      email: 'demonst1004@gmail.com',
    },
    {
      '@type': 'SiteNavigationElement',
      '@id': 'https://demonst.vercel.app/#navigation',
      name: ['앱 & 도구', '빌더', '리더보드', '앱 등록', '커뮤니티', 'demonst 소개'],
      url: [
        'https://demonst.vercel.app/?tab=test',
        'https://demonst.vercel.app/?tab=builders',
        'https://demonst.vercel.app/?tab=leaderboard',
        'https://demonst.vercel.app/?tab=submit',
        'https://demonst.vercel.app/?tab=community',
        'https://demonst.vercel.app/?tab=about',
      ],
    },
  ];

  if (selectedProduct) {
    structuredDataGraph.push({
      '@type': 'SoftwareApplication',
      '@id': `https://demonst.vercel.app/?product=${encodeURIComponent(selectedProduct.id)}#software`,
      name: selectedProduct.title,
      headline: selectedProduct.tagline,
      description: selectedProduct.description || selectedProduct.instructions || selectedProduct.tagline,
      applicationCategory: selectedProduct.category || 'Productivity',
      operatingSystem: 'Web, iOS, Android, Windows, macOS',
      url: `https://demonst.vercel.app/?product=${encodeURIComponent(selectedProduct.id)}`,
      sameAs: sanitizeExternalUrl(selectedProduct.url) || undefined,
      image: [selectedProduct.screenshot, selectedProduct.icon].filter(Boolean),
      author: {
        '@type': 'Person',
        name: selectedProduct.author || '인디 메이커',
      },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'KRW',
      },
      interactionStatistic: [
        {
          '@type': 'InteractionCounter',
          interactionType: 'https://schema.org/CommentAction',
          userInteractionCount: selectedProduct.feedbackCount || 0,
        },
        {
          '@type': 'InteractionCounter',
          interactionType: 'https://schema.org/LikeAction',
          userInteractionCount: selectedProduct.upvotes || 0,
        },
      ],
    });
  } else if (selectedBuilder) {
    const profileUrl = getBuilderProfileUrl(selectedBuilder.id);
    const socialUrls = getBuilderSocialLinks(selectedBuilder).map((s) => s.url);
    structuredDataGraph.push({
      '@type': 'ProfilePage',
      '@id': `${profileUrl}#profile`,
      mainEntity: {
        '@type': 'Person',
        name: selectedBuilder.name,
        jobTitle: selectedBuilder.role || '인디 메이커',
        description: selectedBuilder.bio || '',
        image: selectedBuilder.avatar || 'https://demonst.vercel.app/demon-mascot.png',
        url: profileUrl,
        ...(socialUrls.length > 0 ? { sameAs: socialUrls } : {}),
        interactionStatistic: {
          '@type': 'InteractionCounter',
          interactionType: 'https://schema.org/FollowAction',
          userInteractionCount: selectedBuilder.followersCount || 0,
        },
      },
    });
  } else if (selectedPost) {
    structuredDataGraph.push({
      '@type': 'DiscussionForumPosting',
      '@id': `https://demonst.vercel.app/?post=${encodeURIComponent(selectedPost.id)}#post`,
      headline: selectedPost.title,
      articleBody: selectedPost.content,
      url: `https://demonst.vercel.app/?post=${encodeURIComponent(selectedPost.id)}`,
      author: {
        '@type': 'Person',
        name: selectedPost.author || '인디 메이커',
      },
    });
  } else {
    if (currentTab === 'about') {
      structuredDataGraph.push({
        '@type': 'FAQPage',
        '@id': 'https://demonst.vercel.app/#faq',
        mainEntity: SEO_LONG_TAIL_FAQS.map((faq) => ({
          '@type': 'Question',
          name: faq.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.a,
          },
        })),
      });
    }
    structuredDataGraph.push(
      {
        '@type': 'ItemList',
        '@id': 'https://demonst.vercel.app/#products',
        name: 'demonst에 등록된 사이드 프로젝트 및 앱 목록',
        numberOfItems: products.length,
        itemListElement: products.slice(0, 100).map((product, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: `https://demonst.vercel.app/?product=${encodeURIComponent(product.id)}`,
          name: product.title,
        })),
      },
      {
        '@type': 'ItemList',
        '@id': 'https://demonst.vercel.app/#builders',
        name: 'demonst 인디 빌더 & 메이커 프로필',
        numberOfItems: builders.length,
        itemListElement: builders.slice(0, 100).map((builder, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'Person',
            '@id': `${getBuilderProfileUrl(builder.id)}#person`,
            name: builder.name,
            jobTitle: builder.role || '인디 메이커',
            description: builder.bio,
            image: builder.avatar || 'https://demonst.vercel.app/demon-mascot.png',
            url: getBuilderProfileUrl(builder.id),
            sameAs: getBuilderSocialLinks(builder).map((s) => s.url),
          },
        })),
      }
    );
  }

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': structuredDataGraph,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }}
    />
  );
};
