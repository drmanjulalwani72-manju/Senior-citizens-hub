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
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CarePhoto } from './CarePhoto';
import type { LegalDocType } from './LegalModal';

interface LandingPageProps {
  onStartAuth: (intentRole?: 'senior' | 'family') => void;
  onOpenDemo: () => void;
  onOpenLegal: (doc: LegalDocType) => void;
}

const FAQS = [
  {
    q: 'Who is Senior Citizen Care 360° built for?',
    a: 'It is built exclusively for senior citizens and their trusted family members—no hospital or third-party portals.',
  },
  {
    q: 'Can my children see my records without asking?',
    a: 'Never. You invite them with a 7-day code, pick exactly what they can see, and can revoke access in one tap.',
  },
  {
    q: 'Is it easy for elders who are not comfortable with apps?',
    a: 'Yes. Turn on Easy Mode for six extra-large tiles, bigger text sizes, high contrast, and Read-Aloud voice support.',
  },
  {
    q: 'Does this replace our family doctor or ambulance?',
    a: 'No. It organizes daily health and gives one-tap 112 calling, but always consult your doctor for medical care.',
  },
];

const PLANS = [
  {
    name: 'Basic',
    price: 'Free',
    audience: 'For getting started',
    features: ['1 senior profile', '1 linked family member', 'Daily check-in & medicines', 'Emergency 112 & contacts'],
    highlighted: false,
  },
  {
    name: 'Care Plus',
    price: '₹299/mo',
    audience: 'For active daily tracking',
    features: ['Extra family connections', 'BP & sugar trend charts', 'Appointments & eye care', 'Weekly care summary'],
    highlighted: false,
  },
  {
    name: 'Care Premium',
    price: '₹599/mo',
    audience: 'For full AI & wellness care',
    features: ['Care Companion 360° AI', 'AI weekly family reports', 'Expanded health tracking', 'Priority care reminders'],
    highlighted: true,
  },
  {
    name: 'Family Care',
    price: '₹999/mo',
    audience: 'For multiple elderly parents',
    features: ['Up to 4 senior profiles', 'Multiple family members', 'Unified family switcher', 'All Care Premium features'],
    highlighted: false,
  },
];

export function LandingPage({ onStartAuth, onOpenDemo, onOpenLegal }: LandingPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1F1B24]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E5DFEC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display font-bold text-lg sm:text-xl text-[#6A1B9A] tracking-tight whitespace-nowrap shrink-0"
          >
            Senior Citizen Care 360°
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5B5366]">
            <a href="#features" className="hover:text-[#6A1B9A] transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#6A1B9A] transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#membership" className="hover:text-[#6A1B9A] transition-colors whitespace-nowrap shrink-0">
              Membership
            </a>
            <a href="#founder" className="hover:text-[#6A1B9A] transition-colors whitespace-nowrap shrink-0">
              Founder
            </a>
            <a href="#faqs" className="hover:text-[#6A1B9A] transition-colors whitespace-nowrap shrink-0">
              FAQs
            </a>
          </nav>

          <button
            type="button"
            onClick={() => onStartAuth()}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#6A1B9A] text-white text-sm font-semibold hover:bg-[#53147A] transition-colors whitespace-nowrap shrink-0"
          >
            Sign In with Google
          </button>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-16 lg:pt-14 lg:pb-20">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#00897B] mb-3">
                Even When You Are Far, Care Is Always Near.
              </p>
              <h1 className="font-display font-bold text-[clamp(2.1rem,3.8vw,3.25rem)] leading-[1.12] tracking-tight text-[#1F1B24] mb-4">
                Your Parents May Be Miles Away. Your Care Doesn&apos;t Have to Be.
              </h1>
              <p className="text-lg text-[#5B5366] leading-relaxed mb-7 max-w-xl">
                A simple daily companion that helps seniors stay independent and keeps family calmly informed.
              </p>

              <div className="flex flex-wrap items-center gap-3 mb-5">
                <button
                  type="button"
                  onClick={() => onStartAuth('senior')}
                  className="inline-flex items-center justify-center gap-2 min-h-[52px] px-6 py-3 rounded-xl bg-[#6A1B9A] text-white font-semibold text-base hover:bg-[#53147A] transition-colors whitespace-nowrap"
                >
                  Register for Free
                  <ArrowRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={onOpenDemo}
                  className="inline-flex items-center justify-center gap-2 min-h-[52px] px-6 py-3 rounded-xl bg-white border border-[#E5DFEC] text-[#1F1B24] font-semibold text-base hover:bg-[#F7F2FC] transition-colors whitespace-nowrap"
                >
                  <Play className="w-4 h-4 text-[#6A1B9A]" />
                  Try Live Demo
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#5B5366]">
                <button
                  type="button"
                  onClick={() => onStartAuth('family')}
                  className="font-medium text-[#6A1B9A] hover:underline"
                >
                  Register as a Family Member
                </button>
                <span aria-hidden="true">·</span>
                <span>Google Sign-In</span>
                <span aria-hidden="true">·</span>
                <span>Private Firebase Storage</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <CarePhoto
                photoKey="heroCouple"
                className="rounded-2xl border border-[#E5DFEC] aspect-[16/10] lg:aspect-auto lg:h-full"
              />
            </div>
          </div>
        </section>

        {/* Core Visual Feature Blocks (4 clean photographic stories, zero heavy text) */}
        <section id="features" className="bg-white border-y border-[#E5DFEC] py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-3xl font-bold text-[#1F1B24] mb-2">
                Everything Important, Made Effortless
              </h2>
              <p className="text-[#5B5366] text-base">
                Big buttons, clear numbers, and privacy you control.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              <article className="bg-[#FAF9F6] border border-[#E5DFEC] rounded-2xl overflow-hidden flex flex-col">
                <CarePhoto photoKey="homeRoutine" className="aspect-[4/3] border-b border-[#E5DFEC]" />
                <div className="p-6">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#00897B] mb-2">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Daily Health & Medicines</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#1F1B24] mb-2">
                    One-Tap Medicines & Vitals
                  </h3>
                  <p className="text-[#5B5366] text-base">
                    Tick off morning and evening doses, log blood pressure or sugar in seconds, and view simple trend charts.
                  </p>
                </div>
              </article>

              <article className="bg-[#FAF9F6] border border-[#E5DFEC] rounded-2xl overflow-hidden flex flex-col">
                <CarePhoto photoKey="familyConnection" className="aspect-[4/3] border-b border-[#E5DFEC]" />
                <div className="p-6">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#6A1B9A] mb-2">
                    <HeartHandshake className="w-4 h-4" />
                    <span>Consent-First Family Link</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#1F1B24] mb-2">
                    Connected Without Intrusion
                  </h3>
                  <p className="text-[#5B5366] text-base">
                    Invite sons, daughters, or relatives with a secure code, pick what they can see, and stay close from any city.
                  </p>
                </div>
              </article>

              <article className="bg-[#FAF9F6] border border-[#E5DFEC] rounded-2xl overflow-hidden flex flex-col">
                <CarePhoto photoKey="eyeHealthBanner" className="aspect-[16/9] border-b border-[#E5DFEC]" />
                <div className="p-6">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#00897B] mb-2">
                    <Eye className="w-4 h-4" />
                    <span>Specialist Eye Care & AI Guidance</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#1F1B24] mb-2">
                    Eye Records & Care Companion 360°
                  </h3>
                  <p className="text-[#5B5366] text-base">
                    Keep spectacle prescriptions, eye drops, and check-up dates handy, plus ask simple health questions anytime.
                  </p>
                </div>
              </article>

              <article className="bg-[#FAF9F6] border border-[#E5DFEC] rounded-2xl overflow-hidden flex flex-col">
                <CarePhoto photoKey="activeSenior" className="aspect-[4/3] border-b border-[#E5DFEC]" />
                <div className="p-6">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#D32F2F] mb-2">
                    <PhoneCall className="w-4 h-4" />
                    <span>Emergency Readiness</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#1F1B24] mb-2">
                    One-Tap 112 & Printable Health Card
                  </h3>
                  <p className="text-[#5B5366] text-base">
                    Reach 112 or saved family numbers immediately—even offline—and print a clean Emergency Health Card.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="font-display text-3xl font-bold text-[#1F1B24] mb-10">
            Start in Three Simple Steps
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                num: '01',
                title: 'Sign in with Google',
                desc: 'No new passwords to remember. Use your existing Google account safely.',
              },
              {
                num: '02',
                title: 'Pick Your Role',
                desc: 'Choose Senior Citizen or Family Member and finish setup in under two minutes.',
              },
              {
                num: '03',
                title: 'Share With Consent',
                desc: 'Generate a 7-day family code whenever you are ready to connect loved ones.',
              },
            ].map((step) => (
              <div key={step.num} className="bg-white border border-[#E5DFEC] rounded-2xl p-6">
                <p className="font-mono-num text-sm font-semibold text-[#6A1B9A] mb-3">{step.num}.</p>
                <h3 className="font-display text-xl font-bold text-[#1F1B24] mb-2">{step.title}</h3>
                <p className="text-[#5B5366] text-base">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Know Your Founder */}
        <section id="founder" className="bg-white border-y border-[#E5DFEC] py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="grid md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-5">
                <CarePhoto
                  photoKey="founderPortrait"
                  className="rounded-2xl border border-[#E5DFEC] aspect-[4/4]"
                  imgClassName="object-[50%_10%] scale-125"
                />
              </div>
              <div className="md:col-span-7">
                <p className="text-sm font-semibold text-[#9E7C14] mb-2">Know Your Founder</p>
                <h2 className="font-display text-3xl font-bold text-[#1F1B24] mb-1">
                  Dr. Manju T. Lalwani
                </h2>
                <p className="text-[#6A1B9A] font-medium text-base mb-5">
                  Senior Eye Specialist &amp; Surgeon
                </p>
                <p className="text-[#5B5366] text-lg leading-relaxed mb-6">
                  After decades of caring for elderly patients and speaking with their anxious children living across cities and countries, Dr. Lalwani created Senior Citizen Care 360° to make everyday health simple, dignified, and reassuring.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onStartAuth()}
                    className="min-h-[48px] px-6 py-3 rounded-xl bg-[#6A1B9A] text-white font-semibold hover:bg-[#53147A] transition-colors"
                  >
                    Create Free Account
                  </button>
                  <button
                    type="button"
                    onClick={onOpenDemo}
                    className="inline-flex items-center gap-2 min-h-[48px] px-5 py-3 rounded-xl border border-[#E5DFEC] text-[#1F1B24] font-semibold hover:bg-[#FAF9F6] transition-colors"
                  >
                    <Sparkles className="w-4 h-4 text-[#00897B]" />
                    Explore Demo Dashboard
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Membership Plans */}
        <section id="membership" className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-3xl font-bold text-[#1F1B24] mb-2">
              Simple Membership Plans
            </h2>
            <p className="text-[#5B5366] text-base">
              Start free anytime. Emergency contacts and personal health records always stay accessible.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl p-6 flex flex-col justify-between border ${
                  plan.highlighted
                    ? 'bg-[#F7F2FC] border-[#6A1B9A]'
                    : 'bg-white border-[#E5DFEC]'
                }`}
              >
                <div>
                  <p className="text-sm text-[#5B5366] mb-1">{plan.audience}</p>
                  <h3 className="font-display text-xl font-bold text-[#1F1B24]">{plan.name}</h3>
                  <p className="font-mono-num text-2xl font-bold text-[#6A1B9A] mt-2 mb-5">
                    {plan.price}
                  </p>
                  <ul className="space-y-2.5 text-sm text-[#1F1B24] mb-6">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#00897B] shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => onStartAuth()}
                  className={`w-full min-h-[46px] rounded-xl font-semibold text-sm transition-colors ${
                    plan.highlighted
                      ? 'bg-[#6A1B9A] text-white hover:bg-[#53147A]'
                      : 'bg-[#FAF9F6] border border-[#E5DFEC] text-[#1F1B24] hover:bg-[#EDE0F7]/50'
                  }`}
                >
                  Choose {plan.name}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Concise Collapsible FAQs */}
        <section id="faqs" className="bg-white border-t border-[#E5DFEC] py-16">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <h2 className="font-display text-3xl font-bold text-[#1F1B24] mb-8">
              Common Questions
            </h2>
            <div className="divide-y divide-[#E5DFEC] border-y border-[#E5DFEC]">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full min-h-[56px] py-4 flex items-center justify-between gap-4 text-left font-display font-semibold text-base sm:text-lg text-[#1F1B24]"
                    >
                      <span>{item.q}</span>
                      {isOpen ? (
                        <ChevronUp className="w-5 h-5 text-[#6A1B9A] shrink-0" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-[#5B5366] shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="pb-4 text-[#5B5366] text-base leading-relaxed">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-[#FAF9F6] border-t border-[#E5DFEC] py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <p className="font-display font-bold text-lg text-[#6A1B9A]">Senior Citizen Care 360°</p>
            <p className="text-sm text-[#5B5366]">Even When You Are Far, Care Is Always Near.</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#5B5366]">
            <button type="button" onClick={() => onOpenLegal('privacy')} className="hover:text-[#6A1B9A]">
              Privacy Policy
            </button>
            <button type="button" onClick={() => onOpenLegal('terms')} className="hover:text-[#6A1B9A]">
              Terms &amp; Conditions
            </button>
            <button type="button" onClick={() => onOpenLegal('disclaimer')} className="hover:text-[#6A1B9A]">
              Medical Disclaimer
            </button>
            <button type="button" onClick={() => onOpenLegal('deletion')} className="hover:text-[#6A1B9A]">
              Data Deletion
            </button>
            <button type="button" onClick={() => onOpenLegal('contact')} className="hover:text-[#6A1B9A]">
              Contact Us
            </button>
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-6 pt-6 border-t border-[#E5DFEC] text-xs text-[#5B5366] flex flex-wrap justify-between gap-2">
          <span>© {new Date().getFullYear()} Senior Citizen Care 360°. All rights reserved.</span>
          <span>Health organization &amp; family coordination tool. Not a replacement for emergency services or medical diagnosis.</span>
        </div>
      </footer>
    </div>
  );
}
