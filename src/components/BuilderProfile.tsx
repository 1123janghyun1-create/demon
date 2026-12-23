import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Coffee,
  Edit3,
  ExternalLink,
  Eye,
  Heart,
  Link2,
  MessageSquare,
  Rocket,
  Share2,
  Star,
  UserCheck,
  UserPlus,
  Users,
  ChevronUp,
  Globe,
  AtSign,
  Hammer,
  Check,
  SearchX,
  Code2,
  PlayCircle,
  Camera,
  Briefcase,
} from 'lucide-react';
import { useApp } from '../AppContext';
import { Builder, BuilderProfileTab, Product } from '../types';
import {
  fetchBuilderByIdFromDB,
  fetchBuilderFollowersCountFromDB,
  fetchBuilderFollowsFromDB,
  fetchBuilderLikedProductIdsFromDB,
} from '../lib/database';
import {
  getBuilderBadgesList,
  getBuilderPrimaryBadge,
  getBuilderProfileUrl,
  getBuilderSocialLinks,
  matchesBuilderIdentity,
  BuilderSocialLinkItem,
} from '../lib/builderUtils';
import { ProductLogo } from './ProductLogo';

interface BuilderProfileProps {
  builderId: string;
}

const SOCIAL_ICON_MAP: Record<BuilderSocialLinkItem['key'], React.ReactNode> = {
  youtube: <PlayCircle className="w-3.5 h-3.5 text-rose-500" />,
  instagram: <Camera className="w-3.5 h-3.5 text-pink-500" />,
  threads: <AtSign className="w-3.5 h-3.5 text-fg" />,
  twitter: <Link2 className="w-3.5 h-3.5 text-sky-500" />,
  github: <Code2 className="w-3.5 h-3.5 text-fg" />,
  linkedin: <Briefcase className="w-3.5 h-3.5 text-blue-600" />,
  website: <Globe className="w-3.5 h-3.5 text-accent" />,
};

const BADGE_TONE_CLASS = {
  neutral: 'bg-surface-2 text-fg-secondary border-border',
  blue: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
};

const ProfileSkeleton: React.FC = () => (
  <div className="mx-auto w-full max-w-[920px] pb-16 animate-pulse">
    <div className="h-4 w-28 rounded bg-surface-3 mb-5" />
    <div className="rounded-card border border-border bg-surface p-6 sm:p-8 shadow-card">
      <div className="h-7 w-48 rounded bg-surface-3 mb-6" />
      <div className="flex items-center gap-4 mb-6">
        <div className="size-20 sm:size-24 rounded-full bg-surface-3 shrink-0" />
        <div className="space-y-2.5 flex-1">
          <div className="flex items-center gap-2">
            <div className="h-6 w-36 rounded bg-surface-3" />
            <div className="h-5 w-24 rounded-full bg-surface-3" />
          </div>
          <div className="h-4 w-52 rounded bg-surface-3" />
        </div>
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
        <div className="space-y-2 flex-1">
          <div className="h-4 w-3/4 rounded bg-surface-3" />
          <div className="h-4 w-1/2 rounded bg-surface-3" />
        </div>
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-24 rounded-pill bg-surface-3" />
          <div className="h-9 w-28 rounded-pill bg-surface-3" />
          <div className="size-9 rounded-full bg-surface-3" />
        </div>
      </div>
      <div className="flex items-center gap-2 pt-4">
        <div className="h-7 w-20 rounded-pill bg-surface-3" />
        <div className="h-7 w-24 rounded-pill bg-surface-3" />
      </div>
    </div>
    <div className="mt-6 border-b border-border flex items-center gap-6 pb-3">
      {[1, 2, 3, 4, 5].map((n) => (
        <div key={n} className="h-5 w-20 rounded bg-surface-3" />
      ))}
    </div>
    <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="h-36 rounded-card bg-surface-2 border border-border" />
      <div className="h-36 rounded-card bg-surface-2 border border-border" />
    </div>
  </div>
);

export const BuilderProfile: React.FC<BuilderProfileProps> = ({ builderId }) => {
  const {
    builders,
    products,
    feedbacks,
    feedbackReplies,
    communityPosts,
    communityComments,
    user,
    setCurrentTab,
    setSelectedProduct,
    incrementProductViews,
    toggleFollowBuilder,
    followingBuilderIds,
    openDmWithBuilder,
    setIsProfileEditOpen,
    showToast,
    activeBuilderTab,
    setBuilderProfileTab,
    navigateToBuilder,
    navigateToCommunityPost,
  } = useApp();

  const cachedBuilder = useMemo(
    () => builders.find((b) => b.id === builderId) || null,
    [builders, builderId]
  );

  const [fetchedBuilder, setFetchedBuilder] = useState<Builder | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState<boolean>(!cachedBuilder);
  const [notFound, setNotFound] = useState<boolean>(false);

  const [likedProductIds, setLikedProductIds] = useState<string[]>([]);
  const [isLoadingLikes, setIsLoadingLikes] = useState<boolean>(true);
  const [remoteFollowingIds, setRemoteFollowingIds] = useState<string[] | null>(null);
  const [remoteFollowersCount, setRemoteFollowersCount] = useState<number | null>(null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Fetch authoritative builder row from Supabase on mount / builderId change
  useEffect(() => {
    let cancelled = false;
    setNotFound(false);
    setFetchedBuilder(null);
    setLikedProductIds([]);
    setIsLoadingLikes(true);
    setRemoteFollowingIds(null);
    setRemoteFollowersCount(null);

    if (!cachedBuilder) {
      setIsLoadingProfile(true);
    }

    fetchBuilderByIdFromDB(builderId)
      .then((remote) => {
        if (cancelled) return;
        if (remote) {
          setFetchedBuilder(remote);
          setNotFound(false);
        } else if (!cachedBuilder) {
          setNotFound(true);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingProfile(false);
      });

    return () => {
      cancelled = true;
    };
  }, [builderId]);

  // Effective builder object (merge live cached follow toggle state with fetched DB profile)
  const builder = useMemo<Builder | null>(() => {
    const base = cachedBuilder || fetchedBuilder;
    if (!base) return null;
    if (fetchedBuilder && cachedBuilder) {
      return {
        ...fetchedBuilder,
        ...cachedBuilder,
        followersCount: cachedBuilder.followersCount,
        followingCount: cachedBuilder.followingCount,
        isFollowing: cachedBuilder.isFollowing,
      };
    }
    return base;
  }, [cachedBuilder, fetchedBuilder]);

  const isMe = Boolean(
    user.isLoggedIn &&
      builder &&
      ((user.id && builder.id === user.id) ||
        (user.email && builder.email && user.email.toLowerCase() === builder.email.toLowerCase()))
  );

  // Fetch real DB liked products & follow graph for this builder
  useEffect(() => {
    if (!builder?.id) return;
    let cancelled = false;
    setIsLoadingLikes(true);

    Promise.all([
      fetchBuilderLikedProductIdsFromDB({ id: builder.id, email: builder.email }),
      fetchBuilderFollowsFromDB(builder.id),
      fetchBuilderFollowersCountFromDB(builder.id),
    ]).then(([likedIds, follows, followersCnt]) => {
      if (cancelled) return;
      setLikedProductIds(likedIds || []);
      setRemoteFollowingIds(follows);
      if (typeof followersCnt === 'number') {
        setRemoteFollowersCount(followersCnt);
      }
      setIsLoadingLikes(false);
    });

    return () => {
      cancelled = true;
    };
  }, [builder?.id, builder?.email]);

  // Strict ID/email matched builder activity (NEVER match by duplicate display name!)
  const myProjects = useMemo(() => {
    if (!builder) return [];
    return products.filter((p) => matchesBuilderIdentity(builder, p.authorId, p.authorEmail));
  }, [builder, products]);

  // Collaborations: no dedicated DB table yet -> clean empty state
  const collaborations: Product[] = [];

  const likedProjects = useMemo(() => {
    if (likedProductIds.length === 0) return [];
    const likedSet = new Set(likedProductIds);
    return products.filter((p) => likedSet.has(p.id) || (p.slug && likedSet.has(p.slug)));
  }, [likedProductIds, products]);

  const myCommunityPosts = useMemo(() => {
    if (!builder) return [];
    return communityPosts.filter((post) =>
      matchesBuilderIdentity(builder, post.authorId, post.authorEmail)
    );
  }, [builder, communityPosts]);

  type ActivityItem = {
    id: string;
    kind: 'feedback' | 'feedback_reply' | 'community_comment';
    content: string;
    createdAt: string;
    rating?: number;
    targetTitle: string;
    product?: Product;
    postId?: string;
  };

  const myCommentsAndFeedback = useMemo<ActivityItem[]>(() => {
    if (!builder) return [];
    const items: ActivityItem[] = [];

    Object.entries(feedbacks || {}).forEach(([productId, list]) => {
      const prod = products.find((p) => p.id === productId || p.slug === productId);
      (list || []).forEach((fb) => {
        if (matchesBuilderIdentity(builder, fb.authorId, fb.authorEmail)) {
          items.push({
            id: `fb-${fb.id}`,
            kind: 'feedback',
            content: fb.content,
            createdAt: fb.createdAt,
            rating: fb.rating,
            targetTitle: prod?.title || '프로젝트',
            product: prod,
          });
        }
      });
    });

    Object.values(feedbackReplies || {}).forEach((list) => {
      (list || []).forEach((r) => {
        if (matchesBuilderIdentity(builder, r.authorId, r.authorEmail)) {
          const prod = products.find((p) => p.id === r.productId || p.slug === r.productId);
          items.push({
            id: `fr-${r.id}`,
            kind: 'feedback_reply',
            content: r.content,
            createdAt: r.createdAt,
            targetTitle: prod?.title || '프로젝트 피드백 답글',
            product: prod,
          });
        }
      });
    });

    Object.entries(communityComments || {}).forEach(([postId, list]) => {
      const post = communityPosts.find((c) => c.id === postId);
      (list || []).forEach((c) => {
        if (matchesBuilderIdentity(builder, c.authorId, c.authorEmail)) {
          items.push({
            id: `cc-${c.id}`,
            kind: 'community_comment',
            content: c.content,
            createdAt: c.createdAt,
            targetTitle: post?.title || '커뮤니티 게시글',
            postId,
          });
        }
      });
    });

    return items;
  }, [builder, feedbacks, feedbackReplies, communityComments, communityPosts, products]);

  const followingBuilders = useMemo(() => {
    if (!builder) return [];
    const ids = remoteFollowingIds !== null
      ? remoteFollowingIds
      : isMe
        ? followingBuilderIds
        : [];
    const idSet = new Set(ids);
    return builders.filter((b) => idSet.has(b.id) && b.id !== builder.id);
  }, [builder, remoteFollowingIds, isMe, followingBuilderIds, builders]);

  const totalUpvotesReceived = useMemo(
    () => myProjects.reduce((sum, p) => sum + (p.upvotes || 0), 0),
    [myProjects]
  );

  const displayFollowersCount = useMemo(() => {
    if (!builder) return 0;
    if (remoteFollowersCount !== null) return remoteFollowersCount;
    return Math.max(0, builder.followersCount || 0);
  }, [builder, remoteFollowersCount]);

  const isFollowingNow = Boolean(
    builder && (builder.isFollowing || followingBuilderIds.includes(builder.id))
  );

  const activityStats = useMemo(
    () => ({
      projectsCount: myProjects.length,
      likedCount: likedProjects.length,
      communityCount: myCommunityPosts.length,
      commentsAndFeedbackCount: myCommentsAndFeedback.length,
      followersCount: displayFollowersCount,
      totalUpvotesReceived,
    }),
    [
      myProjects.length,
      likedProjects.length,
      myCommunityPosts.length,
      myCommentsAndFeedback.length,
      displayFollowersCount,
      totalUpvotesReceived,
    ]
  );

  const primaryBadge = useMemo(() => getBuilderPrimaryBadge(activityStats), [activityStats]);
  const badgesList = useMemo(() => getBuilderBadgesList(activityStats), [activityStats]);
  const earnedBadgesCount = useMemo(() => badgesList.filter((b) => b.earned).length, [badgesList]);
  const socialLinks = useMemo(() => (builder ? getBuilderSocialLinks(builder) : []), [builder]);

  const handleShareProfile = async () => {
    if (!builder) return;
    const shareUrl =
      typeof window !== 'undefined' && window.location.origin
        ? `${window.location.origin}/builders/${encodeURIComponent(builder.id)}${activeBuilderTab !== 'projects' ? `?tab=${encodeURIComponent(activeBuilderTab)}` : ''}`
        : getBuilderProfileUrl(builder.id, activeBuilderTab);

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedLink(true);
      showToast('🔗 프로필 링크가 클립보드에 복사되었습니다!');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      showToast('링크 복사에 실패했습니다. 주소창에서 직접 복사해주세요.');
    }
  };

  const handleFollowClick = () => {
    if (!builder) return;
    toggleFollowBuilder(builder.id);
    if (user.isLoggedIn && remoteFollowersCount !== null) {
      setRemoteFollowersCount((prev) =>
        prev === null ? null : isFollowingNow ? Math.max(0, prev - 1) : prev + 1
      );
    }
  };

  const handleOpenProduct = (product: Product) => {
    setSelectedProduct(product);
    incrementProductViews(product.id);
  };

  if (isLoadingProfile) {
    return <ProfileSkeleton />;
  }

  if (notFound || !builder) {
    return (
      <div className="mx-auto w-full max-w-[720px] py-16">
        <div className="rounded-card border border-dashed border-border bg-surface p-12 text-center shadow-card">
          <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-surface-2 border border-border">
            <SearchX className="w-8 h-8 text-fg-muted" />
          </div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-accent">404 Not Found</p>
          <h1 className="mt-2 text-2xl font-extrabold text-fg tracking-tight">
            빌더를 찾을 수 없습니다
          </h1>
          <p className="mt-2 text-sm text-fg-muted max-w-md mx-auto leading-relaxed">
            요청하신 빌더 프로필 주소가 존재하지 않거나 변경되었습니다. 다른 인디 메이커들을 둘러보세요.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => setCurrentTab('builders')}
              className="inline-flex items-center gap-1.5 rounded-pill bg-accent px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-accent-hover transition-colors cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>빌더 목록으로 이동</span>
            </button>
            <button
              type="button"
              onClick={() => setCurrentTab('test')}
              className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface-2 px-5 py-2.5 text-xs font-bold text-fg hover:bg-surface-3 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>홈으로 돌아가기</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: BuilderProfileTab; label: string; count?: number }> = [
    { id: 'projects', label: 'My Projects', count: myProjects.length },
    { id: 'collaborations', label: 'Collaborations', count: collaborations.length },
    { id: 'liked', label: 'Liked', count: isLoadingLikes ? undefined : likedProjects.length },
    { id: 'badges', label: 'Badges', count: earnedBadgesCount },
    { id: 'community', label: 'Community', count: myCommunityPosts.length },
    { id: 'comments', label: 'Comments & Feedback', count: myCommentsAndFeedback.length },
    { id: 'following', label: 'Following', count: followingBuilders.length },
  ];

  const renderProjectCard = (product: Product) => (
    <a
      key={product.id}
      href={`/?product=${encodeURIComponent(product.id)}`}
      onClick={(e) => {
        e.preventDefault();
        handleOpenProduct(product);
      }}
      className="group rounded-card border border-border bg-surface p-4 shadow-card hover:border-border-strong hover:shadow-card-hover transition-all flex flex-col gap-3"
    >
      <div className="flex items-start gap-3">
        <ProductLogo
          src={product.icon}
          title={product.title}
          url={product.url}
          sizeClass="size-12"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-fg group-hover:text-accent transition-colors truncate">
              {product.title}
            </h3>
            <span className="text-[10px] px-2 py-0.5 rounded-pill bg-surface-2 border border-border text-fg-muted shrink-0">
              {product.category}
            </span>
          </div>
          <p className="mt-1 text-xs text-fg-muted line-clamp-2 leading-relaxed">
            {product.tagline}
          </p>
        </div>
      </div>

      {product.screenshot && (
        <div className="overflow-hidden rounded-lg border border-border bg-surface-2 aspect-[16/9]">
          <img
            src={product.screenshot}
            alt={`${product.title} 미리보기`}
            loading="lazy"
            className="w-full h-full object-cover object-top group-hover:scale-[1.02] transition-transform duration-300"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
        </div>
      )}

      <div className="mt-auto pt-2.5 border-t border-border/60 flex items-center justify-between text-[11px] text-fg-muted">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" />
            {product.views || 0}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-rose-500">
            <ChevronUp className="w-3.5 h-3.5" />
            {product.upvotes || 0}
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="w-3.5 h-3.5 text-accent" />
            {product.feedbackCount || 0}
          </span>
        </div>
        <span className="text-[11px] font-semibold text-accent group-hover:underline">
          상세 보기 →
        </span>
      </div>
    </a>
  );

  return (
    <div className="mx-auto w-full max-w-[920px] pb-16">
      {/* Back breadcrumb */}
      <div className="mb-4 flex items-center justify-between">
        <a
          href="/?tab=builders"
          onClick={(e) => {
            e.preventDefault();
            setCurrentTab('builders');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-fg-muted hover:text-fg transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>빌더 디렉토리로 돌아가기</span>
        </a>
      </div>

      {/* Top Profile Header Card */}
      <section className="rounded-card border border-border bg-surface p-6 sm:p-8 shadow-card">
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-fg mb-6">
          {builder.name}&apos;s profile
        </h1>

        {/* Avatar + Name + Badge + Role */}
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="relative shrink-0">
            <img
              src={builder.avatar || '/demon-mascot.png'}
              alt={`${builder.name} 프로필 이미지`}
              className="size-20 sm:size-24 rounded-full object-cover border border-border ring-2 ring-surface-2 shadow-sm bg-surface-2"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/demon-mascot.png';
              }}
            />
            {builder.online && (
              <span
                className="absolute bottom-1 right-1 size-3.5 rounded-full bg-emerald-500 ring-2 ring-surface"
                title="활동 중"
              />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-extrabold text-fg tracking-tight break-words">
                {builder.name}
              </h2>
              <span
                className={`inline-flex items-center rounded-pill border px-2.5 py-0.5 text-[11px] font-bold ${BADGE_TONE_CLASS[primaryBadge.tone]}`}
              >
                {primaryBadge.label}
              </span>
              {isMe && (
                <span className="inline-flex items-center rounded-pill bg-accent px-2 py-0.5 text-[10px] font-bold text-white">
                  나
                </span>
              )}
            </div>
            <p className="mt-1 text-sm font-medium text-fg-secondary">
              {builder.role || '인디 메이커'}
            </p>
            {builder.buildingApp && (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-fg-secondary">
                <Hammer className="w-3 h-3 text-accent shrink-0" />
                <span className="text-fg-muted">현재 빌딩 중:</span>
                <span className="font-bold text-fg">{builder.buildingApp}</span>
              </div>
            )}
          </div>
        </div>

        {/* Bio & Action Bar */}
        <div className="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-border">
          <div className="flex-1 min-w-0">
            <p className="text-sm text-fg-secondary leading-relaxed whitespace-pre-line">
              {builder.bio || 'demonst에서 새로운 사이드 프로젝트를 만들고 있는 인디 메이커입니다.'}
            </p>
            {Array.isArray(builder.tags) && builder.tags.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {builder.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-pill bg-surface-2 border border-border px-2.5 py-0.5 text-[11px] font-medium text-fg-muted"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <span className="text-sm font-semibold text-fg-secondary mr-1">
              <strong className="font-extrabold text-fg">{displayFollowersCount}</strong> followers
            </span>

            {isMe ? (
              <button
                type="button"
                onClick={() => setIsProfileEditOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-pill bg-accent px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-accent-hover transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>프로필 수정</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleFollowClick}
                  className={`inline-flex items-center gap-1.5 rounded-pill px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                    isFollowingNow
                      ? 'border border-border bg-surface-2 text-fg hover:border-rose-500 hover:text-rose-500'
                      : 'bg-blue-600 text-white shadow-sm hover:bg-blue-500'
                  }`}
                >
                  {isFollowingNow ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Following</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Follow</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => openDmWithBuilder(builder)}
                  className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface-2 px-4 py-2 text-xs font-bold text-fg hover:bg-surface-3 hover:border-border-strong transition-colors cursor-pointer"
                >
                  <Coffee className="w-3.5 h-3.5 text-amber-500" />
                  <span>Coffee chat</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleShareProfile}
              aria-label="프로필 링크 복사"
              title="프로필 링크 복사"
              className="size-9 rounded-full border border-border bg-surface-2 text-fg-secondary hover:text-fg hover:border-border-strong flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Social Link Pill Chips Row */}
        {socialLinks.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {socialLinks.map((item) => (
              <a
                key={item.key}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface-2 px-3 py-1.5 text-xs font-semibold text-fg-secondary hover:text-fg hover:border-accent/50 hover:bg-surface-3 transition-all"
              >
                {SOCIAL_ICON_MAP[item.key]}
                <span>{item.label}</span>
                <ExternalLink className="w-3 h-3 text-fg-muted" />
              </a>
            ))}
          </div>
        )}
      </section>

      {/* Bottom Tabs Navigation (Horizontal scroll on mobile) */}
      <nav
        aria-label="빌더 프로필 탭"
        className="mt-6 flex items-center gap-5 sm:gap-7 border-b border-border overflow-x-auto no-scrollbar px-1"
      >
        {tabs.map((tab) => {
          const isActive = activeBuilderTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setBuilderProfileTab(tab.id)}
              className={`relative py-3 text-xs sm:text-sm whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                isActive
                  ? 'text-fg font-extrabold'
                  : 'text-fg-muted font-medium hover:text-fg-secondary'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`text-xs ${
                    isActive ? 'text-accent font-bold' : 'text-fg-muted font-normal'
                  }`}
                >
                  {tab.count}
                </span>
              )}
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-fg" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Tab Content */}
      <section className="mt-6">
        {/* TAB 1: My Projects */}
        {activeBuilderTab === 'projects' && (
          myProjects.length === 0 ? (
            <div className="rounded-card border border-dashed border-border bg-surface p-12 text-center">
              <Rocket className="w-8 h-8 mx-auto text-fg-muted/50 mb-3" />
              <h3 className="text-sm font-bold text-fg">아직 등록한 프로젝트가 없습니다</h3>
              <p className="mt-1 text-xs text-fg-muted">
                {isMe
                  ? '첫 번째 사이드 프로젝트를 10초 만에 런칭하고 테스터 피드백을 받아보세요!'
                  : `${builder.name}님이 새 프로젝트를 런칭하면 여기에 표시됩니다.`}
              </p>
              {isMe && (
                <button
                  type="button"
                  onClick={() => setCurrentTab('submit')}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-pill bg-accent px-4 py-2 text-xs font-bold text-white hover:bg-accent-hover transition-colors cursor-pointer"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  <span>내 앱 등록하기</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myProjects.map(renderProjectCard)}
            </div>
          )
        )}

        {/* TAB 2: Collaborations */}
        {activeBuilderTab === 'collaborations' && (
          <div className="rounded-card border border-dashed border-border bg-surface p-12 text-center">
            <Users className="w-8 h-8 mx-auto text-fg-muted/50 mb-3" />
            <h3 className="text-sm font-bold text-fg">아직 참여한 협업 프로젝트가 없습니다</h3>
            <p className="mt-1 text-xs text-fg-muted">
              공동 제작자/팀원으로 참여한 프로젝트가 등록되면 이 탭에 표시됩니다.
            </p>
          </div>
        )}

        {/* TAB 3: Liked */}
        {activeBuilderTab === 'liked' && (
          isLoadingLikes ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
              <div className="h-36 rounded-card bg-surface-2 border border-border" />
              <div className="h-36 rounded-card bg-surface-2 border border-border" />
            </div>
          ) : likedProjects.length === 0 ? (
            <div className="rounded-card border border-dashed border-border bg-surface p-12 text-center">
              <Heart className="w-8 h-8 mx-auto text-fg-muted/50 mb-3" />
              <h3 className="text-sm font-bold text-fg">아직 좋아요한 프로젝트가 없습니다</h3>
              <p className="mt-1 text-xs text-fg-muted">
                마음에 드는 인디 메이커의 프로젝트를 추천하면 이곳에 모아집니다.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {likedProjects.map(renderProjectCard)}
            </div>
          )
        )}

        {/* TAB 4: Badges */}
        {activeBuilderTab === 'badges' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {badgesList.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-card border p-4 flex items-start gap-3.5 transition-all ${
                  badge.earned
                    ? 'border-accent/30 bg-surface shadow-card'
                    : 'border-dashed border-border bg-surface-2/60 opacity-65'
                }`}
              >
                <div
                  className={`size-11 rounded-2xl flex items-center justify-center text-xl shrink-0 border ${
                    badge.earned
                      ? 'bg-accent/10 border-accent/25'
                      : 'bg-surface-3 border-border grayscale'
                  }`}
                >
                  {badge.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-fg truncate">{badge.name}</h3>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-pill shrink-0 ${
                        badge.earned
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'bg-surface-3 text-fg-muted'
                      }`}
                    >
                      {badge.earned ? '획득' : badge.progressText}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-fg-muted leading-relaxed">
                    {badge.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 5: Community */}
        {activeBuilderTab === 'community' && (
          myCommunityPosts.length === 0 ? (
            <div className="rounded-card border border-dashed border-border bg-surface p-12 text-center">
              <MessageSquare className="w-8 h-8 mx-auto text-fg-muted/50 mb-3" />
              <h3 className="text-sm font-bold text-fg">작성한 커뮤니티 게시글이 없습니다</h3>
              <p className="mt-1 text-xs text-fg-muted">
                런칭 회고나 팁, 질문을 커뮤니티에 공유해보세요.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {myCommunityPosts.map((post) => (
                <a
                  key={post.id}
                  href={`/?post=${encodeURIComponent(post.id)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToCommunityPost(post.id);
                  }}
                  className="block rounded-card border border-border bg-surface p-4 shadow-card hover:border-border-strong transition-all"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="rounded-pill bg-brand-subtle px-2 py-0.5 text-[10px] font-bold text-accent">
                      #{post.tag}
                    </span>
                    <span className="text-[11px] text-fg-muted">{post.timeAgo}</span>
                  </div>
                  <h3 className="text-sm font-bold text-fg">{post.title}</h3>
                  <p className="mt-1 text-xs text-fg-secondary line-clamp-2 leading-relaxed">
                    {post.content}
                  </p>
                  <div className="mt-2.5 flex items-center gap-3 text-[11px] text-fg-muted">
                    <span>추천 {post.likes || 0}</span>
                    <span>·</span>
                    <span>댓글 {post.comments || 0}</span>
                  </div>
                </a>
              ))}
            </div>
          )
        )}

        {/* TAB 6: Comments & Feedback */}
        {activeBuilderTab === 'comments' && (
          myCommentsAndFeedback.length === 0 ? (
            <div className="rounded-card border border-dashed border-border bg-surface p-12 text-center">
              <Award className="w-8 h-8 mx-auto text-fg-muted/50 mb-3" />
              <h3 className="text-sm font-bold text-fg">작성한 댓글 및 피드백이 없습니다</h3>
              <p className="mt-1 text-xs text-fg-muted">
                다른 메이커의 프로젝트에 피드백이나 커뮤니티 댓글을 남기면 이곳에 기록됩니다.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {myCommentsAndFeedback.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.product) {
                      handleOpenProduct(item.product);
                    } else if (item.postId) {
                      navigateToCommunityPost(item.postId);
                    }
                  }}
                  className="w-full text-left rounded-card border border-border bg-surface p-4 shadow-card hover:border-border-strong transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="rounded-pill bg-surface-2 border border-border px-2 py-0.5 text-[10px] font-bold text-accent shrink-0">
                        {item.kind === 'feedback'
                          ? '피드백'
                          : item.kind === 'feedback_reply'
                            ? '피드백 답글'
                            : '커뮤니티 댓글'}
                      </span>
                      <span className="text-xs font-bold text-fg truncate">
                        {item.targetTitle}
                      </span>
                    </div>
                    <span className="text-[11px] text-fg-muted shrink-0">{item.createdAt}</span>
                  </div>
                  {item.rating && (
                    <div className="flex items-center gap-0.5 mb-1.5">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3 h-3 ${
                            i < item.rating! ? 'fill-amber-400 text-amber-400' : 'text-fg-muted/30'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-fg-secondary leading-relaxed break-words">
                    {item.content}
                  </p>
                </button>
              ))}
            </div>
          )
        )}

        {/* TAB 7: Following */}
        {activeBuilderTab === 'following' && (
          followingBuilders.length === 0 ? (
            <div className="rounded-card border border-dashed border-border bg-surface p-12 text-center">
              <Users className="w-8 h-8 mx-auto text-fg-muted/50 mb-3" />
              <h3 className="text-sm font-bold text-fg">아직 팔로우 중인 빌더가 없습니다</h3>
              <p className="mt-1 text-xs text-fg-muted">
                관심 있는 인디 메이커를 팔로우하면 이 목록에서 바로 확인할 수 있습니다.
              </p>
              <button
                type="button"
                onClick={() => setCurrentTab('builders')}
                className="mt-4 inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface-2 px-4 py-2 text-xs font-bold text-fg hover:bg-surface-3 transition-colors cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-accent" />
                <span>빌더 둘러보기</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {followingBuilders.map((fb) => {
                const isFbMe = Boolean(
                  user.isLoggedIn &&
                    ((user.id && fb.id === user.id) ||
                      (user.email && fb.email && user.email.toLowerCase() === fb.email.toLowerCase()))
                );
                const isFbFollowing = Boolean(
                  fb.isFollowing || followingBuilderIds.includes(fb.id)
                );
                return (
                  <div
                    key={fb.id}
                    className="rounded-card border border-border bg-surface p-4 shadow-card hover:border-border-strong transition-all flex items-center justify-between gap-3"
                  >
                    <a
                      href={`/builders/${encodeURIComponent(fb.id)}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigateToBuilder(fb.id);
                      }}
                      className="flex items-center gap-3 min-w-0 flex-1 group"
                    >
                      <img
                        src={fb.avatar || '/demon-mascot.png'}
                        alt={fb.name}
                        className="size-11 rounded-full object-cover border border-border shrink-0"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/demon-mascot.png';
                        }}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-fg group-hover:text-accent transition-colors truncate">
                          {fb.name}
                        </div>
                        <div className="text-xs text-fg-muted truncate">
                          {fb.role || '인디 메이커'}
                        </div>
                      </div>
                    </a>

                    {!isFbMe && (
                      <button
                        type="button"
                        onClick={() => toggleFollowBuilder(fb.id)}
                        className={`inline-flex items-center gap-1 rounded-pill px-3 py-1.5 text-[11px] font-bold transition-all shrink-0 cursor-pointer ${
                          isFbFollowing
                            ? 'border border-border bg-surface-2 text-fg-secondary hover:border-rose-500 hover:text-rose-500'
                            : 'bg-blue-600 text-white hover:bg-blue-500'
                        }`}
                      >
                        {isFbFollowing ? 'Following' : 'Follow'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )
        )}
      </section>
    </div>
  );
};
