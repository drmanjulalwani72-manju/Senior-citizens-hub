import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  BookOpen,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Eye,
  FolderOpen,
  HeartPulse,
  Home,
  IndianRupee,
  Link2,
  LogOut,
  Menu,
  MessageSquare,
  PhoneCall,
  Pill,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react';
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
import { CarePhoto } from './CarePhoto';
import { CareCompanionPanel } from './panels/CareCompanionPanel';
import { DailyCheckinPanel } from './panels/DailyCheckinPanel';
import { EmergencyPanel } from './panels/EmergencyPanel';
import { ExpensesPanel } from './panels/ExpensesPanel';
import { FamilyPanel } from './panels/FamilyPanel';
import { HealthAndEyePanel } from './panels/HealthAndEyePanel';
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
  | 'connect'
  | 'settings';

interface CareWorkspaceProps {
  role: UserRole;
  isDemo: boolean;
  currentUid: string;
  currentName: string;
  currentEmail: string;
  membershipPlan?: MembershipPlanKey;
  dataset: SeniorDataset;
  // Family multi-senior switching
  linkedConnections?: FamilyConnection[];
  selectedConnection?: FamilyConnection | null;
  onSelectConnection?: (connectionId: string) => void;
  onAcceptInviteCode?: (code: string) => Promise<void>;
  // Data handlers
  onSaveProfile?: (
    input: Omit<SeniorProfile, 'seniorId' | 'ownerUid' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onSaveCheckin: (entry: Omit<DailyCheckin, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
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
  onSelectConnection,
  onAcceptInviteCode,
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Family invite acceptance input
  const [inviteInput, setInviteInput] = useState('');
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteMsg, setInviteMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const isSenior = role === 'senior';
  const perms = isSenior ? null : selectedConnection?.permissions || null;
  const familyCanEdit = !isSenior && selectedConnection?.accessLevel === 'edit';

  const canRead = (key: keyof FamilyPermissions) => isSenior || Boolean(perms?.[key]);
  const canEdit = (key: keyof FamilyPermissions) => isSenior || (familyCanEdit && Boolean(perms?.[key]));

  const todayKey = getTodayDateKey();
  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const latestBp = dataset.measurements.find((m) => m.parameterType === 'blood_pressure');
  const latestGlucose = dataset.measurements.find((m) =>
    ['fasting_glucose', 'post_meal_glucose', 'random_glucose'].includes(m.parameterType)
  );
  const todayCheckin = dataset.checkins.find((c) => c.dateKey === todayKey);
  const activeMeds = dataset.medications.filter((m) => m.status === 'active');
  const todayLogs = dataset.medicationLogs.filter((l) => l.dateKey === todayKey);
  const takenTodayCount = todayLogs.filter((l) => l.adherenceStatus === 'taken').length;
  const totalSlotsToday = activeMeds.reduce((sum, m) => sum + m.timeSlots.length, 0);
  const nextAppt = dataset.appointments
    .filter((a) => a.status === 'Scheduled' && a.appointmentDate >= todayKey)
    .sort((a, b) => a.appointmentDate.localeCompare(b.appointmentDate))[0];

  const seniorNavItems: Array<{ key: NavKey; label: string; icon: typeof Home }> = [
    { key: 'home', label: 'Home', icon: Home },
    { key: 'checkin', label: 'Daily Check-In', icon: HeartPulse },
    { key: 'medicines', label: 'My Medicines', icon: Pill },
    { key: 'health', label: 'My Health & Eye', icon: Activity },
    { key: 'files', label: 'My Medical File', icon: FolderOpen },
    { key: 'calendar', label: 'Health Calendar', icon: CalendarCheck },
    { key: 'wellness', label: 'Wellness', icon: Sun },
    { key: 'expenses', label: 'Expenses (₹)', icon: IndianRupee },
    { key: 'family', label: 'My Family', icon: Users },
    { key: 'companion', label: 'Care Companion', icon: Sparkles },
    { key: 'library', label: 'Health Guides', icon: BookOpen },
    { key: 'alerts', label: 'Alerts', icon: Bell },
  ];

  const familyNavItems: Array<{ key: NavKey; label: string; icon: typeof Home }> = [
    { key: 'home', label: 'Family Overview', icon: Home },
    ...(canRead('medications') ? [{ key: 'medicines' as NavKey, label: 'Medicines', icon: Pill }] : []),
    ...(canRead('measurements') || canRead('eyeHealth') || canRead('appointments')
      ? [{ key: 'health' as NavKey, label: 'Health & Eye', icon: Activity }]
      : []),
    ...(canRead('checkins')
      ? [
          { key: 'checkin' as NavKey, label: 'Daily Wellbeing', icon: HeartPulse },
          { key: 'wellness' as NavKey, label: 'Wellness Logs', icon: Sun },
        ]
      : []),
    ...(canRead('documents')
      ? [{ key: 'files' as NavKey, label: 'Medical Records', icon: FolderOpen }]
      : []),
    ...(canRead('appointments') || canRead('profile')
      ? [{ key: 'calendar' as NavKey, label: 'Health Calendar', icon: CalendarCheck }]
      : []),
    ...(canRead('expenses')
      ? [{ key: 'expenses' as NavKey, label: 'Medical Expenses', icon: IndianRupee }]
      : []),
    { key: 'family', label: 'Messages', icon: MessageSquare },
    ...(canRead('reports') !== false
      ? [{ key: 'companion' as NavKey, label: 'Reports & AI', icon: Sparkles }]
      : []),
    { key: 'alerts', label: 'Notifications', icon: Bell },
    { key: 'connect', label: 'Connect Parent', icon: Link2 },
  ];

  const navItems = isSenior ? seniorNavItems : familyNavItems;

  const navigate = (key: NavKey) => {
    setActiveNav(key);
    setMobileMenuOpen(false);
  };

  const handleAcceptCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAcceptInviteCode || !inviteInput.trim()) return;
    setInviteBusy(true);
    setInviteMsg(null);
    try {
      await onAcceptInviteCode(inviteInput.trim().toUpperCase());
      setInviteInput('');
      setInviteMsg({ ok: true, text: 'Connected! You can now view authorized updates.' });
      setActiveNav('home');
    } catch (err) {
      setInviteMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Could not accept invitation code.',
      });
    } finally {
      setInviteBusy(false);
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
    if (next) setActiveNav('home');
  };

  const toggleHighContrast = () => {
    const next = !highContrast;
    setHighContrast(next);
    void onSyncPreferences?.({ highContrast: next });
  };

  const hasLinkedSenior = isSenior || Boolean(selectedConnection);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1F1B24] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-[#E5DFEC] p-4 justify-between sticky top-0 h-screen overflow-y-auto">
        <div className="space-y-4">
          <div className="px-2 pt-1">
            <p className="font-display font-bold text-lg text-[#6A1B9A] leading-tight">
              Senior Citizen Care 360°
            </p>
            <p className="text-xs text-[#5B5366] mt-0.5">
              {isSenior ? 'Senior Citizen Space' : 'Family Member Space'}
            </p>
          </div>

          {/* Family Multi-Parent Switcher */}
          {!isSenior && linkedConnections.length > 0 && (
            <div className="px-1">
              <label className="block text-xs font-medium text-[#5B5366] mb-1">
                Viewing Parent
              </label>
              <select
                value={selectedConnection?.connectionId || ''}
                onChange={(e) => onSelectConnection?.(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E5DFEC] bg-[#FAF9F6] text-sm font-semibold text-[#1F1B24]"
              >
                {linkedConnections.map((c) => (
                  <option key={c.connectionId} value={c.connectionId}>
                    {c.seniorName} ({c.relationship})
                  </option>
                ))}
              </select>
            </div>
          )}

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate(item.key)}
                  className={`w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[#EDE0F7] text-[#6A1B9A]'
                      : 'text-[#5B5366] hover:bg-[#FAF9F6] hover:text-[#1F1B24]'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {canRead('emergency') && (
            <button
              type="button"
              onClick={() => navigate('emergency')}
              className="w-full min-h-[50px] px-4 rounded-xl bg-[#D32F2F] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-95"
            >
              <ShieldAlert className="w-5 h-5 shrink-0" />
              Emergency Help (112)
            </button>
          )}
        </div>

        <div className="space-y-1 pt-4 border-t border-[#E5DFEC]">
          <button
            type="button"
            onClick={() => navigate('settings')}
            className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium ${
              activeNav === 'settings'
                ? 'bg-[#EDE0F7] text-[#6A1B9A]'
                : 'text-[#5B5366] hover:bg-[#FAF9F6]'
            }`}
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium text-[#5B5366] hover:bg-[#FAF9F6]"
          >
            <LogOut className="w-4 h-4" />
            {isDemo ? 'Exit Demo' : 'Sign Out'}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Top Bar with Accessibility Controls */}
        <header className="no-print sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E5DFEC] px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Open menu"
              className="lg:hidden min-w-[44px] min-h-[44px] rounded-xl bg-white border border-[#E5DFEC] flex items-center justify-center"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="min-w-0">
              <p className="font-display font-bold text-base text-[#1F1B24] truncate">
                {isSenior
                  ? dataset.profile?.fullName || currentName
                  : selectedConnection
                  ? `${selectedConnection.seniorName} · ${selectedConnection.relationship}`
                  : currentName}
              </p>
              <p className="text-xs text-[#5B5366] truncate">{todayLabel}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isSenior && (
              <button
                type="button"
                onClick={toggleEasyMode}
                className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border whitespace-nowrap ${
                  easyMode
                    ? 'bg-[#6A1B9A] text-white border-[#6A1B9A]'
                    : 'bg-white text-[#1F1B24] border-[#E5DFEC]'
                }`}
              >
                {easyMode ? 'Easy Mode: ON' : 'Easy Mode'}
              </button>
            )}
            <button
              type="button"
              onClick={cycleTextSize}
              title="Adjust text size"
              className="min-h-[40px] px-3 rounded-xl bg-white border border-[#E5DFEC] text-xs font-semibold text-[#1F1B24] whitespace-nowrap"
            >
              {textSize === 'normal' ? 'A' : textSize === 'large' ? 'A+' : 'A++'}
            </button>
            <button
              type="button"
              onClick={toggleHighContrast}
              title="Toggle High Contrast"
              className={`hidden sm:inline-flex items-center min-h-[40px] px-3 rounded-xl text-xs font-semibold border whitespace-nowrap ${
                highContrast
                  ? 'bg-[#1F1B24] text-white border-[#1F1B24]'
                  : 'bg-white text-[#1F1B24] border-[#E5DFEC]'
              }`}
            >
              Contrast
            </button>
            {canRead('emergency') && (
              <button
                type="button"
                onClick={() => navigate('emergency')}
                className="lg:hidden min-h-[40px] px-3 rounded-xl bg-[#D32F2F] text-white text-xs font-semibold whitespace-nowrap"
              >
                SOS 112
              </button>
            )}
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="no-print lg:hidden bg-white border-b border-[#E5DFEC] p-4 space-y-2">
            {!isSenior && linkedConnections.length > 0 && (
              <select
                value={selectedConnection?.connectionId || ''}
                onChange={(e) => onSelectConnection?.(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#E5DFEC] bg-[#FAF9F6] text-sm font-semibold mb-2"
              >
                {linkedConnections.map((c) => (
                  <option key={c.connectionId} value={c.connectionId}>
                    {c.seniorName} ({c.relationship})
                  </option>
                ))}
              </select>
            )}
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => navigate(item.key)}
                    className={`min-h-[46px] px-3 rounded-xl flex items-center gap-2 text-sm font-semibold border ${
                      activeNav === item.key
                        ? 'bg-[#EDE0F7] text-[#6A1B9A] border-[#6A1B9A]/30'
                        : 'bg-[#FAF9F6] text-[#1F1B24] border-[#E5DFEC]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => navigate('settings')}
                className="min-h-[46px] px-3 rounded-xl flex items-center gap-2 text-sm font-semibold bg-[#FAF9F6] border border-[#E5DFEC]"
              >
                <Settings className="w-4 h-4" />
                Settings
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="min-h-[46px] px-3 rounded-xl flex items-center gap-2 text-sm font-semibold bg-[#FAF9F6] border border-[#E5DFEC]"
              >
                <LogOut className="w-4 h-4" />
                {isDemo ? 'Exit Demo' : 'Sign Out'}
              </button>
            </div>
          </div>
        )}

        {/* Viewport Content */}
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {/* Family Member with no linked parent yet */}
          {!hasLinkedSenior && activeNav !== 'settings' ? (
            <div className="max-w-xl mx-auto bg-white border border-[#E5DFEC] rounded-2xl p-6 sm:p-8 space-y-5">
              <CarePhoto photoKey="familyConnection" className="rounded-xl aspect-[16/9]" />
              <h1 className="font-display text-2xl font-bold text-[#1F1B24]">
                Connect With Your Parent
              </h1>
              <p className="text-[#5B5366] text-base">
                Ask your parent to open <strong>My Family → Access &amp; Invites</strong> and share their 7-day code.
              </p>

              {inviteMsg && (
                <div
                  className={`p-3.5 rounded-xl text-sm font-medium ${
                    inviteMsg.ok
                      ? 'bg-[#E8F5E9] text-[#0B4F46]'
                      : 'bg-[#D32F2F]/10 text-[#8E1C1C]'
                  }`}
                >
                  {inviteMsg.text}
                </div>
              )}

              <form onSubmit={handleAcceptCode} className="space-y-3">
                <input
                  type="text"
                  required
                  value={inviteInput}
                  onChange={(e) => setInviteInput(e.target.value)}
                  placeholder="Enter code (e.g. CARE-7K9P2M)"
                  className="w-full min-h-[52px] px-4 rounded-xl border border-[#E5DFEC] font-mono-num text-lg uppercase"
                />
                <button
                  type="submit"
                  disabled={inviteBusy}
                  className="w-full min-h-[52px] rounded-xl bg-[#6A1B9A] text-white font-semibold hover:bg-[#53147A] disabled:opacity-60"
                >
                  {inviteBusy ? 'Connecting...' : 'Accept Family Invitation'}
                </button>
              </form>
            </div>
          ) : (
            <>
              {/* HOME / OVERVIEW */}
              {activeNav === 'home' && (
                <>
                  {/* SENIOR EASY MODE (6 giant ultra-simple tiles) */}
                  {isSenior && easyMode ? (
                    <div className="space-y-6">
                      <div>
                        <h1 className="font-display text-3xl font-bold text-[#1F1B24]">
                          Hello, {(dataset.profile?.fullName || currentName).split(' ')[0]}
                        </h1>
                        <p className="text-lg text-[#5B5366]">{todayLabel}</p>
                      </div>

                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[
                          {
                            key: 'checkin' as NavKey,
                            title: 'Daily Check-In',
                            sub: todayCheckin ? `Saved: ${todayCheckin.mood}` : 'Tap how you feel today',
                            icon: HeartPulse,
                            tone: 'bg-[#F7F2FC] border-[#6A1B9A]/30 text-[#6A1B9A]',
                          },
                          {
                            key: 'medicines' as NavKey,
                            title: 'My Medicines',
                            sub: `${takenTodayCount} of ${totalSlotsToday} taken today`,
                            icon: Pill,
                            tone: 'bg-[#E8F5E9] border-[#00897B]/30 text-[#0B4F46]',
                          },
                          {
                            key: 'health' as NavKey,
                            title: 'Health & Eye Care',
                            sub: latestBp
                              ? `BP ${latestBp.value}/${latestBp.secondaryValue} mmHg`
                              : 'Log BP, Sugar & Eye Care',
                            icon: Activity,
                            tone: 'bg-[#E3F2FD] border-[#1565C0]/25 text-[#0D47A1]',
                          },
                          {
                            key: 'family' as NavKey,
                            title: 'My Family',
                            sub: 'Messages & access control',
                            icon: Users,
                            tone: 'bg-white border-[#E5DFEC] text-[#1F1B24]',
                          },
                          {
                            key: 'companion' as NavKey,
                            title: 'Care Companion',
                            sub: 'Ask a simple health question',
                            icon: Sparkles,
                            tone: 'bg-white border-[#E5DFEC] text-[#6A1B9A]',
                          },
                          {
                            key: 'emergency' as NavKey,
                            title: 'Emergency Help',
                            sub: 'Call 112 or Family now',
                            icon: PhoneCall,
                            tone: 'bg-[#D32F2F] border-[#D32F2F] text-white',
                          },
                        ].map((tile) => {
                          const Icon = tile.icon;
                          return (
                            <button
                              key={tile.key}
                              type="button"
                              onClick={() => navigate(tile.key)}
                              className={`min-h-[144px] p-6 rounded-2xl border-2 text-left flex flex-col justify-between transition-transform hover:scale-[1.01] ${tile.tone}`}
                            >
                              <Icon className="w-9 h-9" />
                              <div>
                                <p className="font-display text-2xl font-bold">{tile.title}</p>
                                <p className="text-sm opacity-85 mt-1">{tile.sub}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* STANDARD CLEAN OVERVIEW (Senior or Family) */
                    <div className="space-y-6">
                      {/* Top Welcome Banner */}
                      <div className="bg-white border border-[#E5DFEC] rounded-2xl overflow-hidden grid md:grid-cols-12 items-stretch">
                        <div className="md:col-span-8 p-6 flex flex-col justify-center">
                          <p className="text-sm font-medium text-[#00897B] mb-1">
                            {isSenior
                              ? todayLabel
                              : `Last updated snapshot · ${
                                  selectedConnection?.accessLevel === 'edit'
                                    ? 'Permitted to help update'
                                    : 'View-only consent'
                                }`}
                          </p>
                          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1B24] mb-2">
                            {isSenior
                              ? `Good day, ${(dataset.profile?.fullName || currentName).split(' ')[0]}`
                              : `${selectedConnection?.seniorName} (${selectedConnection?.relationship})`}
                          </h1>
                          <p className="text-[#5B5366] text-base mb-5">
                            {isSenior
                              ? 'Your daily medicines, check-in, and family updates in one calm view.'
                              : 'Viewing only the health updates explicitly authorized by your relative.'}
                          </p>
                          <div className="flex flex-wrap gap-3">
                            {isSenior ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => navigate('checkin')}
                                  className="min-h-[46px] px-5 rounded-xl bg-[#6A1B9A] text-white font-semibold text-sm hover:bg-[#53147A]"
                                >
                                  {todayCheckin ? 'View Today’s Check-In' : 'Do 1-Min Check-In'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => navigate('medicines')}
                                  className="min-h-[46px] px-5 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC] text-[#1F1B24] font-semibold text-sm hover:bg-[#EDE0F7]/50"
                                >
                                  Today’s Medicines
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => navigate('family')}
                                  className="min-h-[46px] px-5 rounded-xl bg-[#6A1B9A] text-white font-semibold text-sm hover:bg-[#53147A]"
                                >
                                  Send a Message
                                </button>
                                <button
                                  type="button"
                                  onClick={() => navigate('companion')}
                                  className="min-h-[46px] px-5 rounded-xl bg-[#FAF9F6] border border-[#E5DFEC] text-[#1F1B24] font-semibold text-sm"
                                >
                                  Weekly Care Summary
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="md:col-span-4 hidden md:block">
                          <CarePhoto photoKey="homeRoutine" className="h-full" />
                        </div>
                      </div>

                      {/* Open Assistance Alert Banner */}
                      {canRead('emergency') &&
                        dataset.assistanceRequests.some((r) => r.status === 'open') && (
                          <div className="p-5 rounded-2xl bg-[#D32F2F]/10 border border-[#D32F2F]/40 flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-start gap-3">
                              <AlertTriangle className="w-6 h-6 text-[#D32F2F] shrink-0 mt-0.5" />
                              <div>
                                <p className="font-display font-bold text-lg text-[#8E1C1C]">
                                  Assistance Requested
                                </p>
                                <p className="text-sm text-[#8E1C1C]">
                                  {dataset.assistanceRequests.find((r) => r.status === 'open')?.message}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => navigate('emergency')}
                              className="min-h-[44px] px-4 rounded-xl bg-[#D32F2F] text-white text-sm font-semibold"
                            >
                              Open Emergency Help
                            </button>
                          </div>
                        )}

                      {/* 4 Key Summary Cards (Honest unavailable states, tabular numerals) */}
                      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {canRead('checkins') && (
                          <button
                            type="button"
                            onClick={() => navigate('checkin')}
                            className="bg-white border border-[#E5DFEC] rounded-2xl p-5 text-left hover:border-[#6A1B9A]/50 transition-colors"
                          >
                            <p className="text-xs font-medium text-[#5B5366] mb-1">Daily Check-In</p>
                            <p className="font-display text-xl font-bold text-[#1F1B24]">
                              {todayCheckin ? todayCheckin.mood : 'Not recorded yet'}
                            </p>
                            <p className="text-xs text-[#00897B] mt-2">
                              {todayCheckin ? 'Completed today' : 'Tap to complete in 1 min'}
                            </p>
                          </button>
                        )}

                        {canRead('medications') && (
                          <button
                            type="button"
                            onClick={() => navigate('medicines')}
                            className="bg-white border border-[#E5DFEC] rounded-2xl p-5 text-left hover:border-[#6A1B9A]/50 transition-colors"
                          >
                            <p className="text-xs font-medium text-[#5B5366] mb-1">
                              Today&apos;s Medicines
                            </p>
                            <p className="font-mono-num text-2xl font-bold text-[#00897B]">
                              {totalSlotsToday > 0 ? `${takenTodayCount}/${totalSlotsToday}` : 'None'}
                            </p>
                            <p className="text-xs text-[#5B5366] mt-2">Doses marked taken</p>
                          </button>
                        )}

                        {canRead('measurements') && (
                          <button
                            type="button"
                            onClick={() => navigate('health')}
                            className="bg-white border border-[#E5DFEC] rounded-2xl p-5 text-left hover:border-[#6A1B9A]/50 transition-colors"
                          >
                            <p className="text-xs font-medium text-[#5B5366] mb-1">
                              Latest Blood Pressure
                            </p>
                            <p className="font-mono-num text-2xl font-bold text-[#6A1B9A]">
                              {latestBp
                                ? `${latestBp.value}/${latestBp.secondaryValue}`
                                : 'Unavailable'}
                            </p>
                            <p className="text-xs text-[#5B5366] mt-2">
                              {latestBp
                                ? `mmHg · ${new Date(latestBp.measuredAt).toLocaleDateString('en-IN', {
                                    day: 'numeric',
                                    month: 'short',
                                  })}`
                                : 'No reading recorded yet'}
                            </p>
                          </button>
                        )}

                        {canRead('measurements') && (
                          <button
                            type="button"
                            onClick={() => navigate('health')}
                            className="bg-white border border-[#E5DFEC] rounded-2xl p-5 text-left hover:border-[#6A1B9A]/50 transition-colors"
                          >
                            <p className="text-xs font-medium text-[#5B5366] mb-1">
                              Latest Blood Sugar
                            </p>
                            <p className="font-mono-num text-2xl font-bold text-[#1F1B24]">
                              {latestGlucose ? `${latestGlucose.value}` : 'Unavailable'}
                            </p>
                            <p className="text-xs text-[#5B5366] mt-2">
                              {latestGlucose
                                ? `mg/dL · ${new Date(latestGlucose.measuredAt).toLocaleDateString(
                                    'en-IN',
                                    { day: 'numeric', month: 'short' }
                                  )}`
                                : 'No reading recorded yet'}
                            </p>
                          </button>
                        )}
                      </div>

                      {/* Two Clean Lower Cards: Upcoming Visit + Latest Family Note */}
                      <div className="grid md:grid-cols-2 gap-5">
                        {canRead('appointments') && (
                          <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 flex flex-col justify-between">
                            <div>
                              <div className="flex items-center gap-2 text-sm font-semibold text-[#6A1B9A] mb-3">
                                <Calendar className="w-4 h-4" />
                                Next Appointment
                              </div>
                              {nextAppt ? (
                                <>
                                  <p className="font-display font-bold text-xl text-[#1F1B24]">
                                    {nextAppt.doctorName}
                                  </p>
                                  <p className="text-sm text-[#5B5366] mt-1">
                                    {nextAppt.specialty} ·{' '}
                                    <span className="font-mono-num">{nextAppt.appointmentDate}</span>
                                    {nextAppt.appointmentTime ? ` at ${nextAppt.appointmentTime}` : ''}
                                  </p>
                                </>
                              ) : (
                                <p className="text-[#5B5366] text-base">No upcoming visits scheduled.</p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => navigate('health')}
                              className="mt-5 self-start inline-flex items-center gap-1.5 text-sm font-semibold text-[#6A1B9A] hover:underline"
                            >
                              <Eye className="w-4 h-4" />
                              Open Health &amp; Eye Care
                            </button>
                          </div>
                        )}

                        <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2 text-sm font-semibold text-[#00897B] mb-3">
                              <MessageSquare className="w-4 h-4" />
                              Latest Family Message
                            </div>
                            {dataset.messages.length > 0 ? (
                              <>
                                <p className="text-base text-[#1F1B24]">
                                  &ldquo;{dataset.messages[dataset.messages.length - 1].text}&rdquo;
                                </p>
                                <p className="text-xs text-[#5B5366] mt-2">
                                  From {dataset.messages[dataset.messages.length - 1].senderName}
                                </p>
                              </>
                            ) : (
                              <p className="text-[#5B5366] text-base">
                                No messages yet. Say hello to your family anytime.
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate('family')}
                            className="mt-5 self-start text-sm font-semibold text-[#6A1B9A] hover:underline"
                          >
                            Open Family Messages
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}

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
                  measurements={dataset.measurements}
                  eyeRecords={dataset.eyeRecords}
                  appointments={dataset.appointments}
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
                  wellnessLogs={dataset.wellnessLogs || []}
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

              {activeNav === 'family' && (
                <FamilyPanel
                  role={role}
                  isDemo={isDemo}
                  messages={dataset.messages}
                  connections={dataset.connections}
                  invitations={dataset.invitations}
                  primaryContactPhone={dataset.profile?.primaryContactPhone}
                  onSendMessage={onSendMessage}
                  onCreateInvite={onCreateInvite}
                  onRevokeInvite={onRevokeInvite}
                  onUpdateConnection={onUpdateConnection}
                />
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

              {activeNav === 'connect' && !isSenior && (
                <div className="space-y-6">
                  <div>
                    <h1 className="font-display text-2xl font-bold text-[#1F1B24]">
                      Connect Another Parent
                    </h1>
                    <p className="text-[#5B5366]">
                      Enter an invitation code shared by an elderly parent to link their profile.
                    </p>
                  </div>

                  <form
                    onSubmit={handleAcceptCode}
                    className="bg-white border border-[#E5DFEC] rounded-2xl p-6 space-y-4 max-w-xl"
                  >
                    {inviteMsg && (
                      <div
                        className={`p-3.5 rounded-xl text-sm font-medium ${
                          inviteMsg.ok
                            ? 'bg-[#E8F5E9] text-[#0B4F46]'
                            : 'bg-[#D32F2F]/10 text-[#8E1C1C]'
                        }`}
                      >
                        {inviteMsg.text}
                      </div>
                    )}
                    <input
                      type="text"
                      required
                      value={inviteInput}
                      onChange={(e) => setInviteInput(e.target.value)}
                      placeholder="CARE-XXXXXX"
                      className="w-full min-h-[48px] px-4 rounded-xl border border-[#E5DFEC] font-mono-num uppercase"
                    />
                    <button
                      type="submit"
                      disabled={inviteBusy}
                      className="min-h-[48px] px-6 rounded-xl bg-[#6A1B9A] text-white font-semibold"
                    >
                      {inviteBusy ? 'Connecting...' : 'Accept Code'}
                    </button>
                  </form>

                  <div className="bg-white border border-[#E5DFEC] rounded-2xl p-6">
                    <h2 className="font-display text-lg font-bold text-[#1F1B24] mb-3">
                      Your Authorized Connections
                    </h2>
                    <div className="divide-y divide-[#E5DFEC]">
                      {linkedConnections.map((conn) => (
                        <div key={conn.connectionId} className="py-3 flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-[#1F1B24]">
                              {conn.seniorName} ({conn.relationship})
                            </p>
                            <p className="text-xs text-[#5B5366]">
                              {conn.accessLevel === 'edit' ? 'View & Update permitted' : 'View-only access'}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#00897B]">
                            <CheckCircle2 className="w-4 h-4" />
                            Active Consent
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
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
      </div>
    </div>
  );
}
