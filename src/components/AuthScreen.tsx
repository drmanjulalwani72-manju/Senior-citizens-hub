import { useState } from 'react';
import { AlertCircle, ArrowLeft, ShieldCheck } from 'lucide-react';
import { isFirebaseConfigured, signInWithGoogleAccount } from '../lib/firebase';
import { CarePhoto } from './CarePhoto';
import type { LegalDocType } from './LegalModal';

interface AuthScreenProps {
  onBack: () => void;
  onOpenDemo: () => void;
  onOpenLegal: (doc: LegalDocType) => void;
}

export function AuthScreen({ onBack, onOpenDemo, onOpenLegal }: AuthScreenProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col">
      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 text-sm font-medium text-[#5B5366] hover:text-[#6A1B9A]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-4xl w-full bg-white border border-[#E5DFEC] rounded-2xl overflow-hidden grid md:grid-cols-12 items-stretch">
          <div className="md:col-span-5 hidden md:block">
            <CarePhoto photoKey="familyConnection" className="h-full" />
          </div>

          <div className="md:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <p className="font-display font-bold text-lg text-[#6A1B9A] mb-1">
              Senior Citizen Care 360°
            </p>
            <h1 className="font-display text-3xl font-bold text-[#1F1B24] mb-2">
              Welcome Back
            </h1>
            <p className="text-[#5B5366] text-base mb-6">
              Sign in safely with your Google account. No extra password needed.
            </p>

            {!isFirebaseConfigured ? (
              <div className="rounded-xl bg-[#FAF9F6] border border-[#E5DFEC] p-5 mb-6">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-[#D32F2F] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#1F1B24] mb-1">Firebase Setup Required</p>
                    <p className="text-sm text-[#5B5366] mb-3">
                      Add your <span className="font-mono-num">VITE_FIREBASE_*</span> environment variables in Vercel or connect Firebase to enable live sign-in.
                    </p>
                    <button
                      type="button"
                      onClick={onOpenDemo}
                      className="min-h-[44px] px-4 py-2 rounded-lg bg-[#6A1B9A] text-white text-sm font-semibold"
                    >
                      Open Live Demo Instead
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {error && (
                  <div className="rounded-xl bg-[#D32F2F]/10 border border-[#D32F2F]/30 text-[#9B1C1C] p-4 mb-5 text-sm flex items-start gap-2.5">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleSignIn}
                  className="w-full min-h-[54px] px-6 py-3 rounded-xl bg-[#6A1B9A] text-white font-semibold text-base hover:bg-[#53147A] disabled:opacity-60 transition-colors flex items-center justify-center gap-3 mb-4"
                >
                  <span className="w-6 h-6 rounded-full bg-white text-[#6A1B9A] font-display font-bold text-sm flex items-center justify-center">
                    G
                  </span>
                  {loading ? 'Signing you in...' : 'Continue with Google'}
                </button>
              </>
            )}

            <div className="flex items-center gap-2 text-xs text-[#5B5366] mb-6">
              <ShieldCheck className="w-4 h-4 text-[#00897B] shrink-0" />
              <span>Strictly for Senior Citizens &amp; Authorized Family Members.</span>
            </div>

            <div className="pt-5 border-t border-[#E5DFEC] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#5B5366]">
              <button type="button" onClick={() => onOpenLegal('privacy')} className="hover:text-[#6A1B9A] underline">
                Privacy Policy
              </button>
              <button type="button" onClick={() => onOpenLegal('terms')} className="hover:text-[#6A1B9A] underline">
                Terms &amp; Conditions
              </button>
              <button type="button" onClick={() => onOpenLegal('disclaimer')} className="hover:text-[#6A1B9A] underline">
                Medical Disclaimer
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
