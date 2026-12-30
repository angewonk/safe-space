import { useState } from 'react';
import { browserPopupRedirectResolver, signInWithPopup } from 'firebase/auth';
import { Heart, Moon, Sun, AlertCircle, Lock } from 'lucide-react';
import { auth, getAuthErrorMessage, googleProvider } from '../lib/firebase';
import { ASSETS } from '../lib/media';

interface AuthLandingProps {
  authError: string | null;
  setAuthError: (msg: string | null) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export function AuthLanding({
  authError,
  setAuthError,
  isDark,
  onToggleTheme,
}: AuthLandingProps) {
  const [signingIn, setSigningIn] = useState(false);

  const handleGoogleSignIn = () => {
    // CRITICAL: Invoke signInWithPopup as the very first line before any setState
    // so mobile and desktop browsers preserve the trusted user-gesture token.
    const popupPromise = signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
    setSigningIn(true);
    setAuthError(null);
    popupPromise
      .catch((error) => {
        const message = getAuthErrorMessage(error);
        if (message) {
          setAuthError(message);
        }
      })
      .finally(() => {
        setSigningIn(false);
      });
  };

  return (
    <div id="top" className="min-h-screen bg-[#FAF7F4] dark:bg-[#161215] flex flex-col">
      <header className="h-14 sm:h-16 px-5 sm:px-8 max-w-7xl w-full mx-auto flex items-center justify-between">
        <a
          href="#top"
          className="font-display text-xl text-[#2B2124] dark:text-[#F4EBE6] tracking-tight whitespace-nowrap shrink-0"
        >
          Between Us
        </a>
        <button
          type="button"
          onClick={onToggleTheme}
          className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#6C5B60] hover:text-[#2B2124] hover:bg-[#EFE7E0] dark:text-[#C5B3B8] dark:hover:text-[#F4EBE6] dark:hover:bg-[#2A2227] transition-colors"
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-6 sm:py-12 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#B5546A] dark:text-[#E38A9E] tracking-wide mb-3">
              A private shared journal for two
            </p>
            <h1 className="font-display text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.08] text-[#2B2124] dark:text-[#F4EBE6] text-balance mb-5">
              A quiet little home for the notes you leave each other.
            </h1>
            <p className="text-base text-[#6C5B60] dark:text-[#B8A9AE] leading-relaxed max-w-lg mb-8">
              Pin gentle reminders, seal open-when letters, save everyday memories, and send a
              virtual hug—all synced privately between just the two of you.
            </p>

            {authError && (
              <div
                role="alert"
                className="mb-5 rounded-2xl bg-[#FFF4F6] dark:bg-[#351F24] border border-[#EFCAD3] dark:border-[#5C313A] p-4 flex items-start gap-3 text-sm text-[#84293A] dark:text-[#F5BAC5]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <p className="leading-relaxed">{authError}</p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full bg-[#B5546A] hover:bg-[#9D4559] disabled:opacity-70 text-white px-7 py-3 text-sm font-medium shadow-sm transition-colors whitespace-nowrap"
              >
                <Heart className="h-4 w-4 fill-current" />
                {signingIn ? 'Opening Google sign-in…' : 'Continue with Google'}
              </button>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#6C5B60] dark:text-[#B8A9AE]">
                <Lock className="h-3.5 w-3.5" />
                Invite-only access for 2 partners
              </span>
            </div>

            <div className="mt-10 pt-6 border-t border-[#E9DFD7] dark:border-[#32282F] grid grid-cols-3 gap-4 text-left">
              <div>
                <p className="font-display text-lg text-[#2B2124] dark:text-[#F4EBE6]">Notes</p>
                <p className="text-xs text-[#6C5B60] dark:text-[#B8A9AE] mt-0.5">
                  Shared sticky board
                </p>
              </div>
              <div>
                <p className="font-display text-lg text-[#2B2124] dark:text-[#F4EBE6]">Letters</p>
                <p className="text-xs text-[#6C5B60] dark:text-[#B8A9AE] mt-0.5">
                  Open-when & scheduled
                </p>
              </div>
              <div>
                <p className="font-display text-lg text-[#2B2124] dark:text-[#F4EBE6]">Memories</p>
                <p className="text-xs text-[#6C5B60] dark:text-[#B8A9AE] mt-0.5">
                  Photos & bucket list
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-64 sm:h-80 lg:h-full min-h-[300px] rounded-3xl overflow-hidden bg-[#EDE4DC] dark:bg-[#241D22] border border-[#E9DFD7] dark:border-[#3A2F36]">
              <img
                src={ASSETS.authScrapbookFlatlay}
                alt="Linen couple journal, cream envelopes, dried eucalyptus, and pressed blush rose petal"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white">
                <p className="font-display italic text-lg sm:text-xl leading-snug">
                  “Just a little reminder that you’re my favorite person.”
                </p>
                <p className="text-xs text-white/80 mt-1">
                  Real-time notes · Daily questions · Virtual hugs
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
