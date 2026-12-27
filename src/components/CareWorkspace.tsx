import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Calendar,
  CalendarCheck,
  Check,
  Crown,
  Droplets,
  Eye,
  FolderOpen,
  Footprints,
  Heart,
  HeartPulse,
  Home,
  IndianRupee,
  LayoutGrid,
  LogOut,
  MessageSquare,
  Moon,
  PhoneCall,
  Pill,
  RefreshCw,
  Scale,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  Thermometer,
  Users,
  Utensils,
  Wind,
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
import { useAccessibility } from '../context/AccessibilityContext';
import { getTodayDateKey } from '../lib/careStore';
import type {
  AccessLevel,
  AdherenceStatus,
  Appointment,
  AssistanceRequest,
  ChronicConditionRecord,
  DailyCheckin,
  EyeHealthRecord,
  FamilyAccessRequest,
  FamilyConnection,
  FamilyInvitation,
  FamilyMessage,
  FamilyPermissions,
  HealthMeasurement,
  MedicalDocument,
  MedicalExpense,
  Medication,
  MembershipPlanKey,
  PreventiveExamRecord,
  PrivateJournalEntry,
  SeniorDataset,
  SeniorProfile,
  TextSize,
  TimeSlot,
  UserRole,
  WellnessLog,
} from '../types/care';
import { AppLogoMark } from './AppLogoMark';
import { CarePhoto } from './CarePhoto';
import { CircularProgressRing } from './CircularProgressRing';
import { OfflineBanner } from './OfflineBanner';
import { PWAInstallButton } from './PWAInstallButton';
import { CareCompanionPanel } from './panels/CareCompanionPanel';
import { DailyCheckinPanel } from './panels/DailyCheckinPanel';
import { EmergencyPanel } from './panels/EmergencyPanel';
import { ExpensesPanel } from './panels/ExpensesPanel';
import { FamilyCodeConnectCard } from './panels/FamilyCodeConnectCard';
import { FamilyPanel } from './panels/FamilyPanel';
import { HealthAndEyePanel, type MetricCardId } from './panels/HealthAndEyePanel';
import { LibraryPanel } from './panels/LibraryPanel';
import { MedicalFilePanel } from './panels/MedicalFilePanel';
import { MedicationsPanel } from './panels/MedicationsPanel';
import { NotificationsPanel } from './panels/NotificationsPanel';
import { PreventiveCalendarPanel } from './panels/PreventiveCalendarPanel';
import { SettingsPanel } from './panels/SettingsPanel';
import { WellnessPanel } from './panels/WellnessPanel';

type NavKey =
  | 'home'
  | 'checkin'
  | 'medicines'
  | 'health'
  | 'files'
  | 'calendar'
  | 'wellness'
  | 'expenses'
  | 'family'
  | 'companion'
  | 'library'
  | 'alerts'
  | 'emergency'
  | 'settings';

type TrendMetricKey = 'bp' | 'glucose' | 'pulse' | 'weight' | 'sleep';
type TrendRangeKey = '7d' | '30d' | '90d';

interface CareWorkspaceProps {
  role: UserRole;
  isDemo: boolean;
  currentUid: string;
  currentName: string;
  currentEmail: string;
  membershipPlan?: MembershipPlanKey;
  dataset: SeniorDataset;
  linkedConnections?: FamilyConnection[];
  selectedConnection?: FamilyConnection | null;
  familyRequests?: FamilyAccessRequest[];
  onSelectConnection?: (connectionId: string) => void;
  onCreateFamilyRequest?: (params: {
    relationship: string;
    requestedAccessLevel: AccessLevel;
  }) => Promise<FamilyAccessRequest>;
  onCancelFamilyRequest?: (requestCode: string) => Promise<void>;
  onRefreshConnections?: () => Promise<void>;
  onAcceptInviteCode?: (code: string) => Promise<void>;
  onLookupFamilyRequest?: (code: string) => Promise<FamilyAccessRequest>;
  onApproveFamilyRequest?: (params: {
    requestCode: string;
    accessLevel: AccessLevel;
    permissions: FamilyPermissions;
  }) => Promise<FamilyConnection>;
  onSaveProfile?: (
    input: Omit<SeniorProfile, 'seniorId' | 'ownerUid' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onSaveCheckin: (
    entry: Omit<DailyCheckin, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onAddMeasurement: (entry: Omit<HealthMeasurement, 'id' | 'seniorId' | 'createdAt'>) => Promise<void>;
  onAddMedication: (entry: Omit<Medication, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onRemoveMedication?: (id: string) => Promise<void>;
  onLogDose: (params: {
    medicationId: string;
    medicineName: string;
    slot: TimeSlot;
    status: AdherenceStatus;
  }) => Promise<void>;
  onAddEyeRecord: (entry: Omit<EyeHealthRecord, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onAddAppointment: (entry: Omit<Appointment, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateAppointmentStatus: (id: string, status: Appointment['status']) => Promise<void>;
  onAddDocument: (
    entry: Omit<MedicalDocument, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>,
    file?: File | null,
    onProgress?: (percent: number) => void
  ) => Promise<void>;
  onUpdateDocument: (
    docId: string,
    updates: Partial<Pick<MedicalDocument, 'title' | 'extractedText' | 'aiExplanation'>>
  ) => Promise<void>;
  onDeleteDocument?: (docId: string) => Promise<void>;
  onAddCondition: (
    entry: Omit<ChronicConditionRecord, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onRemoveCondition?: (id: string) => Promise<void>;
  onAddPreventiveExam: (
    entry: Omit<PreventiveExamRecord, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onRemovePreventiveExam?: (id: string) => Promise<void>;
  onAddWellnessLog: (entry: Omit<WellnessLog, 'id' | 'seniorId' | 'createdAt'>) => Promise<void>;
  onAddJournalEntry?: (
    entry: Omit<PrivateJournalEntry, 'id' | 'seniorId' | 'createdAt'>
  ) => Promise<void>;
  onDeleteJournalEntry?: (id: string) => Promise<void>;
  onAddExpense: (
    entry: Omit<MedicalExpense, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onUpdateExpenseReimbursement: (
    expenseId: string,
    status: MedicalExpense['reimbursementStatus']
  ) => Promise<void>;
  onRemoveExpense?: (id: string) => Promise<void>;
  onSendMessage: (text: string, type: FamilyMessage['messageType']) => Promise<void>;
  onCreateInvite?: (params: {
    invitedEmail: string;
    relationship: string;
    accessLevel: AccessLevel;
    permissions: FamilyPermissions;
  }) => Promise<FamilyInvitation>;
  onRevokeInvite?: (invitationId: string) => Promise<void>;
  onUpdateConnection?: (
    connectionId: string,
    updates: { permissions?: FamilyPermissions; accessLevel?: AccessLevel; status?: 'active' | 'revoked' }
  ) => Promise<void>;
  onSendAssistanceAlert: (params: {
    message: string;
    locationText?: string;
  }) => Promise<AssistanceRequest>;
  onAcknowledgeRequest?: (requestId: string) => Promise<void>;
  onSyncPreferences?: (prefs: {
    easyMode?: boolean;
    textSize?: TextSize;
    highContrast?: boolean;
    membershipPlan?: MembershipPlanKey;
  }) => Promise<void>;
  onRequestAccountDeletion?: () => Promise<void>;
  getIdToken?: () => Promise<string | null>;
  onSignOut: () => void;
}

const HOME_CHECKIN_OPTIONS: Array<{
  mood: DailyCheckin['mood'];
  emoji: string;
  label: string;
  bg: string;
  activeBg: string;
}> = [
  {
    mood: 'Good',
    emoji: '😊',
    label: 'Good',
    bg: 'bg-[#DDF5E8] text-[#145A3C]',
    activeBg: 'bg-[#1D7F57] text-white ring-2 ring-[#1D7F57]/30',
  },
  {
    mood: 'Average',
    emoji: '🙂',
    label: 'Okay',
    bg: 'bg-[#E1F0FF] text-[#154C85]',
    activeBg: 'bg-[#2B6CB0] text-white ring-2 ring-[#2B6CB0]/30',
  },
  {
    mood: 'Not feeling well',
    emoji: '😔',
    label: 'Unwell',
    bg: 'bg-[#FCE4EC] text-[#8E1C4A]',
    activeBg: 'bg-[#B8326A] text-white ring-2 ring-[#B8326A]/30',
  },
  {
    mood: 'Need assistance',
    emoji: '🙋',
    label: 'Help',
    bg: 'bg-[#FFE8D9] text-[#9A3412]',
    activeBg: 'bg-[#D32F2F] text-white ring-2 ring-[#D32F2F]/30',
  },
];

function getTimeGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good Morning';
  if (hr < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatShortDate(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  } catch {
    return iso.slice(0, 10);
  }
}

function formatShortTimeOrDate(iso?: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    const today = new Date();
    if (d.toDateString() === today.toDateString()) {
      return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
    }
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  } catch {
    return iso.slice(0, 10);
  }
}

function computeAge(dob?: string): number | null {
  if (!dob) return null;
  let y = 0;
  let m = 1;
  let d = 1;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    [y, m, d] = dob.split('-').map(Number);
  } else if (/^\d{2}\/\d{2}\/\d{4}$/.test(dob)) {
    [d, m, y] = dob.split('/').map(Number);
  } else {
    return null;
  }
  const birth = new Date(y, m - 1, d);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) age -= 1;
  return age > 0 && age < 130 ? age : null;
}

function getMoodBadge(mood?: DailyCheckin['mood']): { emoji: string; label: string; tone: string } {
  switch (mood) {
    case 'Very good':
    case 'Good':
      return { emoji: '😊', label: 'Good', tone: 'bg-[#DDF5E8] text-[#145A3C]' };
    case 'Average':
      return { emoji: '🙂', label: 'Okay', tone: 'bg-[#E1F0FF] text-[#154C85]' };
    case 'Not feeling well':
      return { emoji: '😔', label: 'Unwell', tone: 'bg-[#FCE4EC] text-[#8E1C4A]' };
    case 'Need assistance':
      return { emoji: '🙋', label: 'Needs Help', tone: 'bg-[#FFE8D9] text-[#B91C1C]' };
    default:
      return { emoji: '—', label: 'No Update', tone: 'bg-[#F3F1F8] text-[#626273]' };
  }
}

export function CareWorkspace({
  role,
  isDemo,
  currentUid,
  currentName,
  currentEmail,
  membershipPlan,
  dataset,
  linkedConnections = [],
  selectedConnection = null,
  familyRequests = [],
  onSelectConnection,
  onCreateFamilyRequest,
  onCancelFamilyRequest,
  onRefreshConnections,
  onAcceptInviteCode,
  onLookupFamilyRequest,
  onApproveFamilyRequest,
  onSaveProfile,
  onSaveCheckin,
  onAddMeasurement,
  onAddMedication,
  onRemoveMedication,
  onLogDose,
  onAddEyeRecord,
  onAddAppointment,
  onUpdateAppointmentStatus,
  onAddDocument,
  onUpdateDocument,
  onDeleteDocument,
  onAddCondition,
  onRemoveCondition,
  onAddPreventiveExam,
  onRemovePreventiveExam,
  onAddWellnessLog,
  onAddJournalEntry,
  onDeleteJournalEntry,
  onAddExpense,
  onUpdateExpenseReimbursement,
  onRemoveExpense,
  onSendMessage,
  onCreateInvite,
  onRevokeInvite,
  onUpdateConnection,
  onSendAssistanceAlert,
  onAcknowledgeRequest,
  onSyncPreferences,
  onRequestAccountDeletion,
  getIdToken,
  onSignOut,
}: CareWorkspaceProps) {
  const { easyMode, setEasyMode, textSize, setTextSize, highContrast, setHighContrast } =
    useAccessibility();
  const [activeNav, setActiveNav] = useState<NavKey>('home');
  const [familySubTab, setFamilySubTab] = useState<'connect' | 'messages'>('connect');
  const [familyInitialTab, setFamilyInitialTab] = useState<'messages' | 'access'>('access');
  const [healthInitialMetric, setHealthInitialMetric] = useState<MetricCardId | null>(null);
  const [healthInitialSection, setHealthInitialSection] = useState<'metrics' | 'appointments'>('metrics');
  const [healthNavNonce, setHealthNavNonce] = useState(0);

  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [trendMetric, setTrendMetric] = useState<TrendMetricKey>('bp');
  const [trendRange, setTrendRange] = useState<TrendRangeKey>('30d');
  const [refreshingData, setRefreshingData] = useState(false);

  const [quickCheckinSaving, setQuickCheckinSaving] = useState<DailyCheckin['mood'] | null>(null);
  const [quickToast, setQuickToast] = useState<string | null>(null);
  const [quickActivityBusy, setQuickActivityBusy] = useState<string | null>(null);

  const isSenior = role === 'senior';
  const perms = isSenior ? null : selectedConnection?.permissions || null;
  const familyCanEdit = !isSenior && selectedConnection?.accessLevel === 'edit';

  const canRead = (key: keyof FamilyPermissions) => isSenior || Boolean(perms?.[key]);
  const canEdit = (key: keyof FamilyPermissions) => isSenior || (familyCanEdit && Boolean(perms?.[key]));

  const todayKey = getTodayDateKey();
  const displayFirstName = (
    isSenior
      ? dataset.profile?.fullName || currentName
      : selectedConnection?.seniorName || currentName
  )
    .trim()
    .split(/\s+/)[0];

  const seniorFullName = selectedConnection?.seniorName || dataset.profile?.fullName || 'Parent';
  const seniorAge = computeAge(dataset.profile?.dateOfBirth);
  const seniorPhone = dataset.profile?.primaryContactPhone || '';
  const hasLinkedSenior = isSenior || Boolean(selectedConnection);

  const todayCheckin = dataset.checkins.find((c) => c.dateKey === todayKey);
  const latestCheckin = dataset.checkins[0];
  const activeMeds = dataset.medications.filter((m) => m.status === 'active');
  const todayLogs = dataset.medicationLogs.filter((l) => l.dateKey === todayKey);
  const takenTodayCount = todayLogs.filter((l) => l.adherenceStatus === 'taken').length;
  const totalSlotsToday = activeMeds.reduce((sum, m) => sum + m.timeSlots.length, 0);

  const nextAppt = dataset.appointments
    .filter((a) => a.status === 'Scheduled' && a.appointmentDate >= todayKey)
    .sort((a, b) => a.appointmentDate.localeCompare(b.appointmentDate))[0];

  const openRequests = dataset.assistanceRequests.filter((r) => r.status === 'open');

  // Unread alerts count from real records
  const alertCount = useMemo(() => {
    let count = openRequests.length;
    if (!todayCheckin && canRead('checkins')) count += 1;
    for (const med of activeMeds) {
      if (med.refillDate) {
        const diff = Math.ceil(
          (new Date(med.refillDate + 'T00:00:00').getTime() - new Date(todayKey + 'T00:00:00').getTime()) /
            86400000
        );
        if (diff <= 7) count += 1;
      }
    }
    if (nextAppt) {
      const diff = Math.ceil(
        (new Date(nextAppt.appointmentDate + 'T00:00:00').getTime() - new Date(todayKey + 'T00:00:00').getTime()) /
          86400000
      );
      if (diff >= 0 && diff <= 7) count += 1;
    }
    return count;
  }, [openRequests.length, todayCheckin, activeMeds, nextAppt, todayKey, isSenior, perms]);

  const getMetricPair = (types: HealthMeasurement['parameterType'][]) => {
    const matches = dataset.measurements.filter((m) => types.includes(m.parameterType));
    return { latest: matches[0], prev: matches[1] };
  };

  const bpPair = getMetricPair(['blood_pressure']);
  const glucosePair = getMetricPair(['fasting_glucose', 'post_meal_glucose', 'random_glucose']);
  const pulsePair = getMetricPair(['pulse']);
  const spo2Pair = getMetricPair(['spo2']);
  const weightPair = getMetricPair(['weight']);
  const tempPair = getMetricPair(['temperature']);
  const stepsPair = getMetricPair(['steps']);
  const walkMeasurePair = getMetricPair(['walking_minutes']);
  const sleepMeasurePair = getMetricPair(['sleep_hours']);
  const waterMeasurePair = getMetricPair(['water_ml']);

  const wellnessLogs = dataset.wellnessLogs || [];
  const todayWellness = wellnessLogs.filter((l) => l.dateKey === todayKey);

  const latestSleepLog = wellnessLogs.find((l) => l.logType === 'sleep');
  const latestWalkLog = wellnessLogs.find((l) => l.logType === 'activity');
  const todayWaterMl = todayWellness
    .filter((l) => l.logType === 'hydration')
    .reduce((sum, l) => sum + (l.numericValue || 0), 0);
  const effectiveWaterMl = todayWaterMl > 0 ? todayWaterMl : waterMeasurePair.latest?.value || 0;

  // Last updated timestamp for Parent Profile Strip
  const lastUpdatedLabel = useMemo(() => {
    const candidates: string[] = [];
    if (dataset.measurements[0]?.measuredAt) candidates.push(dataset.measurements[0].measuredAt);
    if (latestCheckin?.updatedAt) candidates.push(latestCheckin.updatedAt);
    if (todayLogs[0]?.updatedAt || todayLogs[0]?.createdAt) {
      candidates.push(todayLogs[0].updatedAt || todayLogs[0].createdAt || '');
    }
    if (wellnessLogs[0]?.createdAt) candidates.push(wellnessLogs[0].createdAt);
    if (candidates.length === 0) return 'No updates yet';
    candidates.sort((a, b) => b.localeCompare(a));
    return `Updated ${formatShortTimeOrDate(candidates[0])}`;
  }, [dataset.measurements, latestCheckin, todayLogs, wellnessLogs]);

  // 10 Pastel Health Overview Cards (exact user colour table)
  const tenHealthCards: Array<{
    id: MetricCardId;
    label: string;
    value: string;
    unit: string;
    updated: string;
    trend: 'up' | 'down' | null;
    icon: typeof HeartPulse;
    cardBg: string;
    iconTone: string;
  }> = [
    {
      id: 'bp',
      label: 'Blood Pressure',
      value: bpPair.latest ? `${bpPair.latest.value}/${bpPair.latest.secondaryValue ?? ''}` : '—',
      unit: bpPair.latest ? 'mmHg' : '',
      updated: bpPair.latest ? formatShortTimeOrDate(bpPair.latest.measuredAt) : 'No reading',
      trend:
        bpPair.latest && bpPair.prev
          ? bpPair.latest.value > bpPair.prev.value
            ? 'up'
            : bpPair.latest.value < bpPair.prev.value
            ? 'down'
            : null
          : null,
      icon: HeartPulse,
      cardBg: 'bg-[#FCE4EC]',
      iconTone: 'text-[#AD1457] bg-white/75',
    },
    {
      id: 'glucose',
      label: 'Blood Sugar',
      value: glucosePair.latest ? `${glucosePair.latest.value}` : '—',
      unit: glucosePair.latest ? 'mg/dL' : '',
      updated: glucosePair.latest ? formatShortTimeOrDate(glucosePair.latest.measuredAt) : 'No reading',
      trend:
        glucosePair.latest && glucosePair.prev
          ? glucosePair.latest.value > glucosePair.prev.value
            ? 'up'
            : glucosePair.latest.value < glucosePair.prev.value
            ? 'down'
            : null
          : null,
      icon: Droplets,
      cardBg: 'bg-[#E1F0FF]',
      iconTone: 'text-[#1D63B8] bg-white/75',
    },
    {
      id: 'pulse',
      label: 'Heart Rate',
      value: pulsePair.latest ? `${pulsePair.latest.value}` : '—',
      unit: pulsePair.latest ? 'bpm' : '',
      updated: pulsePair.latest ? formatShortTimeOrDate(pulsePair.latest.measuredAt) : 'No reading',
      trend:
        pulsePair.latest && pulsePair.prev
          ? pulsePair.latest.value > pulsePair.prev.value
            ? 'up'
            : pulsePair.latest.value < pulsePair.prev.value
            ? 'down'
            : null
          : null,
      icon: Activity,
      cardBg: 'bg-[#FFE8D9]',
      iconTone: 'text-[#C2541A] bg-white/75',
    },
    {
      id: 'spo2',
      label: 'SpO2',
      value: spo2Pair.latest ? `${spo2Pair.latest.value}` : '—',
      unit: spo2Pair.latest ? '%' : '',
      updated: spo2Pair.latest ? formatShortTimeOrDate(spo2Pair.latest.measuredAt) : 'No reading',
      trend:
        spo2Pair.latest && spo2Pair.prev
          ? spo2Pair.latest.value > spo2Pair.prev.value
            ? 'up'
            : spo2Pair.latest.value < spo2Pair.prev.value
            ? 'down'
            : null
          : null,
      icon: Wind,
      cardBg: 'bg-[#DDF5E8]',
      iconTone: 'text-[#147A50] bg-white/75',
    },
    {
      id: 'weight',
      label: 'Weight',
      value: weightPair.latest ? `${weightPair.latest.value}` : '—',
      unit: weightPair.latest ? 'kg' : '',
      updated: weightPair.latest ? formatShortTimeOrDate(weightPair.latest.measuredAt) : 'No reading',
      trend:
        weightPair.latest && weightPair.prev
          ? weightPair.latest.value > weightPair.prev.value
            ? 'up'
            : weightPair.latest.value < weightPair.prev.value
            ? 'down'
            : null
          : null,
      icon: Scale,
      cardBg: 'bg-[#F0E7FA]',
      iconTone: 'text-[#7C4DAD] bg-white/75',
    },
    {
      id: 'temperature',
      label: 'Temperature',
      value: tempPair.latest ? `${tempPair.latest.value}` : '—',
      unit: tempPair.latest ? tempPair.latest.unit || '°F' : '',
      updated: tempPair.latest ? formatShortTimeOrDate(tempPair.latest.measuredAt) : 'No reading',
      trend: null,
      icon: Thermometer,
      cardBg: 'bg-[#FFF4CC]',
      iconTone: 'text-[#9A6D00] bg-white/75',
    },
    {
      id: 'sleep',
      label: 'Sleep',
      value:
        latestSleepLog?.numericValue != null
          ? `${latestSleepLog.numericValue}`
          : sleepMeasurePair.latest
          ? `${sleepMeasurePair.latest.value}`
          : '—',
      unit:
        latestSleepLog?.numericValue != null || sleepMeasurePair.latest ? 'hrs' : '',
      updated: latestSleepLog
        ? latestSleepLog.dateKey.slice(5)
        : sleepMeasurePair.latest
        ? formatShortTimeOrDate(sleepMeasurePair.latest.measuredAt)
        : 'No reading',
      trend: null,
      icon: Moon,
      cardBg: 'bg-[#F0E7FA]',
      iconTone: 'text-[#6A3FA0] bg-white/75',
    },
    {
      id: 'water',
      label: 'Water Intake',
      value:
        effectiveWaterMl > 0
          ? effectiveWaterMl >= 1000
            ? (effectiveWaterMl / 1000).toFixed(1)
            : `${effectiveWaterMl}`
          : '—',
      unit: effectiveWaterMl > 0 ? (effectiveWaterMl >= 1000 ? 'L' : 'ml') : '',
      updated: todayWaterMl > 0 ? 'Today' : waterMeasurePair.latest ? formatShortDate(waterMeasurePair.latest.measuredAt) : 'No reading',
      trend: null,
      icon: Droplets,
      cardBg: 'bg-[#E1F0FF]',
      iconTone: 'text-[#0277BD] bg-white/75',
    },
    {
      id: 'activity',
      label: 'Walking',
      value:
        latestWalkLog?.numericValue != null
          ? `${latestWalkLog.numericValue}`
          : walkMeasurePair.latest
          ? `${walkMeasurePair.latest.value}`
          : '—',
      unit:
        latestWalkLog?.numericValue != null || walkMeasurePair.latest ? 'min' : '',
      updated: latestWalkLog
        ? latestWalkLog.dateKey.slice(5)
        : walkMeasurePair.latest
        ? formatShortTimeOrDate(walkMeasurePair.latest.measuredAt)
        : 'No reading',
      trend: null,
      icon: Footprints,
      cardBg: 'bg-[#DDF5E8]',
      iconTone: 'text-[#147A50] bg-white/75',
    },
    {
      id: 'steps',
      label: 'Steps',
      value: stepsPair.latest ? `${stepsPair.latest.value.toLocaleString('en-IN')}` : '—',
      unit: stepsPair.latest ? 'steps' : '',
      updated: stepsPair.latest ? formatShortTimeOrDate(stepsPair.latest.measuredAt) : 'No reading',
      trend:
        stepsPair.latest && stepsPair.prev
          ? stepsPair.latest.value > stepsPair.prev.value
            ? 'up'
            : stepsPair.latest.value < stepsPair.prev.value
            ? 'down'
            : null
          : null,
      icon: Footprints,
      cardBg: 'bg-[#D9F3F0]',
      iconTone: 'text-[#0F766E] bg-white/75',
    },
  ];

  // Compact Trend Chart Data for Family Dashboard
  const trendChartData = useMemo(() => {
    const days = trendRange === '7d' ? 7 : trendRange === '30d' ? 30 : 90;
    const cutoff = Date.now() - days * 86400000;

    if (trendMetric === 'sleep') {
      return wellnessLogs
        .filter((l) => l.logType === 'sleep' && new Date(l.dateKey).getTime() >= cutoff)
        .slice(0, 15)
        .reverse()
        .map((l) => ({ date: l.dateKey.slice(5), primary: l.numericValue || 0 }));
    }

    const types: HealthMeasurement['parameterType'][] =
      trendMetric === 'bp'
        ? ['blood_pressure']
        : trendMetric === 'glucose'
        ? ['fasting_glucose', 'post_meal_glucose', 'random_glucose']
        : trendMetric === 'pulse'
        ? ['pulse']
        : ['weight'];

    return dataset.measurements
      .filter((m) => types.includes(m.parameterType) && new Date(m.measuredAt).getTime() >= cutoff)
      .slice(0, 15)
      .reverse()
      .map((m) => ({
        date: formatShortDate(m.measuredAt),
        primary: m.value,
        secondary: m.secondaryValue,
      }));
  }, [dataset.measurements, wellnessLogs, trendMetric, trendRange]);

  // "Today" Updates Status Grid (real records only, neutral when missing)
  const todayStatusItems = useMemo(() => {
    const hasMeal = (keyword: string) =>
      todayWellness.some(
        (l) => l.logType === 'nutrition' && l.title.toLowerCase().includes(keyword)
      );

    const medSlotState = (slot: TimeSlot): 'done' | 'pending' | 'none' => {
      const scheduled = activeMeds.filter((m) => m.timeSlots.includes(slot));
      if (scheduled.length === 0) return 'none';
      const taken = scheduled.every((m) =>
        todayLogs.some((l) => l.medicationId === m.id && l.slot === slot && l.adherenceStatus === 'taken')
      );
      return taken ? 'done' : 'pending';
    };

    const hasWalk = todayWellness.some((l) => l.logType === 'activity');
    const hasWater = todayWaterMl > 0;
    const hasSleep = todayWellness.some((l) => l.logType === 'sleep');

    return [
      { id: 'breakfast', label: 'Breakfast', emoji: '🍳', state: hasMeal('breakfast') ? 'done' : 'none' },
      { id: 'lunch', label: 'Lunch', emoji: '🍽️', state: hasMeal('lunch') ? 'done' : 'none' },
      { id: 'dinner', label: 'Dinner', emoji: '🍲', state: hasMeal('dinner') ? 'done' : 'none' },
      { id: 'med-m', label: 'Morning Med', emoji: '💊', state: medSlotState('Morning') },
      { id: 'med-a', label: 'Afternoon Med', emoji: '💊', state: medSlotState('Afternoon') },
      { id: 'med-e', label: 'Evening Med', emoji: '💊', state: medSlotState('Evening') },
      { id: 'med-b', label: 'Bedtime Med', emoji: '🌙', state: medSlotState('Bedtime') },
      { id: 'walk', label: 'Walking', emoji: '🚶', state: hasWalk ? 'done' : 'none' },
      { id: 'water', label: 'Water', emoji: '💧', state: hasWater ? 'done' : 'none' },
      { id: 'sleep', label: 'Sleep', emoji: '😴', state: hasSleep ? 'done' : 'none' },
      { id: 'checkin', label: 'Check-In', emoji: '😊', state: todayCheckin ? 'done' : 'none' },
    ] as const;
  }, [todayWellness, activeMeds, todayLogs, todayWaterMl, todayCheckin]);

  // Recent Activity Timeline (latest 4 events)
  const recentActivity = useMemo(() => {
    const items: Array<{ id: string; icon: string; title: string; time: string; bg: string }> = [];
    if (canRead('checkins') && latestCheckin) {
      items.push({
        id: `chk-${latestCheckin.id}`,
        icon: getMoodBadge(latestCheckin.mood).emoji,
        title: `Check-in: ${latestCheckin.mood}`,
        time: latestCheckin.dateKey === todayKey ? 'Today' : latestCheckin.dateKey.slice(5),
        bg: 'bg-[#DDF5E8]',
      });
    }
    if (canRead('medications') && todayLogs[0]) {
      items.push({
        id: `med-${todayLogs[0].id}`,
        icon: '💊',
        title: `${todayLogs[0].medicineName} (${todayLogs[0].adherenceStatus})`,
        time: todayLogs[0].slot,
        bg: 'bg-[#F0E7FA]',
      });
    }
    if (canRead('measurements') && dataset.measurements[0]) {
      const m = dataset.measurements[0];
      items.push({
        id: `vit-${m.id}`,
        icon: '❤️',
        title: `${m.parameterType.replace(/_/g, ' ')}: ${m.value}${m.secondaryValue ? `/${m.secondaryValue}` : ''} ${m.unit}`,
        time: formatShortTimeOrDate(m.measuredAt),
        bg: 'bg-[#E1F0FF]',
      });
    }
    if (canRead('checkins') && wellnessLogs[0]) {
      const w = wellnessLogs[0];
      items.push({
        id: `wel-${w.id}`,
        icon: w.logType === 'hydration' ? '💧' : w.logType === 'activity' ? '🚶' : w.logType === 'sleep' ? '😴' : '🍽️',
        title: `${w.title}${w.numericValue ? ` (${w.numericValue} ${w.unit || ''})` : ''}`,
        time: w.dateKey === todayKey ? 'Today' : w.dateKey.slice(5),
        bg: 'bg-[#FFE8D9]',
      });
    }
    if (canRead('documents') && dataset.documents?.[0]) {
      const d = dataset.documents[0];
      items.push({
        id: `doc-${d.id}`,
        icon: '📄',
        title: `Report: ${d.title}`,
        time: d.examDate,
        bg: 'bg-[#FCE4EC]',
      });
    }
    return items.slice(0, 4);
  }, [latestCheckin, todayLogs, dataset.measurements, wellnessLogs, dataset.documents, todayKey, isSenior, perms]);

  const navigate = (key: NavKey) => {
    setActiveNav(key);
    setMoreSheetOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openHealthDetail = (metric: MetricCardId | null, section: 'metrics' | 'appointments' = 'metrics') => {
    setHealthInitialMetric(metric);
    setHealthInitialSection(section);
    setHealthNavNonce((n) => n + 1);
    navigate('health');
  };

  const showToast = (msg: string) => {
    setQuickToast(msg);
    setTimeout(() => setQuickToast(null), 2400);
  };

  const handleQuickHomeCheckin = async (mood: DailyCheckin['mood']) => {
    if (!canEdit('checkins')) return;
    setQuickCheckinSaving(mood);
    try {
      await onSaveCheckin({
        dateKey: todayKey,
        mood,
        sleepQuality: todayCheckin?.sleepQuality || 'Yes',
        medicationStatus: todayCheckin?.medicationStatus || 'Not yet',
        mealStatus: todayCheckin?.mealStatus || 'Partially',
        reportedDiscomfort:
          mood === 'Not feeling well' || mood === 'Need assistance' ? 'Yes' : 'No',
        assistanceRequested: mood === 'Need assistance',
        notes: todayCheckin?.notes,
        submittedByUid: currentUid,
      });
      showToast('Recorded ✓');
    } finally {
      setQuickCheckinSaving(null);
    }
  };

  const handleQuickActivityLog = async (
    id: string,
    logType: WellnessLog['logType'],
    title: string,
    numericValue?: number,
    unit?: string
  ) => {
    if (!canEdit('checkins')) return;
    setQuickActivityBusy(id);
    try {
      await onAddWellnessLog({
        dateKey: todayKey,
        logType,
        title,
        numericValue,
        unit,
        recordedByUid: currentUid,
      });
      showToast(`${title} recorded ✓`);
    } finally {
      setQuickActivityBusy(null);
    }
  };

  const handleRefreshDashboard = async () => {
    if (!onRefreshConnections) return;
    setRefreshingData(true);
    try {
      await onRefreshConnections();
      showToast('Updated ✓');
    } finally {
      setRefreshingData(false);
    }
  };

  const cycleTextSize = () => {
    const next: TextSize =
      textSize === 'normal' ? 'large' : textSize === 'large' ? 'xlarge' : 'normal';
    setTextSize(next);
    void onSyncPreferences?.({ textSize: next });
  };

  const toggleEasyMode = () => {
    const next = !easyMode;
    setEasyMode(next);
    void onSyncPreferences?.({ easyMode: next });
    if (next) navigate('home');
  };

  const toggleHighContrast = () => {
    const next = !highContrast;
    setHighContrast(next);
    void onSyncPreferences?.({ highContrast: next });
  };

  // All 15 Colourful Visual Icons for the More Screen / Sheet
  const moreGridItems: Array<{
    id: string;
    label: string;
    icon: typeof Home;
    tone: string;
    onClick: () => void;
    visible: boolean;
  }> = [
    {
      id: 'reports',
      label: 'Medical Reports',
      icon: FolderOpen,
      tone: 'bg-[#F0E7FA] text-[#7C4DAD]',
      onClick: () => navigate('files'),
      visible: canRead('documents'),
    },
    {
      id: 'appointments',
      label: 'Appointments',
      icon: Calendar,
      tone: 'bg-[#E1F0FF] text-[#1D63B8]',
      onClick: () => openHealthDetail(null, 'appointments'),
      visible: canRead('appointments'),
    },
    {
      id: 'calendar',
      label: 'Health Calendar',
      icon: CalendarCheck,
      tone: 'bg-[#D9F3F0] text-[#0F766E]',
      onClick: () => navigate('calendar'),
      visible: canRead('appointments') || canRead('profile'),
    },
    {
      id: 'ai',
      label: 'AI Care Assistant',
      icon: Sparkles,
      tone: 'bg-[#DDF5E8] text-[#147A50]',
      onClick: () => navigate('companion'),
      visible: canRead('reports') !== false,
    },
    {
      id: 'nutrition',
      label: 'Nutrition',
      icon: Utensils,
      tone: 'bg-[#FFE8D9] text-[#C2541A]',
      onClick: () => navigate('wellness'),
      visible: canRead('checkins'),
    },
    {
      id: 'sleep',
      label: 'Sleep',
      icon: Moon,
      tone: 'bg-[#F0E7FA] text-[#6A3FA0]',
      onClick: () => openHealthDetail('sleep', 'metrics'),
      visible: canRead('measurements') || canRead('checkins'),
    },
    {
      id: 'activity',
      label: 'Physical Activity',
      icon: Footprints,
      tone: 'bg-[#DDF5E8] text-[#147A50]',
      onClick: () => openHealthDetail('activity', 'metrics'),
      visible: canRead('measurements') || canRead('checkins'),
    },
    {
      id: 'eye',
      label: 'Eye Health',
      icon: Eye,
      tone: 'bg-[#E1F0FF] text-[#1D63B8]',
      onClick: () => openHealthDetail('eye', 'metrics'),
      visible: canRead('eyeHealth'),
    },
    {
      id: 'expenses',
      label: 'Medical Expenses',
      icon: IndianRupee,
      tone: 'bg-[#FFF4CC] text-[#9A6D00]',
      onClick: () => navigate('expenses'),
      visible: canRead('expenses'),
    },
    {
      id: 'emergency',
      label: 'Emergency',
      icon: ShieldAlert,
      tone: 'bg-[#FCE4EC] text-[#D32F2F]',
      onClick: () => navigate('emergency'),
      visible: canRead('emergency'),
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      tone: 'bg-[#E1F0FF] text-[#1D63B8]',
      onClick: () => navigate('alerts'),
      visible: true,
    },
    {
      id: 'membership',
      label: 'Membership',
      icon: Crown,
      tone: 'bg-[#FFF4CC] text-[#9A6D00]',
      onClick: () => navigate('settings'),
      visible: true,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      tone: 'bg-[#F0E7FA] text-[#7C4DAD]',
      onClick: () => navigate('settings'),
      visible: true,
    },
    {
      id: 'help',
      label: 'Help & Guides',
      icon: BookOpen,
      tone: 'bg-[#D9F3F0] text-[#0F766E]',
      onClick: () => navigate('library'),
      visible: true,
    },
    {
      id: 'logout',
      label: isDemo ? 'Exit Demo' : 'Logout',
      icon: LogOut,
      tone: 'bg-[#FCE4EC] text-[#B91C1C]',
      onClick: () => {
        setMoreSheetOpen(false);
        onSignOut();
      },
      visible: true,
    },
  ].filter((item) => item.visible);

  const sidebarItems: Array<{ key: NavKey; label: string; icon: typeof Home }> = [
    { key: 'home', label: 'Home', icon: Home },
    ...(canRead('measurements') || canRead('eyeHealth') || canRead('appointments')
      ? [{ key: 'health' as NavKey, label: isSenior ? 'My Health' : 'Health', icon: HeartPulse }]
      : []),
    ...(canRead('medications') ? [{ key: 'medicines' as NavKey, label: 'Medicines', icon: Pill }] : []),
    { key: 'family', label: 'My Family', icon: Users },
    ...(canRead('documents') ? [{ key: 'files' as NavKey, label: 'Reports', icon: FolderOpen }] : []),
    ...(canRead('reports') !== false
      ? [{ key: 'companion' as NavKey, label: 'AI Assistant', icon: Sparkles }]
      : []),
    ...(canRead('checkins')
      ? [
          { key: 'checkin' as NavKey, label: 'Check-In', icon: Heart },
          { key: 'wellness' as NavKey, label: 'Wellness', icon: Sun },
        ]
      : []),
    ...(canRead('appointments') || canRead('profile')
      ? [{ key: 'calendar' as NavKey, label: 'Calendar', icon: CalendarCheck }]
      : []),
    ...(canRead('expenses') ? [{ key: 'expenses' as NavKey, label: 'Expenses', icon: IndianRupee }] : []),
    { key: 'library', label: 'Help & Guides', icon: BookOpen },
    { key: 'alerts', label: 'Notifications', icon: Bell },
  ];

  const bottomNavPrimaryKeys: NavKey[] = ['home', 'health', 'medicines', 'family'];
  const isMoreActive = !bottomNavPrimaryKeys.includes(activeNav) || moreSheetOpen;
  const avatarInitials = getInitials(
    isSenior ? dataset.profile?.fullName || currentName : currentName
  );
  const wellbeingBadge = getMoodBadge(todayCheckin?.mood || latestCheckin?.mood);

  return (
    <div className="min-h-screen bg-[#FAFAFC] text-[#292638] flex flex-col lg:flex-row overflow-x-hidden">
      {/* Desktop Compact Left Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 bg-white border-r border-[#EAE6F2] p-3.5 justify-between sticky top-0 h-screen overflow-y-auto">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5 px-1.5 pt-1">
            <AppLogoMark size="sm" />
            <div className="min-w-0">
              <p className="font-display font-bold text-[15px] text-[#292638] leading-tight truncate">
                Care 360°
              </p>
              <p className="text-[11px] font-semibold text-[#7C4DAD]">
                {isSenior ? 'Senior Citizen' : 'Family Portal'}
              </p>
            </div>
          </div>

          {!isSenior && linkedConnections.length > 1 && (
            <select
              value={selectedConnection?.connectionId || ''}
              onChange={(e) => onSelectConnection?.(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#EAE6F2] bg-[#FAFAFC] text-xs font-semibold text-[#292638]"
            >
              {linkedConnections.map((c) => (
                <option key={c.connectionId} value={c.connectionId}>
                  {c.seniorName} ({c.relationship})
                </option>
              ))}
            </select>
          )}

          <nav className="space-y-0.5">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate(item.key)}
                  className={`w-full h-10 px-3 rounded-xl flex items-center gap-2.5 text-[13px] font-semibold transition-colors ${
                    active
                      ? 'bg-[#F0E7FA] text-[#7C4DAD]'
                      : 'text-[#626273] hover:bg-[#FAFAFC] hover:text-[#292638]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                  {item.key === 'alerts' && alertCount > 0 && (
                    <span className="ml-auto px-1.5 py-0.5 rounded-full bg-[#D32F2F] text-white text-[10px] font-mono-num">
                      {alertCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {canRead('emergency') && (
            <button
              type="button"
              onClick={() => navigate('emergency')}
              className="w-full h-11 px-3 rounded-xl bg-[#D32F2F] text-white font-semibold text-xs flex items-center justify-center gap-2 hover:opacity-95"
            >
              <ShieldAlert className="w-4 h-4 shrink-0" />
              Emergency 112
            </button>
          )}
        </div>

        <div className="space-y-1 pt-3 border-t border-[#EAE6F2]">
          <PWAInstallButton variant="subtle" className="w-full mb-1" />
          <button
            type="button"
            onClick={() => navigate('settings')}
            className={`w-full h-10 px-3 rounded-xl flex items-center gap-2.5 text-[13px] font-semibold ${
              activeNav === 'settings'
                ? 'bg-[#F0E7FA] text-[#7C4DAD]'
                : 'text-[#626273] hover:bg-[#FAFAFC]'
            }`}
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full h-10 px-3 rounded-xl flex items-center gap-2.5 text-[13px] font-semibold text-[#626273] hover:bg-[#FAFAFC]"
          >
            <LogOut className="w-4 h-4" />
            {isDemo ? 'Exit Demo' : 'Logout'}
          </button>
        </div>
      </aside>

      {/* Main App Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <OfflineBanner />

        {/* Compact Mobile Application Header (56–60px high) */}
        <header className="no-print sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-[#EAE6F2] pt-safe">
          <div className="px-3.5 sm:px-5 h-14 flex items-center justify-between gap-2 max-w-5xl mx-auto">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex items-center gap-2 min-w-0 text-left"
            >
              <AppLogoMark size="sm" />
              <div className="min-w-0">
                <p className="font-display font-bold text-[15px] text-[#292638] leading-tight truncate">
                  Care 360°
                </p>
                <p className="text-[11px] font-medium text-[#626273] leading-tight truncate">
                  {isSenior ? 'Senior Care' : 'Family View'}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={cycleTextSize}
                aria-label="Text size"
                title="Adjust text size"
                className="w-9 h-9 rounded-xl bg-[#FAFAFC] border border-[#EAE6F2] text-xs font-bold text-[#292638] flex items-center justify-center"
              >
                {textSize === 'normal' ? 'A' : textSize === 'large' ? 'A+' : 'A++'}
              </button>

              <button
                type="button"
                onClick={() => navigate('alerts')}
                aria-label="Notifications"
                className="relative w-9 h-9 rounded-xl bg-[#FAFAFC] border border-[#EAE6F2] flex items-center justify-center text-[#292638]"
              >
                <Bell className="w-4 h-4" />
                {alertCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#D32F2F] text-white text-[10px] font-mono-num font-bold flex items-center justify-center">
                    {alertCount > 9 ? '9+' : alertCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => navigate('settings')}
                aria-label="Settings"
                className="w-9 h-9 rounded-xl bg-[#FAFAFC] border border-[#EAE6F2] flex items-center justify-center text-[#626273]"
              >
                <Settings className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => navigate('settings')}
                aria-label="Profile"
                className="w-9 h-9 rounded-full bg-[#7C4DAD] text-white font-display font-bold text-xs flex items-center justify-center shrink-0"
              >
                {avatarInitials}
              </button>
            </div>
          </div>
        </header>

        {/* Floating compact confirmation toast */}
        {quickToast && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-[#292638] text-white text-xs font-semibold shadow-md flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-[#7AE5B5]" />
            {quickToast}
          </div>
        )}

        {/* Main Content Canvas */}
        <main className="flex-1 max-w-5xl w-full mx-auto px-3.5 sm:px-5 pt-3.5 pb-24 lg:pb-8">
          {/* Unlinked Family Member on non-Family/non-Settings screens (NO code on Home!) */}
          {!hasLinkedSenior && activeNav !== 'family' && activeNav !== 'settings' && activeNav !== 'library' ? (
            <div className="max-w-md mx-auto pt-4 space-y-4">
              <div className="app-card p-5 text-center space-y-3.5">
                <div className="w-20 h-16 mx-auto rounded-xl overflow-hidden border border-[#EAE6F2]">
                  <CarePhoto photoKey="familyConnection" className="w-full h-full" />
                </div>
                <div className="space-y-1">
                  <h1 className="font-display text-lg font-bold text-[#292638]">
                    No parent connected yet
                  </h1>
                  <p className="text-xs text-[#626273]">
                    Open My Family to share your linking code with your parent.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFamilySubTab('connect');
                    navigate('family');
                  }}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-[#7C4DAD] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#6A3FA0]"
                >
                  <Users className="w-4 h-4" />
                  Open My Family
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* ==================== HOME DASHBOARD ==================== */}
              {activeNav === 'home' && (
                <>
                  {/* 1. SENIOR CITIZEN EASY MODE (6 Large Pastel Tiles) */}
                  {isSenior && easyMode ? (
                    <div className="space-y-3.5">
                      <div className="app-card p-3.5 flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-11 h-11 rounded-full overflow-hidden border border-[#EAE6F2] shrink-0">
                            <CarePhoto photoKey="homeRoutine" className="w-full h-full" />
                          </div>
                          <div className="min-w-0">
                            <h1 className="font-display text-lg font-bold text-[#292638] truncate">
                              {getTimeGreeting()}, {displayFirstName} Ji
                            </h1>
                            <p className="text-xs text-[#626273]">Easy Mode</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={toggleEasyMode}
                          className="h-9 px-3 rounded-xl bg-[#F0E7FA] text-[#7C4DAD] text-xs font-semibold shrink-0"
                        >
                          Standard
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {[
                          {
                            title: 'Medicines',
                            sub: totalSlotsToday > 0 ? `${takenTodayCount}/${totalSlotsToday} taken` : 'View doses',
                            icon: Pill,
                            tone: 'bg-[#DDF5E8] text-[#145A3C]',
                            onClick: () => navigate('medicines'),
                          },
                          {
                            title: 'Check-In',
                            sub: todayCheckin ? todayCheckin.mood : 'Tap to share',
                            icon: HeartPulse,
                            tone: 'bg-[#F0E7FA] text-[#5B328A]',
                            onClick: () => navigate('checkin'),
                          },
                          {
                            title: 'My Health',
                            sub: bpPair.latest ? `BP ${bpPair.latest.value}/${bpPair.latest.secondaryValue}` : 'Add vitals',
                            icon: Activity,
                            tone: 'bg-[#E1F0FF] text-[#154C85]',
                            onClick: () => openHealthDetail(null, 'metrics'),
                          },
                          {
                            title: 'My Family',
                            sub: 'Call & messages',
                            icon: Users,
                            tone: 'bg-[#FFE8D9] text-[#9A3412]',
                            onClick: () => navigate('family'),
                          },
                          {
                            title: 'Visits',
                            sub: nextAppt ? nextAppt.doctorName : 'Appointments',
                            icon: Calendar,
                            tone: 'bg-[#FFF4CC] text-[#7A5600]',
                            onClick: () => openHealthDetail(null, 'appointments'),
                          },
                          {
                            title: 'Emergency 112',
                            sub: 'Call now',
                            icon: PhoneCall,
                            tone: 'bg-[#D32F2F] text-white',
                            onClick: () => navigate('emergency'),
                          },
                        ].map((tile) => {
                          const Icon = tile.icon;
                          return (
                            <button
                              key={tile.title}
                              type="button"
                              onClick={tile.onClick}
                              className={`min-h-[118px] p-4 rounded-2xl text-left flex flex-col justify-between transition-transform active:scale-[0.98] ${tile.tone}`}
                            >
                              <Icon className="w-7 h-7" />
                              <div>
                                <p className="font-display text-lg font-bold leading-tight">{tile.title}</p>
                                <p className="text-xs opacity-90 mt-0.5 truncate">{tile.sub}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : isSenior ? (
                    /* 2. SENIOR CITIZEN COMPACT PASTEL HOME DASHBOARD */
                    <div className="space-y-3.5">
                      {/* Compact Greeting Strip (NO dark banner!) */}
                      <section className="app-card p-3 flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-11 h-11 rounded-full overflow-hidden border border-[#EAE6F2] shrink-0">
                            <CarePhoto photoKey="homeRoutine" className="w-full h-full" />
                          </div>
                          <div className="min-w-0">
                            <h1 className="font-display text-[18px] sm:text-[20px] font-bold text-[#292638] leading-tight truncate">
                              {getTimeGreeting()}, {displayFirstName} Ji
                            </h1>
                            <p className="text-xs text-[#626273] truncate">
                              {new Date().toLocaleDateString('en-IN', {
                                weekday: 'short',
                                day: 'numeric',
                                month: 'short',
                              })}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={toggleEasyMode}
                          className="h-9 px-3 rounded-xl bg-[#F0E7FA] text-[#7C4DAD] text-xs font-semibold shrink-0"
                        >
                          Easy Mode
                        </button>
                      </section>

                      {/* Open Assistance Banner */}
                      {openRequests.length > 0 && (
                        <div className="p-3 rounded-xl bg-[#FCE4EC] border border-[#D32F2F]/30 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <AlertTriangle className="w-4 h-4 text-[#D32F2F] shrink-0" />
                            <p className="text-xs font-semibold text-[#8E1C1C] truncate">
                              Assistance requested: {openRequests[0].message}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate('emergency')}
                            className="h-8 px-2.5 rounded-lg bg-[#D32F2F] text-white text-xs font-semibold shrink-0"
                          >
                            View
                          </button>
                        </div>
                      )}

                      {/* Compact 1-Tap Wellbeing Check-In */}
                      <section className="app-card p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <h2 className="font-display text-[15px] font-semibold text-[#292638]">
                            How do you feel today?
                          </h2>
                          <span className="text-[11px] font-semibold text-[#7C4DAD]">
                            {todayCheckin ? `${todayCheckin.mood} ✓` : 'Tap once'}
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-2">
                          {HOME_CHECKIN_OPTIONS.map((opt) => {
                            const selected = todayCheckin?.mood === opt.mood;
                            return (
                              <button
                                key={opt.mood}
                                type="button"
                                disabled={quickCheckinSaving !== null}
                                onClick={() => handleQuickHomeCheckin(opt.mood)}
                                className={`py-2.5 px-1.5 rounded-xl flex flex-col items-center justify-center gap-1 transition-transform active:scale-[0.97] ${
                                  selected ? opt.activeBg : opt.bg
                                }`}
                              >
                                <span className="text-xl leading-none">{opt.emoji}</span>
                                <span className="text-[11px] font-semibold leading-none">{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </section>

                      {/* Compact 1-Tap Daily Routine Logger (Syncs to Family Member's Today Grid) */}
                      <section className="app-card p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <h2 className="font-display text-[15px] font-semibold text-[#292638]">
                            Today&apos;s Routine
                          </h2>
                          <button
                            type="button"
                            onClick={() => navigate('wellness')}
                            className="text-xs font-semibold text-[#7C4DAD]"
                          >
                            More →
                          </button>
                        </div>
                        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                          {[
                            {
                              id: 'breakfast',
                              emoji: '🍳',
                              label: 'Breakfast',
                              done: todayWellness.some((l) => l.logType === 'nutrition' && l.title.toLowerCase().includes('breakfast')),
                              bg: 'bg-[#FFE8D9]',
                              onTap: () => handleQuickActivityLog('breakfast', 'nutrition', 'Breakfast'),
                            },
                            {
                              id: 'lunch',
                              emoji: '🍽️',
                              label: 'Lunch',
                              done: todayWellness.some((l) => l.logType === 'nutrition' && l.title.toLowerCase().includes('lunch')),
                              bg: 'bg-[#FFF4CC]',
                              onTap: () => handleQuickActivityLog('lunch', 'nutrition', 'Lunch'),
                            },
                            {
                              id: 'dinner',
                              emoji: '🍲',
                              label: 'Dinner',
                              done: todayWellness.some((l) => l.logType === 'nutrition' && l.title.toLowerCase().includes('dinner')),
                              bg: 'bg-[#FCE4EC]',
                              onTap: () => handleQuickActivityLog('dinner', 'nutrition', 'Dinner'),
                            },
                            {
                              id: 'medicine',
                              emoji: '💊',
                              label: 'Medicine',
                              done: totalSlotsToday > 0 && takenTodayCount >= totalSlotsToday,
                              bg: 'bg-[#F0E7FA]',
                              onTap: () => navigate('medicines'),
                            },
                            {
                              id: 'water',
                              emoji: '💧',
                              label: 'Water',
                              done: todayWaterMl > 0,
                              bg: 'bg-[#E1F0FF]',
                              onTap: () => handleQuickActivityLog('water', 'hydration', 'Water Glass', 250, 'ml'),
                            },
                            {
                              id: 'walk',
                              emoji: '🚶',
                              label: 'Walk',
                              done: todayWellness.some((l) => l.logType === 'activity'),
                              bg: 'bg-[#DDF5E8]',
                              onTap: () => handleQuickActivityLog('walk', 'activity', 'Morning Walk', 20, 'min'),
                            },
                            {
                              id: 'sleep',
                              emoji: '😴',
                              label: 'Sleep',
                              done: todayWellness.some((l) => l.logType === 'sleep'),
                              bg: 'bg-[#D9F3F0]',
                              onTap: () => handleQuickActivityLog('sleep', 'sleep', 'Night Sleep', 7, 'hrs'),
                            },
                          ].map((act) => (
                            <button
                              key={act.id}
                              type="button"
                              disabled={quickActivityBusy === act.id}
                              onClick={act.onTap}
                              className={`relative py-2.5 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-transform active:scale-[0.96] ${
                                act.done ? 'bg-[#DDF5E8] ring-1 ring-[#147A50]/35' : act.bg
                              }`}
                            >
                              {act.done && (
                                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#147A50] text-white flex items-center justify-center">
                                  <Check className="w-2.5 h-2.5" />
                                </span>
                              )}
                              <span className="text-lg leading-none">{act.emoji}</span>
                              <span className="text-[11px] font-semibold text-[#292638] leading-none">
                                {act.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </section>

                      {/* Side-by-side Medication Ring + Family/Emergency Quick Actions */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => navigate('medicines')}
                          className="app-card p-3 flex items-center gap-2.5 text-left"
                        >
                          <CircularProgressRing
                            value={takenTodayCount}
                            max={Math.max(totalSlotsToday, 1)}
                            size={56}
                            strokeWidth={6}
                            color="#7C4DAD"
                            trackColor="#F0E7FA"
                            label={totalSlotsToday > 0 ? `${takenTodayCount}/${totalSlotsToday}` : '0'}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#626273]">Medicines</p>
                            <p className="font-display text-sm font-bold text-[#292638]">
                              {totalSlotsToday > 0 ? `${takenTodayCount}/${totalSlotsToday} Taken` : 'Add meds'}
                            </p>
                            <p className="text-[11px] font-semibold text-[#7C4DAD] mt-0.5">View All →</p>
                          </div>
                        </button>

                        <div className="flex flex-col gap-2">
                          <a
                            href="tel:112"
                            className="flex-1 px-3 py-2 rounded-[14px] bg-[#D32F2F] text-white flex items-center justify-between gap-2"
                          >
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                              <PhoneCall className="w-4 h-4 shrink-0" />
                              Emergency 112
                            </span>
                            <span className="text-[10px] font-semibold bg-white/20 px-1.5 py-0.5 rounded-md">
                              Call
                            </span>
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setFamilyInitialTab('access');
                              navigate('family');
                            }}
                            className="flex-1 px-3 py-2 rounded-[14px] bg-[#F0E7FA] text-[#7C4DAD] flex items-center justify-between gap-2"
                          >
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                              <Users className="w-4 h-4 shrink-0" />
                              My Family
                            </span>
                            <span className="text-[11px] font-semibold">Open →</span>
                          </button>
                        </div>
                      </div>

                      {/* 10-Card Compact Pastel Health Grid */}
                      <section className="space-y-2">
                        <div className="flex items-center justify-between px-0.5">
                          <h2 className="font-display text-[16px] font-semibold text-[#292638]">
                            Health Overview
                          </h2>
                          <button
                            type="button"
                            onClick={() => openHealthDetail(null, 'metrics')}
                            className="text-xs font-semibold text-[#7C4DAD]"
                          >
                            All →
                          </button>
                        </div>
                        <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
                          {tenHealthCards.map((card) => {
                            const Icon = card.icon;
                            const isEmpty = card.value === '—';
                            return (
                              <button
                                key={card.id}
                                type="button"
                                onClick={() => openHealthDetail(card.id, 'metrics')}
                                className={`min-h-[96px] p-3 rounded-[14px] text-left flex flex-col justify-between transition-transform active:scale-[0.98] ${card.cardBg}`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${card.iconTone}`}>
                                    <Icon className="w-4 h-4" />
                                  </span>
                                  {card.trend === 'up' && <ArrowUpRight className="w-3.5 h-3.5 text-[#C2541A]" />}
                                  {card.trend === 'down' && <ArrowDownRight className="w-3.5 h-3.5 text-[#147A50]" />}
                                </div>
                                <div className="mt-2">
                                  <p className="text-[12px] font-semibold text-[#292638]/80 leading-tight truncate">
                                    {card.label}
                                  </p>
                                  <p className="font-mono-num text-[22px] font-bold text-[#292638] leading-tight mt-0.5">
                                    {card.value}
                                    {!isEmpty && card.unit && (
                                      <span className="text-[11px] font-semibold text-[#626273] ml-1">
                                        {card.unit}
                                      </span>
                                    )}
                                  </p>
                                  <p className="text-[11px] text-[#626273] truncate">{card.updated}</p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </section>

                      {/* Compact Upcoming Appointment Strip */}
                      <button
                        type="button"
                        onClick={() => openHealthDetail(null, 'appointments')}
                        className="w-full app-card p-3 flex items-center justify-between gap-3 text-left"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-9 h-9 rounded-xl bg-[#E1F0FF] text-[#1D63B8] flex items-center justify-center shrink-0">
                            <Calendar className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-[#626273]">Next Visit</p>
                            <p className="text-sm font-bold text-[#292638] truncate">
                              {nextAppt ? nextAppt.doctorName : 'No upcoming visit'}
                            </p>
                            {nextAppt && (
                              <p className="text-xs text-[#626273] font-mono-num">
                                {nextAppt.appointmentDate}
                                {nextAppt.appointmentTime ? ` · ${nextAppt.appointmentTime}` : ''}
                              </p>
                            )}
                          </div>
                        </div>
                        <Bell className="w-4 h-4 text-[#7C4DAD] shrink-0" />
                      </button>
                    </div>
                  ) : (
                    /* 3. FAMILY MEMBER VISUAL HEALTH DASHBOARD (ZERO UNIQUE CODE ON HOME!) */
                    <div className="space-y-3.5">
                      {/* A. Compact Parent Profile Strip */}
                      <section className="app-card p-3 flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-[#F0E7FA] shrink-0">
                            <CarePhoto photoKey="homeRoutine" className="w-full h-full" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h1 className="font-display text-[17px] font-bold text-[#292638] leading-tight truncate">
                                {seniorFullName}
                              </h1>
                              {seniorAge && (
                                <span className="text-xs font-semibold text-[#626273]">
                                  · {seniorAge} yrs
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#626273] truncate">
                              {selectedConnection?.relationship || 'Parent'} · {lastUpdatedLabel}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {linkedConnections.length > 1 && (
                            <select
                              aria-label="Switch parent"
                              value={selectedConnection?.connectionId || ''}
                              onChange={(e) => onSelectConnection?.(e.target.value)}
                              className="h-9 max-w-[92px] px-2 rounded-xl bg-[#F0E7FA] text-[#7C4DAD] text-xs font-semibold border-0"
                            >
                              {linkedConnections.map((c) => (
                                <option key={c.connectionId} value={c.connectionId}>
                                  {c.seniorName.split(' ')[0]}
                                </option>
                              ))}
                            </select>
                          )}

                          {onRefreshConnections && (
                            <button
                              type="button"
                              onClick={handleRefreshDashboard}
                              aria-label="Refresh health updates"
                              className="w-9 h-9 rounded-xl bg-[#FAFAFC] border border-[#EAE6F2] text-[#626273] flex items-center justify-center"
                            >
                              <RefreshCw className={`w-4 h-4 ${refreshingData ? 'animate-spin text-[#7C4DAD]' : ''}`} />
                            </button>
                          )}

                          {seniorPhone ? (
                            <a
                              href={`tel:${seniorPhone}`}
                              aria-label={`Call ${seniorFullName}`}
                              className="w-9 h-9 rounded-xl bg-[#DDF5E8] text-[#147A50] flex items-center justify-center"
                            >
                              <PhoneCall className="w-4 h-4" />
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setFamilySubTab('messages');
                                navigate('family');
                              }}
                              aria-label="Message parent"
                              className="w-9 h-9 rounded-xl bg-[#F0E7FA] text-[#7C4DAD] flex items-center justify-center"
                            >
                              <MessageSquare className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </section>

                      {/* Urgent Assistance Alert (only when actually open) */}
                      {openRequests.length > 0 && canRead('emergency') && (
                        <div className="p-3 rounded-xl bg-[#FCE4EC] border border-[#D32F2F]/35 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <AlertTriangle className="w-4 h-4 text-[#D32F2F] shrink-0" />
                            <p className="text-xs font-bold text-[#8E1C1C] truncate">
                              Needs assistance: {openRequests[0].message}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate('emergency')}
                            className="h-8 px-3 rounded-lg bg-[#D32F2F] text-white text-xs font-semibold shrink-0"
                          >
                            Open
                          </button>
                        </div>
                      )}

                      {/* B. 10-Card Pastel Health Overview Dashboard */}
                      {canRead('measurements') && (
                        <section className="space-y-2">
                          <div className="flex items-center justify-between px-0.5">
                            <h2 className="font-display text-[16px] font-semibold text-[#292638]">
                              Health Overview
                            </h2>
                            <button
                              type="button"
                              onClick={() => openHealthDetail(null, 'metrics')}
                              className="text-xs font-semibold text-[#7C4DAD]"
                            >
                              Details →
                            </button>
                          </div>

                          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
                            {tenHealthCards.map((card) => {
                              const Icon = card.icon;
                              const isEmpty = card.value === '—';
                              return (
                                <button
                                  key={card.id}
                                  type="button"
                                  onClick={() => openHealthDetail(card.id, 'metrics')}
                                  className={`min-h-[96px] p-3 rounded-[14px] text-left flex flex-col justify-between transition-transform active:scale-[0.98] ${card.cardBg}`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${card.iconTone}`}>
                                      <Icon className="w-4 h-4" />
                                    </span>
                                    {card.trend === 'up' && <ArrowUpRight className="w-3.5 h-3.5 text-[#C2541A]" />}
                                    {card.trend === 'down' && <ArrowDownRight className="w-3.5 h-3.5 text-[#147A50]" />}
                                  </div>
                                  <div className="mt-2">
                                    <p className="text-[12px] font-semibold text-[#292638]/80 leading-tight truncate">
                                      {card.label}
                                    </p>
                                    <p className="font-mono-num text-[22px] font-bold text-[#292638] leading-tight mt-0.5">
                                      {card.value}
                                      {!isEmpty && card.unit && (
                                        <span className="text-[11px] font-semibold text-[#626273] ml-1">
                                          {card.unit}
                                        </span>
                                      )}
                                    </p>
                                    <p className="text-[11px] text-[#626273] truncate">{card.updated}</p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </section>
                      )}

                      {/* E & F. Daily Wellbeing + Medication Progress (Compact Side-by-Side) */}
                      <div className="grid grid-cols-2 gap-2.5">
                        {canRead('checkins') && (
                          <button
                            type="button"
                            onClick={() => navigate('checkin')}
                            className="app-card p-3 flex flex-col justify-between text-left"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-[#626273]">Wellbeing</span>
                              <span className="text-[11px] text-[#626273]">
                                {todayCheckin ? 'Today' : latestCheckin ? latestCheckin.dateKey.slice(5) : ''}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-2">
                              <span
                                className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 ${wellbeingBadge.tone}`}
                              >
                                {wellbeingBadge.emoji}
                              </span>
                              <div className="min-w-0">
                                <p className="font-display text-[15px] font-bold text-[#292638] truncate">
                                  {wellbeingBadge.label}
                                </p>
                                <p className="text-[11px] text-[#626273] truncate">
                                  {todayCheckin ? 'Check-in saved' : 'No update today'}
                                </p>
                              </div>
                            </div>
                          </button>
                        )}

                        {canRead('medications') && (
                          <button
                            type="button"
                            onClick={() => navigate('medicines')}
                            className="app-card p-3 flex items-center gap-2.5 text-left"
                          >
                            <CircularProgressRing
                              value={takenTodayCount}
                              max={Math.max(totalSlotsToday, 1)}
                              size={58}
                              strokeWidth={6}
                              color="#7C4DAD"
                              trackColor="#F0E7FA"
                              label={totalSlotsToday > 0 ? `${takenTodayCount}/${totalSlotsToday}` : '0'}
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#626273] flex items-center gap-1">
                                <Pill className="w-3.5 h-3.5 text-[#7C4DAD]" />
                                Medicines
                              </p>
                              <p className="font-display text-[15px] font-bold text-[#292638] mt-0.5">
                                {totalSlotsToday > 0 ? `${takenTodayCount}/${totalSlotsToday} Taken` : 'None set'}
                              </p>
                              <p className="text-[11px] font-semibold text-[#7C4DAD]">View All →</p>
                            </div>
                          </button>
                        )}
                      </div>

                      {/* C. Compact Health Trends Chart */}
                      {canRead('measurements') && (
                        <section className="app-card p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => openHealthDetail(trendMetric, 'metrics')}
                              className="font-display text-[15px] font-semibold text-[#292638] hover:text-[#7C4DAD]"
                            >
                              Health Trends →
                            </button>
                            <div className="inline-flex rounded-lg bg-[#FAFAFC] border border-[#EAE6F2] p-0.5">
                              {(['7d', '30d', '90d'] as TrendRangeKey[]).map((r) => (
                                <button
                                  key={r}
                                  type="button"
                                  onClick={() => setTrendRange(r)}
                                  className={`px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase ${
                                    trendRange === r
                                      ? 'bg-[#7C4DAD] text-white'
                                      : 'text-[#626273]'
                                  }`}
                                >
                                  {r}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                            {(
                              [
                                { k: 'bp', label: 'BP' },
                                { k: 'glucose', label: 'Sugar' },
                                { k: 'pulse', label: 'Heart' },
                                { k: 'weight', label: 'Weight' },
                                { k: 'sleep', label: 'Sleep' },
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.k}
                                type="button"
                                onClick={() => setTrendMetric(opt.k)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                                  trendMetric === opt.k
                                    ? 'bg-[#F0E7FA] text-[#7C4DAD]'
                                    : 'bg-[#FAFAFC] text-[#626273]'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>

                          {trendChartData.length < 2 ? (
                            <div className="h-28 rounded-xl bg-[#FAFAFC] flex items-center justify-center text-xs text-[#626273] px-4 text-center">
                              At least 2 readings needed to display trend
                            </div>
                          ) : (
                            <div className="h-36 w-full">
                              <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={trendChartData} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="#EFEBF7" />
                                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#626273' }} />
                                  <YAxis tick={{ fontSize: 11, fill: '#626273' }} />
                                  <Tooltip />
                                  <Line
                                    type="monotone"
                                    dataKey="primary"
                                    stroke="#7C4DAD"
                                    strokeWidth={2.5}
                                    dot={{ r: 3 }}
                                  />
                                  {trendMetric === 'bp' && (
                                    <Line
                                      type="monotone"
                                      dataKey="secondary"
                                      stroke="#147A50"
                                      strokeWidth={2}
                                      dot={{ r: 3 }}
                                    />
                                  )}
                                </LineChart>
                              </ResponsiveContainer>
                            </div>
                          )}
                        </section>
                      )}

                      {/* D. "Today" Updates Grid */}
                      {(canRead('checkins') || canRead('medications')) && (
                        <section className="app-card p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <h2 className="font-display text-[15px] font-semibold text-[#292638]">
                              Today
                            </h2>
                            <span className="text-[11px] text-[#626273]">
                              ✓ Done · • Pending · — No update
                            </span>
                          </div>

                          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                            {todayStatusItems.map((item) => {
                              const tone =
                                item.state === 'done'
                                  ? 'bg-[#DDF5E8] text-[#145A3C]'
                                  : item.state === 'pending'
                                  ? 'bg-[#FFF4CC] text-[#8A6100]'
                                  : 'bg-[#F4F3F8] text-[#626273]';
                              const badge =
                                item.state === 'done'
                                  ? '✓'
                                  : item.state === 'pending'
                                  ? '•'
                                  : '—';
                              return (
                                <div
                                  key={item.id}
                                  className={`px-2.5 py-2 rounded-xl flex items-center justify-between gap-1 ${tone}`}
                                >
                                  <span className="inline-flex items-center gap-1 min-w-0">
                                    <span className="text-sm leading-none">{item.emoji}</span>
                                    <span className="text-[11px] font-semibold truncate">{item.label}</span>
                                  </span>
                                  <span className="text-xs font-bold shrink-0">{badge}</span>
                                </div>
                              );
                            })}
                          </div>
                        </section>
                      )}

                      {/* G. Single Compact Upcoming Appointment Strip */}
                      {canRead('appointments') && (
                        <button
                          type="button"
                          onClick={() => openHealthDetail(null, 'appointments')}
                          className="w-full app-card p-3 flex items-center justify-between gap-3 text-left"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-9 h-9 rounded-xl bg-[#E1F0FF] text-[#1D63B8] flex items-center justify-center shrink-0">
                              <Calendar className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-[11px] font-semibold text-[#626273]">Next Visit</p>
                              <p className="text-sm font-bold text-[#292638] truncate">
                                {nextAppt ? nextAppt.doctorName : 'No scheduled visit'}
                              </p>
                              {nextAppt && (
                                <p className="text-xs text-[#626273] font-mono-num">
                                  {nextAppt.appointmentDate}
                                  {nextAppt.appointmentTime ? ` · ${nextAppt.appointmentTime}` : ''}
                                </p>
                              )}
                            </div>
                          </div>
                          <Bell className="w-4 h-4 text-[#7C4DAD] shrink-0" />
                        </button>
                      )}

                      {/* H. Compact Recent Activity Timeline */}
                      <section className="app-card p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <h2 className="font-display text-[15px] font-semibold text-[#292638]">
                            Recent Activity
                          </h2>
                          <button
                            type="button"
                            onClick={() => navigate('alerts')}
                            className="text-xs font-semibold text-[#7C4DAD]"
                          >
                            View All →
                          </button>
                        </div>

                        {recentActivity.length === 0 ? (
                          <p className="text-xs text-[#626273] py-2">No recent updates recorded.</p>
                        ) : (
                          <div className="space-y-1.5">
                            {recentActivity.map((item) => (
                              <div
                                key={item.id}
                                className="flex items-center justify-between gap-2.5 py-1.5 px-2 rounded-xl bg-[#FAFAFC]"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm shrink-0 ${item.bg}`}>
                                    {item.icon}
                                  </span>
                                  <p className="text-xs font-semibold text-[#292638] capitalize truncate">
                                    {item.title}
                                  </p>
                                </div>
                                <span className="text-[11px] font-mono-num text-[#626273] shrink-0">
                                  {item.time}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    </div>
                  )}
                </>
              )}

              {/* ==================== SECONDARY SCREENS ==================== */}
              {activeNav === 'checkin' && canRead('checkins') && (
                <DailyCheckinPanel
                  checkins={dataset.checkins}
                  canEdit={canEdit('checkins')}
                  onSaveCheckin={onSaveCheckin}
                  currentUid={currentUid}
                />
              )}

              {activeNav === 'medicines' && canRead('medications') && (
                <MedicationsPanel
                  medications={dataset.medications}
                  logs={dataset.medicationLogs}
                  canEdit={canEdit('medications')}
                  canDelete={isSenior}
                  currentUid={currentUid}
                  onAddMedication={onAddMedication}
                  onRemoveMedication={onRemoveMedication}
                  onLogDose={onLogDose}
                />
              )}

              {activeNav === 'health' && (
                <HealthAndEyePanel
                  key={`health-${healthNavNonce}`}
                  initialMetric={healthInitialMetric}
                  initialSection={healthInitialSection}
                  measurements={dataset.measurements}
                  eyeRecords={dataset.eyeRecords}
                  appointments={dataset.appointments}
                  wellnessLogs={wellnessLogs}
                  canReadVitals={canRead('measurements')}
                  canReadEye={canRead('eyeHealth')}
                  canReadAppointments={canRead('appointments')}
                  canEditVitals={canEdit('measurements')}
                  canEditEye={canEdit('eyeHealth')}
                  canEditAppointments={canEdit('appointments')}
                  currentUid={currentUid}
                  currentName={currentName}
                  onAddMeasurement={onAddMeasurement}
                  onAddEyeRecord={onAddEyeRecord}
                  onAddAppointment={onAddAppointment}
                  onUpdateAppointmentStatus={onUpdateAppointmentStatus}
                  onOpenWellness={() => navigate('wellness')}
                />
              )}

              {activeNav === 'files' && canRead('documents') && (
                <MedicalFilePanel
                  documents={dataset.documents || []}
                  canEdit={canEdit('documents')}
                  canDelete={isSenior}
                  isDemo={isDemo}
                  currentUid={currentUid}
                  currentName={currentName}
                  getIdToken={getIdToken}
                  onAddDocument={onAddDocument}
                  onUpdateDocument={onUpdateDocument}
                  onDeleteDocument={onDeleteDocument}
                />
              )}

              {activeNav === 'calendar' && (
                <PreventiveCalendarPanel
                  exams={dataset.preventiveExams || []}
                  conditions={dataset.conditions || []}
                  canEditExams={canEdit('appointments')}
                  canEditConditions={canEdit('profile')}
                  canDelete={isSenior}
                  currentUid={currentUid}
                  onAddExam={onAddPreventiveExam}
                  onRemoveExam={onRemovePreventiveExam}
                  onAddCondition={onAddCondition}
                  onRemoveCondition={onRemoveCondition}
                />
              )}

              {activeNav === 'wellness' && canRead('checkins') && (
                <WellnessPanel
                  profile={dataset.profile}
                  wellnessLogs={wellnessLogs}
                  privateJournal={isSenior ? dataset.privateJournal || [] : []}
                  isSenior={isSenior}
                  canEdit={canEdit('checkins')}
                  currentUid={currentUid}
                  onAddWellnessLog={onAddWellnessLog}
                  onAddJournalEntry={isSenior ? onAddJournalEntry : undefined}
                  onDeleteJournalEntry={isSenior ? onDeleteJournalEntry : undefined}
                />
              )}

              {activeNav === 'expenses' && canRead('expenses') && (
                <ExpensesPanel
                  expenses={dataset.expenses || []}
                  canEdit={canEdit('expenses')}
                  canDelete={isSenior}
                  currentUid={currentUid}
                  onAddExpense={onAddExpense}
                  onUpdateReimbursement={onUpdateExpenseReimbursement}
                  onRemoveExpense={onRemoveExpense}
                />
              )}

              {activeNav === 'library' && <LibraryPanel />}

              {activeNav === 'alerts' && (
                <NotificationsPanel dataset={dataset} isSenior={isSenior} />
              )}

              {/* MY FAMILY SCREEN (Unique Code Exclusively Here!) */}
              {activeNav === 'family' && (
                isSenior ? (
                  <FamilyPanel
                    role={role}
                    isDemo={isDemo}
                    initialTab={familyInitialTab}
                    messages={dataset.messages}
                    connections={dataset.connections}
                    invitations={dataset.invitations}
                    primaryContactPhone={seniorPhone}
                    onSendMessage={onSendMessage}
                    onLookupFamilyRequest={onLookupFamilyRequest}
                    onApproveFamilyRequest={onApproveFamilyRequest}
                    onCreateInvite={onCreateInvite}
                    onRevokeInvite={onRevokeInvite}
                    onUpdateConnection={onUpdateConnection}
                  />
                ) : (
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <h1 className="font-display text-[20px] font-bold text-[#292638]">My Family</h1>
                      {hasLinkedSenior && (
                        <div className="inline-flex p-0.5 bg-[#F0E7FA] rounded-xl gap-0.5">
                          <button
                            type="button"
                            onClick={() => setFamilySubTab('connect')}
                            className={`h-8 px-3 rounded-lg text-xs font-semibold ${
                              familySubTab === 'connect'
                                ? 'bg-white text-[#7C4DAD] shadow-2xs'
                                : 'text-[#626273]'
                            }`}
                          >
                            Family Code
                          </button>
                          <button
                            type="button"
                            onClick={() => setFamilySubTab('messages')}
                            className={`h-8 px-3 rounded-lg text-xs font-semibold ${
                              familySubTab === 'messages'
                                ? 'bg-white text-[#7C4DAD] shadow-2xs'
                                : 'text-[#626273]'
                            }`}
                          >
                            Messages
                          </button>
                        </div>
                      )}
                    </div>

                    {familySubTab === 'connect' || !hasLinkedSenior ? (
                      <FamilyCodeConnectCard
                        isDemo={isDemo}
                        familyRequests={familyRequests}
                        linkedConnections={linkedConnections}
                        onCreateFamilyRequest={onCreateFamilyRequest}
                        onCancelFamilyRequest={onCancelFamilyRequest}
                        onRefreshConnections={onRefreshConnections}
                        onAcceptInviteCode={onAcceptInviteCode}
                        onOpenMessages={hasLinkedSenior ? () => setFamilySubTab('messages') : undefined}
                        onSelectParent={(id) => {
                          onSelectConnection?.(id);
                          navigate('home');
                        }}
                      />
                    ) : (
                      <FamilyPanel
                        role={role}
                        isDemo={isDemo}
                        initialTab="messages"
                        messages={dataset.messages}
                        connections={dataset.connections}
                        invitations={dataset.invitations}
                        primaryContactPhone={seniorPhone}
                        onSendMessage={onSendMessage}
                      />
                    )}
                  </div>
                )
              )}

              {activeNav === 'companion' && (
                <CareCompanionPanel dataset={dataset} getIdToken={getIdToken} />
              )}

              {activeNav === 'emergency' && canRead('emergency') && (
                <EmergencyPanel
                  profile={dataset.profile}
                  medications={dataset.medications}
                  requests={dataset.assistanceRequests}
                  isSenior={isSenior}
                  onSendAssistanceAlert={onSendAssistanceAlert}
                  onAcknowledgeRequest={onAcknowledgeRequest}
                />
              )}

              {activeNav === 'settings' && (
                <SettingsPanel
                  role={role}
                  displayName={currentName}
                  email={currentEmail}
                  membershipPlan={membershipPlan}
                  dataset={dataset}
                  isDemo={isDemo}
                  getIdToken={getIdToken}
                  onSaveProfile={onSaveProfile}
                  onSyncPreferences={onSyncPreferences}
                  onRequestAccountDeletion={onRequestAccountDeletion}
                  onSignOut={onSignOut}
                />
              )}
            </>
          )}
        </main>

        {/* MORE SHEET — Compact Colourful 15-Icon Visual Grid */}
        {moreSheetOpen && (
          <div
            className="no-print lg:hidden fixed inset-0 z-40 bg-[#292638]/40 backdrop-blur-xs flex items-end"
            onClick={() => setMoreSheetOpen(false)}
          >
            <div
              className="w-full bg-white rounded-t-3xl p-4 pb-24 max-h-[82vh] overflow-y-auto space-y-4 shadow-2xl animate-sheet-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[17px] font-bold text-[#292638]">More</h2>
                <button
                  type="button"
                  onClick={() => setMoreSheetOpen(false)}
                  aria-label="Close"
                  className="w-9 h-9 rounded-xl bg-[#FAFAFC] flex items-center justify-center text-[#626273]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {moreGridItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.onClick}
                      className="p-2.5 rounded-2xl bg-[#FAFAFC] border border-[#EAE6F2] flex flex-col items-center justify-center text-center gap-1.5 active:scale-[0.97]"
                    >
                      <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.tone}`}>
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="text-[11px] font-semibold text-[#292638] leading-tight">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Compact Accessibility & Install Strip */}
              <div className="pt-2.5 border-t border-[#EAE6F2] space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  {isSenior && (
                    <button
                      type="button"
                      onClick={toggleEasyMode}
                      className={`h-10 px-3 rounded-xl text-xs font-semibold border ${
                        easyMode
                          ? 'bg-[#7C4DAD] text-white border-[#7C4DAD]'
                          : 'bg-[#FAFAFC] text-[#292638] border-[#EAE6F2]'
                      }`}
                    >
                      {easyMode ? 'Easy Mode: ON' : 'Easy Mode'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={toggleHighContrast}
                    className={`h-10 px-3 rounded-xl text-xs font-semibold border ${
                      highContrast
                        ? 'bg-[#292638] text-white border-[#292638]'
                        : 'bg-[#FAFAFC] text-[#292638] border-[#EAE6F2]'
                    }`}
                  >
                    {highContrast ? 'Contrast: ON' : 'High Contrast'}
                  </button>
                </div>
                <PWAInstallButton variant="primary" className="w-full" />
              </div>
            </div>
          </div>
        )}

        {/* FIXED 5-ITEM MOBILE BOTTOM NAVIGATION BAR */}
        <nav
          aria-label="Primary navigation"
          className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#EAE6F2] pb-safe"
        >
          <div className="grid grid-cols-5 h-[64px] max-w-lg mx-auto px-1">
            {[
              { key: 'home' as const, label: 'Home', icon: Home, disabled: false },
              {
                key: 'health' as const,
                label: isSenior ? 'My Health' : 'Health',
                icon: HeartPulse,
                disabled: !hasLinkedSenior || (!isSenior && !canRead('measurements') && !canRead('eyeHealth') && !canRead('appointments')),
              },
              {
                key: 'medicines' as const,
                label: 'Medicines',
                icon: Pill,
                disabled: !hasLinkedSenior || !canRead('medications'),
              },
              { key: 'family' as const, label: 'My Family', icon: Users, disabled: false },
            ].map((item) => {
              const Icon = item.icon;
              const active = !moreSheetOpen && activeNav === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  disabled={item.disabled}
                  onClick={() => navigate(item.key)}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors disabled:opacity-35 ${
                    active ? 'text-[#7C4DAD]' : 'text-[#626273]'
                  }`}
                >
                  <span
                    className={`w-10 h-7 rounded-full flex items-center justify-center transition-colors ${
                      active ? 'bg-[#F0E7FA]' : 'bg-transparent'
                    }`}
                  >
                    <Icon className="w-[19px] h-[19px]" />
                  </span>
                  <span className="text-[11px] font-semibold leading-none truncate max-w-[66px]">
                    {item.label}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setMoreSheetOpen((v) => !v)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                isMoreActive ? 'text-[#7C4DAD]' : 'text-[#626273]'
              }`}
            >
              <span
                className={`w-10 h-7 rounded-full flex items-center justify-center transition-colors ${
                  isMoreActive ? 'bg-[#F0E7FA]' : 'bg-transparent'
                }`}
              >
                <LayoutGrid className="w-[19px] h-[19px]" />
              </span>
              <span className="text-[11px] font-semibold leading-none">More</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
