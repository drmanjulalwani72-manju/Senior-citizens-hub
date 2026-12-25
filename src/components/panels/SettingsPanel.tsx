import { useState } from 'react';
import { CheckCircle2, Download, LogOut, Trash2 } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import type { LivingArrangement, SeniorDataset, SeniorProfile, TextSize, UserRole } from '../../types/care';
import { DateOfBirthInput } from '../DateOfBirthInput';

interface SettingsPanelProps {
  role: UserRole;
  displayName: string;
  email: string;
  dataset: SeniorDataset;
  isDemo: boolean;
  onSaveProfile?: (
    input: Omit<SeniorProfile, 'seniorId' | 'ownerUid' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onSyncPreferences?: (prefs: {
    easyMode?: boolean;
    textSize?: TextSize;
    highContrast?: boolean;
  }) => Promise<void>;
  onRequestAccountDeletion?: () => Promise<void>;
  onSignOut: () => void;
}

export function SettingsPanel({
  role,
  displayName,
  email,
  dataset,
  isDemo,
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

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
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
      });
      setSavedMsg('Profile and emergency contacts saved.');
    } finally {
      setSaving(false);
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
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1B24]">Settings</h1>
        <p className="text-[#5B5366] text-base">
          Adjust comfort settings, update emergency numbers, or manage your account.
        </p>
      </div>

      {/* Accessibility Preferences */}
      <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-5">
        <h2 className="font-display text-xl font-bold text-[#1F1B24]">Display &amp; Comfort</h2>

        {role === 'senior' && (
          <div className="flex flex-wrap items-center justify-between gap-4 py-2 border-b border-[#E5DFEC]">
            <div>
              <p className="font-semibold text-[#1F1B24]">Easy Mode</p>
              <p className="text-sm text-[#5B5366]">
                Shows 6 extra-large buttons on Home for effortless daily taps.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleEasy}
              className={`min-h-[46px] px-5 rounded-xl font-semibold text-sm border ${
                easyMode
                  ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                  : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
              }`}
            >
              {easyMode ? 'Easy Mode: ON' : 'Easy Mode: OFF'}
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 py-2 border-b border-[#E5DFEC]">
          <div>
            <p className="font-semibold text-[#1F1B24]">Text Size</p>
            <p className="text-sm text-[#5B5366]">Make words larger for comfortable reading.</p>
          </div>
          <div className="flex gap-2">
            {(
              [
                { key: 'normal', label: 'Normal' },
                { key: 'large', label: 'Large' },
                { key: 'xlarge', label: 'Extra Large' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => changeTextSize(opt.key)}
                className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold border ${
                  textSize === opt.key
                    ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                    : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 py-2">
          <div>
            <p className="font-semibold text-[#1F1B24]">High Contrast Mode</p>
            <p className="text-sm text-[#5B5366]">Darker text and stronger borders for clarity.</p>
          </div>
          <button
            type="button"
            onClick={toggleContrast}
            className={`min-h-[46px] px-5 rounded-xl font-semibold text-sm border ${
              highContrast
                ? 'bg-[#1F1B24] text-white border-[#1F1B24]'
                : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
            }`}
          >
            {highContrast ? 'High Contrast: ON' : 'High Contrast: OFF'}
          </button>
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
