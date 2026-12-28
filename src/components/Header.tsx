import React, { useEffect, useRef, useState } from 'react';
import { Menu, Search, Quote as QuoteIcon, LogIn, MessageSquare, Bell, Eye } from 'lucide-react';
import { useApp } from '../AppContext';
import { GoogleTranslate } from './GoogleTranslate';
import { NotificationDropdown } from './NotificationDropdown';
import { recordAndFetchSiteVisits, SiteVisitStats } from '../lib/database';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileMenu }) => {
  const {
    searchQuery,
    setSearchQuery,
    currentQuote,
    nextQuote,
    user,
    setIsLoginModalOpen,
    setIsProfileEditOpen,
    navigateToBuilder,
    requireAuth,
    setIsDmInboxOpen,
    unreadDmCount,
    isNotificationOpen,
    setIsNotificationOpen,
    unreadNotificationCount,
  } = useApp();

  const [visitorStats, setVisitorStats] = useState<SiteVisitStats | null>(null);
  const hasRecordedVisitRef = useRef(false);

  useEffect(() => {
    if (hasRecordedVisitRef.current) return;
    hasRecordedVisitRef.current = true;

    let cancelled = false;
    recordAndFetchSiteVisits()
      .then((stats) => {
        if (!cancelled && stats) {
          setVisitorStats(stats);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-14 sm:h-16 shrink-0 items-center justify-between gap-2 sm:gap-3 border-b border-border bg-surface/85 px-3 sm:px-6 backdrop-blur-md">
      {/* Left: mobile hamburger button & search */}
      <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
        <button
          type="button"
          aria-label="메뉴 열기"
          onClick={onOpenMobileMenu}
          className="-ml-1 rounded-btn p-1.5 sm:p-2 text-fg-secondary hover:bg-surface-2 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden shrink-0"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Search Input */}
        <div className="flex-1 min-w-0 max-w-[260px] sm:max-w-[340px]">
          <div className="relative flex items-center text-xs sm:text-sm rounded-pill border border-border bg-surface-2 px-2.5 sm:px-3 py-1.5 focus-within:border-accent transition-colors">
            <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-fg-muted mr-1.5 sm:mr-2" />
            <input
              type="search"
              placeholder="제품, 태그 검색"
              aria-label="제품 검색"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="min-w-0 flex-1 bg-transparent text-xs sm:text-sm text-fg placeholder:text-fg-muted focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-xs text-fg-muted hover:text-fg px-1"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Right: Visitor Counter, Daily Quote Widget & User Login */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* Visitor Counter Badge (Today / Total, increments on every visit & refresh) */}
        <div
          title={
            visitorStats
              ? `오늘 방문자 ${visitorStats.today.toLocaleString()}명 · 누적 방문자 ${visitorStats.total.toLocaleString()}명 (새로고침 포함)`
              : '방문자 집계 중...'
          }
          className="flex items-center gap-1 sm:gap-1.5 rounded-pill border border-border bg-surface-2 px-2 sm:px-2.5 py-1 text-[10px] sm:text-xs text-fg-secondary shrink-0 tabular-nums"
        >
          <Eye className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-accent shrink-0" />
          <span className="whitespace-nowrap">
            오늘{' '}
            <strong className="font-semibold text-fg">
              {visitorStats ? visitorStats.today.toLocaleString() : '-'}
            </strong>
          </span>
          <span className="text-border-strong">·</span>
          <span className="whitespace-nowrap">
            누적{' '}
            <strong className="font-semibold text-fg">
              {visitorStats ? visitorStats.total.toLocaleString() : '-'}
            </strong>
          </span>
        </div>

        {/* Quote box (Desktop only) */}
        <div
          onClick={nextQuote}
          title="클릭하여 다른 명언 보기"
          className="hidden xl:flex items-center gap-2 max-w-[260px] cursor-pointer rounded-pill border border-border bg-surface-2 px-3 py-1 text-xs text-fg-secondary hover:bg-surface-3 transition-colors"
        >
          <QuoteIcon className="h-3.5 w-3.5 text-accent shrink-0 rotate-180" />
          <p className="truncate text-xs">
            <span className="font-semibold text-fg">“{currentQuote.text}”</span>
            <span className="text-fg-muted ml-1.5">— {currentQuote.author}</span>
          </p>
        </div>

        {/* Notification Bell Button (Platform Activities & Targeted Alerts) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsNotificationOpen(!isNotificationOpen)}
            className="relative rounded-full p-2 text-fg-secondary hover:bg-surface-2 hover:text-fg transition-colors cursor-pointer shrink-0"
            title="알림 및 최근 활동"
            aria-label="알림 열기"
          >
            <Bell className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-surface animate-pulse">
                {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
              </span>
            )}
          </button>
          <NotificationDropdown
            isOpen={isNotificationOpen}
            onClose={() => setIsNotificationOpen(false)}
          />
        </div>

        {/* 1:1 Direct Message (DM) Inbox Button (Exclusive DM Notification Hub) */}
        <button
          type="button"
          onClick={() => {
            requireAuth(() => {
              setIsDmInboxOpen(true);
            }, '1:1 DM을 이용하려면 먼저 Google 로그인이 필요합니다.');
          }}
          className="relative rounded-full p-2 text-fg-secondary hover:bg-surface-2 hover:text-fg transition-colors cursor-pointer shrink-0"
          title="1:1 다이렉트 메시지 (DM)"
          aria-label="DM 메시지함 열기"
        >
          <MessageSquare className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
          {unreadDmCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-surface animate-pulse">
              {unreadDmCount > 9 ? '9+' : unreadDmCount}
            </span>
          )}
        </button>

        {/* User Auth Button */}
        {user.isLoggedIn ? (
          <a
            href={user.id ? `/builders/${encodeURIComponent(user.id)}` : '/?tab=builders'}
            onClick={(e) => {
              e.preventDefault();
              if (user.id) {
                navigateToBuilder(user.id);
              } else {
                setIsProfileEditOpen(true);
              }
            }}
            className="group flex items-center gap-1.5 sm:gap-2 pl-1 rounded-full p-0.5 hover:ring-2 hover:ring-accent transition-all cursor-pointer shrink-0"
            title={`${user.name} (내 빌더 프로필 보기)`}
          >
            <div className="relative size-7 sm:size-8">
              <img
                src={user.avatar}
                alt={user.name}
                className="w-full h-full rounded-full object-cover ring-1 ring-border group-hover:opacity-90 transition-opacity"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/demon-mascot.png';
                }}
              />
            </div>
            <span className="hidden sm:inline text-xs font-bold text-fg max-w-[90px] truncate group-hover:text-accent transition-colors">
              {user.name}
            </span>
          </a>
        ) : (
          <button
            onClick={() => setIsLoginModalOpen(true)}
            className="flex items-center gap-1 rounded-btn bg-accent px-2.5 sm:px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-accent-hover transition-colors shrink-0"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Google 로그인</span>
            <span className="sm:hidden text-[11px]">로그인</span>
          </button>
        )}

        {/* Google Translate Language Selector (Direct Search Multilingual Modal) */}
        <div className="flex items-center">
          <GoogleTranslate />
        </div>
      </div>
    </header>
  );
};
