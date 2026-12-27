import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  HeartHandshake,
  ShieldCheck,
  User,
} from 'lucide-react';
import { isFirebaseConfigured, signInWithGoogleAccount } from '../lib/firebase';
import type { UserRole } from '../types/care';
import { AppLogoMark } from './AppLogoMark';
import { CarePhoto } from './CarePhoto';
import type { LegalDocType } from './LegalModal';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthScreenProps {
  selectedPortal: UserRole;
  onChangePortal: (role: UserRole) => void;
  onBack: () => void;
  onOpenDemo: () => void;
  onOpenLegal: (doc: LegalDocType) => void;
}

export function AuthScreen({
  selectedPortal,
  onChangePortal,
  onBack,
  onOpenDemo,
  onOpenLegal,
}: AuthScreenProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedPortalLink, setCopiedPortalLink] = useState(false);

  const isSeniorPortal = selectedPortal === 'senior';

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogleAccount();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      if (msg.includes('popup-closed-by-user')) {
        setError('Sign-in popup was closed. Tap Continue with Google to try again.');
      } else if (msg.includes('unauthorized-domain')) {
        setError('Add this domain under Firebase Authentication > Authorized Domains.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const copyOtherPortalLink = async () => {
    const otherPath = isSeniorPortal ? '/family' : '/senior';
    const url = `${window.location.origin}${otherPath}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedPortalLink(true);
      setTimeout(() => setCopiedPortalLink(false), 2500);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFC] text-[#292638] flex flex-col pt-safe pb-safe overflow-x-hidden">
      <div className="max-w-4xl w-full mx-auto px-4 pt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl text-xs font-semibold text-[#626273] hover:text-[#7C4DAD]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <button
          type="button"
          onClick={copyOtherPortalLink}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white border border-[#EAE6F2] text-xs font-semibold text-[#292638]"
        >
          {copiedPortalLink ? (
            <Check className="w-3.5 h-3.5 text-[#147A50]" />
          ) : (
            <Copy className="w-3.5 h-3.5 text-[#7C4DAD]" />
          )}
          {copiedPortalLink
            ? 'Copied ✓'
            : isSeniorPortal
            ? 'Copy Family Link'
            : 'Copy Senior Link'}
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-3xl w-full app-card overflow-hidden grid md:grid-cols-12 items-stretch">
          <div className="md:col-span-5 hidden md:block">
            <CarePhoto
              photoKey={isSeniorPortal ? 'heroCouple' : 'familyConnection'}
              className="h-full"
            />
          </div>

          <div className="md:col-span-7 p-5 sm:p-7 flex flex-col justify-center">
            <div className="flex items-center gap-2 mb-4">
              <AppLogoMark size="sm" />
              <p className="font-display font-bold text-sm text-[#7C4DAD]">Care 360°</p>
            </div>

            {/* 2-Role Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#FAFAFC] border border-[#EAE6F2] mb-5">
              <button
                type="button"
                onClick={() => onChangePortal('senior')}
                className={`h-10 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  isSeniorPortal
                    ? 'bg-[#7C4DAD] text-white'
                    : 'text-[#626273] hover:text-[#292638]'
                }`}
              >
                <User className="w-4 h-4 shrink-0" />
                Senior Citizen
              </button>
              <button
                type="button"
                onClick={() => onChangePortal('family')}
                className={`h-10 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  !isSeniorPortal
                    ? 'bg-[#147A50] text-white'
                    : 'text-[#626273] hover:text-[#292638]'
                }`}
              >
                <HeartHandshake className="w-4 h-4 shrink-0" />
                Family Member
              </button>
            </div>

            <h1 className="font-display text-xl font-bold text-[#292638] mb-1">
              {isSeniorPortal ? 'Senior Citizen Sign In' : 'Family Member Sign In'}
            </h1>
            <p className="text-xs text-[#626273] mb-5">
              {isSeniorPortal
                ? 'Track medicines, vitals, and approve family codes.'
                : 'View parent-approved health updates from one place.'}
            </p>

            {!isFirebaseConfigured ? (
              <div className="rounded-xl bg-[#FAFAFC] border border-[#EAE6F2] p-4 mb-4 space-y-2">
                <p className="text-xs font-bold text-[#292638]">Firebase setup needed</p>
                <button
                  type="button"
                  onClick={onOpenDemo}
                  className="h-10 px-4 rounded-xl bg-[#7C4DAD] text-white text-xs font-semibold"
                >
                  Try Live Demo
                </button>
              </div>
            ) : (
              <>
                {error && (
                  <div className="rounded-xl bg-[#FCE4EC] text-[#B91C1C] p-3 mb-4 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleSignIn}
                  className={`w-full h-12 px-4 rounded-xl text-white font-semibold text-sm disabled:opacity-60 transition-all active:scale-[0.98] flex items-center justify-center gap-2.5 mb-3.5 ${
                    isSeniorPortal
                      ? 'bg-[#7C4DAD] hover:bg-[#6A3FA0]'
                      : 'bg-[#147A50] hover:opacity-95'
                  }`}
                >
                  <span className="w-6 h-6 rounded-full bg-white text-[#292638] font-display font-bold text-xs flex items-center justify-center shrink-0">
                    G
                  </span>
                  <span>
                    {loading ? 'Signing in...' : 'Continue with Google'}
                  </span>
                </button>
              </>
            )}

            <div className="flex items-center gap-1.5 text-[11px] text-[#626273] mb-4">
              <ShieldCheck className="w-4 h-4 text-[#147A50] shrink-0" />
              <span>
                {isSeniorPortal
                  ? 'Private until you approve a family code.'
                  : 'Sign in with your own Google account to connect.'}
              </span>
            </div>

            <div className="mb-4">
              <PWAInstallButton variant="subtle" className="w-full" />
            </div>

            <div className="pt-3 border-t border-[#EAE6F2] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#626273]">
              <button type="button" onClick={() => onOpenLegal('privacy')} className="hover:text-[#7C4DAD] underline">
                Privacy
              </button>
              <button type="button" onClick={() => onOpenLegal('terms')} className="hover:text-[#7C4DAD] underline">
                Terms
              </button>
              <button type="button" onClick={() => onOpenLegal('disclaimer')} className="hover:text-[#7C4DAD] underline">
                Medical Disclaimer
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
