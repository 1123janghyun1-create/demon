import { Builder, BuilderProfileTab } from '../types';

export const SITE_URL = 'https://demonst.vercel.app';

export const BUILDER_PROFILE_TABS: BuilderProfileTab[] = [
  'projects',
  'collaborations',
  'liked',
  'badges',
  'community',
  'comments',
  'following',
];

export function isValidBuilderProfileTab(tab: string | null | undefined): tab is BuilderProfileTab {
  return Boolean(tab && BUILDER_PROFILE_TABS.includes(tab as BuilderProfileTab));
}

export function getBuilderProfilePath(builderId: string, tab?: BuilderProfileTab): string {
  const base = `/builders/${encodeURIComponent(builderId)}`;
  if (tab && tab !== 'projects') {
    return `${base}?tab=${encodeURIComponent(tab)}`;
  }
  return base;
}

export function getBuilderProfileUrl(builderId: string, tab?: BuilderProfileTab): string {
  return `${SITE_URL}${getBuilderProfilePath(builderId, tab)}`;
}

/**
 * Resolve a builder strictly by unique ID or verified email address.
 * NEVER resolves by display name so users sharing the same name never collide.
 */
export function resolveBuilder(
  builders: Builder[],
  ref: { id?: string | null; email?: string | null }
): Builder | null {
  const cleanId = (ref.id || '').trim();
  const cleanEmail = (ref.email || '').trim().toLowerCase();

  if (cleanId) {
    const byId = builders.find((b) => b.id === cleanId);
    if (byId) return byId;
    if (cleanId.includes('@')) {
      const byIdAsEmail = builders.find(
        (b) => b.email && b.email.trim().toLowerCase() === cleanId.toLowerCase()
      );
      if (byIdAsEmail) return byIdAsEmail;
    }
  }

  if (cleanEmail) {
    const byEmail = builders.find(
      (b) => b.email && b.email.trim().toLowerCase() === cleanEmail
    );
    if (byEmail) return byEmail;
  }

  return null;
}

/**
 * Strictly verify whether a piece of content (project, post, comment, feedback, upvote)
 * belongs to the specified builder using unique ID or email ONLY (never display name).
 */
export function matchesBuilderIdentity(
  builder: { id?: string | null; email?: string | null },
  authorId?: string | null,
  authorEmail?: string | null
): boolean {
  const bId = (builder.id || '').trim();
  const bEmail = (builder.email || '').trim().toLowerCase();
  const aId = (authorId || '').trim();
  const aEmail = (authorEmail || '').trim().toLowerCase();

  if (bId && aId && bId === aId) return true;
  if (bEmail && aEmail && bEmail === aEmail) return true;
  if (bEmail && aId && bEmail === aId.toLowerCase()) return true;
  if (bId && aEmail && bId.toLowerCase() === aEmail) return true;
  return false;
}

export function sanitizeExternalUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return null;

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export interface ExtendedSocials {
  youtube?: string;
  instagram?: string;
  threads?: string;
  linkedin?: string;
}

export function loadBuilderExtendedSocials(builderId: string): ExtendedSocials {
  if (typeof window === 'undefined' || !builderId) return {};
  try {
    const raw = window.localStorage.getItem(`demon_builder_socials_${builderId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {}
  return {};
}

export function saveBuilderExtendedSocials(builderId: string, socials: ExtendedSocials): void {
  if (typeof window === 'undefined' || !builderId) return;
  try {
    window.localStorage.setItem(`demon_builder_socials_${builderId}`, JSON.stringify(socials));
  } catch {}
}

export interface BuilderSocialLinkItem {
  key: 'youtube' | 'instagram' | 'threads' | 'twitter' | 'github' | 'linkedin' | 'website';
  label: string;
  url: string;
}

export function getBuilderSocialLinks(builder: Builder): BuilderSocialLinkItem[] {
  const candidates: Array<{ key: BuilderSocialLinkItem['key']; label: string; raw?: string | null }> = [
    { key: 'youtube', label: 'YouTube', raw: builder.youtube },
    { key: 'instagram', label: 'Instagram', raw: builder.instagram },
    { key: 'threads', label: 'Threads', raw: builder.threads },
    { key: 'twitter', label: 'X', raw: builder.twitter },
    { key: 'github', label: 'GitHub', raw: builder.github },
    { key: 'linkedin', label: 'LinkedIn', raw: builder.linkedin },
    { key: 'website', label: 'Website', raw: builder.website },
  ];

  const items: BuilderSocialLinkItem[] = [];
  for (const c of candidates) {
    const valid = sanitizeExternalUrl(c.raw);
    if (valid) {
      items.push({ key: c.key, label: c.label, url: valid });
    }
  }
  return items;
}

export interface BuilderActivityStats {
  projectsCount: number;
  likedCount: number;
  communityCount: number;
  commentsAndFeedbackCount: number;
  followersCount: number;
  totalUpvotesReceived: number;
}

export function getBuilderPrimaryBadge(stats: BuilderActivityStats): {
  label: string;
  tone: 'neutral' | 'blue' | 'emerald' | 'amber' | 'rose';
} {
  if (stats.projectsCount >= 2 && stats.totalUpvotesReceived >= 10) {
    return { label: 'Top Maker', tone: 'amber' };
  }
  if (stats.projectsCount >= 1 && stats.commentsAndFeedbackCount >= 3) {
    return { label: 'Pro Builder', tone: 'blue' };
  }
  if (stats.projectsCount >= 1) {
    return { label: 'Builder', tone: 'emerald' };
  }
  if (stats.commentsAndFeedbackCount >= 3) {
    return { label: 'Feedback Master', tone: 'rose' };
  }
  if (stats.communityCount >= 1 || stats.commentsAndFeedbackCount >= 1) {
    return { label: 'Active Member', tone: 'blue' };
  }
  return { label: 'Starting Member', tone: 'neutral' };
}

export interface BuilderBadgeItem {
  id: string;
  emoji: string;
  name: string;
  description: string;
  earned: boolean;
  progressText: string;
}

export function getBuilderBadgesList(stats: BuilderActivityStats): BuilderBadgeItem[] {
  return [
    {
      id: 'starting-member',
      emoji: '🌱',
      name: 'Starting Member',
      description: 'demonst 빌더 커뮤니티에 정식으로 합류했습니다.',
      earned: true,
      progressText: '획득 완료',
    },
    {
      id: 'first-launch',
      emoji: '🚀',
      name: 'First Launch',
      description: '첫 번째 사이드 프로젝트를 런치패드에 공개했습니다.',
      earned: stats.projectsCount >= 1,
      progressText: `${Math.min(stats.projectsCount, 1)} / 1 프로젝트`,
    },
    {
      id: 'multi-launcher',
      emoji: '🔥',
      name: 'Serial Maker',
      description: '2개 이상의 프로젝트를 직접 런칭했습니다.',
      earned: stats.projectsCount >= 2,
      progressText: `${Math.min(stats.projectsCount, 2)} / 2 프로젝트`,
    },
    {
      id: 'popular-maker',
      emoji: '🏆',
      name: 'Popular Builder',
      description: '내 프로젝트가 누적 추천 5회 이상을 받았습니다.',
      earned: stats.totalUpvotesReceived >= 5,
      progressText: `${Math.min(stats.totalUpvotesReceived, 5)} / 5 추천`,
    },
    {
      id: 'supporter',
      emoji: '❤️',
      name: 'Early Supporter',
      description: '동료 메이커의 프로젝트에 3회 이상 추천을 남겼습니다.',
      earned: stats.likedCount >= 3,
      progressText: `${Math.min(stats.likedCount, 3)} / 3 추천`,
    },
    {
      id: 'reviewer',
      emoji: '💬',
      name: 'Feedback Contributor',
      description: '피드백 또는 댓글을 1건 이상 작성했습니다.',
      earned: stats.commentsAndFeedbackCount >= 1,
      progressText: `${Math.min(stats.commentsAndFeedbackCount, 1)} / 1 작성`,
    },
    {
      id: 'community-voice',
      emoji: '📣',
      name: 'Community Voice',
      description: '커뮤니티에 첫 게시글을 작성해 인사이트를 나눴습니다.',
      earned: stats.communityCount >= 1,
      progressText: `${Math.min(stats.communityCount, 1)} / 1 게시글`,
    },
    {
      id: 'rising-builder',
      emoji: '✨',
      name: 'Followed Maker',
      description: '5명 이상의 동료 빌더에게 팔로우를 받았습니다.',
      earned: stats.followersCount >= 5,
      progressText: `${Math.min(stats.followersCount, 5)} / 5 팔로워`,
    },
  ];
}

export function getPublicBuilderFallback(builder: Partial<Builder> & { id: string; name: string }): Builder {
  return {
    id: builder.id,
    name: builder.name,
    role: builder.role || '인디 메이커',
    bio: builder.bio || 'demonst에서 새로운 서비스를 만들고 있는 빌더입니다.',
    avatar: builder.avatar || '/demon-mascot.png',
    buildingApp: builder.buildingApp || '',
    tags: Array.isArray(builder.tags) ? builder.tags : [],
    followersCount: builder.followersCount || 0,
    followingCount: builder.followingCount || 0,
    isFollowing: builder.isFollowing,
    online: builder.online,
    website: builder.website,
    github: builder.github,
    twitter: builder.twitter,
    youtube: builder.youtube,
    instagram: builder.instagram,
    threads: builder.threads,
    linkedin: builder.linkedin,
  };
}
