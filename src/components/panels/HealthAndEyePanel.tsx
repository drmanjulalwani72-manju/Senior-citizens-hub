import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Droplets,
  Eye,
  Footprints,
  HeartPulse,
  Info,
  Moon,
  Plus,
  Scale,
  Thermometer,
  Wind,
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
import type {
  Appointment,
  EyeHealthRecord,
  HealthMeasurement,
  ParameterType,
  WellnessLog,
} from '../../types/care';

export type MetricCardId =
  | 'bp'
  | 'glucose'
  | 'pulse'
  | 'spo2'
  | 'weight'
  | 'temperature'
  | 'sleep'
  | 'water'
  | 'activity'
  | 'steps'
  | 'eye';

interface HealthAndEyePanelProps {
  initialMetric?: MetricCardId | null;
  initialSection?: 'metrics' | 'appointments';
  measurements: HealthMeasurement[];
  eyeRecords: EyeHealthRecord[];
  appointments: Appointment[];
  wellnessLogs?: WellnessLog[];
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
  onOpenWellness?: () => void;
}

type DateRangeKey = '7d' | '30d' | '90d' | 'custom';

const METRIC_META: Record<
  MetricCardId,
  {
    title: string;
    unit: string;
    icon: typeof HeartPulse;
    cardBg: string;
    iconTone: string;
    color: string;
    education: string;
    defaultType?: ParameterType;
  }
> = {
  bp: {
    title: 'Blood Pressure',
    unit: 'mmHg',
    icon: HeartPulse,
    cardBg: 'bg-[#FCE4EC]',
    iconTone: 'bg-white/80 text-[#AD1457]',
    color: '#AD1457',
    education:
      'Sit quietly for 5 minutes with arm at heart level before measuring. Confirm your personal target range with your doctor.',
    defaultType: 'blood_pressure',
  },
  glucose: {
    title: 'Blood Sugar',
    unit: 'mg/dL',
    icon: Droplets,
    cardBg: 'bg-[#E1F0FF]',
    iconTone: 'bg-white/80 text-[#1D63B8]',
    color: '#1D63B8',
    education:
      'Tag whether each reading is fasting, post-meal, or random so your doctor can spot patterns clearly.',
    defaultType: 'fasting_glucose',
  },
  pulse: {
    title: 'Heart Rate',
    unit: 'bpm',
    icon: Activity,
    cardBg: 'bg-[#FFE8D9]',
    iconTone: 'bg-white/80 text-[#C2541A]',
    color: '#C2541A',
    education:
      'Measure while resting comfortably. Mention unusual racing, slowness, or dizziness to your doctor promptly.',
    defaultType: 'pulse',
  },
  spo2: {
    title: 'SpO2',
    unit: '%',
    icon: Wind,
    cardBg: 'bg-[#DDF5E8]',
    iconTone: 'bg-white/80 text-[#147A50]',
    color: '#147A50',
    education:
      'Keep your hand warm and still when using a fingertip oximeter. Seek prompt care if short of breath.',
    defaultType: 'spo2',
  },
  weight: {
    title: 'Weight',
    unit: 'kg',
    icon: Scale,
    cardBg: 'bg-[#F0E7FA]',
    iconTone: 'bg-white/80 text-[#7C4DAD]',
    color: '#7C4DAD',
    education:
      'Weigh at a similar time of day on a flat surface. Mention sudden weight changes to your doctor.',
    defaultType: 'weight',
  },
  temperature: {
    title: 'Temperature',
    unit: '°F',
    icon: Thermometer,
    cardBg: 'bg-[#FFF4CC]',
    iconTone: 'bg-white/80 text-[#9A6D00]',
    color: '#B7791F',
    education:
      'Record oral or forehead temperature when feeling chills or warmth. Contact your doctor for persistent fever.',
    defaultType: 'temperature',
  },
  sleep: {
    title: 'Sleep',
    unit: 'hrs',
    icon: Moon,
    cardBg: 'bg-[#F0E7FA]',
    iconTone: 'bg-white/80 text-[#6A3FA0]',
    color: '#7C4DAD',
    education:
      'Consistent bedtimes support restful sleep. Share ongoing sleep disturbances with your doctor.',
    defaultType: 'sleep_hours',
  },
  water: {
    title: 'Water Intake',
    unit: 'ml',
    icon: Droplets,
    cardBg: 'bg-[#E1F0FF]',
    iconTone: 'bg-white/80 text-[#0277BD]',
    color: '#0277BD',
    education:
      'Sip water steadily through the day unless your doctor has advised fluid restrictions.',
    defaultType: 'water_ml',
  },
  activity: {
    title: 'Walking',
    unit: 'min',
    icon: Footprints,
    cardBg: 'bg-[#DDF5E8]',
    iconTone: 'bg-white/80 text-[#147A50]',
    color: '#147A50',
    education:
      'Gentle walking supports balance and stamina. Stop immediately if you feel pain or dizziness.',
    defaultType: 'walking_minutes',
  },
  steps: {
    title: 'Steps',
    unit: 'steps',
    icon: Footprints,
    cardBg: 'bg-[#D9F3F0]',
    iconTone: 'bg-white/80 text-[#0F766E]',
    color: '#0F766E',
    education:
      'Daily step counts help track gentle mobility trends over weeks without needing strenuous exercise.',
    defaultType: 'steps',
  },
  eye: {
    title: 'Eye Health',
    unit: 'records',
    icon: Eye,
    cardBg: 'bg-[#E1F0FF]',
    iconTone: 'bg-white/80 text-[#1D63B8]',
    color: '#1D63B8',
    education:
      'Annual dilated eye check-ups help monitor cataract, glaucoma, and diabetic eye health.',
  },
};

function formatDateShort(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  } catch {
    return iso.slice(0, 10);
  }
}

export function HealthAndEyePanel({
  initialMetric = null,
  initialSection,
  measurements,
  eyeRecords,
  appointments,
  wellnessLogs = [],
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
  onOpenWellness,
}: HealthAndEyePanelProps) {
  const [section, setSection] = useState<'metrics' | 'appointments'>(
    initialSection || (canReadVitals || canReadEye ? 'metrics' : 'appointments')
  );
  const [selectedMetric, setSelectedMetric] = useState<MetricCardId | null>(initialMetric);
  const [dateRange, setDateRange] = useState<DateRangeKey>('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  const [glucoseSubType, setGlucoseSubType] = useState<
    'fasting_glucose' | 'post_meal_glucose' | 'random_glucose'
  >('fasting_glucose');
  const [val1, setVal1] = useState('');
  const [val2, setVal2] = useState('');
  const [vitalNotes, setVitalNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const [eyeLastExamDate, setEyeLastExamDate] = useState(new Date().toISOString().slice(0, 10));
  const [eyeNextExamDate, setEyeNextExamDate] = useState('');
  const [eyeRightRx, setEyeRightRx] = useState('');
  const [eyeLeftRx, setEyeLeftRx] = useState('');
  const [eyeDrops, setEyeDrops] = useState('');
  const [eyeNotes, setEyeNotes] = useState('');

  const [showApptForm, setShowApptForm] = useState(false);
  const [apptDoctor, setApptDoctor] = useState('');
  const [apptSpecialty, setApptSpecialty] = useState('General Physician');
  const [apptClinic, setApptClinic] = useState('');
  const [apptDate, setApptDate] = useState(new Date().toISOString().slice(0, 10));
  const [apptTime, setApptTime] = useState('10:30 AM');
  const [apptReason, setApptReason] = useState('');

  const filterByDateRange = <T extends { dateStr: string }>(items: T[]): T[] => {
    const now = Date.now();
    return items.filter((item) => {
      const ts = new Date(item.dateStr).getTime();
      if (Number.isNaN(ts)) return true;
      if (dateRange === '7d') return now - ts <= 7 * 86400000;
      if (dateRange === '30d') return now - ts <= 30 * 86400000;
      if (dateRange === '90d') return now - ts <= 90 * 86400000;
      if (dateRange === 'custom') {
        const fromOk = customFrom ? ts >= new Date(customFrom + 'T00:00:00').getTime() : true;
        const toOk = customTo ? ts <= new Date(customTo + 'T23:59:59').getTime() : true;
        return fromOk && toOk;
      }
      return true;
    });
  };

  const getMeasurementsForMetric = (id: MetricCardId): HealthMeasurement[] => {
    if (id === 'bp') return measurements.filter((m) => m.parameterType === 'blood_pressure');
    if (id === 'glucose')
      return measurements.filter((m) =>
        ['fasting_glucose', 'post_meal_glucose', 'random_glucose'].includes(m.parameterType)
      );
    if (id === 'pulse') return measurements.filter((m) => m.parameterType === 'pulse');
    if (id === 'spo2') return measurements.filter((m) => m.parameterType === 'spo2');
    if (id === 'weight') return measurements.filter((m) => m.parameterType === 'weight');
    if (id === 'temperature') return measurements.filter((m) => m.parameterType === 'temperature');
    if (id === 'steps') return measurements.filter((m) => m.parameterType === 'steps');
    if (id === 'sleep') return measurements.filter((m) => m.parameterType === 'sleep_hours');
    if (id === 'activity') return measurements.filter((m) => m.parameterType === 'walking_minutes');
    if (id === 'water') return measurements.filter((m) => m.parameterType === 'water_ml');
    return [];
  };

  const sleepLogs = useMemo(() => wellnessLogs.filter((l) => l.logType === 'sleep'), [wellnessLogs]);
  const activityLogs = useMemo(() => wellnessLogs.filter((l) => l.logType === 'activity'), [wellnessLogs]);
  const waterLogs = useMemo(() => wellnessLogs.filter((l) => l.logType === 'hydration'), [wellnessLogs]);

  const allCardSummaries: Array<{
    id: MetricCardId;
    visible: boolean;
    latestValue: string;
    latestUnit: string;
    latestTime: string;
  }> = [
    {
      id: 'bp',
      visible: canReadVitals,
      latestValue: (() => {
        const m = getMeasurementsForMetric('bp')[0];
        return m ? `${m.value}/${m.secondaryValue ?? ''}` : '—';
      })(),
      latestUnit: getMeasurementsForMetric('bp')[0] ? 'mmHg' : '',
      latestTime: getMeasurementsForMetric('bp')[0]
        ? formatDateShort(getMeasurementsForMetric('bp')[0].measuredAt)
        : 'No reading',
    },
    {
      id: 'glucose',
      visible: canReadVitals,
      latestValue: getMeasurementsForMetric('glucose')[0]
        ? `${getMeasurementsForMetric('glucose')[0].value}`
        : '—',
      latestUnit: getMeasurementsForMetric('glucose')[0] ? 'mg/dL' : '',
      latestTime: getMeasurementsForMetric('glucose')[0]
        ? formatDateShort(getMeasurementsForMetric('glucose')[0].measuredAt)
        : 'No reading',
    },
    {
      id: 'pulse',
      visible: canReadVitals,
      latestValue: getMeasurementsForMetric('pulse')[0]
        ? `${getMeasurementsForMetric('pulse')[0].value}`
        : '—',
      latestUnit: getMeasurementsForMetric('pulse')[0] ? 'bpm' : '',
      latestTime: getMeasurementsForMetric('pulse')[0]
        ? formatDateShort(getMeasurementsForMetric('pulse')[0].measuredAt)
        : 'No reading',
    },
    {
      id: 'spo2',
      visible: canReadVitals,
      latestValue: getMeasurementsForMetric('spo2')[0]
        ? `${getMeasurementsForMetric('spo2')[0].value}`
        : '—',
      latestUnit: getMeasurementsForMetric('spo2')[0] ? '%' : '',
      latestTime: getMeasurementsForMetric('spo2')[0]
        ? formatDateShort(getMeasurementsForMetric('spo2')[0].measuredAt)
        : 'No reading',
    },
    {
      id: 'weight',
      visible: canReadVitals,
      latestValue: getMeasurementsForMetric('weight')[0]
        ? `${getMeasurementsForMetric('weight')[0].value}`
        : '—',
      latestUnit: getMeasurementsForMetric('weight')[0] ? 'kg' : '',
      latestTime: getMeasurementsForMetric('weight')[0]
        ? formatDateShort(getMeasurementsForMetric('weight')[0].measuredAt)
        : 'No reading',
    },
    {
      id: 'temperature',
      visible: canReadVitals,
      latestValue: getMeasurementsForMetric('temperature')[0]
        ? `${getMeasurementsForMetric('temperature')[0].value}`
        : '—',
      latestUnit: getMeasurementsForMetric('temperature')[0]
        ? getMeasurementsForMetric('temperature')[0].unit || '°F'
        : '',
      latestTime: getMeasurementsForMetric('temperature')[0]
        ? formatDateShort(getMeasurementsForMetric('temperature')[0].measuredAt)
        : 'No reading',
    },
    {
      id: 'sleep',
      visible: canReadVitals,
      latestValue:
        sleepLogs[0]?.numericValue != null
          ? `${sleepLogs[0].numericValue}`
          : getMeasurementsForMetric('sleep')[0]
          ? `${getMeasurementsForMetric('sleep')[0].value}`
          : '—',
      latestUnit:
        sleepLogs[0]?.numericValue != null || getMeasurementsForMetric('sleep')[0] ? 'hrs' : '',
      latestTime: sleepLogs[0]
        ? sleepLogs[0].dateKey.slice(5)
        : getMeasurementsForMetric('sleep')[0]
        ? formatDateShort(getMeasurementsForMetric('sleep')[0].measuredAt)
        : 'No reading',
    },
    {
      id: 'water',
      visible: canReadVitals,
      latestValue:
        waterLogs[0]?.numericValue != null
          ? `${waterLogs[0].numericValue}`
          : getMeasurementsForMetric('water')[0]
          ? `${getMeasurementsForMetric('water')[0].value}`
          : '—',
      latestUnit:
        waterLogs[0]?.numericValue != null || getMeasurementsForMetric('water')[0] ? 'ml' : '',
      latestTime: waterLogs[0]
        ? waterLogs[0].dateKey.slice(5)
        : getMeasurementsForMetric('water')[0]
        ? formatDateShort(getMeasurementsForMetric('water')[0].measuredAt)
        : 'No reading',
    },
    {
      id: 'activity',
      visible: canReadVitals,
      latestValue:
        activityLogs[0]?.numericValue != null
          ? `${activityLogs[0].numericValue}`
          : getMeasurementsForMetric('activity')[0]
          ? `${getMeasurementsForMetric('activity')[0].value}`
          : '—',
      latestUnit:
        activityLogs[0]?.numericValue != null || getMeasurementsForMetric('activity')[0] ? 'min' : '',
      latestTime: activityLogs[0]
        ? activityLogs[0].dateKey.slice(5)
        : getMeasurementsForMetric('activity')[0]
        ? formatDateShort(getMeasurementsForMetric('activity')[0].measuredAt)
        : 'No reading',
    },
    {
      id: 'steps',
      visible: canReadVitals,
      latestValue: getMeasurementsForMetric('steps')[0]
        ? `${getMeasurementsForMetric('steps')[0].value.toLocaleString('en-IN')}`
        : '—',
      latestUnit: getMeasurementsForMetric('steps')[0] ? 'steps' : '',
      latestTime: getMeasurementsForMetric('steps')[0]
        ? formatDateShort(getMeasurementsForMetric('steps')[0].measuredAt)
        : 'No reading',
    },
    {
      id: 'eye',
      visible: canReadEye,
      latestValue: eyeRecords.length > 0 ? `${eyeRecords.length}` : '—',
      latestUnit: eyeRecords.length > 0 ? 'logs' : '',
      latestTime: eyeRecords[0] ? eyeRecords[0].lastExamDate : 'No record',
    },
  ];
  const cardSummaries = allCardSummaries.filter((c) => c.visible);

  const handleSaveVital = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMetric || !val1) return;
    const meta = METRIC_META[selectedMetric];
    const pType: ParameterType =
      selectedMetric === 'glucose' ? glucoseSubType : meta.defaultType || 'blood_pressure';
    setSaving(true);
    setSavedMsg(null);
    try {
      await onAddMeasurement({
        parameterType: pType,
        value: Number(val1),
        secondaryValue: selectedMetric === 'bp' && val2 ? Number(val2) : undefined,
        unit: meta.unit,
        measuredAt: new Date().toISOString(),
        notes: vitalNotes.trim() || undefined,
        recordedByUid: currentUid,
        recordedByName: currentName,
      });
      setVal1('');
      setVal2('');
      setVitalNotes('');
      setShowAddForm(false);
      setSavedMsg('Recorded ✓');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEye = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eyeLastExamDate) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      await onAddEyeRecord({
        lastExamDate: eyeLastExamDate,
        nextExamDate: eyeNextExamDate || undefined,
        rightEyeRx: eyeRightRx.trim() || undefined,
        leftEyeRx: eyeLeftRx.trim() || undefined,
        eyeDrops: eyeDrops.trim() || undefined,
        notes: eyeNotes.trim() || undefined,
        recordedByUid: currentUid,
      });
      setEyeRightRx('');
      setEyeLeftRx('');
      setEyeDrops('');
      setEyeNotes('');
      setEyeNextExamDate('');
      setShowAddForm(false);
      setSavedMsg('Recorded ✓');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAppt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apptDoctor.trim()) return;
    setSaving(true);
    try {
      await onAddAppointment({
        doctorName: apptDoctor.trim(),
        specialty: apptSpecialty.trim() || 'General Physician',
        clinicName: apptClinic.trim() || undefined,
        appointmentDate: apptDate,
        appointmentTime: apptTime.trim() || undefined,
        status: 'Scheduled',
        reason: apptReason.trim() || undefined,
        recordedByUid: currentUid,
      });
      setApptDoctor('');
      setApptClinic('');
      setApptReason('');
      setShowApptForm(false);
    } finally {
      setSaving(false);
    }
  };

  // METRIC DETAIL VIEW
  if (section === 'metrics' && selectedMetric) {
    const meta = METRIC_META[selectedMetric];
    const Icon = meta.icon;
    const isEye = selectedMetric === 'eye';
    const isVital = !isEye;
    const rawVitals = isVital ? getMeasurementsForMetric(selectedMetric) : [];
    const filteredVitals = filterByDateRange(
      rawVitals.map((m) => ({ ...m, dateStr: m.measuredAt }))
    );

    const matchingWellnessLogs =
      selectedMetric === 'sleep'
        ? sleepLogs
        : selectedMetric === 'activity'
        ? activityLogs
        : selectedMetric === 'water'
        ? waterLogs
        : [];

    const chartData =
      filteredVitals.length > 0
        ? [...filteredVitals].reverse().map((m) => ({
            date: formatDateShort(m.measuredAt),
            primary: m.value,
            secondary: m.secondaryValue,
          }))
        : matchingWellnessLogs.length > 0
        ? filterByDateRange(matchingWellnessLogs.map((l) => ({ ...l, dateStr: l.dateKey })))
            .reverse()
            .map((l) => ({ date: l.dateKey.slice(5), primary: l.numericValue || 0 }))
        : [];

    const latestHeadline = isEye
      ? `${eyeRecords.length}`
      : rawVitals[0]
      ? `${rawVitals[0].value}${rawVitals[0].secondaryValue ? `/${rawVitals[0].secondaryValue}` : ''}`
      : matchingWellnessLogs[0]?.numericValue != null
      ? `${matchingWellnessLogs[0].numericValue}`
      : '—';

    return (
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedMetric(null);
              setShowAddForm(false);
              setSavedMsg(null);
              setShowInfo(false);
            }}
            className="h-9 px-3 rounded-xl bg-white border border-[#EAE6F2] text-xs font-semibold text-[#7C4DAD] inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Health
          </button>

          <button
            type="button"
            onClick={() => setShowInfo((v) => !v)}
            aria-label="Measurement tip"
            className="w-9 h-9 rounded-xl bg-[#F0E7FA] text-[#7C4DAD] flex items-center justify-center"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>

        {showInfo && (
          <div className="p-3 rounded-xl bg-[#F0E7FA]/70 text-xs text-[#292638] leading-relaxed">
            {meta.education}
          </div>
        )}

        {/* Latest Measurement Compact Pastel Card */}
        <div className={`p-3.5 rounded-[14px] flex items-center justify-between gap-3 ${meta.cardBg}`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${meta.iconTone}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#292638]/80">{meta.title}</p>
              <p className="font-mono-num text-[26px] font-bold text-[#292638] leading-tight">
                {latestHeadline}
                {latestHeadline !== '—' && (
                  <span className="text-xs font-semibold text-[#626273] ml-1">{meta.unit}</span>
                )}
              </p>
            </div>
          </div>

          {((isVital && canEditVitals) || (isEye && canEditEye)) && (
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="h-10 px-3.5 rounded-xl bg-[#7C4DAD] text-white font-semibold text-xs inline-flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              {showAddForm ? 'Close' : 'Add'}
            </button>
          )}
        </div>

        {savedMsg && (
          <div className="p-2.5 rounded-xl bg-[#DDF5E8] text-[#145A3C] text-xs font-semibold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            {savedMsg}
          </div>
        )}

        {/* Add Vital Form */}
        {showAddForm && isVital && canEditVitals && (
          <form onSubmit={handleSaveVital} className="app-card p-3.5 space-y-3">
            {selectedMetric === 'glucose' && (
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { k: 'fasting_glucose' as const, label: 'Fasting' },
                  { k: 'post_meal_glucose' as const, label: 'Post-Meal' },
                  { k: 'random_glucose' as const, label: 'Random' },
                ].map((opt) => (
                  <button
                    key={opt.k}
                    type="button"
                    onClick={() => setGlucoseSubType(opt.k)}
                    className={`h-9 rounded-lg text-xs font-semibold border ${
                      glucoseSubType === opt.k
                        ? 'bg-[#7C4DAD] text-white border-[#7C4DAD]'
                        : 'bg-[#FAFAFC] text-[#292638] border-[#EAE6F2]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <div className={selectedMetric === 'bp' ? '' : 'col-span-2'}>
                <label className="block text-xs font-semibold text-[#626273] mb-1">
                  {selectedMetric === 'bp' ? 'Systolic' : `Value (${meta.unit})`}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  required
                  value={val1}
                  onChange={(e) => setVal1(e.target.value)}
                  placeholder={selectedMetric === 'bp' ? '128' : selectedMetric === 'steps' ? '3200' : 'Enter value'}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#EAE6F2] font-mono-num text-base"
                />
              </div>
              {selectedMetric === 'bp' && (
                <div>
                  <label className="block text-xs font-semibold text-[#626273] mb-1">Diastolic</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    required
                    value={val2}
                    onChange={(e) => setVal2(e.target.value)}
                    placeholder="82"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#EAE6F2] font-mono-num text-base"
                  />
                </div>
              )}
            </div>

            <input
              type="text"
              value={vitalNotes}
              onChange={(e) => setVitalNotes(e.target.value)}
              placeholder="Short note (optional)"
              className="w-full h-10 px-3.5 rounded-xl border border-[#EAE6F2] text-xs"
            />

            <button
              type="submit"
              disabled={saving}
              className="w-full h-10 rounded-xl bg-[#7C4DAD] text-white font-semibold text-sm"
            >
              {saving ? 'Saving...' : 'Save Reading'}
            </button>
          </form>
        )}

        {/* Add Eye Record Form */}
        {showAddForm && isEye && canEditEye && (
          <form onSubmit={handleSaveEye} className="app-card p-3.5 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                required
                value={eyeLastExamDate}
                onChange={(e) => setEyeLastExamDate(e.target.value)}
                className="h-10 px-3 rounded-xl border border-[#EAE6F2] font-mono-num text-xs"
              />
              <input
                type="date"
                value={eyeNextExamDate}
                onChange={(e) => setEyeNextExamDate(e.target.value)}
                className="h-10 px-3 rounded-xl border border-[#EAE6F2] font-mono-num text-xs"
              />
              <input
                type="text"
                value={eyeRightRx}
                onChange={(e) => setEyeRightRx(e.target.value)}
                placeholder="Right Rx"
                className="h-10 px-3 rounded-xl border border-[#EAE6F2] text-xs"
              />
              <input
                type="text"
                value={eyeLeftRx}
                onChange={(e) => setEyeLeftRx(e.target.value)}
                placeholder="Left Rx"
                className="h-10 px-3 rounded-xl border border-[#EAE6F2] text-xs"
              />
            </div>
            <input
              type="text"
              value={eyeDrops}
              onChange={(e) => setEyeDrops(e.target.value)}
              placeholder="Eye drops (optional)"
              className="w-full h-10 px-3 rounded-xl border border-[#EAE6F2] text-xs"
            />
            <input
              type="text"
              value={eyeNotes}
              onChange={(e) => setEyeNotes(e.target.value)}
              placeholder="Notes (optional)"
              className="w-full h-10 px-3 rounded-xl border border-[#EAE6F2] text-xs"
            />
            <button
              type="submit"
              disabled={saving}
              className="w-full h-10 rounded-xl bg-[#7C4DAD] text-white font-semibold text-xs"
            >
              {saving ? 'Saving...' : 'Save Eye Record'}
            </button>
          </form>
        )}

        {/* Trend Graph */}
        {!isEye && (
          <div className="app-card p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[15px] font-semibold text-[#292638]">Trend</h2>
              <div className="inline-flex p-0.5 rounded-lg bg-[#FAFAFC] border border-[#EAE6F2] gap-0.5">
                {(['7d', '30d', '90d', 'custom'] as DateRangeKey[]).map((range) => (
                  <button
                    key={range}
                    type="button"
                    onClick={() => setDateRange(range)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold uppercase ${
                      dateRange === range ? 'bg-[#7C4DAD] text-white' : 'text-[#626273]'
                    }`}
                  >
                    {range}
                  </button>
                ))}
              </div>
            </div>

            {dateRange === 'custom' && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="h-9 px-2.5 rounded-lg border border-[#EAE6F2] font-mono-num text-xs"
                />
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="h-9 px-2.5 rounded-lg border border-[#EAE6F2] font-mono-num text-xs"
                />
              </div>
            )}

            {chartData.length < 2 ? (
              <div className="py-8 text-center text-xs text-[#626273] bg-[#FAFAFC] rounded-xl">
                Add at least 2 readings to view trend.
              </div>
            ) : (
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 6, right: 8, left: -18, bottom: 2 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFEBF7" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#626273' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#626273' }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="primary"
                      name={selectedMetric === 'bp' ? 'Systolic' : meta.title}
                      stroke={meta.color}
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                    />
                    {selectedMetric === 'bp' && (
                      <Line
                        type="monotone"
                        dataKey="secondary"
                        name="Diastolic"
                        stroke="#147A50"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}

        {/* History List */}
        <div className="app-card p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[15px] font-semibold text-[#292638]">History</h2>
            {['sleep', 'water', 'activity'].includes(selectedMetric) && onOpenWellness && (
              <button
                type="button"
                onClick={onOpenWellness}
                className="text-xs font-semibold text-[#7C4DAD]"
              >
                Wellness Log →
              </button>
            )}
          </div>

          {!isEye ? (
            filteredVitals.length === 0 && matchingWellnessLogs.length === 0 ? (
              <p className="text-xs text-[#626273] py-2">No readings yet.</p>
            ) : (
              <div className="divide-y divide-[#EAE6F2]">
                {filteredVitals.slice(0, 12).map((m) => (
                  <div key={m.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-mono-num text-base font-bold text-[#292638]">
                        {m.value}
                        {m.secondaryValue ? `/${m.secondaryValue}` : ''}{' '}
                        <span className="text-[11px] font-medium text-[#626273]">{m.unit}</span>
                      </p>
                      {m.notes && <p className="text-[11px] text-[#626273]">{m.notes}</p>}
                    </div>
                    <span className="text-[11px] font-mono-num text-[#626273]">
                      {formatDateShort(m.measuredAt)}
                    </span>
                  </div>
                ))}
                {matchingWellnessLogs.slice(0, 10).map((l) => (
                  <div key={l.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#292638]">
                        {l.title} · <span className="font-mono-num">{l.numericValue} {l.unit}</span>
                      </p>
                    </div>
                    <span className="text-[11px] font-mono-num text-[#626273]">{l.dateKey.slice(5)}</span>
                  </div>
                ))}
              </div>
            )
          ) : eyeRecords.length === 0 ? (
            <p className="text-xs text-[#626273] py-2">No eye records yet.</p>
          ) : (
            <div className="space-y-2">
              {eyeRecords.map((rec) => (
                <div key={rec.id} className="p-3 rounded-xl bg-[#FAFAFC] border border-[#EAE6F2] space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1D63B8]">Eye Check</span>
                    <span className="font-mono-num text-[#626273]">{rec.lastExamDate}</span>
                  </div>
                  {(rec.rightEyeRx || rec.leftEyeRx) && (
                    <p className="font-mono-num text-xs font-bold text-[#292638]">
                      R: {rec.rightEyeRx || '—'} · L: {rec.leftEyeRx || '—'}
                    </p>
                  )}
                  {rec.eyeDrops && <p className="text-xs text-[#292638]">Drops: {rec.eyeDrops}</p>}
                  {rec.notes && <p className="text-xs text-[#626273]">{rec.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // MAIN COMPACT PASTEL HEALTH GRID + APPOINTMENTS
  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-display text-[20px] font-bold text-[#292638]">Health</h1>
        {canReadAppointments && (
          <div className="inline-flex p-0.5 rounded-xl bg-[#F0E7FA] gap-0.5">
            <button
              type="button"
              onClick={() => setSection('metrics')}
              className={`h-8 px-3 rounded-lg text-xs font-semibold ${
                section === 'metrics' ? 'bg-white text-[#7C4DAD] shadow-2xs' : 'text-[#626273]'
              }`}
            >
              Metrics
            </button>
            <button
              type="button"
              onClick={() => setSection('appointments')}
              className={`h-8 px-3 rounded-lg text-xs font-semibold ${
                section === 'appointments' ? 'bg-white text-[#7C4DAD] shadow-2xs' : 'text-[#626273]'
              }`}
            >
              Visits ({appointments.filter((a) => a.status === 'Scheduled').length})
            </button>
          </div>
        )}
      </div>

      {section === 'metrics' ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {cardSummaries.map((card) => {
            const meta = METRIC_META[card.id];
            const Icon = meta.icon;
            const empty = card.latestValue === '—';
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setSelectedMetric(card.id)}
                className={`min-h-[98px] p-3 rounded-[14px] text-left flex flex-col justify-between transition-transform active:scale-[0.98] ${meta.cardBg}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${meta.iconTone}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-[11px] font-semibold text-[#7C4DAD]">Open</span>
                </div>
                <div className="mt-2">
                  <p className="text-[12px] font-semibold text-[#292638]/80 truncate">{meta.title}</p>
                  <p className="font-mono-num text-[22px] font-bold text-[#292638] leading-tight mt-0.5">
                    {card.latestValue}
                    {!empty && card.latestUnit && (
                      <span className="text-[11px] font-semibold text-[#626273] ml-1">
                        {card.latestUnit}
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-[#626273] truncate">{card.latestTime}</p>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {canEditAppointments && (
            <button
              type="button"
              onClick={() => setShowApptForm((v) => !v)}
              className="h-10 px-4 rounded-xl bg-[#7C4DAD] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              {showApptForm ? 'Close' : 'Add Visit'}
            </button>
          )}

          {showApptForm && canEditAppointments && (
            <form onSubmit={handleSaveAppt} className="app-card p-3.5 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={apptDoctor}
                  onChange={(e) => setApptDoctor(e.target.value)}
                  placeholder="Doctor name"
                  className="h-10 px-3 rounded-xl border border-[#EAE6F2] text-xs"
                />
                <input
                  type="text"
                  value={apptSpecialty}
                  onChange={(e) => setApptSpecialty(e.target.value)}
                  placeholder="Specialty"
                  className="h-10 px-3 rounded-xl border border-[#EAE6F2] text-xs"
                />
                <input
                  type="date"
                  required
                  value={apptDate}
                  onChange={(e) => setApptDate(e.target.value)}
                  className="h-10 px-3 rounded-xl border border-[#EAE6F2] font-mono-num text-xs"
                />
                <input
                  type="text"
                  value={apptTime}
                  onChange={(e) => setApptTime(e.target.value)}
                  placeholder="10:30 AM"
                  className="h-10 px-3 rounded-xl border border-[#EAE6F2] text-xs"
                />
              </div>
              <input
                type="text"
                value={apptClinic}
                onChange={(e) => setApptClinic(e.target.value)}
                placeholder="Clinic / Hospital (optional)"
                className="w-full h-10 px-3 rounded-xl border border-[#EAE6F2] text-xs"
              />
              <input
                type="text"
                value={apptReason}
                onChange={(e) => setApptReason(e.target.value)}
                placeholder="Notes (optional)"
                className="w-full h-10 px-3 rounded-xl border border-[#EAE6F2] text-xs"
              />
              <button
                type="submit"
                disabled={saving}
                className="w-full h-10 rounded-xl bg-[#7C4DAD] text-white text-xs font-semibold"
              >
                {saving ? 'Saving...' : 'Save Visit'}
              </button>
            </form>
          )}

          {appointments.length === 0 ? (
            <div className="app-card p-6 text-center space-y-1">
              <Calendar className="w-7 h-7 text-[#7C4DAD] mx-auto" />
              <p className="text-sm font-bold text-[#292638]">No visits scheduled</p>
            </div>
          ) : (
            <div className="space-y-2">
              {appointments.map((appt) => (
                <div
                  key={appt.id}
                  className="app-card p-3 flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                          appt.status === 'Scheduled'
                            ? 'bg-[#E1F0FF] text-[#1D63B8]'
                            : appt.status === 'Completed'
                            ? 'bg-[#DDF5E8] text-[#145A3C]'
                            : 'bg-[#F4F3F8] text-[#626273]'
                        }`}
                      >
                        {appt.status}
                      </span>
                      <span className="text-[11px] font-mono-num text-[#626273]">
                        {appt.appointmentDate}
                        {appt.appointmentTime ? ` · ${appt.appointmentTime}` : ''}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[#292638] truncate mt-0.5">
                      {appt.doctorName}
                    </p>
                    <p className="text-xs text-[#626273] truncate">
                      {appt.specialty}
                      {appt.clinicName ? ` · ${appt.clinicName}` : ''}
                    </p>
                  </div>

                  {canEditAppointments && appt.status === 'Scheduled' && (
                    <button
                      type="button"
                      onClick={() => onUpdateAppointmentStatus(appt.id, 'Completed')}
                      className="h-8 px-2.5 rounded-lg bg-[#DDF5E8] text-[#145A3C] text-xs font-semibold shrink-0"
                    >
                      Done ✓
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
