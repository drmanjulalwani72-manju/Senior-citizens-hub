import { useState } from 'react';
import { createInitialDemoPersonas, type DemoPersona } from '../data/demoData';
import { generateInviteCode, getTodayDateKey } from '../lib/careStore';
import type {
  AccessLevel,
  AdherenceStatus,
  Appointment,
  AssistanceRequest,
  DailyCheckin,
  EyeHealthRecord,
  FamilyAccessRequest,
  FamilyConnection,
  FamilyInvitation,
  FamilyMessage,
  FamilyPermissions,
  HealthMeasurement,
  Medication,
  SeniorProfile,
  TimeSlot,
  UserRole,
} from '../types/care';
import { CareWorkspace } from './CareWorkspace';

interface DemoWorkspaceProps {
  onExitDemo: () => void;
  onStartAuth: () => void;
}

export function DemoWorkspace({ onExitDemo, onStartAuth }: DemoWorkspaceProps) {
  const [personas, setPersonas] = useState<DemoPersona[]>(() => createInitialDemoPersonas());
  const [selectedId, setSelectedId] = useState<string>('demo_rajesh');
  const [role, setRole] = useState<UserRole>('senior');
  const [demoRequests, setDemoRequests] = useState<FamilyAccessRequest[]>([
    {
      requestCode: 'FAM-DEMO-2026',
      familyMemberUid: 'demo_family_new',
      familyMemberName: 'Rohan Sharma (Demo Relative)',
      familyMemberEmail: 'rohan.demo@example.com',
      relationship: 'Son',
      requestedAccessLevel: 'view',
      status: 'pending',
      expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ]);

  const activePersona = personas.find((p) => p.id === selectedId) || personas[0];

  const updateActiveDataset = (updater: (ds: DemoPersona['dataset']) => DemoPersona['dataset']) => {
    setPersonas((prev) =>
      prev.map((p) => (p.id === activePersona.id ? { ...p, dataset: updater(p.dataset) } : p))
    );
  };

  const allFamilyConnections = personas.flatMap((p) => p.dataset.connections);
  const activeConnection = activePersona.dataset.connections[0] || null;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Isolated Demonstration Banner */}
      <div className="no-print bg-[#1F1B24] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-semibold text-[#D4AF37]">Demonstration Mode</span>
          <span className="text-white/75">Fictional sample data · Not saved to real accounts</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-white/10 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setRole('senior')}
              className={`px-3 py-1 rounded-md text-xs font-semibold ${
                role === 'senior' ? 'bg-white text-[#1F1B24]' : 'text-white/80'
              }`}
            >
              Senior View
            </button>
            <button
              type="button"
              onClick={() => setRole('family')}
              className={`px-3 py-1 rounded-md text-xs font-semibold ${
                role === 'family' ? 'bg-white text-[#1F1B24]' : 'text-white/80'
              }`}
            >
              Family View
            </button>
          </div>

          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            aria-label="Switch demonstration senior profile"
            className="bg-white/10 border border-white/20 text-white rounded-lg px-2.5 py-1 text-xs font-semibold"
          >
            {personas.map((p) => (
              <option key={p.id} value={p.id} className="text-[#1F1B24]">
                {p.label} ({p.age}, {p.conditionSummary})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onStartAuth}
            className="px-3 py-1 rounded-lg bg-[#6A1B9A] text-white text-xs font-semibold hover:bg-[#53147A]"
          >
            Sign In for Real
          </button>
          <button
            type="button"
            onClick={onExitDemo}
            className="px-3 py-1 rounded-lg bg-white/10 text-white text-xs font-semibold hover:bg-white/20"
          >
            Exit
          </button>
        </div>
      </div>

      <div className="flex-1">
        <CareWorkspace
          role={role}
          isDemo={true}
          currentUid={role === 'senior' ? activePersona.id : 'demo_family'}
          currentName={
            role === 'senior'
              ? activePersona.label
              : activePersona.dataset.profile?.primaryContactName || 'Family Member'
          }
          currentEmail={role === 'senior' ? 'senior.demo@example.com' : 'family.demo@example.com'}
          dataset={activePersona.dataset}
          linkedConnections={allFamilyConnections}
          selectedConnection={activeConnection}
          familyRequests={demoRequests}
          onSelectConnection={(connId) => {
            const found = personas.find((p) =>
              p.dataset.connections.some((c) => c.connectionId === connId)
            );
            if (found) setSelectedId(found.id);
          }}
          onCreateFamilyRequest={async ({ relationship, requestedAccessLevel }) => {
            const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
            const rand2 = Math.random().toString(36).slice(2, 6).toUpperCase();
            const created: FamilyAccessRequest = {
              requestCode: `FAM-${rand}-${rand2}`,
              familyMemberUid: `demo_fam_${Date.now()}`,
              familyMemberName:
                activePersona.dataset.profile?.primaryContactName || 'Demo Family Member',
              familyMemberEmail: 'family.demo@example.com',
              relationship,
              requestedAccessLevel,
              status: 'pending',
              expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
            setDemoRequests((prev) => [created, ...prev]);
            return created;
          }}
          onCancelFamilyRequest={async (code) => {
            setDemoRequests((prev) =>
              prev.map((r) => (r.requestCode === code ? { ...r, status: 'cancelled' } : r))
            );
          }}
          onLookupFamilyRequest={async (code) => {
            const clean = code.trim().toUpperCase().replace(/\s+/g, '');
            const found = demoRequests.find((r) => r.requestCode === clean && r.status === 'pending');
            if (!found) {
              throw new Error(
                'Demo code not found. Try FAM-DEMO-2026 or generate a fresh code in Family View.'
              );
            }
            return found;
          }}
          onApproveFamilyRequest={async ({ requestCode, accessLevel, permissions }) => {
            const clean = requestCode.trim().toUpperCase().replace(/\s+/g, '');
            const found = demoRequests.find((r) => r.requestCode === clean && r.status === 'pending');
            if (!found) throw new Error('Demo code not found or already accepted.');
            const conn: FamilyConnection = {
              connectionId: `${activePersona.id}_${found.familyMemberUid}`,
              seniorId: activePersona.id,
              seniorName: activePersona.label,
              familyMemberUid: found.familyMemberUid,
              familyMemberName: found.familyMemberName,
              familyMemberEmail: found.familyMemberEmail,
              relationship: found.relationship,
              accessLevel,
              permissions,
              invitationId: clean,
              status: 'active',
              consentVersion: '1.0',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
            setDemoRequests((prev) =>
              prev.map((r) =>
                r.requestCode === clean
                  ? {
                      ...r,
                      status: 'accepted',
                      acceptedBySeniorUid: activePersona.id,
                      acceptedBySeniorName: activePersona.label,
                    }
                  : r
              )
            );
            updateActiveDataset((ds) => ({
              ...ds,
              connections: [conn, ...ds.connections.filter((c) => c.connectionId !== conn.connectionId)],
            }));
            return conn;
          }}
          onSaveProfile={async (input: Omit<SeniorProfile, 'seniorId' | 'ownerUid' | 'createdAt' | 'updatedAt'>) => {
            updateActiveDataset((ds) => ({
              ...ds,
              profile: ds.profile ? { ...ds.profile, ...input } : null,
            }));
          }}
          onSaveCheckin={async (entry: Omit<DailyCheckin, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>) => {
            const newItem: DailyCheckin = {
              ...entry,
              id: `checkin_${entry.dateKey}`,
              seniorId: activePersona.id,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
            updateActiveDataset((ds) => ({
              ...ds,
              checkins: [newItem, ...ds.checkins.filter((c) => c.dateKey !== entry.dateKey)],
              assistanceRequests: entry.assistanceRequested
                ? [
                    {
                      id: `sos_${Date.now()}`,
                      seniorId: activePersona.id,
                      seniorName: activePersona.label,
                      message: `${activePersona.label} requested a family call during today's check-in.`,
                      status: 'open',
                      deliveryNote: 'Recorded in demonstration sandbox',
                      createdByUid: activePersona.id,
                      createdAt: new Date().toISOString(),
                      updatedAt: new Date().toISOString(),
                    },
                    ...ds.assistanceRequests,
                  ]
                : ds.assistanceRequests,
            }));
          }}
          onAddMeasurement={async (entry: Omit<HealthMeasurement, 'id' | 'seniorId' | 'createdAt'>) => {
            const newItem: HealthMeasurement = {
              ...entry,
              id: `meas_${Date.now()}`,
              seniorId: activePersona.id,
              createdAt: new Date().toISOString(),
            };
            updateActiveDataset((ds) => ({
              ...ds,
              measurements: [newItem, ...ds.measurements],
            }));
          }}
          onAddMedication={async (entry: Omit<Medication, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>) => {
            const newItem: Medication = {
              ...entry,
              id: `med_${Date.now()}`,
              seniorId: activePersona.id,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
            updateActiveDataset((ds) => ({
              ...ds,
              medications: [...ds.medications, newItem],
            }));
          }}
          onRemoveMedication={async (id: string) => {
            updateActiveDataset((ds) => ({
              ...ds,
              medications: ds.medications.filter((m) => m.id !== id),
            }));
          }}
          onLogDose={async (params: {
            medicationId: string;
            medicineName: string;
            slot: TimeSlot;
            status: AdherenceStatus;
          }) => {
            const dk = getTodayDateKey();
            const logId = `${dk}_${params.medicationId}_${params.slot}`;
            updateActiveDataset((ds) => ({
              ...ds,
              medicationLogs: [
                {
                  id: logId,
                  seniorId: activePersona.id,
                  medicationId: params.medicationId,
                  medicineName: params.medicineName,
                  dateKey: dk,
                  slot: params.slot,
                  adherenceStatus: params.status,
                  recordedByUid: activePersona.id,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                },
                ...ds.medicationLogs.filter((l) => l.id !== logId),
              ],
            }));
          }}
          onAddEyeRecord={async (entry: Omit<EyeHealthRecord, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>) => {
            updateActiveDataset((ds) => ({
              ...ds,
              eyeRecords: [
                {
                  ...entry,
                  id: `eye_${Date.now()}`,
                  seniorId: activePersona.id,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                },
                ...ds.eyeRecords,
              ],
            }));
          }}
          onAddAppointment={async (entry: Omit<Appointment, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>) => {
            updateActiveDataset((ds) => ({
              ...ds,
              appointments: [
                {
                  ...entry,
                  id: `appt_${Date.now()}`,
                  seniorId: activePersona.id,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                },
                ...ds.appointments,
              ],
            }));
          }}
          onUpdateAppointmentStatus={async (id: string, status: Appointment['status']) => {
            updateActiveDataset((ds) => ({
              ...ds,
              appointments: ds.appointments.map((a) => (a.id === id ? { ...a, status } : a)),
            }));
          }}
          onAddDocument={async (entry, file) => {
            updateActiveDataset((ds) => ({
              ...ds,
              documents: [
                {
                  ...entry,
                  id: `doc_${Date.now()}`,
                  seniorId: activePersona.id,
                  fileName: file?.name || entry.fileName,
                  mimeType: file?.type || entry.mimeType,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                },
                ...ds.documents,
              ],
            }));
          }}
          onUpdateDocument={async (docId, updates) => {
            updateActiveDataset((ds) => ({
              ...ds,
              documents: ds.documents.map((d) => (d.id === docId ? { ...d, ...updates } : d)),
            }));
          }}
          onDeleteDocument={async (docId) => {
            updateActiveDataset((ds) => ({
              ...ds,
              documents: ds.documents.filter((d) => d.id !== docId),
            }));
          }}
          onAddCondition={async (entry) => {
            updateActiveDataset((ds) => ({
              ...ds,
              conditions: [
                {
                  ...entry,
                  id: `cond_${Date.now()}`,
                  seniorId: activePersona.id,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                },
                ...ds.conditions,
              ],
            }));
          }}
          onRemoveCondition={async (id) => {
            updateActiveDataset((ds) => ({
              ...ds,
              conditions: ds.conditions.filter((c) => c.id !== id),
            }));
          }}
          onAddPreventiveExam={async (entry) => {
            updateActiveDataset((ds) => ({
              ...ds,
              preventiveExams: [
                {
                  ...entry,
                  id: `prev_${Date.now()}`,
                  seniorId: activePersona.id,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                },
                ...ds.preventiveExams,
              ],
            }));
          }}
          onRemovePreventiveExam={async (id) => {
            updateActiveDataset((ds) => ({
              ...ds,
              preventiveExams: ds.preventiveExams.filter((p) => p.id !== id),
            }));
          }}
          onAddWellnessLog={async (entry) => {
            updateActiveDataset((ds) => ({
              ...ds,
              wellnessLogs: [
                {
                  ...entry,
                  id: `well_${Date.now()}`,
                  seniorId: activePersona.id,
                  createdAt: new Date().toISOString(),
                },
                ...ds.wellnessLogs,
              ],
            }));
          }}
          onAddJournalEntry={async (entry) => {
            updateActiveDataset((ds) => ({
              ...ds,
              privateJournal: [
                {
                  ...entry,
                  id: `jrnl_${Date.now()}`,
                  seniorId: activePersona.id,
                  createdAt: new Date().toISOString(),
                },
                ...ds.privateJournal,
              ],
            }));
          }}
          onDeleteJournalEntry={async (id) => {
            updateActiveDataset((ds) => ({
              ...ds,
              privateJournal: ds.privateJournal.filter((j) => j.id !== id),
            }));
          }}
          onAddExpense={async (entry) => {
            updateActiveDataset((ds) => ({
              ...ds,
              expenses: [
                {
                  ...entry,
                  id: `exp_${Date.now()}`,
                  seniorId: activePersona.id,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                },
                ...ds.expenses,
              ],
            }));
          }}
          onUpdateExpenseReimbursement={async (expId, status) => {
            updateActiveDataset((ds) => ({
              ...ds,
              expenses: ds.expenses.map((e) =>
                e.id === expId ? { ...e, reimbursementStatus: status } : e
              ),
            }));
          }}
          onRemoveExpense={async (id) => {
            updateActiveDataset((ds) => ({
              ...ds,
              expenses: ds.expenses.filter((e) => e.id !== id),
            }));
          }}
          onSendMessage={async (text: string, type: FamilyMessage['messageType']) => {
            updateActiveDataset((ds) => ({
              ...ds,
              messages: [
                ...ds.messages,
                {
                  id: `msg_${Date.now()}`,
                  seniorId: activePersona.id,
                  senderUid: role === 'senior' ? activePersona.id : 'demo_family',
                  senderName:
                    role === 'senior'
                      ? activePersona.label
                      : activePersona.dataset.profile?.primaryContactName || 'Family',
                  senderRole: role,
                  messageType: type,
                  text,
                  createdAt: new Date().toISOString(),
                },
              ],
            }));
          }}
          onCreateInvite={async (params: {
            invitedEmail: string;
            relationship: string;
            accessLevel: AccessLevel;
            permissions: FamilyPermissions;
          }): Promise<FamilyInvitation> => {
            const inv: FamilyInvitation = {
              invitationId: generateInviteCode(),
              seniorId: activePersona.id,
              seniorName: activePersona.label,
              invitedEmail: params.invitedEmail,
              relationship: params.relationship,
              accessLevel: params.accessLevel,
              permissions: params.permissions,
              status: 'pending',
              expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
            updateActiveDataset((ds) => ({ ...ds, invitations: [inv, ...ds.invitations] }));
            return inv;
          }}
          onRevokeInvite={async (id: string) => {
            updateActiveDataset((ds) => ({
              ...ds,
              invitations: ds.invitations.map((i) =>
                i.invitationId === id ? { ...i, status: 'revoked' } : i
              ),
            }));
          }}
          onUpdateConnection={async (connId, updates) => {
            updateActiveDataset((ds) => ({
              ...ds,
              connections: ds.connections.map((c) =>
                c.connectionId === connId ? { ...c, ...updates } : c
              ),
            }));
          }}
          onSendAssistanceAlert={async ({ message, locationText }): Promise<AssistanceRequest> => {
            const req: AssistanceRequest = {
              id: `sos_${Date.now()}`,
              seniorId: activePersona.id,
              seniorName: activePersona.label,
              message,
              locationText,
              status: 'open',
              deliveryNote: 'Demonstration mode only — no live notification dispatched',
              createdByUid: activePersona.id,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
            updateActiveDataset((ds) => ({
              ...ds,
              assistanceRequests: [req, ...ds.assistanceRequests],
            }));
            return req;
          }}
          onAcknowledgeRequest={async (reqId: string) => {
            updateActiveDataset((ds) => ({
              ...ds,
              assistanceRequests: ds.assistanceRequests.map((r) =>
                r.id === reqId ? { ...r, status: 'acknowledged' } : r
              ),
            }));
          }}
          onSignOut={onExitDemo}
        />
      </div>
    </div>
  );
}
