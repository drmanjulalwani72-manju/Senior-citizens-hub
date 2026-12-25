import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Calendar,
  Droplets,
  Eye,
  Footprints,
  Plus,
  X,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CarePhoto } from '../CarePhoto';
import type {
  Appointment,
  EyeHealthRecord,
  HealthMeasurement,
  ParameterType,
} from '../../types/care';

interface HealthAndEyePanelProps {
  measurements: HealthMeasurement[];
  eyeRecords: EyeHealthRecord[];
  appointments: Appointment[];
  canReadVitals: boolean;
  canReadEye: boolean;
  canReadAppointments: boolean;
  canEditVitals: boolean;
  canEditEye: boolean;
  canEditAppointments: boolean;
  currentUid: string;
  currentName: string;
  onAddMeasurement: (entry: Omit<HealthMeasurement, 'id' | 'seniorId' | 'createdAt'>) => Promise<void>;
  onAddEyeRecord: (entry: Omit<EyeHealthRecord, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onAddAppointment: (entry: Omit<Appointment, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateAppointmentStatus: (id: string, status: Appointment['status']) => Promise<void>;
}

const PARAM_OPTIONS: Array<{ type: ParameterType; label: string; unit: string }> = [
  { type: 'blood_pressure', label: 'Blood Pressure', unit: 'mmHg' },
  { type: 'fasting_glucose', label: 'Fasting Blood Sugar', unit: 'mg/dL' },
  { type: 'post_meal_glucose', label: 'Post-Meal Blood Sugar', unit: 'mg/dL' },
  { type: 'random_glucose', label: 'Random Blood Sugar', unit: 'mg/dL' },
  { type: 'hba1c', label: 'HbA1c', unit: '%' },
  { type: 'pulse', label: 'Pulse Rate', unit: 'bpm' },
  { type: 'spo2', label: 'Oxygen (SpO2)', unit: '%' },
  { type: 'temperature', label: 'Temperature', unit: '°F' },
  { type: 'weight', label: 'Weight', unit: 'kg' },
  { type: 'sleep_hours', label: 'Sleep Duration', unit: 'hrs' },
  { type: 'walking_minutes', label: 'Walking', unit: 'min' },
  { type: 'water_ml', label: 'Water Intake', unit: 'mL' },
];

const RANGE_OPTIONS = [
  { label: '7D', days: 7 },
  { label: '30D', days: 30 },
  { label: '90D', days: 90 },
  { label: '6M', days: 180 },
  { label: '1Y', days: 365 },
];

export function HealthAndEyePanel({
  measurements,
  eyeRecords,
  appointments,
  canReadVitals,
  canReadEye,
  canReadAppointments,
  canEditVitals,
  canEditEye,
  canEditAppointments,
  currentUid,
  currentName,
  onAddMeasurement,
  onAddEyeRecord,
  onAddAppointment,
  onUpdateAppointmentStatus,
}: HealthAndEyePanelProps) {
  const defaultTab = canReadVitals ? 'vitals' : canReadEye ? 'eye' : 'appointments';
  const [tab, setTab] = useState<'vitals' | 'eye' | 'appointments'>(defaultTab);

  // Vitals state
  const [selectedParam, setSelectedParam] = useState<ParameterType>('blood_pressure');
  const [rangeDays, setRangeDays] = useState(90);
  const [showVitalForm, setShowVitalForm] = useState(false);
  const [vitalVal, setVitalVal] = useState('');
  const [vitalVal2, setVitalVal2] = useState('');
  const [vitalNotes, setVitalNotes] = useState('');
  const [savingVital, setSavingVital] = useState(false);

  // Eye form state
  const [showEyeForm, setShowEyeForm] = useState(false);
  const [lastExamDate, setLastExamDate] = useState('');
  const [nextExamDate, setNextExamDate] = useState('');
  const [rightEyeRx, setRightEyeRx] = useState('');
  const [leftEyeRx, setLeftEyeRx] = useState('');
  const [iopRight, setIopRight] = useState('');
  const [iopLeft, setIopLeft] = useState('');
  const [eyeDrops, setEyeDrops] = useState('');
  const [eyeNotes, setEyeNotes] = useState('');

  // Appointment form state
  const [showApptForm, setShowApptForm] = useState(false);
  const [doctorName, setDoctorName] = useState('');
  const [specialty, setSpecialty] = useState('General Physician');
  const [clinicName, setClinicName] = useState('');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentTime, setAppointmentTime] = useState('');
  const [reason, setReason] = useState('');

  const activeParamMeta =
    PARAM_OPTIONS.find((p) => p.type === selectedParam) || PARAM_OPTIONS[0];

  const filteredMeasurements = useMemo(() => {
    const cutoff = Date.now() - rangeDays * 24 * 60 * 60 * 1000;
    return measurements
      .filter((m) => m.parameterType === selectedParam && new Date(m.measuredAt).getTime() >= cutoff)
      .sort((a, b) => a.measuredAt.localeCompare(b.measuredAt));
  }, [measurements, selectedParam, rangeDays]);

  const chartData = useMemo(
    () =>
      filteredMeasurements.map((m) => ({
        date: new Date(m.measuredAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        value: m.value,
        secondaryValue: m.secondaryValue,
      })),
    [filteredMeasurements]
  );

  const handleSaveVital = async (e: React.FormEvent) => {
    e.preventDefault();
    const num1 = Number(vitalVal);
    if (!Number.isFinite(num1) || num1 <= 0) return;
    setSavingVital(true);
    try {
      await onAddMeasurement({
        parameterType: selectedParam,
        value: num1,
        secondaryValue:
          selectedParam === 'blood_pressure' && vitalVal2 ? Number(vitalVal2) : undefined,
        unit: activeParamMeta.unit,
        measuredAt: new Date().toISOString(),
        notes: vitalNotes.trim() || undefined,
        recordedByUid: currentUid,
        recordedByName: currentName,
      });
      setVitalVal('');
      setVitalVal2('');
      setVitalNotes('');
      setShowVitalForm(false);
    } finally {
      setSavingVital(false);
    }
  };

  const handleQuickLog = async (type: ParameterType, value: number, unit: string, label: string) => {
    await onAddMeasurement({
      parameterType: type,
      value,
      unit,
      measuredAt: new Date().toISOString(),
      context: label,
      recordedByUid: currentUid,
      recordedByName: currentName,
    });
  };

  const handleSaveEye = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lastExamDate) return;
    await onAddEyeRecord({
      lastExamDate,
      nextExamDate: nextExamDate || undefined,
      rightEyeRx: rightEyeRx.trim() || undefined,
      leftEyeRx: leftEyeRx.trim() || undefined,
      iopRight: iopRight.trim() || undefined,
      iopLeft: iopLeft.trim() || undefined,
      eyeDrops: eyeDrops.trim() || undefined,
      notes: eyeNotes.trim() || undefined,
      recordedByUid: currentUid,
    });
    setShowEyeForm(false);
    setLastExamDate('');
    setNextExamDate('');
    setRightEyeRx('');
    setLeftEyeRx('');
    setEyeDrops('');
    setEyeNotes('');
  };

  const handleSaveAppt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorName.trim() || !appointmentDate) return;
    await onAddAppointment({
      doctorName: doctorName.trim(),
      specialty,
      clinicName: clinicName.trim() || undefined,
      appointmentDate,
      appointmentTime: appointmentTime || undefined,
      reason: reason.trim() || undefined,
      status: 'Scheduled',
      recordedByUid: currentUid,
    });
    setShowApptForm(false);
    setDoctorName('');
    setClinicName('');
    setAppointmentDate('');
    setAppointmentTime('');
    setReason('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1B24]">
            Health &amp; Eye Care
          </h1>
          <p className="text-[#5B5366] text-base">
            Track vitals, eye check-ups, and doctor visits in one calm place.
          </p>
        </div>

        {/* Clean 3-tab segmented switcher */}
        <div className="inline-flex p-1 bg-[#EDE0F7]/70 rounded-xl gap-1">
          {canReadVitals && (
            <button
              type="button"
              onClick={() => setTab('vitals')}
              className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                tab === 'vitals' ? 'bg-white text-[#6A1B9A]' : 'text-[#5B5366] hover:text-[#1F1B24]'
              }`}
            >
              <Activity className="w-4 h-4" />
              Vitals
            </button>
          )}
          {canReadEye && (
            <button
              type="button"
              onClick={() => setTab('eye')}
              className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                tab === 'eye' ? 'bg-white text-[#6A1B9A]' : 'text-[#5B5366] hover:text-[#1F1B24]'
              }`}
            >
              <Eye className="w-4 h-4" />
              Eye Health
            </button>
          )}
          {canReadAppointments && (
            <button
              type="button"
              onClick={() => setTab('appointments')}
              className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                tab === 'appointments'
                  ? 'bg-white text-[#6A1B9A]'
                  : 'text-[#5B5366] hover:text-[#1F1B24]'
              }`}
            >
              <Calendar className="w-4 h-4" />
              Appointments
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: VITALS */}
      {tab === 'vitals' && canReadVitals && (
        <div className="space-y-5">
          {canEditVitals && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowVitalForm((v) => !v)}
                className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-xl bg-[#6A1B9A] text-white font-semibold hover:bg-[#53147A]"
              >
                {showVitalForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {showVitalForm ? 'Close Form' : `Log ${activeParamMeta.label}`}
              </button>
              <button
                type="button"
                onClick={() => handleQuickLog('water_ml', 250, 'mL', 'Quick glass of water')}
                className="inline-flex items-center gap-2 min-h-[48px] px-4 rounded-xl bg-[#E3F2FD] text-[#0D47A1] font-semibold text-sm hover:opacity-90"
              >
                <Droplets className="w-4 h-4" />
                +250 mL Water
              </button>
              <button
                type="button"
                onClick={() => handleQuickLog('walking_minutes', 15, 'min', 'Quick walk log')}
                className="inline-flex items-center gap-2 min-h-[48px] px-4 rounded-xl bg-[#E8F5E9] text-[#0B4F46] font-semibold text-sm hover:opacity-90"
              >
                <Footprints className="w-4 h-4" />
                +15 min Walk
              </button>
            </div>
          )}

          {showVitalForm && canEditVitals && (
            <form
              onSubmit={handleSaveVital}
              className="bg-white border border-[#6A1B9A]/40 rounded-2xl p-6 space-y-4"
            >
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#1F1B24] mb-1">Parameter</label>
                  <select
                    value={selectedParam}
                    onChange={(e) => setSelectedParam(e.target.value as ParameterType)}
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] bg-white"
                  >
                    {PARAM_OPTIONS.map((p) => (
                      <option key={p.type} value={p.type}>
                        {p.label} ({p.unit})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1F1B24] mb-1">
                    {selectedParam === 'blood_pressure' ? 'Systolic (Top)' : `Value (${activeParamMeta.unit})`}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={vitalVal}
                    onChange={(e) => setVitalVal(e.target.value)}
                    placeholder={selectedParam === 'blood_pressure' ? '125' : 'Enter number'}
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] font-mono-num"
                  />
                </div>

                {selectedParam === 'blood_pressure' ? (
                  <div>
                    <label className="block text-sm font-medium text-[#1F1B24] mb-1">
                      Diastolic (Bottom)
                    </label>
                    <input
                      type="number"
                      required
                      value={vitalVal2}
                      onChange={(e) => setVitalVal2(e.target.value)}
                      placeholder="80"
                      className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] font-mono-num"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-[#1F1B24] mb-1">Notes (Optional)</label>
                    <input
                      type="text"
                      value={vitalNotes}
                      onChange={(e) => setVitalNotes(e.target.value)}
                      placeholder="e.g. Before breakfast"
                      className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={savingVital}
                className="min-h-[48px] px-6 rounded-xl bg-[#6A1B9A] text-white font-semibold hover:bg-[#53147A]"
              >
                {savingVital ? 'Saving...' : 'Save Reading'}
              </button>
            </form>
          )}

          {/* Parameter + Range Controls & Chart */}
          <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div className="flex flex-wrap items-center gap-2">
                {PARAM_OPTIONS.slice(0, 6).map((p) => (
                  <button
                    key={p.type}
                    type="button"
                    onClick={() => setSelectedParam(p.type)}
                    className={`min-h-[40px] px-3.5 rounded-xl text-sm font-semibold border transition-colors ${
                      selectedParam === p.type
                        ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                        : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 bg-[#FAF9F6] border border-[#E5DFEC] rounded-xl p-1">
                {RANGE_OPTIONS.map((r) => (
                  <button
                    key={r.label}
                    type="button"
                    onClick={() => setRangeDays(r.days)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold ${
                      rangeDays === r.days ? 'bg-[#6A1B9A] text-white' : 'text-[#5B5366]'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {chartData.length === 0 ? (
              <div className="py-12 text-center text-[#5B5366]">
                <p className="font-medium text-[#1F1B24] mb-1">
                  No {activeParamMeta.label.toLowerCase()} readings recorded in this period.
                </p>
                <p className="text-sm">Missing readings are shown as unavailable, never assumed normal.</p>
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DFEC" />
                    <XAxis dataKey="date" stroke="#5B5366" fontSize={12} />
                    <YAxis stroke="#5B5366" fontSize={12} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="value"
                      name={selectedParam === 'blood_pressure' ? 'Systolic' : activeParamMeta.label}
                      stroke="#6A1B9A"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                    {selectedParam === 'blood_pressure' && (
                      <Line
                        type="monotone"
                        dataKey="secondaryValue"
                        name="Diastolic"
                        stroke="#00897B"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            <p className="text-xs text-[#5B5366] mt-4">
              Recorded readings are for tracking only—always review targets with your doctor.
            </p>
          </div>

          {/* Recent Readings Table */}
          <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold text-[#1F1B24] mb-4">Recent Readings</h2>
            {measurements.length === 0 ? (
              <p className="text-sm text-[#5B5366]">Not recorded yet.</p>
            ) : (
              <div className="divide-y divide-[#E5DFEC]">
                {measurements.slice(0, 8).map((m) => (
                  <div key={m.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-[#1F1B24]">
                        {PARAM_OPTIONS.find((p) => p.type === m.parameterType)?.label || m.parameterType}
                      </p>
                      <p className="text-xs text-[#5B5366]">
                        {new Date(m.measuredAt).toLocaleString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        · By {m.recordedByName}
                      </p>
                    </div>
                    <p className="font-mono-num text-base font-bold text-[#6A1B9A]">
                      {m.secondaryValue !== undefined ? `${m.value}/${m.secondaryValue}` : m.value}{' '}
                      <span className="text-xs font-normal text-[#5B5366]">{m.unit}</span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: EYE HEALTH */}
      {tab === 'eye' && canReadEye && (
        <div className="space-y-5">
          <div className="bg-white border border-[#E5DFEC] rounded-2xl overflow-hidden grid md:grid-cols-12 items-stretch">
            <div className="md:col-span-5">
              <CarePhoto photoKey="eyeHealthBanner" className="h-48 md:h-full" />
            </div>
            <div className="md:col-span-7 p-6 flex flex-col justify-center">
              <p className="text-sm font-semibold text-[#00897B] mb-1">
                Ophthalmology Care · Guided by Dr. Manju T. Lalwani
              </p>
              <h2 className="font-display text-2xl font-bold text-[#1F1B24] mb-2">
                Eye Health &amp; Spectacle Tracker
              </h2>
              <p className="text-sm text-[#5B5366] mb-4">
                Keep eye check-up dates, spectacle numbers, eye pressure, and drops neatly organized.
              </p>
              {canEditEye && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowEyeForm((v) => !v)}
                    className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#6A1B9A] text-white text-sm font-semibold hover:bg-[#53147A]"
                  >
                    {showEyeForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    {showEyeForm ? 'Close' : 'Add Eye Exam Record'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {showEyeForm && canEditEye && (
            <form
              onSubmit={handleSaveEye}
              className="bg-white border border-[#6A1B9A]/40 rounded-2xl p-6 space-y-4"
            >
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Last Eye Exam Date</label>
                  <input
                    type="date"
                    required
                    value={lastExamDate}
                    onChange={(e) => setLastExamDate(e.target.value)}
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Next Recommended Exam</label>
                  <input
                    type="date"
                    value={nextExamDate}
                    onChange={(e) => setNextExamDate(e.target.value)}
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Right Eye Spectacle Rx</label>
                  <input
                    type="text"
                    value={rightEyeRx}
                    onChange={(e) => setRightEyeRx(e.target.value)}
                    placeholder="e.g. -1.25 DS / +2.00 Add"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Left Eye Spectacle Rx</label>
                  <input
                    type="text"
                    value={leftEyeRx}
                    onChange={(e) => setLeftEyeRx(e.target.value)}
                    placeholder="e.g. -1.50 DS / +2.00 Add"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Eye Pressure (IOP Right / Left)</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={iopRight}
                      onChange={(e) => setIopRight(e.target.value)}
                      placeholder="R: 15 mmHg"
                      className="min-h-[48px] px-3 rounded-xl border border-[#E5DFEC]"
                    />
                    <input
                      type="text"
                      value={iopLeft}
                      onChange={(e) => setIopLeft(e.target.value)}
                      placeholder="L: 16 mmHg"
                      className="min-h-[48px] px-3 rounded-xl border border-[#E5DFEC]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Prescribed Eye Drops</label>
                  <input
                    type="text"
                    value={eyeDrops}
                    onChange={(e) => setEyeDrops(e.target.value)}
                    placeholder="e.g. Lubricating drops twice daily"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="min-h-[48px] px-6 rounded-xl bg-[#6A1B9A] text-white font-semibold"
              >
                Save Eye Record
              </button>
            </form>
          )}

          {eyeRecords.length === 0 ? (
            <div className="bg-white border border-[#E5DFEC] rounded-2xl p-8 text-center text-[#5B5366]">
              No eye exam records saved yet.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-5">
              {eyeRecords.map((rec) => (
                <div key={rec.id} className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-2">
                  <div className="flex justify-between items-center">
                    <p className="font-display font-bold text-lg text-[#1F1B24]">Eye Check-Up</p>
                    <span className="font-mono-num text-sm text-[#6A1B9A]">{rec.lastExamDate}</span>
                  </div>
                  {rec.nextExamDate && (
                    <p className="text-sm text-[#00897B] font-medium">
                      Next follow-up: <span className="font-mono-num">{rec.nextExamDate}</span>
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-3 pt-2 text-sm">
                    <div className="p-3 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC]">
                      <p className="text-xs text-[#5B5366]">Right Eye Rx</p>
                      <p className="font-mono-num font-semibold text-[#1F1B24]">{rec.rightEyeRx || '—'}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC]">
                      <p className="text-xs text-[#5B5366]">Left Eye Rx</p>
                      <p className="font-mono-num font-semibold text-[#1F1B24]">{rec.leftEyeRx || '—'}</p>
                    </div>
                  </div>
                  {(rec.iopRight || rec.iopLeft) && (
                    <p className="text-sm text-[#5B5366]">
                      Eye Pressure: R {rec.iopRight || '—'} · L {rec.iopLeft || '—'}
                    </p>
                  )}
                  {rec.eyeDrops && (
                    <p className="text-sm text-[#1F1B24]">
                      <span className="font-semibold">Drops:</span> {rec.eyeDrops}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="p-4 rounded-2xl bg-[#D32F2F]/10 border border-[#D32F2F]/25 flex items-start gap-3 text-sm text-[#8E1C1C]">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>
              <strong>Urgent Eye Care:</strong> Seek immediate eye specialist attention for sudden vision loss, flashes of light, severe eye pain, or any eye injury.
            </span>
          </div>
        </div>
      )}

      {/* TAB 3: APPOINTMENTS */}
      {tab === 'appointments' && canReadAppointments && (
        <div className="space-y-5">
          {canEditAppointments && (
            <button
              type="button"
              onClick={() => setShowApptForm((v) => !v)}
              className="inline-flex items-center gap-2 min-h-[48px] px-5 rounded-xl bg-[#6A1B9A] text-white font-semibold hover:bg-[#53147A]"
            >
              {showApptForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {showApptForm ? 'Close' : 'Add Appointment'}
            </button>
          )}

          {showApptForm && canEditAppointments && (
            <form
              onSubmit={handleSaveAppt}
              className="bg-white border border-[#6A1B9A]/40 rounded-2xl p-6 space-y-4"
            >
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Doctor Name</label>
                  <input
                    type="text"
                    required
                    value={doctorName}
                    onChange={(e) => setDoctorName(e.target.value)}
                    placeholder="Dr. Name"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Specialty</label>
                  <select
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] bg-white"
                  >
                    {[
                      'General Physician',
                      'Ophthalmologist',
                      'Cardiologist',
                      'Diabetologist',
                      'Orthopaedic Specialist',
                      'Dentist',
                      'Diagnostic Centre',
                      'Other',
                    ].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Time (Optional)</label>
                  <input
                    type="text"
                    value={appointmentTime}
                    onChange={(e) => setAppointmentTime(e.target.value)}
                    placeholder="e.g. 10:30 AM"
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Clinic / Hospital</label>
                  <input
                    type="text"
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Reason for Visit</label>
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC]"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="min-h-[48px] px-6 rounded-xl bg-[#6A1B9A] text-white font-semibold"
              >
                Save Appointment
              </button>
            </form>
          )}

          {appointments.length === 0 ? (
            <div className="bg-white border border-[#E5DFEC] rounded-2xl p-8 text-center text-[#5B5366]">
              No appointments added yet.
            </div>
          ) : (
            <div className="space-y-3">
              {appointments.map((appt) => (
                <div
                  key={appt.id}
                  className="bg-white border border-[#E5DFEC] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-display font-bold text-lg text-[#1F1B24]">
                      {appt.doctorName}{' '}
                      <span className="text-sm font-normal text-[#5B5366]">· {appt.specialty}</span>
                    </p>
                    <p className="text-sm text-[#5B5366]">
                      <span className="font-mono-num">{appt.appointmentDate}</span>
                      {appt.appointmentTime ? ` at ${appt.appointmentTime}` : ''}
                      {appt.clinicName ? ` · ${appt.clinicName}` : ''}
                    </p>
                    {appt.reason && <p className="text-sm text-[#1F1B24] mt-1">{appt.reason}</p>}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#6A1B9A]">{appt.status}</span>
                    {canEditAppointments && appt.status === 'Scheduled' && (
                      <button
                        type="button"
                        onClick={() => onUpdateAppointmentStatus(appt.id, 'Completed')}
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#E8F5E9] text-[#0B4F46] text-xs font-semibold"
                      >
                        Mark Done
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
