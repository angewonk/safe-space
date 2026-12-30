/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import {
  Home,
  StickyNote,
  Mail,
  CalendarClock,
  Camera,
  ListChecks,
  Settings,
  Bell,
  Heart,
  MoreHorizontal,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastStack, type ToastItem, type ToastTone } from './components/Toast';
import { AuthLanding } from './components/AuthLanding';
import { RoomSetup } from './components/RoomSetup';
import { InviteBanner } from './components/InviteBanner';
import { NotificationDrawer } from './components/NotificationDrawer';
import { ModalSheet } from './components/ModalSheet';
import { HomeView } from './components/views/HomeView';
import { NotesView } from './components/views/NotesView';
import { LettersView } from './components/views/LettersView';
import { RemindersView } from './components/views/RemindersView';
import { MemoriesView } from './components/views/MemoriesView';
import { BucketListView } from './components/views/BucketListView';
import { SettingsView } from './components/views/SettingsView';
import { useCoupleApp } from './hooks/useCoupleApp';
import { ASSETS, resolveCustomImage } from './lib/media';
import type { AppTab, Invite, ThemeMode } from './types';

const DESKTOP_NAV: { id: AppTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'notes', label: 'Notes' },
  { id: 'letters', label: 'Letters' },
  { id: 'reminders', label: 'Reminders' },
  { id: 'memories', label: 'Memories' },
  { id: 'bucket', label: 'Bucket List' },
];

function CoupleSpaceApp() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [notifOpen, setNotifOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [busyInviteId, setBusyInviteId] = useState<string | null>(null);
  const [localTheme, setLocalTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('between_us_theme');
      return saved === 'dark' || saved === 'light' || saved === 'system' ? saved : 'light';
    } catch {
      return 'light';
    }
  });

  const pushToast = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const app = useCoupleApp(pushToast);

  const effectiveThemeMode: ThemeMode = app.profile?.theme || localTheme;
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark =
        effectiveThemeMode === 'dark' ||
        (effectiveThemeMode === 'system' && media.matches);
      setIsDark(dark);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    try {
      localStorage.setItem('between_us_theme', effectiveThemeMode);
    } catch {
      // ignore storage errors
    }
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [effectiveThemeMode]);

  const handleThemeChange = async (mode: ThemeMode) => {
    setLocalTheme(mode);
    if (app.user && app.profile) {
      await app.updateTheme(mode);
    }
  };

  const handleAcceptInvite = async (invite: Invite) => {
    setBusyInviteId(invite.id);
    try {
      await app.acceptInvite(invite);
      setActiveTab('home');
    } finally {
      setBusyInviteId(null);
    }
  };

  const handleDeclineInvite = async (invite: Invite) => {
    setBusyInviteId(invite.id);
    try {
      await app.declineInvite(invite);
    } finally {
      setBusyInviteId(null);
    }
  };

  // Loading state while auth resolves
  if (!app.authReady) {
    return (
      <div className="min-h-screen bg-[#FAF7F4] dark:bg-[#161215] flex items-center justify-center">
        <div className="text-center space-y-2">
          <Heart className="h-6 w-6 mx-auto text-[#B5546A] dark:text-[#E38A9E] animate-hug-pulse fill-current" />
          <p className="font-display text-lg text-[#2B2124] dark:text-[#F4EBE6]">Between Us</p>
        </div>
      </div>
    );
  }

  // Signed-out landing page
  if (!app.user) {
    return (
      <>
        <ToastStack toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
        <AuthLanding
          authError={app.authError}
          setAuthError={app.setAuthError}
          isDark={isDark}
          onToggleTheme={() => handleThemeChange(isDark ? 'light' : 'dark')}
        />
      </>
    );
  }

  // Wait for rooms query before deciding between setup vs workspace
  if (!app.roomsLoaded) {
    return (
      <div className="min-h-screen bg-[#FAF7F4] dark:bg-[#161215] flex items-center justify-center">
        <div className="text-center space-y-2">
          <Heart className="h-6 w-6 mx-auto text-[#B5546A] dark:text-[#E38A9E] animate-hug-pulse fill-current" />
          <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE]">Opening your space…</p>
        </div>
      </div>
    );
  }

  // Signed in, no room yet
  if (!app.activeRoom) {
    return (
      <>
        <ToastStack toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
        <RoomSetup
          userEmail={app.user.email || ''}
          defaultNickname={app.profile?.nickname || app.user.displayName?.split(' ')[0] || ''}
          pendingInvites={app.pendingInvites}
          urlRoomParam={app.urlRoomParam}
          busyInviteId={busyInviteId}
          onAcceptInvite={handleAcceptInvite}
          onDeclineInvite={handleDeclineInvite}
          onCreateRoom={app.createRoom}
          onSignOut={app.signOutUser}
        />
      </>
    );
  }

  const unreadCount = app.notifications.filter((n) => !n.readByUids.includes(app.user!.uid)).length;

  return (
    <div id="top" className="min-h-screen bg-[#FAF7F4] dark:bg-[#161215] flex flex-col">
      <ToastStack toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />

      {/* Virtual Hug Burst Animation Overlay */}
      {app.hugBurst && (
        <div
          key={app.hugBurst.id}
          className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center p-6"
        >
          <div className="animate-hug-burst rounded-full bg-[#B5546A] text-white px-6 py-3.5 shadow-xl flex items-center gap-2.5 text-sm font-medium">
            <Heart className="h-5 w-5 fill-current" />
            <span>{app.hugBurst.fromName} sent a warm hug!</span>
          </div>
        </div>
      )}

      {/* Compact Sticky Top Bar (h-14 mobile / h-16 desktop 3-zone) */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-[#FAF7F4]/90 dark:bg-[#161215]/90 backdrop-blur-md border-b border-[#EAE0D8] dark:border-[#2E252B]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 md:gap-8">
          <a
            href="#top"
            onClick={() => setActiveTab('home')}
            className="font-display text-lg sm:text-xl text-[#2B2124] dark:text-[#F4EBE6] tracking-tight whitespace-nowrap shrink-0"
          >
            Between Us
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {DESKTOP_NAV.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'border-[#B5546A] text-[#2B2124] dark:border-[#E38A9E] dark:text-[#F4EBE6]'
                      : 'border-transparent text-[#6C5B60] hover:text-[#2B2124] dark:text-[#B8A9AE] dark:hover:text-[#F4EBE6]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              className="relative min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#5A4B50] hover:bg-[#EFE7E0] dark:text-[#C5B3B8] dark:hover:bg-[#2A2227] transition-colors"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#B5546A] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center transition-colors ${
                activeTab === 'settings'
                  ? 'bg-[#F6E1E6] text-[#B5546A] dark:bg-[#3A252E] dark:text-[#EE9AB0]'
                  : 'text-[#5A4B50] hover:bg-[#EFE7E0] dark:text-[#C5B3B8] dark:hover:bg-[#2A2227]'
              }`}
              aria-label="Settings"
            >
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-24 md:pb-12 space-y-5">
        {/* Pending Invite Banner always visible across all tabs */}
        <InviteBanner
          pendingInvites={app.pendingInvites}
          urlRoomParam={app.urlRoomParam}
          hasActiveRoom={Boolean(app.activeRoom)}
          busyInviteId={busyInviteId}
          userEmail={app.user.email || ''}
          onAccept={handleAcceptInvite}
          onDecline={handleDeclineInvite}
        />

        {activeTab === 'home' && (
          <HomeView
            room={app.activeRoom}
            myInfo={app.myInfo}
            partnerInfo={app.partnerInfo}
            notes={app.notes}
            letters={app.letters}
            reminders={app.reminders}
            reasons={app.reasons}
            dailyAnswers={app.dailyAnswers}
            notifications={app.notifications}
            heroCustomization={app.heroCustomization}
            featuredNoteCustomization={app.featuredNoteCustomization}
            hasCustomMyAvatar={app.hasCustomMyAvatar}
            onNavigate={setActiveTab}
            onSendHug={app.sendVirtualHug}
            onSubmitDailyAnswer={app.submitDailyAnswer}
            onQuickLove={(text) =>
              app.createLetter({ kind: 'message', title: '', content: text })
            }
            onSaveHeroImage={app.saveHeroImage}
            onResetHeroImage={app.resetHeroImage}
            onSaveFeaturedNote={app.saveFeaturedNote}
            onClearFeaturedNote={app.clearFeaturedNote}
            onSaveMyAvatar={app.saveMyAvatar}
            onResetMyAvatar={app.resetMyAvatar}
          />
        )}

        {activeTab === 'notes' && (
          <NotesView
            notes={app.notes}
            myPhoto={app.myInfo.photo}
            partnerPhoto={app.partnerInfo?.photo || ''}
            myUid={app.myInfo.uid}
            onSaveNote={app.saveNote}
            onToggleFlag={app.toggleNoteFlag}
            onDeleteNote={app.deleteNote}
          />
        )}

        {activeTab === 'letters' && (
          <LettersView
            letters={app.letters}
            reasons={app.reasons}
            myUid={app.myInfo.uid}
            onCreateLetter={app.createLetter}
            onToggleFavorite={app.toggleLetterFavorite}
            onMarkOpened={app.markLetterOpened}
            onToggleReaction={app.toggleLetterReaction}
            onDeleteLetter={app.deleteLetter}
            onAddReason={app.addReason}
            onDeleteReason={app.deleteReason}
          />
        )}

        {activeTab === 'reminders' && (
          <RemindersView
            room={app.activeRoom}
            reminders={app.reminders}
            onSaveReminder={app.saveReminder}
            onToggleComplete={app.toggleReminderComplete}
            onDeleteReminder={app.deleteReminder}
          />
        )}

        {activeTab === 'memories' && (
          <MemoriesView
            memories={app.memories}
            onAddMemory={app.addMemory}
            onUpdateMemory={app.updateMemory}
            onDeleteMemory={app.deleteMemory}
          />
        )}

        {activeTab === 'bucket' && (
          <BucketListView
            items={app.bucketItems}
            onSaveItem={app.saveBucketItem}
            onToggleItem={app.toggleBucketItem}
            onDeleteItem={app.deleteBucketItem}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            room={app.activeRoom}
            profile={app.profile}
            userEmail={app.user.email || ''}
            myUid={app.myInfo.uid}
            sentInvites={app.sentInvites}
            partnerInfo={app.partnerInfo}
            heroSrc={resolveCustomImage(
              app.heroCustomization?.imageSource,
              app.heroCustomization?.imageUrl,
              ASSETS.heroCozyMorning
            )}
            hasCustomHero={Boolean(
              app.heroCustomization && app.heroCustomization.imageSource !== 'default'
            )}
            myPhoto={app.myInfo.photo}
            hasCustomMyAvatar={app.hasCustomMyAvatar}
            partner1DisplayPhoto={app.partner1CustomPhoto || app.activeRoom.partner1Photo}
            partner2DisplayPhoto={app.partner2CustomPhoto || app.activeRoom.partner2Photo}
            onUpdateProfile={app.updateMyProfile}
            onUpdateRoom={app.updateRoomSettings}
            onSaveHeroImage={app.saveHeroImage}
            onResetHeroImage={app.resetHeroImage}
            onSaveMyAvatar={app.saveMyAvatar}
            onResetMyAvatar={app.resetMyAvatar}
            onSendInvite={app.sendInvite}
            onRevokeInvite={app.revokeInvite}
            onUpdateTheme={handleThemeChange}
            onToggleBrowserNotifications={app.toggleBrowserNotifications}
            onSignOut={app.signOutUser}
            pushToast={pushToast}
          />
        )}
      </main>

      {/* Fixed Mobile Bottom Tab Bar (md:hidden, h-16 + safe area) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF7F4]/95 dark:bg-[#161215]/95 backdrop-blur-md border-t border-[#EAE0D8] dark:border-[#2E252B] pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16">
          {[
            { id: 'home' as const, label: 'Home', icon: Home },
            { id: 'notes' as const, label: 'Notes', icon: StickyNote },
            { id: 'letters' as const, label: 'Letters', icon: Mail },
            { id: 'reminders' as const, label: 'Remind', icon: CalendarClock },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center min-h-[48px] transition-colors ${
                  active
                    ? 'text-[#B5546A] dark:text-[#EE9AB0]'
                    : 'text-[#7A686E] dark:text-[#A99A9F]'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.25]' : ''}`} />
                <span className="text-[10px] font-medium mt-1 tracking-tight">{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={`flex flex-col items-center justify-center min-h-[48px] transition-colors ${
              activeTab === 'memories' || activeTab === 'bucket' || activeTab === 'settings'
                ? 'text-[#B5546A] dark:text-[#EE9AB0]'
                : 'text-[#7A686E] dark:text-[#A99A9F]'
            }`}
          >
            <MoreHorizontal className="h-5 w-5" />
            <span className="text-[10px] font-medium mt-1 tracking-tight">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Menu Bottom Sheet */}
      <ModalSheet open={moreOpen} onClose={() => setMoreOpen(false)} title="More in our space">
        <div className="space-y-2">
          {[
            {
              id: 'memories' as AppTab,
              label: 'Memory Wall',
              desc: 'Photos, captions, and favorite days',
              icon: Camera,
            },
            {
              id: 'bucket' as AppTab,
              label: 'Our Bucket List',
              desc: 'Trips, dates, and dreams together',
              icon: ListChecks,
            },
            {
              id: 'settings' as AppTab,
              label: 'Settings & Partner Invite',
              desc: 'Profile, anniversary, theme, and email invite',
              icon: Settings,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMoreOpen(false);
                }}
                className="w-full min-h-[56px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] hover:bg-[#F3ECE6] dark:hover:bg-[#2A2227] px-4 py-3 flex items-center gap-3.5 text-left transition-colors"
              >
                <div className="h-10 w-10 rounded-full bg-white dark:bg-[#2E252B] text-[#B5546A] dark:text-[#E38A9E] flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[#2B2124] dark:text-[#F4EBE6]">
                    {item.label}
                  </p>
                  <p className="text-xs text-[#6C5B60] dark:text-[#B8A9AE]">{item.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </ModalSheet>

      {/* In-app Notification Drawer */}
      <NotificationDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={app.notifications}
        currentUid={app.user.uid}
        browserNotificationsEnabled={Boolean(app.profile?.browserNotifications)}
        onToggleBrowserNotifications={app.toggleBrowserNotifications}
        onMarkAllRead={app.markAllNotificationsRead}
        onOpenNotification={async (item) => {
          await app.markNotificationRead(item);
          if (item.targetTab) setActiveTab(item.targetTab);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CoupleSpaceApp />
    </ErrorBoundary>
  );
}
