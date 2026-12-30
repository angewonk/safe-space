import { Mail, Check, X, Clock } from 'lucide-react';
import type { Invite } from '../types';

interface InviteBannerProps {
  pendingInvites: Invite[];
  urlRoomParam: string | null;
  hasActiveRoom: boolean;
  busyInviteId: string | null;
  userEmail: string;
  onAccept: (invite: Invite) => void;
  onDecline: (invite: Invite) => void;
}

export function InviteBanner({
  pendingInvites,
  urlRoomParam,
  hasActiveRoom,
  busyInviteId,
  userEmail,
  onAccept,
  onDecline,
}: InviteBannerProps) {
  const showMissingInviteNotice = Boolean(urlRoomParam) && pendingInvites.length === 0 && !hasActiveRoom;

  if (pendingInvites.length === 0 && !showMissingInviteNotice) {
    return null;
  }

  return (
    <div className="space-y-3">
      {pendingInvites.map((invite) => {
        const busy = busyInviteId === invite.id;
        return (
          <div
            key={invite.id}
            className="rounded-2xl bg-[#FBEFF2] dark:bg-[#2F1F25] border border-[#EBCBD4] dark:border-[#4F323D] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="h-10 w-10 rounded-full bg-white/85 dark:bg-[#3F2932] text-[#B5546A] dark:text-[#E38A9E] flex items-center justify-center shrink-0">
                <Mail className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="font-medium text-sm text-[#2B2124] dark:text-[#F4EBE6]">
                  {invite.inviterName} invited you to join “{invite.roomTitle}”
                </p>
                <p className="text-xs text-[#6C5B60] dark:text-[#C5B3B8] mt-0.5 break-words">
                  Sent to {invite.inviteeEmail}. Accepting connects both accounts in one private space.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={busy}
                onClick={() => onAccept(invite)}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-[#B5546A] hover:bg-[#9D4559] disabled:opacity-60 text-white px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap"
              >
                <Check className="h-4 w-4" />
                {busy ? 'Joining…' : 'Accept & join'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onDecline(invite)}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-white/80 hover:bg-white dark:bg-[#3A272F] dark:hover:bg-[#49313B] border border-[#E4CDD4] dark:border-[#5C3D49] text-[#5C434A] dark:text-[#E8DADF] px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap"
              >
                <X className="h-4 w-4" />
                Decline
              </button>
            </div>
          </div>
        );
      })}

      {showMissingInviteNotice && (
        <div className="rounded-2xl bg-[#FCF4DF] dark:bg-[#2B251B] border border-[#EAD9B0] dark:border-[#4A3D29] p-4 sm:p-5 flex items-start gap-3">
          <div className="h-10 w-10 rounded-full bg-white/80 dark:bg-[#3B3224] text-[#8E6A26] dark:text-[#E4C27A] flex items-center justify-center shrink-0">
            <Clock className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-sm text-[#3F3116] dark:text-[#F5E7C6]">
              Waiting for your partner’s email invite
            </p>
            <p className="text-xs text-[#6B5733] dark:text-[#D5C39D] mt-1 leading-relaxed">
              You opened a shared link, but there is no pending invite for{' '}
              <span className="font-semibold">{userEmail}</span> yet. Ask your partner to open{' '}
              <strong>Settings → Partner Invite</strong>, enter your exact Gmail address, and click{' '}
              <strong>Send invite</strong>. Please wait here instead of creating a separate space.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
