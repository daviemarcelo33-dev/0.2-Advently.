import {
  ArrowLeft,
  Compass,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  PlaySquare,
  Plus,
  Search,
  ShieldCheck,
  User,
  WifiOff,
} from 'lucide-react';
import React from 'react';
import {AuthModal} from './components/AuthModal';
import {BrandMark} from './components/BrandMark';
import {MoreDirectory} from './components/MoreDirectory';
import {PWAInstallButton} from './components/PWAInstallButton';
import {AppearanceSection} from './components/sections/AppearanceSection';
import {
  CrisisInfoSection,
  EventsSection,
  GlobalAlertsSection,
  LearnSection,
  MissionSection,
  MusicSection,
} from './components/sections/CommunityMediaSections';
import {
  BibleStudySection,
  CommunitiesSection,
  DailyWithGodSection,
  MessagesSection,
} from './components/sections/FaithSections';
import {
  AccessibilitySection,
  CalendarSection,
  ContentRightsSection,
  CreatorRevenueSection,
  DeveloperCentreSection,
  InsightsSection,
  KnowledgeLibrarySection,
  PlatformStatusSection,
  ReleaseManagementSection,
  SupportDeskSection,
  VerificationSection,
} from './components/sections/PlatformSections';
import {SettingsSection} from './components/sections/SettingsSection';
import {CreateView} from './components/views/CreateView';
import {DiscoverView} from './components/views/DiscoverView';
import {HomeView} from './components/views/HomeView';
import {ProfileView} from './components/views/ProfileView';
import {ShortsView} from './components/views/ShortsView';
import {AdventlyProvider, useAdvently} from './context/AdventlyContext';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import type {PrimaryTab, SectionRoute} from './types/advently';

const PRIMARY_NAV: {id: PrimaryTab; label: string; icon: React.FC<{className?: string}>}[] = [
  {id: 'home', label: 'Home', icon: Home},
  {id: 'shorts', label: 'Shorts', icon: PlaySquare},
  {id: 'create', label: 'Create', icon: Plus},
  {id: 'discover', label: 'Discover', icon: Search},
  {id: 'profile', label: 'Profile', icon: User},
];

function renderActiveSection(route: SectionRoute) {
  switch (route) {
    case 'daily-with-god':
      return <DailyWithGodSection />;
    case 'bible-study':
      return <BibleStudySection />;
    case 'messages':
      return <MessagesSection />;
    case 'communities':
      return <CommunitiesSection />;
    case 'events':
      return <EventsSection />;
    case 'global-alerts':
      return <GlobalAlertsSection />;
    case 'mission':
    case 'volunteers':
      return <MissionSection />;
    case 'learn':
      return <LearnSection />;
    case 'music':
      return <MusicSection />;
    case 'calendar':
      return <CalendarSection />;
    case 'knowledge-library':
      return <KnowledgeLibrarySection />;
    case 'creator-revenue':
      return <CreatorRevenueSection />;
    case 'content-rights':
      return <ContentRightsSection />;
    case 'insights':
      return <InsightsSection />;
    case 'developer-centre':
      return <DeveloperCentreSection />;
    case 'platform-status':
      return <PlatformStatusSection />;
    case 'release-management':
      return <ReleaseManagementSection />;
    case 'accessibility-check':
      return <AccessibilitySection />;
    case 'crisis-info':
      return <CrisisInfoSection />;
    case 'appearance':
      return <AppearanceSection />;
    case 'settings':
      return <SettingsSection />;
    case 'verification':
      return <VerificationSection />;
    case 'support-desk':
      return <SupportDeskSection />;
    default:
      return <HomeView />;
  }
}

const AdventlyShell: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    activeSection,
    openSection,
    setMoreOpen,
    toast,
    state,
    authModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    signOut,
  } = useAdvently();
  const isOnline = useOnlineStatus();

  const renderMain = () => {
    if (activeSection) {
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => openSection(null)}
              className="min-h-[40px] px-3 rounded-xl border adv-border adv-surface text-sm font-medium inline-flex items-center gap-2 hover:adv-surface-subtle cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to {activeTab}
            </button>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              className="min-h-[40px] px-3 rounded-xl border adv-border adv-surface text-sm font-medium inline-flex items-center gap-2 hover:adv-surface-subtle cursor-pointer"
            >
              <LayoutGrid className="h-4 w-4 adv-primary-text" />
              All Sections
            </button>
          </div>
          {renderActiveSection(activeSection)}
        </div>
      );
    }

    switch (activeTab) {
      case 'home':
        return <HomeView />;
      case 'shorts':
        return <ShortsView />;
      case 'create':
        return <CreateView />;
      case 'discover':
        return <DiscoverView />;
      case 'profile':
        return <ProfileView />;
    }
  };

  const navStyle = state.appearance.navStyle;

  return (
    <div className="min-h-screen adv-canvas flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r adv-border adv-surface sticky top-0 h-screen p-5 justify-between">
        <div className="space-y-8">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="text-left cursor-pointer"
          >
            <BrandMark size="md" />
          </button>

          <nav className="space-y-1.5" aria-label="Primary navigation">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = !activeSection && activeTab === item.id;
              const isCreate = item.id === 'create';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[46px] px-4 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer ${
                    isCreate
                      ? 'adv-primary-bg my-2 shadow-sm'
                      : isActive
                        ? 'adv-primary-soft'
                        : 'hover:adv-surface-subtle'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              className="w-full min-h-[46px] px-4 rounded-xl flex items-center gap-3 text-sm font-semibold hover:adv-surface-subtle transition-colors cursor-pointer"
            >
              <Compass className="h-5 w-5 adv-primary-text shrink-0" />
              <span>More Sections</span>
            </button>
          </nav>
        </div>

        <div className="space-y-2.5 pt-4 border-t adv-border">
          {!state.profile.isAuthenticated ? (
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className="w-full min-h-[42px] px-4 rounded-xl border adv-border hover:adv-surface-subtle text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="h-4 w-4 adv-primary-text" />
              <span>Sign In / Register</span>
            </button>
          ) : (
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="w-full px-3 py-2 rounded-xl hover:adv-surface-subtle text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold truncate">{state.profile.displayName}</span>
                  {(state.profile.isOfficial || state.profile.verificationStatus === 'verified') && (
                    <ShieldCheck className="h-3.5 w-3.5 adv-primary-text shrink-0" aria-label="Verified" />
                  )}
                </div>
                <div className="text-[11px] adv-muted truncate">{state.profile.email || state.profile.handle}</div>
              </button>
              <button
                type="button"
                onClick={signOut}
                className="w-full min-h-[38px] px-3 rounded-xl border border-rose-500/35 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Log out</span>
              </button>
            </div>
          )}
          <PWAInstallButton compact />
          <div className="text-[11px] adv-muted leading-snug">
            Spirit in Motion · Global Christian platform
          </div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar (compact 52px to keep total sticky height <= 15% of mobile viewport) */}
        <header className="lg:hidden sticky top-0 z-30 h-[52px] px-4 border-b adv-border adv-surface/95 backdrop-blur-md flex items-center justify-between gap-2 pt-safe">
          <button type="button" onClick={() => setActiveTab('home')} className="cursor-pointer">
            <BrandMark size="sm" />
          </button>
          <div className="flex items-center gap-1.5 shrink-0">
            {!state.profile.isAuthenticated ? (
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="min-h-[38px] px-2.5 rounded-xl adv-primary-bg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </button>
            ) : (
              <button
                type="button"
                onClick={signOut}
                aria-label="Log out"
                title="Log out"
                className="min-h-[38px] px-2.5 rounded-xl border border-rose-500/35 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                Log out
              </button>
            )}
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              className="min-h-[38px] px-2.5 rounded-xl border adv-border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <LayoutGrid className="h-4 w-4 adv-primary-text" />
              More
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-24 lg:pb-10">
          {renderMain()}
        </main>
      </div>

      {/* Mobile Fixed Bottom 5-Tab Bar (prominent Create in centre) */}
      <nav
        aria-label="Mobile navigation"
        className={`lg:hidden fixed z-40 adv-surface/95 backdrop-blur-md border-t adv-border pb-safe ${
          navStyle === 'floating'
            ? 'bottom-3 left-3 right-3 rounded-2xl border shadow-xl'
            : 'bottom-0 left-0 right-0'
        }`}
      >
        <div className="grid grid-cols-5 items-center h-[60px] px-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = !activeSection && activeTab === item.id;
            const isCreate = item.id === 'create';

            if (isCreate) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab('create')}
                  aria-label="Create"
                  className="flex flex-col items-center justify-center cursor-pointer"
                >
                  <span className="h-11 w-11 rounded-2xl adv-primary-bg flex items-center justify-center shadow-md active:scale-95 transition-transform">
                    <Icon className="h-5 w-5" />
                  </span>
                </button>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                  isActive ? 'adv-primary-text font-semibold' : 'adv-muted'
                }`}
              >
                <Icon className="h-5 w-5" />
                {navStyle !== 'minimal' && (
                  <span className="text-[10px] leading-none tracking-tight">{item.label}</span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Searchable More Sections Directory */}
      <MoreDirectory />

      {/* Sign In / Register Modal */}
      <AuthModal open={authModalOpen} initialMode={authModalMode} onClose={closeAuthModal} />

      {/* Offline Connectivity Banner */}
      {!isOnline && (
        <div className="fixed bottom-20 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>Offline mode — cached data active</span>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 lg:bottom-6 right-4 z-50 max-w-sm rounded-xl px-4 py-3 text-sm font-medium shadow-xl border ${
            toast.tone === 'success'
              ? 'bg-emerald-700 text-white border-emerald-600'
              : toast.tone === 'warning'
                ? 'bg-amber-700 text-white border-amber-600'
                : 'adv-surface border-[var(--adv-primary)]'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <AdventlyProvider>
      <AdventlyShell />
    </AdventlyProvider>
  );
}
