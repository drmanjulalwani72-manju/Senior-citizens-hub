import { useState } from 'react';
import { CheckCircle2, CreditCard, Download, Globe, LogOut, Smartphone, Trash2 } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import type {
  LivingArrangement,
  MembershipPlanKey,
  SeniorDataset,
  SeniorProfile,
  TextSize,
  UserRole,
} from '../../types/care';
import { DateOfBirthInput } from '../DateOfBirthInput';
import { PWAInstallButton } from '../PWAInstallButton';

interface SettingsPanelProps {
  role: UserRole;
  displayName: string;
  email: string;
  membershipPlan?: MembershipPlanKey;
  dataset: SeniorDataset;
  isDemo: boolean;
  getIdToken?: () => Promise<string | null>;
  onSaveProfile?: (
    input: Omit<SeniorProfile, 'seniorId' | 'ownerUid' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onSyncPreferences?: (prefs: {
    easyMode?: boolean;
    textSize?: TextSize;
    highContrast?: boolean;
    membershipPlan?: MembershipPlanKey;
  }) => Promise<void>;
  onRequestAccountDeletion?: () => Promise<void>;
  onSignOut: () => void;
}

export function SettingsPanel({
  role,
  displayName,
  email,
  membershipPlan = 'basic',
  dataset,
  isDemo,
  getIdToken,
  onSaveProfile,
  onSyncPreferences,
  onRequestAccountDeletion,
  onSignOut,
}: SettingsPanelProps) {
  const { easyMode, setEasyMode, textSize, setTextSize, highContrast, setHighContrast } =
    useAccessibility();

  const p = dataset.profile;
  const [fullName, setFullName] = useState(p?.fullName || displayName);
  const [dateOfBirth, setDateOfBirth] = useState(p?.dateOfBirth || '');
  const [city, setCity] = useState(p?.city || '');
  const [livingArrangement, setLivingArrangement] = useState<LivingArrangement>(
    p?.livingArrangement || 'Living alone'
  );
  const [bloodGroup, setBloodGroup] = useState(p?.bloodGroup || '');
  const [allergies, setAllergies] = useState(p?.allergies || '');
  const [primaryContactName, setPrimaryContactName] = useState(p?.primaryContactName || '');
  const [primaryContactPhone, setPrimaryContactPhone] = useState(p?.primaryContactPhone || '');
  const [secondaryContactName, setSecondaryContactName] = useState(p?.secondaryContactName || '');
  const [secondaryContactPhone, setSecondaryContactPhone] = useState(p?.secondaryContactPhone || '');
  const [preferredHospital, setPreferredHospital] = useState(p?.preferredHospital || '');
  const [treatingPhysician, setTreatingPhysician] = useState(p?.treatingPhysician || '');
  const [fluidRestricted, setFluidRestricted] = useState(Boolean(p?.fluidRestricted));

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [activePlan, setActivePlan] = useState<MembershipPlanKey>(membershipPlan);
  const [billingNote, setBillingNote] = useState<string | null>(null);
  const [billingBusy, setBillingBusy] = useState(false);
  const [deletionConfirm, setDeletionConfirm] = useState(false);
  const [deletionSubmitted, setDeletionSubmitted] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveProfile) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      await onSaveProfile({
        fullName: fullName.trim() || displayName,
        dateOfBirth: dateOfBirth || undefined,
        city: city.trim() || undefined,
        mobile: p?.mobile,
        livingArrangement,
        bloodGroup: bloodGroup.trim() || undefined,
        medicalConditions: p?.medicalConditions || [],
        allergies: allergies.trim() || undefined,
        primaryContactName: primaryContactName.trim() || undefined,
        primaryContactPhone: primaryContactPhone.trim() || undefined,
        secondaryContactName: secondaryContactName.trim() || undefined,
        secondaryContactPhone: secondaryContactPhone.trim() || undefined,
        preferredHospital: preferredHospital.trim() || undefined,
        treatingPhysician: treatingPhysician.trim() || undefined,
        hydrationTargetMl: p?.hydrationTargetMl || 2000,
        fluidRestricted,
      });
      setSavedMsg('Profile and emergency contacts saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleSelectPlan = async (planKey: MembershipPlanKey) => {
    setBillingNote(null);
    if (planKey === 'basic') {
      setActivePlan('basic');
      await onSyncPreferences?.({ membershipPlan: 'basic' });
      setBillingNote('Basic (Free) plan is active.');
      return;
    }
    if (isDemo) {
      setBillingNote('Live Razorpay test checkout is disabled in Demo Mode. Sign in with Google to test.');
      return;
    }
    setBillingBusy(true);
    try {
      const token = getIdToken ? await getIdToken() : null;
      const res = await fetch('/api/payments/razorpay-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ planKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBillingNote(data.message || 'Could not start Razorpay test checkout.');
        return;
      }
      if (!data.configured) {
        setBillingNote(
          data.message ||
            'Razorpay test keys are not configured on this server yet. Emergency contacts and personal health records remain fully available on Basic.'
        );
        return;
      }
      setBillingNote(`Razorpay Test Order created (${data.orderId}) for ₹${data.amount / 100}/month.`);
    } catch {
      setBillingNote('Could not reach payment service. Personal records and Emergency 112 remain available.');
    } finally {
      setBillingBusy(false);
    }
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(dataset, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `senior-citizen-care-360-export.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleEasy = () => {
    const next = !easyMode;
    setEasyMode(next);
    void onSyncPreferences?.({ easyMode: next });
  };

  const changeTextSize = (size: TextSize) => {
    setTextSize(size);
    void onSyncPreferences?.({ textSize: size });
  };

  const toggleContrast = () => {
    const next = !highContrast;
    setHighContrast(next);
    void onSyncPreferences?.({ highContrast: next });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[26px] sm:text-3xl font-extrabold text-[#252238]">Settings</h1>
        <p className="text-[#5B5366] text-sm sm:text-base">
          Install as a mobile app, adjust text size, or update emergency contacts.
        </p>
      </div>

      {/* Install Mobile App (PWA) */}
      <div className="app-card p-5 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#EDE0F7] text-[#6A1B9A] flex items-center justify-center shrink-0">
            <Smartphone className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#252238]">
              Install Mobile App (PWA)
            </h2>
            <p className="text-xs sm:text-sm text-[#5B5366]">
              Add Senior Citizen Care 360° to your Android or iPhone home screen for full-screen one-tap access.
            </p>
          </div>
        </div>
        <PWAInstallButton variant="card" />
      </div>

      {/* Accessibility Preferences */}
      <div className="app-card p-5 space-y-5">
        <h2 className="font-display text-xl font-extrabold text-[#252238]">Display &amp; Comfort</h2>

        {role === 'senior' && (
          <div className="flex flex-wrap items-center justify-between gap-4 py-2 border-b border-[#E7E0EF]">
            <div>
              <p className="font-bold text-[#252238]">Senior Easy Mode</p>
              <p className="text-sm text-[#5B5366]">
                Shows 6 extra-large buttons on Home for effortless daily taps.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleEasy}
              className={`min-h-[46px] px-5 rounded-2xl font-bold text-sm border ${
                easyMode
                  ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                  : 'bg-[#FAF9F6] text-[#252238] border-[#E7E0EF]'
              }`}
            >
              {easyMode ? 'Easy Mode: ON' : 'Easy Mode: OFF'}
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 py-2 border-b border-[#E7E0EF]">
          <div>
            <p className="font-bold text-[#252238]">Text Size</p>
            <p className="text-sm text-[#5B5366]">Choose Standard, Large, or Extra Large text.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: 'normal', label: 'Standard' },
                { key: 'large', label: 'Large' },
                { key: 'xlarge', label: 'Extra Large' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => changeTextSize(opt.key)}
                className={`min-h-[44px] px-4 rounded-2xl text-sm font-bold border ${
                  textSize === opt.key
                    ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                    : 'bg-[#FAF9F6] text-[#252238] border-[#E7E0EF]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 py-2 border-b border-[#E7E0EF]">
          <div>
            <p className="font-bold text-[#252238]">High Contrast Mode</p>
            <p className="text-sm text-[#5B5366]">Darker text and stronger borders for clarity.</p>
          </div>
          <button
            type="button"
            onClick={toggleContrast}
            className={`min-h-[46px] px-5 rounded-2xl font-bold text-sm border ${
              highContrast
                ? 'bg-[#252238] text-white border-[#252238]'
                : 'bg-[#FAF9F6] text-[#252238] border-[#E7E0EF]'
            }`}
          >
            {highContrast ? 'High Contrast: ON' : 'High Contrast: OFF'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 py-1">
          <div className="flex items-start gap-2.5">
            <Globe className="w-5 h-5 text-[#6A1B9A] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#252238]">Language</p>
              <p className="text-xs sm:text-sm text-[#5B5366]">
                English interface active. Hindi &amp; Marathi Devanagari scripts are supported in your notes and messages.
              </p>
            </div>
          </div>
          <span className="px-3.5 py-2 rounded-xl bg-[#EDE0F7] text-[#4A148C] text-xs font-bold">
            English (India)
          </span>
        </div>
      </div>

      {/* Senior Profile & Emergency Info Editor */}
      {role === 'senior' && onSaveProfile && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-bold text-[#1F1B24]">
            Profile &amp; Emergency Contacts
          </h2>

          {savedMsg && (
            <div className="p-3.5 rounded-xl bg-[#E8F5E9] text-[#0B4F46] text-sm font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              {savedMsg}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
            <DateOfBirthInput
              value={dateOfBirth}
              onChange={setDateOfBirth}
              idPrefix="settings-dob"
            />
            <div>
              <label className="block text-sm font-medium mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Living Arrangement</label>
              <select
                value={livingArrangement}
                onChange={(e) => setLivingArrangement(e.target.value as LivingArrangement)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] bg-white"
              >
                {[
                  'Living alone',
                  'Living with spouse',
                  'Living with children',
                  'Living with other family',
                  'Other',
                ].map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Blood Group</label>
              <input
                type="text"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                placeholder="e.g. O+"
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Primary Emergency Contact Name</label>
              <input
                type="text"
                value={primaryContactName}
                onChange={(e) => setPrimaryContactName(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Primary Emergency Phone</label>
              <input
                type="tel"
                value={primaryContactPhone}
                onChange={(e) => setPrimaryContactPhone(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Secondary Contact Name</label>
              <input
                type="text"
                value={secondaryContactName}
                onChange={(e) => setSecondaryContactName(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Secondary Contact Phone</label>
              <input
                type="tel"
                value={secondaryContactPhone}
                onChange={(e) => setSecondaryContactPhone(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Preferred Hospital</label>
              <input
                type="text"
                value={preferredHospital}
                onChange={(e) => setPreferredHospital(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Treating Physician</label>
              <input
                type="text"
                value={treatingPhysician}
                onChange={(e) => setTreatingPhysician(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium mb-1">Known Allergies</label>
              <input
                type="text"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
              />
            </div>
            <label className="sm:col-span-2 flex items-center gap-3 p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC] cursor-pointer">
              <input
                type="checkbox"
                checked={fluidRestricted}
                onChange={(e) => setFluidRestricted(e.target.checked)}
                className="w-5 h-5 accent-[#6A1B9A]"
              />
              <span className="text-sm text-[#1F1B24]">
                My doctor has advised a fluid limit (hides general daily water target in Wellness)
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[48px] px-6 rounded-xl bg-[#6A1B9A] text-white font-semibold hover:bg-[#53147A]"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}

      {/* Membership Plans (Configurable + Razorpay Test Mode ready) */}
      <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-[#6A1B9A]" />
          <h2 className="font-display text-xl font-bold text-[#1F1B24]">Membership Plans</h2>
        </div>
        <p className="text-sm text-[#5B5366]">
          Essential Emergency 112 calling and access to your personal medical records always stay free and accessible.
        </p>

        {billingNote && (
          <div className="p-3.5 rounded-xl bg-[#F7F2FC] border border-[#6A1B9A]/25 text-sm text-[#1F1B24]">
            {billingNote}
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(
            [
              { key: 'basic' as const, name: 'Basic', price: 'Free', desc: '1 senior · 1 family · core care' },
              { key: 'care_plus' as const, name: 'Care Plus', price: '₹299/mo', desc: 'More family · charts · files' },
              { key: 'care_premium' as const, name: 'Care Premium', price: '₹599/mo', desc: 'AI report & monthly summaries' },
              { key: 'family_care' as const, name: 'Family Care', price: '₹999/mo', desc: 'Up to 4 linked seniors' },
            ] as const
          ).map((plan) => (
            <div
              key={plan.key}
              className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                activePlan === plan.key
                  ? 'border-[#6A1B9A] bg-[#F7F2FC]'
                  : 'border-[#E5DFEC] bg-[#FAF9F6]'
              }`}
            >
              <div>
                <p className="font-display font-bold text-base text-[#1F1B24]">{plan.name}</p>
                <p className="font-mono-num text-lg font-bold text-[#6A1B9A]">{plan.price}</p>
                <p className="text-xs text-[#5B5366] mt-1">{plan.desc}</p>
              </div>
              <button
                type="button"
                disabled={billingBusy}
                onClick={() => handleSelectPlan(plan.key)}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold ${
                  activePlan === plan.key
                    ? 'bg-[#00897B] text-white'
                    : 'bg-white border border-[#E5DFEC] text-[#1F1B24]'
                }`}
              >
                {activePlan === plan.key ? 'Current Plan' : plan.key === 'basic' ? 'Switch to Free' : 'Test Checkout'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Account & Privacy Actions */}
      <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-xl font-bold text-[#1F1B24]">Account &amp; Privacy</h2>
        <p className="text-sm text-[#5B5366]">
          Signed in as <span className="font-semibold text-[#1F1B24]">{displayName}</span> ({email})
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 min-h-[46px] px-4 rounded-xl border border-[#E5DFEC] text-sm font-semibold text-[#1F1B24] hover:bg-[#FAF9F6]"
          >
            <Download className="w-4 h-4 text-[#6A1B9A]" />
            Download My Data (JSON)
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 min-h-[46px] px-4 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC] text-sm font-semibold text-[#1F1B24] hover:bg-[#EDE0F7]/50"
          >
            <LogOut className="w-4 h-4" />
            {isDemo ? 'Exit Demo' : 'Sign Out'}
          </button>

          {!isDemo && onRequestAccountDeletion && !deletionSubmitted && (
            <button
              type="button"
              onClick={() => setDeletionConfirm(true)}
              className="inline-flex items-center gap-2 min-h-[46px] px-4 rounded-xl border border-[#D32F2F]/40 text-sm font-semibold text-[#D32F2F] hover:bg-[#D32F2F]/5"
            >
              <Trash2 className="w-4 h-4" />
              Request Account Deletion
            </button>
          )}
        </div>

        {deletionConfirm && !deletionSubmitted && onRequestAccountDeletion && (
          <div className="p-4 rounded-xl bg-[#D32F2F]/10 border border-[#D32F2F]/30 space-y-3">
            <p className="text-sm text-[#8E1C1C] font-medium">
              Are you sure you want to flag this account for deletion? Download your data first if needed.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  await onRequestAccountDeletion();
                  setDeletionSubmitted(true);
                  setDeletionConfirm(false);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-[#D32F2F] text-white text-sm font-semibold"
              >
                Confirm Deletion Request
              </button>
              <button
                type="button"
                onClick={() => setDeletionConfirm(false)}
                className="min-h-[42px] px-4 rounded-xl bg-white border border-[#E5DFEC] text-sm font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {deletionSubmitted && (
          <p className="text-sm text-[#00897B] font-medium">
            Your account deletion request has been recorded.
          </p>
        )}
      </div>
    </div>
  );
}
