import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from './AppContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { AppList } from './components/AppList';
import { Builders } from './components/Builders';
import { Leaderboard } from './components/Leaderboard';
import { SubmitApp } from './components/SubmitApp';
import { Community } from './components/Community';
import { About } from './components/About';
import { BuilderProfile } from './components/BuilderProfile';
import { ProductDetailModal } from './components/ProductDetailModal';
import { DirectMessageModal } from './components/DirectMessageModal';
import { DmInboxModal } from './components/DmInboxModal';
import { ProfileEditModal } from './components/ProfileEditModal';
import { LoginModal } from './components/LoginModal';
import { LegalModals, LegalModalType } from './components/LegalModals';
import { Toast } from './components/Toast';
import { SeoStructuredData } from './components/SeoStructuredData';
import { DemonstSky } from './components/sky/DemonstSky';
import { SkyGatewayModal } from './components/sky/SkyGatewayModal';

function isSkyPath(): boolean {
  if (typeof window === 'undefined') return false;
  return /^\/sky\/?$/i.test(window.location.pathname || '');
}

function shouldShowInitialSkyGateway(): boolean {
  if (typeof window === 'undefined') return false;
  if (isSkyPath()) return false;
  const path = window.location.pathname || '/';
  const params = new URLSearchParams(window.location.search);
  // Do not interrupt deep links to specific products, builders, or community posts
  if (params.get('product') || params.get('post') || params.get('builder') || /^\/(?:builders|profile)\//i.test(path)) {
    return false;
  }
  try {
    if (sessionStorage.getItem('demonst_sky_gateway_seen') === '1') {
      return false;
    }
  } catch {}
  return true;
}

export const AppContent: React.FC = () => {
  const {
    currentTab,
    setCurrentTab,
    selectedProduct,
    setSelectedProduct,
    selectedBuilderId,
    activeDmBuilder,
    setActiveDmBuilder,
    isDmInboxOpen,
    setIsDmInboxOpen,
    isLoginModalOpen,
    setIsLoginModalOpen,
    loginModalMessage,
    isProfileEditOpen,
    setIsProfileEditOpen,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);
  const [isSkyRoute, setIsSkyRoute] = useState<boolean>(() => isSkyPath());
  const [showSkyGateway, setShowSkyGateway] = useState<boolean>(() => shouldShowInitialSkyGateway());

  useEffect(() => {
    const onPopState = () => setIsSkyRoute(isSkyPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const dismissSkyGateway = useCallback(() => {
    setShowSkyGateway(false);
    try {
      sessionStorage.setItem('demonst_sky_gateway_seen', '1');
    } catch {}
  }, []);

  const handleGoToSky = useCallback(() => {
    dismissSkyGateway();
    window.history.pushState(null, '', '/sky');
    setIsSkyRoute(true);
  }, [dismissSkyGateway]);

  const handleBackFromSky = useCallback(() => {
    window.history.pushState(null, '', '/');
    setIsSkyRoute(false);
    setCurrentTab('test');
  }, [setCurrentTab]);

  if (isSkyRoute) {
    return (
      <>
        <DemonstSky onBackHome={handleBackFromSky} />
        <Toast />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-surface text-fg flex">
      {/* Sidebar Navigation */}
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 lg:pl-[248px] flex flex-col min-h-screen">
        {/* Top Header */}
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        {/* Dynamic Page Body */}
        <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {selectedBuilderId ? (
            <BuilderProfile builderId={selectedBuilderId} />
          ) : (
            <>
              {currentTab === 'test' && <AppList />}
              {currentTab === 'builders' && <Builders />}
              {currentTab === 'leaderboard' && <Leaderboard />}
              {currentTab === 'submit' && <SubmitApp />}
              {currentTab === 'community' && <Community />}
              {currentTab === 'about' && <About />}
            </>
          )}
        </main>

        {/* Minimal Footer */}
        <footer className="border-t border-border py-6 px-4 sm:px-6 text-center text-xs text-fg-muted flex flex-col sm:flex-row items-center justify-between gap-3 max-w-[840px] mx-auto w-full">
          <div className="flex items-center gap-2">
            <img src="/demon-mascot.png" alt="demonst" className="w-4 h-4 object-contain" />
            <button
              onClick={() => setCurrentTab('about')}
              className="font-bold text-fg hover:text-accent transition-colors cursor-pointer"
            >
              demonst
            </button>
            <span>· Made for indie makers & builders</span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <button
              onClick={() => setCurrentTab('about')}
              className="hover:text-accent transition-colors font-medium cursor-pointer"
            >
              demonst 소개
            </button>
            <button
              onClick={() => setLegalModal('terms')}
              className="hover:text-accent transition-colors font-medium cursor-pointer"
            >
              이용약관
            </button>
            <button
              onClick={() => setLegalModal('privacy')}
              className="hover:text-accent transition-colors font-medium cursor-pointer"
            >
              개인정보처리방침
            </button>
            <button
              onClick={() => setLegalModal('contact')}
              className="hover:text-accent transition-colors font-medium cursor-pointer"
            >
              문의하기
            </button>
          </div>
        </footer>
      </div>

      {/* Legal Modals (Terms / Privacy / Contact) */}
      <LegalModals
        type={legalModal}
        onClose={() => setLegalModal(null)}
      />

      {/* Product Detail Modal */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}

      {/* 1:1 Direct Message Inbox & Messenger Modal */}
      <DmInboxModal
        isOpen={isDmInboxOpen}
        onClose={() => {
          setIsDmInboxOpen(false);
          setActiveDmBuilder(null);
        }}
      />

      {/* 1:1 Direct Message Single Pop-up Modal (when inbox is not open) */}
      {activeDmBuilder && !isDmInboxOpen && (
        <DirectMessageModal
          builder={activeDmBuilder}
          onClose={() => setActiveDmBuilder(null)}
        />
      )}

      {/* Profile Edit Modal */}
      <ProfileEditModal
        isOpen={isProfileEditOpen}
        onClose={() => setIsProfileEditOpen(false)}
      />

      {/* Google Login Gate Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        message={loginModalMessage}
      />

      {/* Floating Toast Notification */}
      <Toast />

      {/* Googlebot & SEO Structured Data (JSON-LD) */}
      <SeoStructuredData />

      {/* First-visit demonstSKY Gateway Overlay */}
      {showSkyGateway && (
        <SkyGatewayModal
          onGoToSky={handleGoToSky}
          onContinueDemonst={dismissSkyGateway}
        />
      )}
    </div>
  );
};
