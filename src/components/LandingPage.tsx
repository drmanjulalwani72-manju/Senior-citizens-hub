import { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  HeartHandshake,
  PhoneCall,
  Play,
  Share2,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { AppLogoMark } from './AppLogoMark';
import { CarePhoto } from './CarePhoto';
import type { LegalDocType } from './LegalModal';
import { PWAInstallButton } from './PWAInstallButton';

interface LandingPageProps {
  onStartAuth: (intentRole?: 'senior' | 'family') => void;
  onOpenDemo: () => void;
  onOpenLegal: (doc: LegalDocType) => void;
}

const FAQS = [
  {
    q: 'How do the User and Family Portals connect?',
    a: 'Share this same app link with both people. The family member signs into the Family Portal to get a unique code, sends it to the senior, and the senior accepts that code in the User Portal to share approved health updates.',
  },
  {
    q: 'Can family members view health records without permission?',
    a: 'Never. Nothing is shared until the senior citizen enters the family code, selects which sections to share, and taps Accept. Access can be paused or revoked in one tap.',
  },
  {
    q: 'Can I install this like a regular mobile app?',
    a: 'Yes. Tap Install Mobile App on Android or use Add to Home Screen in iPhone Safari to open Senior Citizen Care 360° full-screen from your home screen.',
  },
  {
    q: 'Does this replace a doctor or emergency ambulance?',
    a: 'No. It organizes daily medicines, health readings, and family coordination with one-tap 112 calling, and never replaces medical advice or emergency services.',
  },
];

const PLANS = [
  {
    name: 'Basic',
    price: 'Free',
    audience: 'Getting started',
    features: ['1 senior profile', '1 linked family member', 'Daily check-in & medicines', 'Emergency 112 & contacts'],
    highlighted: false,
  },
  {
    name: 'Care Plus',
    price: '₹299/mo',
    audience: 'Active daily tracking',
    features: ['Extra family connections', 'BP & glucose trend graphs', 'Appointments & eye care', 'Weekly care summary'],
    highlighted: false,
  },
  {
    name: 'Care Premium',
    price: '₹599/mo',
    audience: 'Full AI & wellness care',
    features: ['Care Companion 360° AI', 'Report explanations', 'Expanded health tracking', 'Preventive reminders'],
    highlighted: true,
  },
  {
    name: 'Family Care',
    price: '₹999/mo',
    audience: 'Multiple elderly parents',
    features: ['Up to 4 senior profiles', 'Multiple family members', 'One-tap parent switcher', 'All Care Premium features'],
    highlighted: false,
  },
];

export function LandingPage({ onStartAuth, onOpenDemo, onOpenLegal }: LandingPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyAppLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFC] text-[#292638] overflow-x-hidden">
      {/* Compact App-First Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#EAE6F2] pt-safe">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <a href="#top" className="flex items-center gap-2 min-w-0 shrink">
            <AppLogoMark size="sm" />
            <p className="font-display font-bold text-sm sm:text-base text-[#292638] leading-tight truncate">
              Care 360°
            </p>
          </a>

          <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold text-[#626273]">
            <a href="#features" className="hover:text-[#7C4DAD] transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#7C4DAD] transition-colors">
              How It Works
            </a>
            <a href="#membership" className="hover:text-[#7C4DAD] transition-colors">
              Plans
            </a>
            <a href="#founder" className="hover:text-[#7C4DAD] transition-colors">
              Founder
            </a>
            <a href="#faqs" className="hover:text-[#7C4DAD] transition-colors">
              FAQs
            </a>
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onStartAuth('senior')}
              className="h-9 px-3 rounded-xl bg-[#7C4DAD] text-white text-xs font-semibold hover:bg-[#6A3FA0] transition-colors whitespace-nowrap"
            >
              Senior
            </button>
            <button
              type="button"
              onClick={() => onStartAuth('family')}
              className="h-9 px-3 rounded-xl bg-[#147A50] text-white text-xs font-semibold hover:opacity-95 transition-opacity whitespace-nowrap"
            >
              Family
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Mobile-First App Entry Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-12 sm:pt-10 sm:pb-16">
          <div className="grid lg:grid-cols-12 gap-6 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div>
                <p className="text-sm font-bold text-[#00897B] mb-2">
                  Even When You Are Far, Care Is Always Near.
                </p>
                <h1 className="font-display font-extrabold text-[28px] sm:text-[40px] leading-[1.15] tracking-tight text-[#252238]">
                  Warm Daily Care for Seniors &amp; Families
                </h1>
                <p className="text-base sm:text-lg text-[#5B5366] mt-3 leading-relaxed max-w-xl">
                  Open the User Portal or Family Portal from one link. Family shares a unique code—once accepted, approved health updates sync live.
                </p>
              </div>

              {/* Two Prominent Pastel Portal Cards */}
              <div className="grid sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onStartAuth('senior')}
                  className="text-left p-4 rounded-2xl bg-[#F0E7FA] border border-[#7C4DAD]/25 hover:border-[#7C4DAD] transition-all active:scale-[0.98] flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-white text-[#7C4DAD] flex items-center justify-center mb-2.5">
                      <User className="w-5 h-5" />
                    </div>
                    <h2 className="font-display text-lg font-bold text-[#292638]">
                      Senior Citizen
                    </h2>
                    <p className="text-xs text-[#626273] mt-0.5">
                      Medicines, daily routine &amp; family code approval.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#7C4DAD]">
                    Open Portal
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onStartAuth('family')}
                  className="text-left p-4 rounded-2xl bg-[#DDF5E8] border border-[#147A50]/25 hover:border-[#147A50] transition-all active:scale-[0.98] flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-white text-[#147A50] flex items-center justify-center mb-2.5">
                      <HeartHandshake className="w-5 h-5" />
                    </div>
                    <h2 className="font-display text-lg font-bold text-[#292638]">
                      Family Member
                    </h2>
                    <p className="text-xs text-[#626273] mt-0.5">
                      Visual parent health dashboard &amp; family code.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#147A50]">
                    Open Portal
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              </div>

              {/* Quick App Actions: Live Demo, Share Link, Install App */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onOpenDemo}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-2xl bg-white border border-[#E7E0EF] text-[#252238] font-bold text-sm hover:bg-[#EDE0F7]/40 transition-all active:scale-[0.98]"
                >
                  <Play className="w-4 h-4 text-[#6A1B9A]" />
                  Try Live Demo
                </button>
                <button
                  type="button"
                  onClick={handleCopyAppLink}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-2xl bg-white border border-[#E7E0EF] text-[#252238] font-bold text-sm hover:bg-[#E8F5E9]/40 transition-all active:scale-[0.98]"
                >
                  {copiedLink ? (
                    <Check className="w-4 h-4 text-[#00897B]" />
                  ) : (
                    <Share2 className="w-4 h-4 text-[#00897B]" />
                  )}
                  {copiedLink ? 'Link Copied!' : 'Share App Link'}
                </button>
                <PWAInstallButton variant="subtle" />
              </div>
            </div>

            <div className="lg:col-span-5">
              <CarePhoto
                photoKey="heroCouple"
                className="rounded-3xl border border-[#E7E0EF] shadow-md aspect-[16/10] lg:aspect-[4/4]"
              />
            </div>
          </div>
        </section>

        {/* Visual Feature Cards */}
        <section id="features" className="bg-white border-y border-[#E7E0EF] py-12 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="mb-8">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#252238]">
                Designed Like a Calm Mobile App
              </h2>
              <p className="text-[#5B5366] text-base mt-1">
                Visual cards, large buttons, and privacy controlled by the elder.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-5">
              <article className="bg-[#FAF9F6] border border-[#E7E0EF] rounded-3xl overflow-hidden flex flex-col">
                <CarePhoto photoKey="homeRoutine" className="aspect-[16/10] border-b border-[#E7E0EF]" />
                <div className="p-5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#00897B] mb-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Medicines &amp; Vitals</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#252238]">
                    One-Tap Doses &amp; Health Cards
                  </h3>
                  <p className="text-[#5B5366] text-sm mt-1">
                    Mark medicines taken, track BP, glucose, oxygen, and view easy trend graphs.
                  </p>
                </div>
              </article>

              <article className="bg-[#FAF9F6] border border-[#E7E0EF] rounded-3xl overflow-hidden flex flex-col">
                <CarePhoto photoKey="familyConnection" className="aspect-[16/10] border-b border-[#E7E0EF]" />
                <div className="p-5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#6A1B9A] mb-1.5">
                    <HeartHandshake className="w-4 h-4" />
                    <span>Consent-First Family Link</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#252238]">
                    Connected by Unique Code
                  </h3>
                  <p className="text-[#5B5366] text-sm mt-1">
                    Choose exactly which health sections each relative can view, and revoke anytime.
                  </p>
                </div>
              </article>

              <article className="bg-[#FAF9F6] border border-[#E7E0EF] rounded-3xl overflow-hidden flex flex-col">
                <CarePhoto photoKey="eyeHealthBanner" className="aspect-[16/10] border-b border-[#E7E0EF]" />
                <div className="p-5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#00897B] mb-1.5">
                    <Eye className="w-4 h-4" />
                    <span>Eye Care &amp; AI Assistant</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#252238]">
                    Eye Records &amp; Care Companion 360°
                  </h3>
                  <p className="text-[#5B5366] text-sm mt-1">
                    Store prescriptions, lab reports, and get plain-language explanations anytime.
                  </p>
                </div>
              </article>

              <article className="bg-[#FAF9F6] border border-[#E7E0EF] rounded-3xl overflow-hidden flex flex-col">
                <CarePhoto photoKey="activeSenior" className="aspect-[16/10] border-b border-[#E7E0EF]" />
                <div className="p-5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#D32F2F] mb-1.5">
                    <PhoneCall className="w-4 h-4" />
                    <span>Emergency Readiness</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#252238]">
                    Instant 112 &amp; Health Card
                  </h3>
                  <p className="text-[#5B5366] text-sm mt-1">
                    One-tap 112 emergency call, saved family numbers, and printable health card.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#252238] mb-6">
            3 Simple Steps to Connect
          </h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              {
                num: '01',
                title: 'Open Your Portal',
                desc: 'Senior opens User Portal; relative opens Family Portal using the same link.',
                bg: 'bg-[#EDE0F7] text-[#6A1B9A]',
              },
              {
                num: '02',
                title: 'Share Unique Code',
                desc: 'Family taps Generate Unique Code and sends it via WhatsApp or phone call.',
                bg: 'bg-[#E8F5E9] text-[#00897B]',
              },
              {
                num: '03',
                title: 'Accept & Sync Live',
                desc: 'Senior enters the code, selects permissions, and taps Accept.',
                bg: 'bg-[#E3F2FD] text-[#1565C0]',
              },
            ].map((step) => (
              <div key={step.num} className="app-card p-5 space-y-3">
                <span className={`inline-flex items-center justify-center w-10 h-10 rounded-2xl font-mono-num font-bold text-sm ${step.bg}`}>
                  {step.num}
                </span>
                <h3 className="font-display text-lg font-extrabold text-[#252238]">{step.title}</h3>
                <p className="text-sm text-[#5B5366]">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Know Your Founder */}
        <section id="founder" className="bg-white border-y border-[#E7E0EF] py-12 sm:py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="grid md:grid-cols-12 gap-6 sm:gap-8 items-center">
              <div className="md:col-span-5">
                <CarePhoto
                  photoKey="founderPortrait"
                  className="rounded-3xl border border-[#E7E0EF] aspect-square"
                  imgClassName="object-[50%_10%] scale-125"
                />
              </div>
              <div className="md:col-span-7 space-y-4">
                <p className="text-sm font-bold text-[#9E7C14]">Know Your Founder</p>
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#252238]">
                    Dr. Manju T. Lalwani
                  </h2>
                  <p className="text-[#6A1B9A] font-bold text-base">
                    Senior Eye Specialist &amp; Surgeon
                  </p>
                </div>
                <p className="text-[#5B5366] text-base leading-relaxed">
                  Created from decades of caring for elderly patients and supporting their families living across cities, Senior Citizen Care 360° makes daily health calm, dignified, and connected.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onStartAuth('senior')}
                    className="min-h-[48px] px-5 rounded-2xl bg-[#6A1B9A] text-white font-bold text-sm hover:bg-[#4A148C]"
                  >
                    Create Free Account
                  </button>
                  <button
                    type="button"
                    onClick={onOpenDemo}
                    className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-2xl border border-[#E7E0EF] text-[#252238] font-bold text-sm hover:bg-[#FAF9F6]"
                  >
                    <Sparkles className="w-4 h-4 text-[#00897B]" />
                    Explore Demo
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Membership Plans */}
        <section id="membership" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#252238]">
              Simple Membership Plans
            </h2>
            <p className="text-[#5B5366] text-sm sm:text-base mt-1">
              Start free anytime. Emergency contacts and saved records always remain accessible.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-3xl p-5 flex flex-col justify-between border ${
                  plan.highlighted
                    ? 'bg-[#F7F2FC] border-2 border-[#6A1B9A] shadow-sm'
                    : 'bg-white border-[#E7E0EF]'
                }`}
              >
                <div>
                  <p className="text-xs font-semibold text-[#5B5366]">{plan.audience}</p>
                  <h3 className="font-display text-xl font-extrabold text-[#252238] mt-0.5">
                    {plan.name}
                  </h3>
                  <p className="font-mono-num text-2xl font-bold text-[#6A1B9A] mt-2 mb-4">
                    {plan.price}
                  </p>
                  <ul className="space-y-2 text-sm text-[#252238] mb-5">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#00897B] shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => onStartAuth('senior')}
                  className={`w-full min-h-[46px] rounded-2xl font-bold text-sm transition-colors ${
                    plan.highlighted
                      ? 'bg-[#6A1B9A] text-white hover:bg-[#4A148C]'
                      : 'bg-[#FAF9F6] border border-[#E7E0EF] text-[#252238] hover:bg-[#EDE0F7]/50'
                  }`}
                >
                  Choose {plan.name}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Concise Collapsible FAQs */}
        <section id="faqs" className="bg-white border-t border-[#E7E0EF] py-12 sm:py-16">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#252238] mb-6">
              Common Questions
            </h2>
            <div className="divide-y divide-[#E7E0EF] border-y border-[#E7E0EF]">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full min-h-[54px] py-3.5 flex items-center justify-between gap-4 text-left font-display font-bold text-base text-[#252238]"
                    >
                      <span>{item.q}</span>
                      {isOpen ? (
                        <ChevronUp className="w-5 h-5 text-[#6A1B9A] shrink-0" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-[#5B5366] shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="pb-4 text-[#5B5366] text-sm sm:text-base leading-relaxed">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-[#FAF9F6] border-t border-[#E7E0EF] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="flex items-center gap-2.5">
            <AppLogoMark size="sm" />
            <div>
              <p className="font-display font-extrabold text-base text-[#4A148C]">
                Senior Citizen Care 360°
              </p>
              <p className="text-xs text-[#5B5366]">Even When You Are Far, Care Is Always Near.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#5B5366]">
            <button type="button" onClick={() => onOpenLegal('privacy')} className="hover:text-[#6A1B9A]">
              Privacy Policy
            </button>
            <button type="button" onClick={() => onOpenLegal('terms')} className="hover:text-[#6A1B9A]">
              Terms
            </button>
            <button type="button" onClick={() => onOpenLegal('disclaimer')} className="hover:text-[#6A1B9A]">
              Medical Disclaimer
            </button>
            <button type="button" onClick={() => onOpenLegal('deletion')} className="hover:text-[#6A1B9A]">
              Data Deletion
            </button>
            <button type="button" onClick={() => onOpenLegal('contact')} className="hover:text-[#6A1B9A]">
              Contact
            </button>
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-5 pt-5 border-t border-[#E7E0EF] text-xs text-[#5B5366] flex flex-wrap justify-between gap-2">
          <span>© {new Date().getFullYear()} Senior Citizen Care 360°.</span>
          <span>Health organization &amp; family coordination tool. Not for emergency dispatch or medical diagnosis.</span>
        </div>
      </footer>
    </div>
  );
}
