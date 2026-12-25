import { useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  MapPin,
  PhoneCall,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import { calculateAge, readOfflineEmergencyInfo } from '../../lib/careStore';
import type { AssistanceRequest, Medication, SeniorProfile } from '../../types/care';

interface EmergencyPanelProps {
  profile: SeniorProfile | null;
  medications: Medication[];
  requests: AssistanceRequest[];
  isSenior: boolean;
  onSendAssistanceAlert: (params: {
    message: string;
    locationText?: string;
  }) => Promise<AssistanceRequest>;
  onAcknowledgeRequest?: (requestId: string) => Promise<void>;
}

export function EmergencyPanel({
  profile,
  medications,
  requests,
  isSenior,
  onSendAssistanceAlert,
  onAcknowledgeRequest,
}: EmergencyPanelProps) {
  const offlineCache = readOfflineEmergencyInfo();
  const displayName = profile?.fullName || offlineCache?.fullName || 'Senior Citizen';
  const primaryName = profile?.primaryContactName || offlineCache?.primaryContactName;
  const primaryPhone = profile?.primaryContactPhone || offlineCache?.primaryContactPhone;
  const secondaryName = profile?.secondaryContactName || offlineCache?.secondaryContactName;
  const secondaryPhone = profile?.secondaryContactPhone || offlineCache?.secondaryContactPhone;
  const bloodGroup = profile?.bloodGroup || offlineCache?.bloodGroup;
  const allergies = profile?.allergies || offlineCache?.allergies;
  const hospital = profile?.preferredHospital || offlineCache?.preferredHospital;

  const [shareLocation, setShareLocation] = useState(false);
  const [alertSending, setAlertSending] = useState(false);
  const [alertResult, setAlertResult] = useState<string | null>(null);

  // Printable card selections
  const [showBlood, setShowBlood] = useState(true);
  const [showConditions, setShowConditions] = useState(true);
  const [showAllergies, setShowAllergies] = useState(true);
  const [showMeds, setShowMeds] = useState(true);
  const [showHospital, setShowHospital] = useState(true);

  const age = calculateAge(profile?.dateOfBirth);

  const handleRequestHelp = async () => {
    setAlertSending(true);
    setAlertResult(null);
    let locationText: string | undefined;

    if (shareLocation && 'geolocation' in navigator) {
      locationText = await new Promise<string | undefined>((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (pos) =>
            resolve(
              `Shared coordinates: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`
            ),
          () => resolve(undefined),
          { timeout: 5000 }
        );
      });
    }

    try {
      const created = await onSendAssistanceAlert({
        message: `${displayName} has requested assistance through Senior Citizen Care 360°. Please contact them directly as soon as possible.`,
        locationText,
      });
      setAlertResult(`Alert saved (${created.deliveryNote}). Call 112 directly for any medical emergency.`);
    } catch {
      setAlertResult('Could not send online alert. Please use the direct Call 112 or Call Family buttons above.');
    } finally {
      setAlertSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#D32F2F]">
          Emergency Help
        </h1>
        <p className="text-[#5B5366] text-base">
          Direct telephone links open immediately. This app is not a monitored emergency response service.
        </p>
      </div>

      {/* Immediate Direct Calling Buttons */}
      <div className="no-print grid sm:grid-cols-3 gap-4">
        <a
          href="tel:112"
          className="min-h-[84px] p-5 rounded-2xl bg-[#D32F2F] text-white flex flex-col justify-center hover:opacity-95 transition-opacity"
        >
          <div className="flex items-center gap-2 font-display font-bold text-xl">
            <PhoneCall className="w-6 h-6" />
            Call 112
          </div>
          <span className="text-sm text-white/90 mt-1">National Emergency (India)</span>
        </a>

        {primaryPhone ? (
          <a
            href={`tel:${primaryPhone}`}
            className="min-h-[84px] p-5 rounded-2xl bg-white border-2 border-[#6A1B9A] text-[#1F1B24] flex flex-col justify-center hover:bg-[#F7F2FC]"
          >
            <div className="flex items-center gap-2 font-display font-bold text-lg text-[#6A1B9A]">
              <PhoneCall className="w-5 h-5" />
              {primaryName || 'Primary Contact'}
            </div>
            <span className="font-mono-num text-sm text-[#5B5366] mt-1">{primaryPhone}</span>
          </a>
        ) : (
          <div className="min-h-[84px] p-5 rounded-2xl bg-white border border-[#E5DFEC] flex flex-col justify-center text-sm text-[#5B5366]">
            Add a Primary Emergency Contact in Settings.
          </div>
        )}

        {secondaryPhone ? (
          <a
            href={`tel:${secondaryPhone}`}
            className="min-h-[84px] p-5 rounded-2xl bg-white border border-[#E5DFEC] text-[#1F1B24] flex flex-col justify-center hover:bg-[#FAF9F6]"
          >
            <div className="flex items-center gap-2 font-display font-bold text-lg">
              <PhoneCall className="w-5 h-5 text-[#00897B]" />
              {secondaryName || 'Secondary Contact'}
            </div>
            <span className="font-mono-num text-sm text-[#5B5366] mt-1">{secondaryPhone}</span>
          </a>
        ) : (
          <div className="min-h-[84px] p-5 rounded-2xl bg-white border border-[#E5DFEC] flex flex-col justify-center text-sm text-[#5B5366]">
            No secondary contact saved yet.
          </div>
        )}
      </div>

      {/* Family Assistance Request */}
      {isSenior && (
        <div className="no-print bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <BellRing className="w-5 h-5 text-[#D32F2F]" />
            <h2 className="font-display text-xl font-bold text-[#1F1B24]">
              Notify Authorized Family
            </h2>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#1F1B24] cursor-pointer">
            <input
              type="checkbox"
              checked={shareLocation}
              onChange={(e) => setShareLocation(e.target.checked)}
              className="w-4 h-4 accent-[#6A1B9A]"
            />
            <MapPin className="w-4 h-4 text-[#6A1B9A]" />
            <span>Include my current location once (optional)</span>
          </label>

          <button
            type="button"
            disabled={alertSending}
            onClick={handleRequestHelp}
            className="min-h-[52px] px-6 rounded-xl bg-[#D32F2F] text-white font-semibold hover:opacity-90 disabled:opacity-60"
          >
            {alertSending ? 'Sending Family Alert...' : 'Send Family Assistance Request'}
          </button>

          {alertResult && (
            <div className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC] text-sm text-[#1F1B24] flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-[#D32F2F] shrink-0 mt-0.5" />
              <span>{alertResult}</span>
            </div>
          )}
        </div>
      )}

      {/* Recent Assistance Requests */}
      {requests.length > 0 && (
        <div className="no-print bg-white border border-[#E5DFEC] rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-[#1F1B24] mb-3">
            Assistance Requests
          </h2>
          <div className="divide-y divide-[#E5DFEC]">
            {requests.slice(0, 5).map((req) => (
              <div key={req.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-[#1F1B24]">{req.message}</p>
                  <p className="text-xs text-[#5B5366]">
                    {req.deliveryNote}
                    {req.locationText ? ` · ${req.locationText}` : ''}
                  </p>
                </div>
                {req.status === 'open' && onAcknowledgeRequest ? (
                  <button
                    type="button"
                    onClick={() => onAcknowledgeRequest(req.id)}
                    className="min-h-[42px] px-4 rounded-xl bg-[#00897B] text-white text-sm font-semibold"
                  >
                    Acknowledge
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#00897B]">
                    <CheckCircle2 className="w-4 h-4" />
                    {req.status === 'acknowledged' ? 'Acknowledged' : 'Open'}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Printable Digital Emergency Health Card (No public QR code by default) */}
      <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-5">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1F1B24]">
              Emergency Health Card
            </h2>
            <p className="text-sm text-[#5B5366]">
              Pick what to include and print or save as PDF for your wallet.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#6A1B9A] text-white text-sm font-semibold hover:bg-[#53147A]"
          >
            <Printer className="w-4 h-4" />
            Print / Save PDF
          </button>
        </div>

        <div className="no-print flex flex-wrap gap-3 text-sm">
          {[
            { label: 'Blood Group', val: showBlood, set: setShowBlood },
            { label: 'Conditions', val: showConditions, set: setShowConditions },
            { label: 'Allergies', val: showAllergies, set: setShowAllergies },
            { label: 'Key Medicines', val: showMeds, set: setShowMeds },
            { label: 'Preferred Hospital', val: showHospital, set: setShowHospital },
          ].map((opt) => (
            <label key={opt.label} className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={opt.val}
                onChange={(e) => opt.set(e.target.checked)}
                className="w-4 h-4 accent-[#6A1B9A]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>

        {/* Actual Printable Card */}
        <div className="border-2 border-[#6A1B9A] rounded-2xl p-6 bg-[#FAF9F6]">
          <div className="flex items-center justify-between border-b border-[#E5DFEC] pb-3 mb-4">
            <div className="flex items-center gap-2 text-[#D32F2F] font-display font-bold text-lg">
              <ShieldAlert className="w-5 h-5" />
              EMERGENCY HEALTH CARD
            </div>
            <span className="text-xs font-semibold text-[#6A1B9A]">Senior Citizen Care 360°</span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-[#5B5366]">Full Name</p>
              <p className="font-display font-bold text-lg text-[#1F1B24]">
                {displayName} {age !== null ? `(${age} yrs)` : ''}
              </p>
            </div>
            {showBlood && (
              <div>
                <p className="text-xs text-[#5B5366]">Blood Group</p>
                <p className="font-mono-num font-bold text-lg text-[#D32F2F]">
                  {bloodGroup || 'Not recorded'}
                </p>
              </div>
            )}
            {showConditions && (
              <div>
                <p className="text-xs text-[#5B5366]">Medical Conditions</p>
                <p className="font-medium text-[#1F1B24]">
                  {profile?.medicalConditions?.length
                    ? profile.medicalConditions.join(', ')
                    : 'None recorded'}
                </p>
              </div>
            )}
            {showAllergies && (
              <div>
                <p className="text-xs text-[#5B5366]">Known Allergies</p>
                <p className="font-medium text-[#1F1B24]">{allergies || 'None recorded'}</p>
              </div>
            )}
            {showMeds && (
              <div className="sm:col-span-2">
                <p className="text-xs text-[#5B5366]">Active Medicines</p>
                <p className="font-medium text-[#1F1B24]">
                  {medications.filter((m) => m.status === 'active').length > 0
                    ? medications
                        .filter((m) => m.status === 'active')
                        .map((m) => `${m.medicineName}${m.strength ? ` ${m.strength}` : ''}`)
                        .join(' · ')
                    : 'None recorded'}
                </p>
              </div>
            )}
            <div>
              <p className="text-xs text-[#5B5366]">Primary Emergency Contact</p>
              <p className="font-semibold text-[#1F1B24]">
                {primaryName || '—'} · <span className="font-mono-num">{primaryPhone || '—'}</span>
              </p>
            </div>
            {showHospital && (
              <div>
                <p className="text-xs text-[#5B5366]">Preferred Hospital</p>
                <p className="font-semibold text-[#1F1B24]">{hospital || 'Not recorded'}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
