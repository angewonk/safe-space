import { useEffect, useState, type FormEvent } from 'react';
import {
  Copy,
  Send,
  Sun,
  Moon,
  Monitor,
  Bell,
  LogOut,
  Check,
  X,
  Camera,
} from 'lucide-react';
import { Avatar } from '../Avatar';
import { ImagePickerSheet } from '../ImagePickerSheet';
import type { CustomImageSource, Invite, Room, ThemeMode, UserProfile } from '../../types';

interface SettingsViewProps {
  room: Room;
  profile: UserProfile | null;
  userEmail: string;
  myUid: string;
  sentInvites: Invite[];
  partnerInfo: { uid: string; name: string; fullName: string; photo: string } | null;
  heroSrc: string;
  hasCustomHero: boolean;
  myPhoto: string;
  hasCustomMyAvatar: boolean;
  partner1DisplayPhoto: string;
  partner2DisplayPhoto: string;
  onUpdateProfile: (displayName: string, nickname: string) => Promise<void>;
  onUpdateRoom: (title: string, anniversaryDate: string) => Promise<void>;
  onSaveHeroImage: (source: CustomImageSource, url: string) => Promise<void>;
  onResetHeroImage: () => Promise<void>;
  onSaveMyAvatar: (source: CustomImageSource, url: string) => Promise<void>;
  onResetMyAvatar: () => Promise<void>;
  onSendInvite: (email: string) => Promise<boolean | undefined>;
  onRevokeInvite: (inviteId: string) => Promise<void>;
  onUpdateTheme: (theme: ThemeMode) => Promise<void>;
  onToggleBrowserNotifications: () => Promise<void>;
  onSignOut: () => void;
  pushToast: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

export function SettingsView({
  room,
  profile,
  userEmail,
  myUid,
  sentInvites,
  partnerInfo,
  heroSrc,
  hasCustomHero,
  myPhoto,
  hasCustomMyAvatar,
  partner1DisplayPhoto,
  partner2DisplayPhoto,
  onUpdateProfile,
  onUpdateRoom,
  onSaveHeroImage,
  onResetHeroImage,
  onSaveMyAvatar,
  onResetMyAvatar,
  onSendInvite,
  onRevokeInvite,
  onUpdateTheme,
  onToggleBrowserNotifications,
  onSignOut,
  pushToast,
}: SettingsViewProps) {
  const isOwner = room.ownerUid === myUid;

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [nickname, setNickname] = useState(profile?.nickname || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [roomTitle, setRoomTitle] = useState(room.title);
  const [anniversaryDate, setAnniversaryDate] = useState(room.anniversaryDate);
  const [savingRoom, setSavingRoom] = useState(false);

  const [inviteEmail, setInviteEmail] = useState('');
  const [sendingInvite, setSendingInvite] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [heroPickerOpen, setHeroPickerOpen] = useState(false);
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName || '');
    setNickname(profile?.nickname || '');
  }, [profile?.displayName, profile?.nickname]);

  useEffect(() => {
    setRoomTitle(room.title);
    setAnniversaryDate(room.anniversaryDate);
  }, [room.title, room.anniversaryDate]);

  const roomSentPending = sentInvites.filter(
    (i) => i.roomId === room.id && i.status === 'pending'
  );

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(room.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      pushToast('App URL copied! Remember to also click Send invite with their exact Gmail.', 'info');
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      pushToast('Could not copy automatically. Copy the URL from your browser bar.', 'info');
    }
  };

  const handleInviteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setSendingInvite(true);
    try {
      const ok = await onSendInvite(inviteEmail);
      if (ok) setInviteEmail('');
    } finally {
      setSendingInvite(false);
    }
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await onUpdateProfile(displayName, nickname);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRoomSave = async (e: FormEvent) => {
    e.preventDefault();
    setSavingRoom(true);
    try {
      await onUpdateRoom(roomTitle, anniversaryDate);
    } finally {
      setSavingRoom(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl animate-fade-soft">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl text-[#2B2124] dark:text-[#F4EBE6] whitespace-nowrap truncate">
          Settings
        </h1>
        <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE] mt-1">
          Manage your private space, partner invite, profile, and theme.
        </p>
      </div>

      {/* Partner Invite Card */}
      <section className="rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6]">
              Partners in this space
            </h2>
            <p className="text-xs text-[#6C5B60] dark:text-[#B8A9AE] mt-0.5 tabular-nums">
              {room.memberUids.length} of 2 spots connected
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyLink}
            className="self-start sm:self-auto inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#F4EEE8] hover:bg-[#ECE2D9] dark:bg-[#2E252B] dark:hover:bg-[#3A2F36] px-4 text-xs font-medium text-[#2B2124] dark:text-[#F4EBE6] transition-colors whitespace-nowrap"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedLink ? 'Link copied' : 'Copy invite link'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#EFE6DF] dark:border-[#32282F] p-3.5 flex items-center gap-3">
            <Avatar
              name={room.partner1Nickname || room.partner1Name}
              src={partner1DisplayPhoto}
              size="md"
              tone="rose"
            />
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#2B2124] dark:text-[#F4EBE6] truncate">
                {room.partner1Nickname || room.partner1Name}
                {room.partner1Uid === myUid ? ' (you)' : ''}
              </p>
              <p className="text-xs text-[#7D6C71] dark:text-[#A99A9F]">Space owner</p>
            </div>
          </div>
          <div className="rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#EFE6DF] dark:border-[#32282F] p-3.5 flex items-center gap-3">
            {partnerInfo && room.partner2Uid ? (
              <>
                <Avatar
                  name={room.partner2Nickname || room.partner2Name}
                  src={partner2DisplayPhoto}
                  size="md"
                  tone="lavender"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#2B2124] dark:text-[#F4EBE6] truncate">
                    {room.partner2Nickname || room.partner2Name}
                    {room.partner2Uid === myUid ? ' (you)' : ''}
                  </p>
                  <p className="text-xs text-[#7D6C71] dark:text-[#A99A9F]">Partner connected</p>
                </div>
              </>
            ) : (
              <div className="text-xs text-[#7D6C71] dark:text-[#A99A9F]">
                Waiting for your partner to accept an email invite.
              </div>
            )}
          </div>
        </div>

        {isOwner && room.memberUids.length < 2 && (
          <div className="pt-4 border-t border-[#EFE6DF] dark:border-[#332930] space-y-3">
            <div className="rounded-2xl bg-[#FCF4DF] dark:bg-[#2B251B] border border-[#EAD9B0] dark:border-[#4A3D29] p-3.5 text-xs text-[#54411E] dark:text-[#ECD8AB] leading-relaxed">
              <strong>Important:</strong> Clicking <strong>Copy invite link</strong> only shares the
              app URL — it does <em>not</em> grant access by itself. Enter your partner’s exact
              Gmail address below and click <strong>Send invite</strong> so they can accept and join
              this space.
            </div>

            <form onSubmit={handleInviteSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="partner@gmail.com"
                className="flex-1 min-h-[44px] rounded-full bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-4 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
              />
              <button
                type="submit"
                disabled={sendingInvite}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#B5546A] hover:bg-[#9D4559] disabled:opacity-60 text-white px-6 text-sm font-medium whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5" />
                {sendingInvite ? 'Sending…' : 'Send invite'}
              </button>
            </form>

            {roomSentPending.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-xs font-medium text-[#6C5B60] dark:text-[#B8A9AE]">
                  Pending invites
                </p>
                {roomSentPending.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-[#FBEFF2]/70 dark:bg-[#2F1F25]/60 px-3.5 py-2.5 text-xs"
                  >
                    <span className="text-[#2B2124] dark:text-[#F4EBE6] truncate">
                      {inv.inviteeEmail} · Pending
                    </span>
                    <button
                      type="button"
                      onClick={() => onRevokeInvite(inv.id)}
                      className="inline-flex items-center gap-1 text-[#A33648] dark:text-[#F3A5B2] hover:underline whitespace-nowrap shrink-0"
                    >
                      <X className="h-3.5 w-3.5" />
                      Revoke
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Customize Images */}
      <section className="rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6]">
            Customize images
          </h2>
          <p className="text-xs text-[#6C5B60] dark:text-[#B8A9AE] mt-0.5">
            Personalize your profile photo and your shared Home banner photo.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#EFE6DF] dark:border-[#32282F] p-4 flex flex-col justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <Avatar
                name={profile?.nickname || profile?.displayName || 'You'}
                src={myPhoto}
                size="lg"
                tone="rose"
              />
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#2B2124] dark:text-[#F4EBE6]">
                  Your profile photo
                </p>
                <p className="text-xs text-[#7D6C71] dark:text-[#A99A9F] mt-0.5">
                  Shown on Home, Notes, and Settings
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAvatarPickerOpen(true)}
              className="self-start inline-flex min-h-[40px] items-center gap-2 rounded-full bg-white hover:bg-[#F4EEE8] dark:bg-[#2A2227] dark:hover:bg-[#352B31] border border-[#E6DCD3] dark:border-[#3B3037] px-4 text-xs font-medium text-[#2B2124] dark:text-[#F4EBE6] transition-colors"
            >
              <Camera className="h-3.5 w-3.5" />
              Change photo
            </button>
          </div>

          <div className="rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#EFE6DF] dark:border-[#32282F] overflow-hidden flex flex-col justify-between">
            <div className="aspect-[16/9] w-full bg-[#EDE4DC] dark:bg-[#2C2429] overflow-hidden">
              <img
                src={heroSrc}
                alt="Home banner preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#2B2124] dark:text-[#F4EBE6] truncate">
                  Home banner photo
                </p>
                <p className="text-xs text-[#7D6C71] dark:text-[#A99A9F]">
                  Shared for both of you
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHeroPickerOpen(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white hover:bg-[#F4EEE8] dark:bg-[#2A2227] dark:hover:bg-[#352B31] border border-[#E6DCD3] dark:border-[#3B3037] px-3.5 text-xs font-medium text-[#2B2124] dark:text-[#F4EBE6] whitespace-nowrap shrink-0 transition-colors"
              >
                <Camera className="h-3.5 w-3.5" />
                Change
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Your Profile */}
      <section className="rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-5 sm:p-6">
        <h2 className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6] mb-1">
          Your profile
        </h2>
        <p className="text-xs text-[#6C5B60] dark:text-[#B8A9AE] mb-4">{userEmail}</p>
        <form onSubmit={handleProfileSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                Display name
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-4 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                Pet name / nickname
              </label>
              <input
                type="text"
                maxLength={40}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Bebe, Love…"
                className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-4 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="min-h-[42px] px-5 rounded-full bg-[#2B2124] hover:bg-[#3F3136] dark:bg-[#F4EBE6] dark:text-[#1F181B] text-white text-sm font-medium transition-colors"
          >
            {savingProfile ? 'Saving…' : 'Save profile'}
          </button>
        </form>
      </section>

      {/* Space Details (Owner editable) */}
      <section className="rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-5 sm:p-6">
        <h2 className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6] mb-1">
          Our space details
        </h2>
        <p className="text-xs text-[#6C5B60] dark:text-[#B8A9AE] mb-4">
          {isOwner
            ? 'Update your shared space name and anniversary date.'
            : 'Managed by the space owner.'}
        </p>
        <form onSubmit={handleRoomSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                Space title
              </label>
              <input
                type="text"
                disabled={!isOwner}
                maxLength={80}
                value={roomTitle}
                onChange={(e) => setRoomTitle(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-4 text-sm text-[#2B2124] dark:text-[#F4EBE6] disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                Anniversary date
              </label>
              <input
                type="date"
                disabled={!isOwner}
                value={anniversaryDate}
                onChange={(e) => setAnniversaryDate(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#191418] border border-[#E6DCD3] dark:border-[#3B3037] px-3 text-sm text-[#2B2124] dark:text-[#F4EBE6] disabled:opacity-60"
              />
            </div>
          </div>
          {isOwner && (
            <button
              type="submit"
              disabled={savingRoom}
              className="min-h-[42px] px-5 rounded-full bg-[#2B2124] hover:bg-[#3F3136] dark:bg-[#F4EBE6] dark:text-[#1F181B] text-white text-sm font-medium transition-colors"
            >
              {savingRoom ? 'Updating…' : 'Save space details'}
            </button>
          )}
        </form>
      </section>

      {/* Theme & Notifications */}
      <section className="rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6] mb-3">
            Appearance
          </h2>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon },
                { id: 'system', label: 'System', icon: Monitor },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = (profile?.theme || 'light') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateTheme(opt.id)}
                  className={`inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#B5546A] text-white'
                      : 'bg-[#F4EEE8] dark:bg-[#2E252B] text-[#524348] dark:text-[#D5C6CB]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-[#EFE6DF] dark:border-[#332930] flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-[#2B2124] dark:text-[#F4EBE6]">
              Browser notifications
            </p>
            <p className="text-xs text-[#6C5B60] dark:text-[#B8A9AE] mt-0.5">
              Optional alerts when your partner sends a note or virtual hug.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleBrowserNotifications}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 text-xs font-medium transition-colors ${
              profile?.browserNotifications
                ? 'bg-[#EDF4EE] text-[#285437] border border-[#CCE2D1] dark:bg-[#1E2E23] dark:text-[#A9D5B5] dark:border-[#324D3A]'
                : 'bg-[#F4EEE8] text-[#2B2124] dark:bg-[#2E252B] dark:text-[#F4EBE6]'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            {profile?.browserNotifications ? 'Enabled' : 'Enable alerts'}
          </button>
        </div>

        <div className="pt-4 border-t border-[#EFE6DF] dark:border-[#332930]">
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 bg-[#FAF0F2] hover:bg-[#F5E1E6] dark:bg-[#351F24] dark:hover:bg-[#44282E] text-sm font-medium text-[#9B3447] dark:text-[#F4B4C1] transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </section>

      <ImagePickerSheet
        open={heroPickerOpen}
        onClose={() => setHeroPickerOpen(false)}
        title="Home banner photo"
        subtitle="Shared live for both of you"
        aspectClass="aspect-[16/9]"
        maxDim={720}
        allowPresets
        currentSrc={heroSrc}
        hasCustomValue={hasCustomHero}
        onSave={onSaveHeroImage}
        onReset={onResetHeroImage}
      />

      <ImagePickerSheet
        open={avatarPickerOpen}
        onClose={() => setAvatarPickerOpen(false)}
        title="Your profile photo"
        subtitle="Updates your avatar across your shared space"
        aspectClass="aspect-square"
        maxDim={320}
        allowPresets={false}
        currentSrc={myPhoto}
        hasCustomValue={hasCustomMyAvatar}
        onSave={onSaveMyAvatar}
        onReset={onResetMyAvatar}
      />
    </div>
  );
}
