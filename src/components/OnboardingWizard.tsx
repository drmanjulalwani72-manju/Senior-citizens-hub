import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, HeartHandshake, User } from 'lucide-react';
import { calculateAge } from '../lib/careStore';
import type { LivingArrangement, SeniorProfile, UserRole } from '../types/care';
import type { LegalDocType } from './LegalModal';

interface OnboardingWizardProps {
  defaultName: string;
  initialRole?: UserRole;
  onComplete: (data: {
    role: UserRole;
    displayName: string;
    seniorProfile?: Omit<SeniorProfile, 'seniorId' | 'ownerUid' | 'createdAt' | 'updatedAt'>;
  }) => Promise<void>;
  onOpenLegal: (doc: LegalDocType) => void;
}

const LIVING_OPTIONS: LivingArrangement[] = [
  'Living alone',
  'Living with spouse',
  'Living with children',
  'Living with other family',
  'Other',
];

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-', 'Not sure'];

const COMMON_CONDITIONS = [
  'Hypertension',
  'Diabetes mellitus',
  'Heart disease',
  'Thyroid disorders',
  'Arthritis',
  'Glaucoma',
  'Cataract',
  'Osteoporosis',
  'Asthma / COPD',
];

export function OnboardingWizard({
  defaultName,
  initialRole,
  onComplete,
  onOpenLegal,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [role, setRole] = useState<UserRole>(initialRole || 'senior');
  const [consentChecked, setConsentChecked] = useState(false);

  const [fullName, setFullName] = useState(defaultName);
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [city, setCity] = useState('');
  const [mobile, setMobile] = useState('');
  const [livingArrangement, setLivingArrangement] = useState<LivingArrangement>('Living alone');

  const [bloodGroup, setBloodGroup] = useState('');
  const [conditions, setConditions] = useState<string[]>([]);
  const [allergies, setAllergies] = useState('');
  const [primaryContactName, setPrimaryContactName] = useState('');
  const [primaryContactPhone, setPrimaryContactPhone] = useState('');
  const [preferredHospital, setPreferredHospital] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const computedAge = calculateAge(dateOfBirth);

  const toggleCondition = (item: string) => {
    setConditions((prev) =>
      prev.includes(item) ? prev.filter((c) => c !== item) : [...prev, item]
    );
  };

  const handleFinish = async () => {
    setError(null);
    if (!fullName.trim()) {
      setError('Please enter your name.');
      return;
    }
    setSaving(true);
    try {
      await onComplete({
        role,
        displayName: fullName.trim(),
        seniorProfile:
          role === 'senior'
            ? {
                fullName: fullName.trim(),
                dateOfBirth: dateOfBirth || undefined,
                city: city || undefined,
                mobile: mobile || undefined,
                livingArrangement,
                bloodGroup: bloodGroup && bloodGroup !== 'Not sure' ? bloodGroup : undefined,
                medicalConditions: conditions,
                allergies: allergies || undefined,
                primaryContactName: primaryContactName || undefined,
                primaryContactPhone: primaryContactPhone || undefined,
                preferredHospital: preferredHospital || undefined,
                hydrationTargetMl: 2000,
              }
            : undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-xl w-full bg-white border border-[#E5DFEC] rounded-2xl p-6 sm:p-8">
        <div className="flex items-center justify-between mb-6">
          <span className="font-display font-bold text-[#6A1B9A]">Senior Citizen Care 360°</span>
          <span className="font-mono-num text-sm text-[#5B5366]">
            Step {step} of {role === 'family' ? 1 : 3}
          </span>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-[#D32F2F]/10 border border-[#D32F2F]/30 text-sm text-[#9B1C1C]">
            {error}
          </div>
        )}

        {step === 1 && (
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1B24] mb-2">
              How will you use this app?
            </h1>
            <p className="text-[#5B5366] text-base mb-6">
              Pick one option below. You can keep everything simple and private.
            </p>

            <div className="grid sm:grid-cols-2 gap-4 mb-6">
              <button
                type="button"
                onClick={() => setRole('senior')}
                className={`p-5 rounded-2xl border-2 text-left transition-colors ${
                  role === 'senior'
                    ? 'border-[#6A1B9A] bg-[#F7F2FC]'
                    : 'border-[#E5DFEC] bg-white hover:bg-[#FAF9F6]'
                }`}
              >
                <User className="w-7 h-7 text-[#6A1B9A] mb-3" />
                <p className="font-display font-bold text-lg text-[#1F1B24] mb-1">
                  Senior Citizen
                </p>
                <p className="text-sm text-[#5B5366]">
                  Track my own medicines, health, and invite my family.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRole('family')}
                className={`p-5 rounded-2xl border-2 text-left transition-colors ${
                  role === 'family'
                    ? 'border-[#6A1B9A] bg-[#F7F2FC]'
                    : 'border-[#E5DFEC] bg-white hover:bg-[#FAF9F6]'
                }`}
              >
                <HeartHandshake className="w-7 h-7 text-[#00897B] mb-3" />
                <p className="font-display font-bold text-lg text-[#1F1B24] mb-1">
                  Family Member
                </p>
                <p className="text-sm text-[#5B5366]">
                  Stay connected with my elderly parents with their consent.
                </p>
              </button>
            </div>

            {role === 'family' && (
              <div className="mb-5">
                <label className="block text-sm font-medium text-[#1F1B24] mb-1.5">
                  Your Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] bg-white text-base"
                  placeholder="Enter your name"
                />
              </div>
            )}

            <label className="flex items-start gap-3 p-4 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC] cursor-pointer mb-6">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-1 w-5 h-5 accent-[#6A1B9A] shrink-0"
              />
              <span className="text-sm text-[#1F1B24] leading-relaxed">
                I agree to the{' '}
                <button type="button" onClick={() => onOpenLegal('privacy')} className="text-[#6A1B9A] underline">
                  Privacy Policy
                </button>{' '}
                and understand this app is a health organizer, not a medical service (
                <button type="button" onClick={() => onOpenLegal('disclaimer')} className="text-[#6A1B9A] underline">
                  Medical Disclaimer
                </button>
                ).
              </span>
            </label>

            <button
              type="button"
              disabled={!consentChecked || saving}
              onClick={() => (role === 'family' ? handleFinish() : setStep(2))}
              className="w-full min-h-[52px] rounded-xl bg-[#6A1B9A] text-white font-semibold text-base hover:bg-[#53147A] disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
            >
              {role === 'family'
                ? saving
                  ? 'Opening Dashboard...'
                  : 'Open Family Dashboard'
                : 'Continue'}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {step === 2 && (
          <div>
            <h1 className="font-display text-2xl font-bold text-[#1F1B24] mb-2">
              About You
            </h1>
            <p className="text-[#5B5366] text-base mb-6">
              Just a few basics. You can skip anything optional.
            </p>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-[#1F1B24] mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#1F1B24] mb-1.5">
                    Date of Birth {computedAge !== null && <span className="text-[#00897B]">({computedAge} yrs)</span>}
                  </label>
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1F1B24] mb-1.5">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Pune"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1F1B24] mb-1.5">Mobile Number (Optional)</label>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+91 98..."
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1F1B24] mb-2">Living Arrangement</label>
                <div className="flex flex-wrap gap-2">
                  {LIVING_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setLivingArrangement(opt)}
                      className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-medium transition-colors ${
                        livingArrangement === opt
                          ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                          : 'bg-white text-[#1F1B24] border-[#E5DFEC] hover:bg-[#FAF9F6]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-[48px] px-5 rounded-xl border border-[#E5DFEC] font-semibold text-[#1F1B24] inline-flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="min-h-[48px] px-6 rounded-xl bg-[#6A1B9A] text-white font-semibold inline-flex items-center gap-2 hover:bg-[#53147A]"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h1 className="font-display text-2xl font-bold text-[#1F1B24] mb-2">
              Emergency &amp; Health Notes
            </h1>
            <p className="text-[#5B5366] text-base mb-6">
              Optional—add now or update anytime later in Settings.
            </p>

            <div className="space-y-4 mb-6">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#1F1B24] mb-1.5">
                    Emergency Contact Name
                  </label>
                  <input
                    type="text"
                    value={primaryContactName}
                    onChange={(e) => setPrimaryContactName(e.target.value)}
                    placeholder="e.g. Son / Daughter"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1F1B24] mb-1.5">
                    Emergency Contact Phone
                  </label>
                  <input
                    type="tel"
                    value={primaryContactPhone}
                    onChange={(e) => setPrimaryContactPhone(e.target.value)}
                    placeholder="+91 ..."
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1F1B24] mb-2">Blood Group</label>
                <div className="flex flex-wrap gap-2">
                  {BLOOD_GROUPS.map((bg) => (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => setBloodGroup(bg)}
                      className={`min-h-[44px] px-3.5 rounded-xl border text-sm font-semibold ${
                        bloodGroup === bg
                          ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                          : 'bg-white text-[#1F1B24] border-[#E5DFEC]'
                      }`}
                    >
                      {bg}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1F1B24] mb-2">
                  Existing Conditions (Tap any that apply)
                </label>
                <div className="flex flex-wrap gap-2">
                  {COMMON_CONDITIONS.map((c) => {
                    const active = conditions.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => toggleCondition(c)}
                        className={`min-h-[44px] px-3.5 rounded-xl border text-sm font-medium inline-flex items-center gap-1.5 ${
                          active
                            ? 'bg-[#00897B] text-white border-[#00897B]'
                            : 'bg-white text-[#1F1B24] border-[#E5DFEC]'
                        }`}
                      >
                        {active && <Check className="w-4 h-4" />}
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#1F1B24] mb-1.5">Allergies (Optional)</label>
                  <input
                    type="text"
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                    placeholder="e.g. Penicillin or None"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1F1B24] mb-1.5">Preferred Hospital</label>
                  <input
                    type="text"
                    value={preferredHospital}
                    onChange={(e) => setPreferredHospital(e.target.value)}
                    placeholder="Hospital name"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="min-h-[48px] px-5 rounded-xl border border-[#E5DFEC] font-semibold text-[#1F1B24] inline-flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleFinish}
                className="min-h-[50px] px-6 rounded-xl bg-[#6A1B9A] text-white font-semibold inline-flex items-center gap-2 hover:bg-[#53147A] disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Finish & Open Dashboard'}
                <Check className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
