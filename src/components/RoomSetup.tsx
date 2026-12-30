import { useState, type FormEvent } from 'react';
import { Heart, LogOut } from 'lucide-react';
import { InviteBanner } from './InviteBanner';
import { getTodayKey } from '../lib/dateUtils';
import type { Invite } from '../types';

interface RoomSetupProps {
  userEmail: string;
  defaultNickname: string;
  pendingInvites: Invite[];
  urlRoomParam: string | null;
  busyInviteId: string | null;
  onAcceptInvite: (invite: Invite) => void;
  onDeclineInvite: (invite: Invite) => void;
  onCreateRoom: (title: string, anniversaryDate: string, nickname: string) => Promise<void>;
  onSignOut: () => void;
}

export function RoomSetup({
  userEmail,
  defaultNickname,
  pendingInvites,
  urlRoomParam,
  busyInviteId,
  onAcceptInvite,
  onDeclineInvite,
  onCreateRoom,
  onSignOut,
}: RoomSetupProps) {
  const [title, setTitle] = useState('Our Little World');
  const [anniversaryDate, setAnniversaryDate] = useState(getTodayKey());
  const [nickname, setNickname] = useState(defaultNickname);
  const [creating, setCreating] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    try {
      await onCreateRoom(title, anniversaryDate, nickname);
    } finally {
      setCreating(false);
    }
  };

  const hasSharedLinkWithoutInvite = Boolean(urlRoomParam) && pendingInvites.length === 0;

  return (
    <div id="top" className="min-h-screen bg-[#FAF7F4] dark:bg-[#161215] px-5 sm:px-8 py-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <a
            href="#top"
            className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6] whitespace-nowrap shrink-0"
          >
            Between Us
          </a>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-[#6C5B60] hover:text-[#2B2124] hover:bg-[#EFE7E0] dark:text-[#B8A9AE] dark:hover:text-[#F4EBE6] dark:hover:bg-[#2A2227] transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>

        <InviteBanner
          pendingInvites={pendingInvites}
          urlRoomParam={urlRoomParam}
          hasActiveRoom={false}
          busyInviteId={busyInviteId}
          userEmail={userEmail}
          onAccept={onAcceptInvite}
          onDecline={onDeclineInvite}
        />

        <div className="rounded-3xl bg-white dark:bg-[#211B1F] border border-[#E9DFD7] dark:border-[#3A2F36] p-6 sm:p-8 shadow-xs">
          <div className="mb-6">
            <p className="text-xs text-[#B5546A] dark:text-[#E38A9E] font-medium mb-1">
              Signed in as {userEmail}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl text-[#2B2124] dark:text-[#F4EBE6] text-balance">
              {pendingInvites.length > 0
                ? 'Accept your invite above, or start a new space'
                : hasSharedLinkWithoutInvite
                  ? 'Still want to start your own separate space?'
                  : 'Create your private couple space'}
            </h1>
            <p className="text-sm text-[#6C5B60] dark:text-[#B8A9AE] mt-2 leading-relaxed">
              {hasSharedLinkWithoutInvite
                ? 'If you are waiting for your partner to invite you, stay on this page—don’t create a second space. Only fill out the form below if you want to be the owner of a brand-new space.'
                : 'Start a private sanctuary for two. Right after creating it, you can invite your partner by entering their exact Gmail address in Settings.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                Space name
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={80}
                required
                placeholder="Our Little World"
                className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#1A1518] border border-[#E4D9D0] dark:border-[#3C3037] px-4 text-sm text-[#2B2124] dark:text-[#F4EBE6] placeholder:text-[#9B8B90]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                  Your nickname
                </label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  maxLength={40}
                  placeholder="e.g. Love, Bebe"
                  className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#1A1518] border border-[#E4D9D0] dark:border-[#3C3037] px-4 text-sm text-[#2B2124] dark:text-[#F4EBE6] placeholder:text-[#9B8B90]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#524348] dark:text-[#D5C6CB] mb-1.5">
                  Anniversary date
                </label>
                <input
                  type="date"
                  value={anniversaryDate}
                  onChange={(e) => setAnniversaryDate(e.target.value)}
                  required
                  className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F4] dark:bg-[#1A1518] border border-[#E4D9D0] dark:border-[#3C3037] px-4 text-sm text-[#2B2124] dark:text-[#F4EBE6]"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={creating}
                className="w-full sm:w-auto inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#B5546A] hover:bg-[#9D4559] disabled:opacity-60 text-white px-7 py-2.5 text-sm font-medium transition-colors"
              >
                <Heart className="h-4 w-4 fill-current" />
                {creating ? 'Creating space…' : 'Create our space'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
