import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AuthScreen } from './components/AuthScreen';
import { CareWorkspace } from './components/CareWorkspace';
import { DemoWorkspace } from './components/DemoWorkspace';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { LegalModal, type LegalDocType } from './components/LegalModal';
import { OnboardingWizard } from './components/OnboardingWizard';
import { AccessibilityProvider, useAccessibility } from './context/AccessibilityContext';
import {
  acceptFamilyInvitation,
  acknowledgeAssistanceRequest,
  addAppointment,
  addChronicCondition,
  addEyeHealthRecord,
  addHealthMeasurement,
  addMedicalDocument,
  addMedicalExpense,
  addMedication,
  addPreventiveExam,
  addPrivateJournalEntry,
  addWellnessLog,
  approveFamilyAccessRequest,
  cancelFamilyAccessRequest,
  completeUserOnboarding,
  createAssistanceRequest,
  createFamilyAccessRequest,
  createFamilyInvitation,
  deleteMedicalDocument,
  deletePrivateJournalEntry,
  getOrCreateUserAccount,
  getTodayDateKey,
  loadFamilyAccessRequestsForUser,
  loadFamilyConnectionsForUser,
  loadSeniorDataset,
  lookupFamilyAccessRequest,
  removeChronicCondition,
  removeMedicalExpense,
  removeMedication,
  removePreventiveExam,
  revokeFamilyInvitation,
  saveSeniorProfile,
  sendFamilyMessage,
  submitDailyCheckin,
  subscribeFamilyConnectionsForUser,
  updateAppointmentStatus,
  updateExpenseReimbursement,
  updateFamilyConnection,
  updateMedicalDocument,
  updateUserPreferences,
  upsertMedicationLog,
} from './lib/careStore';
import { auth, signOutAccount } from './lib/firebase';
import type {
  FamilyAccessRequest,
  FamilyConnection,
  SeniorDataset,
  UserAccount,
  UserRole,
} from './types/care';

const EMPTY_DATASET: SeniorDataset = {
  profile: null,
  measurements: [],
  medications: [],
  medicationLogs: [],
  checkins: [],
  eyeRecords: [],
  appointments: [],
  documents: [],
  conditions: [],
  preventiveExams: [],
  wellnessLogs: [],
  privateJournal: [],
  expenses: [],
  assistanceRequests: [],
  messages: [],
  connections: [],
  invitations: [],
};

async function dispatchMakeWebhook(
  eventType: string,
  payload: Record<string, unknown>,
  idToken: string | null
): Promise<string> {
  try {
    const res = await fetch('/api/webhooks/make', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
      },
      body: JSON.stringify({ eventType, payload }),
    });
    const data = await res.json();
    if (!res.ok) return data.statusNote || 'Saved in app (external email webhook unavailable)';
    return data.statusNote || 'Saved in app';
  } catch {
    return 'Saved in app (external notification service not connected)';
  }
}

function parsePortalFromPath(): {
  view: 'landing' | 'auth' | 'demo';
  portal: UserRole;
  explicitPortal?: UserRole;
} {
  const path = window.location.pathname.toLowerCase();
  if (path.startsWith('/family')) {
    return { view: 'auth', portal: 'family', explicitPortal: 'family' };
  }
  if (path.startsWith('/senior') || path.startsWith('/user')) {
    return { view: 'auth', portal: 'senior', explicitPortal: 'senior' };
  }
  if (path.startsWith('/demo')) {
    return { view: 'demo', portal: 'senior' };
  }
  return { view: 'landing', portal: 'senior' };
}

function CareAppShell() {
  const { setEasyMode, setTextSize, setHighContrast } = useAccessibility();

  const initialRoute = parsePortalFromPath();
  const [view, setView] = useState<'landing' | 'auth' | 'demo'>(initialRoute.view);
  const [intentRole, setIntentRole] = useState<UserRole>(initialRoute.portal);
  const [requestedPortalPath, setRequestedPortalPath] = useState<UserRole | undefined>(
    initialRoute.explicitPortal
  );
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);

  const [authReady, setAuthReady] = useState(!auth);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [loadingAccount, setLoadingAccount] = useState(false);

  const [linkedConnections, setLinkedConnections] = useState<FamilyConnection[]>([]);
  const [familyRequests, setFamilyRequests] = useState<FamilyAccessRequest[]>([]);
  const [selectedConnId, setSelectedConnId] = useState<string | null>(null);
  const [dataset, setDataset] = useState<SeniorDataset>(EMPTY_DATASET);

  const navigateUrl = useCallback((nextPath: string) => {
    try {
      if (window.location.pathname !== nextPath) {
        window.history.pushState({}, '', nextPath);
      }
    } catch {
      // Ignore history pushState restrictions in sandboxed iframes
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parsePortalFromPath();
      setView(parsed.view);
      setIntentRole(parsed.portal);
      setRequestedPortalPath(parsed.explicitPortal);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const selectedConnection =
    linkedConnections.find((c) => c.connectionId === selectedConnId) ||
    linkedConnections[0] ||
    null;

  const refreshLiveData = useCallback(
    async (acc: UserAccount, activeConn?: FamilyConnection | null) => {
      if (acc.role === 'senior') {
        const ds = await loadSeniorDataset(acc.uid, undefined, true);
        setDataset(ds);
      } else {
        const [connsRaw, reqs] = await Promise.all([
          loadFamilyConnectionsForUser(acc.uid, 'family'),
          loadFamilyAccessRequestsForUser(acc.uid),
        ]);
        const conns = connsRaw.filter((c) => c.status === 'active');
        setLinkedConnections(conns);
        setFamilyRequests(reqs);
        const chosen =
          activeConn && conns.some((c) => c.connectionId === activeConn.connectionId)
            ? conns.find((c) => c.connectionId === activeConn.connectionId)!
            : conns[0] || null;
        setSelectedConnId(chosen?.connectionId || null);
        if (chosen) {
          const ds = await loadSeniorDataset(chosen.seniorId, chosen.permissions, false);
          setDataset(ds);
        } else {
          setDataset(EMPTY_DATASET);
        }
      }
    },
    []
  );

  // Live real-time listener for Family Member Portal: unlocks Senior's health data immediately when Senior approves code
  useEffect(() => {
    if (!account || !account.onboardingCompleted || account.role !== 'family') return;
    const unsub = subscribeFamilyConnectionsForUser(account.uid, 'family', async (allConns) => {
      const activeConns = allConns.filter((c) => c.status === 'active');
      setLinkedConnections(activeConns);
      const reqs = await loadFamilyAccessRequestsForUser(account.uid).catch(() => []);
      setFamilyRequests(reqs);

      const chosen =
        activeConns.find((c) => c.connectionId === selectedConnId) || activeConns[0] || null;
      setSelectedConnId(chosen?.connectionId || null);
      if (chosen) {
        const ds = await loadSeniorDataset(chosen.seniorId, chosen.permissions, false);
        setDataset(ds);
      } else {
        setDataset(EMPTY_DATASET);
      }
    });
    return unsub;
  }, [account, selectedConnId]);

  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setAccount(null);
        setDataset(EMPTY_DATASET);
        setLinkedConnections([]);
        setFamilyRequests([]);
        setAuthReady(true);
        return;
      }

      setLoadingAccount(true);
      try {
        const acc = await getOrCreateUserAccount({
          uid: user.uid,
          displayName: user.displayName || 'Care User',
          email: user.email || '',
          photoURL: user.photoURL || undefined,
        });
        setAccount(acc);
        setEasyMode(acc.easyMode);
        setTextSize(acc.textSize);
        setHighContrast(acc.highContrast);

        if (acc.onboardingCompleted) {
          await refreshLiveData(acc);
        }
      } finally {
        setLoadingAccount(false);
        setAuthReady(true);
      }
    });
    return unsub;
  }, [refreshLiveData, setEasyMode, setHighContrast, setTextSize]);

  const handleSelectFamilyConnection = async (connectionId: string) => {
    setSelectedConnId(connectionId);
    const chosen = linkedConnections.find((c) => c.connectionId === connectionId);
    if (chosen) {
      const ds = await loadSeniorDataset(chosen.seniorId, chosen.permissions, false);
      setDataset(ds);
    }
  };

  const getIdToken = useCallback(async () => {
    if (!firebaseUser) return null;
    try {
      return await firebaseUser.getIdToken();
    } catch {
      return null;
    }
  }, [firebaseUser]);

  // Loading gate while Firebase checks session
  if (!authReady || loadingAccount) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="font-display font-bold text-xl text-[#6A1B9A]">Senior Citizen Care 360°</p>
          <p className="text-sm text-[#5B5366]">Loading your private care space...</p>
        </div>
      </div>
    );
  }

  // Authenticated User Flow
  if (firebaseUser && account) {
    if (!account.onboardingCompleted) {
      return (
        <>
          <OnboardingWizard
            defaultName={account.displayName}
            initialRole={intentRole}
            onOpenLegal={setLegalDoc}
            onComplete={async (data) => {
              await completeUserOnboarding({
                uid: account.uid,
                role: data.role,
                displayName: data.displayName,
                seniorProfile: data.seniorProfile,
              });
              const updated: UserAccount = {
                ...account,
                role: data.role,
                displayName: data.displayName,
                onboardingCompleted: true,
              };
              setAccount(updated);
              const token = await getIdToken();
              void dispatchMakeWebhook(
                'registration',
                { role: data.role, displayName: data.displayName },
                token
              );
              await refreshLiveData(updated);
            }}
          />
          <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />
        </>
      );
    }

    const activeSeniorId =
      account.role === 'senior' ? account.uid : selectedConnection?.seniorId || '';

    const portalMismatch =
      requestedPortalPath && requestedPortalPath !== account.role ? requestedPortalPath : null;

    return (
      <>
        {portalMismatch && (
          <div className="no-print bg-[#1F1B24] text-white px-4 py-2.5 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3">
            <span>
              You are currently signed in to the{' '}
              <strong>
                {account.role === 'senior' ? 'Senior Citizen (User) Portal' : 'Family Member Portal'}
              </strong>{' '}
              ({account.email}). To open the{' '}
              {portalMismatch === 'senior' ? 'User Portal' : 'Family Portal'}, sign in with the other Google account.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = portalMismatch;
                  setIntentRole(target);
                  setRequestedPortalPath(target);
                  setView('auth');
                  navigateUrl(target === 'family' ? '/family' : '/senior');
                  void signOutAccount();
                }}
                className="px-3 py-1.5 rounded-lg bg-[#00897B] text-white font-semibold text-xs"
              >
                Switch Account for {portalMismatch === 'senior' ? 'User Portal' : 'Family Portal'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRequestedPortalPath(undefined);
                  navigateUrl(account.role === 'family' ? '/family' : '/senior');
                }}
                className="px-3 py-1.5 rounded-lg bg-white/15 text-white font-semibold text-xs"
              >
                Stay Here
              </button>
            </div>
          </div>
        )}
        <CareWorkspace
          role={account.role}
          isDemo={false}
          currentUid={account.uid}
          currentName={account.displayName}
          currentEmail={account.email}
          membershipPlan={account.membershipPlan}
          dataset={dataset}
          linkedConnections={linkedConnections}
          selectedConnection={selectedConnection}
          familyRequests={familyRequests}
          onSelectConnection={handleSelectFamilyConnection}
          onCreateFamilyRequest={
            account.role === 'family'
              ? async ({ relationship, requestedAccessLevel }) => {
                  const created = await createFamilyAccessRequest({
                    familyUid: account.uid,
                    familyName: account.displayName,
                    familyEmail: account.email,
                    relationship,
                    requestedAccessLevel,
                  });
                  setFamilyRequests((prev) => [created, ...prev]);
                  return created;
                }
              : undefined
          }
          onCancelFamilyRequest={
            account.role === 'family'
              ? async (requestCode) => {
                  await cancelFamilyAccessRequest(requestCode);
                  setFamilyRequests((prev) =>
                    prev.map((r) =>
                      r.requestCode === requestCode ? { ...r, status: 'cancelled' } : r
                    )
                  );
                }
              : undefined
          }
          onRefreshConnections={
            account.role === 'family'
              ? async () => {
                  await refreshLiveData(account, selectedConnection);
                }
              : undefined
          }
          onLookupFamilyRequest={
            account.role === 'senior'
              ? async (code) => lookupFamilyAccessRequest(code)
              : undefined
          }
          onApproveFamilyRequest={
            account.role === 'senior'
              ? async ({ requestCode, accessLevel, permissions }) => {
                  const conn = await approveFamilyAccessRequest({
                    requestCode,
                    seniorUid: account.uid,
                    seniorName: dataset.profile?.fullName || account.displayName,
                    accessLevel,
                    permissions,
                  });
                  setDataset((prev) => ({
                    ...prev,
                    connections: [
                      conn,
                      ...prev.connections.filter((c) => c.connectionId !== conn.connectionId),
                    ],
                  }));
                  return conn;
                }
              : undefined
          }
          onAcceptInviteCode={async (code) => {
            const newConn = await acceptFamilyInvitation({
              invitationCode: code,
              familyUid: account.uid,
              familyName: account.displayName,
              familyEmail: account.email,
            });
            await refreshLiveData(account, newConn);
          }}
          onSaveProfile={
            account.role === 'senior'
              ? async (input) => {
                  const updatedProfile = await saveSeniorProfile(account.uid, input);
                  setDataset((prev) => ({ ...prev, profile: updatedProfile }));
                }
              : undefined
          }
          onSaveCheckin={async (entry) => {
            if (!activeSeniorId) return;
            const saved = await submitDailyCheckin(activeSeniorId, entry);
            let newAlert = null;
            if (entry.assistanceRequested && account.role === 'senior') {
              const token = await getIdToken();
              const deliveryNote = await dispatchMakeWebhook(
                'assistance_request',
                { seniorName: dataset.profile?.fullName || account.displayName, source: 'daily_checkin' },
                token
              );
              newAlert = await createAssistanceRequest({
                seniorId: activeSeniorId,
                seniorName: dataset.profile?.fullName || account.displayName,
                message: `${dataset.profile?.fullName || account.displayName} requested a family call during today's wellbeing check-in.`,
                deliveryNote,
                createdByUid: account.uid,
              });
            }
            setDataset((prev) => ({
              ...prev,
              checkins: [saved, ...prev.checkins.filter((c) => c.dateKey !== saved.dateKey)],
              assistanceRequests: newAlert
                ? [newAlert, ...prev.assistanceRequests]
                : prev.assistanceRequests,
            }));
          }}
          onAddMeasurement={async (entry) => {
            if (!activeSeniorId) return;
            const saved = await addHealthMeasurement(activeSeniorId, entry);
            setDataset((prev) => ({
              ...prev,
              measurements: [saved, ...prev.measurements],
            }));
          }}
          onAddMedication={async (entry) => {
            if (!activeSeniorId) return;
            const saved = await addMedication(activeSeniorId, entry);
            setDataset((prev) => ({ ...prev, medications: [...prev.medications, saved] }));
          }}
          onRemoveMedication={
            account.role === 'senior'
              ? async (id) => {
                  await removeMedication(account.uid, id);
                  setDataset((prev) => ({
                    ...prev,
                    medications: prev.medications.filter((m) => m.id !== id),
                  }));
                }
              : undefined
          }
          onLogDose={async ({ medicationId, medicineName, slot, status }) => {
            if (!activeSeniorId) return;
            const saved = await upsertMedicationLog({
              seniorId: activeSeniorId,
              medicationId,
              medicineName,
              dateKey: getTodayDateKey(),
              slot,
              adherenceStatus: status,
              recordedByUid: account.uid,
            });
            setDataset((prev) => ({
              ...prev,
              medicationLogs: [saved, ...prev.medicationLogs.filter((l) => l.id !== saved.id)],
            }));
          }}
          onAddEyeRecord={async (entry) => {
            if (!activeSeniorId) return;
            const saved = await addEyeHealthRecord(activeSeniorId, entry);
            setDataset((prev) => ({ ...prev, eyeRecords: [saved, ...prev.eyeRecords] }));
          }}
          onAddAppointment={async (entry) => {
            if (!activeSeniorId) return;
            const saved = await addAppointment(activeSeniorId, entry);
            setDataset((prev) => ({ ...prev, appointments: [saved, ...prev.appointments] }));
          }}
          onUpdateAppointmentStatus={async (id, status) => {
            if (!activeSeniorId) return;
            await updateAppointmentStatus(activeSeniorId, id, status);
            setDataset((prev) => ({
              ...prev,
              appointments: prev.appointments.map((a) => (a.id === id ? { ...a, status } : a)),
            }));
          }}
          onAddDocument={async (entry, file, onProgress) => {
            if (!activeSeniorId) return;
            const saved = await addMedicalDocument(activeSeniorId, entry, file, onProgress);
            setDataset((prev) => ({ ...prev, documents: [saved, ...prev.documents] }));
          }}
          onUpdateDocument={async (docId, updates) => {
            if (!activeSeniorId) return;
            await updateMedicalDocument(activeSeniorId, docId, updates);
            setDataset((prev) => ({
              ...prev,
              documents: prev.documents.map((d) => (d.id === docId ? { ...d, ...updates } : d)),
            }));
          }}
          onDeleteDocument={
            account.role === 'senior'
              ? async (docId) => {
                  await deleteMedicalDocument(account.uid, docId);
                  setDataset((prev) => ({
                    ...prev,
                    documents: prev.documents.filter((d) => d.id !== docId),
                  }));
                }
              : undefined
          }
          onAddCondition={async (entry) => {
            if (!activeSeniorId) return;
            const saved = await addChronicCondition(activeSeniorId, entry);
            setDataset((prev) => ({ ...prev, conditions: [saved, ...prev.conditions] }));
          }}
          onRemoveCondition={
            account.role === 'senior'
              ? async (id) => {
                  await removeChronicCondition(account.uid, id);
                  setDataset((prev) => ({
                    ...prev,
                    conditions: prev.conditions.filter((c) => c.id !== id),
                  }));
                }
              : undefined
          }
          onAddPreventiveExam={async (entry) => {
            if (!activeSeniorId) return;
            const saved = await addPreventiveExam(activeSeniorId, entry);
            setDataset((prev) => ({ ...prev, preventiveExams: [saved, ...prev.preventiveExams] }));
          }}
          onRemovePreventiveExam={
            account.role === 'senior'
              ? async (id) => {
                  await removePreventiveExam(account.uid, id);
                  setDataset((prev) => ({
                    ...prev,
                    preventiveExams: prev.preventiveExams.filter((e) => e.id !== id),
                  }));
                }
              : undefined
          }
          onAddWellnessLog={async (entry) => {
            if (!activeSeniorId) return;
            const saved = await addWellnessLog(activeSeniorId, entry);
            setDataset((prev) => ({ ...prev, wellnessLogs: [saved, ...prev.wellnessLogs] }));
          }}
          onAddJournalEntry={
            account.role === 'senior'
              ? async (entry) => {
                  const saved = await addPrivateJournalEntry(account.uid, entry);
                  setDataset((prev) => ({
                    ...prev,
                    privateJournal: [saved, ...prev.privateJournal],
                  }));
                }
              : undefined
          }
          onDeleteJournalEntry={
            account.role === 'senior'
              ? async (id) => {
                  await deletePrivateJournalEntry(account.uid, id);
                  setDataset((prev) => ({
                    ...prev,
                    privateJournal: prev.privateJournal.filter((j) => j.id !== id),
                  }));
                }
              : undefined
          }
          onAddExpense={async (entry) => {
            if (!activeSeniorId) return;
            const saved = await addMedicalExpense(activeSeniorId, entry);
            setDataset((prev) => ({ ...prev, expenses: [saved, ...prev.expenses] }));
          }}
          onUpdateExpenseReimbursement={async (expId, status) => {
            if (!activeSeniorId) return;
            await updateExpenseReimbursement(activeSeniorId, expId, status);
            setDataset((prev) => ({
              ...prev,
              expenses: prev.expenses.map((e) =>
                e.id === expId ? { ...e, reimbursementStatus: status } : e
              ),
            }));
          }}
          onRemoveExpense={
            account.role === 'senior'
              ? async (id) => {
                  await removeMedicalExpense(account.uid, id);
                  setDataset((prev) => ({
                    ...prev,
                    expenses: prev.expenses.filter((e) => e.id !== id),
                  }));
                }
              : undefined
          }
          onSendMessage={async (text, messageType) => {
            if (!activeSeniorId) return;
            const saved = await sendFamilyMessage({
              seniorId: activeSeniorId,
              senderUid: account.uid,
              senderName: account.displayName,
              senderRole: account.role,
              messageType,
              text,
            });
            setDataset((prev) => ({ ...prev, messages: [...prev.messages, saved] }));
          }}
          onCreateInvite={
            account.role === 'senior'
              ? async (params) => {
                  const inv = await createFamilyInvitation({
                    seniorId: account.uid,
                    seniorName: dataset.profile?.fullName || account.displayName,
                    ...params,
                  });
                  setDataset((prev) => ({ ...prev, invitations: [inv, ...prev.invitations] }));
                  const token = await getIdToken();
                  void dispatchMakeWebhook(
                    'family_invitation',
                    { invitedEmail: params.invitedEmail, relationship: params.relationship },
                    token
                  );
                  return inv;
                }
              : undefined
          }
          onRevokeInvite={
            account.role === 'senior'
              ? async (invId) => {
                  await revokeFamilyInvitation(invId);
                  setDataset((prev) => ({
                    ...prev,
                    invitations: prev.invitations.map((i) =>
                      i.invitationId === invId ? { ...i, status: 'revoked' } : i
                    ),
                  }));
                }
              : undefined
          }
          onUpdateConnection={
            account.role === 'senior'
              ? async (connId, updates) => {
                  await updateFamilyConnection(connId, updates);
                  setDataset((prev) => ({
                    ...prev,
                    connections: prev.connections.map((c) =>
                      c.connectionId === connId ? { ...c, ...updates } : c
                    ),
                  }));
                }
              : undefined
          }
          onSendAssistanceAlert={async ({ message, locationText }) => {
            if (!activeSeniorId) throw new Error('No profile active');
            const token = await getIdToken();
            const deliveryNote = await dispatchMakeWebhook(
              'assistance_request',
              {
                seniorName: dataset.profile?.fullName || account.displayName,
                hasLocation: Boolean(locationText),
              },
              token
            );
            const saved = await createAssistanceRequest({
              seniorId: activeSeniorId,
              seniorName: dataset.profile?.fullName || account.displayName,
              message,
              locationText,
              deliveryNote,
              createdByUid: account.uid,
            });
            setDataset((prev) => ({
              ...prev,
              assistanceRequests: [saved, ...prev.assistanceRequests],
            }));
            return saved;
          }}
          onAcknowledgeRequest={async (reqId) => {
            if (!activeSeniorId) return;
            await acknowledgeAssistanceRequest(activeSeniorId, reqId, account.uid);
            setDataset((prev) => ({
              ...prev,
              assistanceRequests: prev.assistanceRequests.map((r) =>
                r.id === reqId ? { ...r, status: 'acknowledged', acknowledgedByUid: account.uid } : r
              ),
            }));
          }}
          onSyncPreferences={async (prefs) => {
            await updateUserPreferences(account.uid, prefs);
            setAccount((prev) => (prev ? { ...prev, ...prefs } : prev));
          }}
          onRequestAccountDeletion={async () => {
            await updateUserPreferences(account.uid, { accountStatus: 'deletion_requested' });
            setAccount((prev) => (prev ? { ...prev, accountStatus: 'deletion_requested' } : prev));
          }}
          getIdToken={getIdToken}
          onSignOut={() => {
            void signOutAccount();
            setRequestedPortalPath(undefined);
            setView('landing');
            navigateUrl('/');
          }}
        />
        <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />
      </>
    );
  }

  // Public / Demo Views
  return (
    <>
      {view === 'landing' && (
        <LandingPage
          onStartAuth={(roleHint) => {
            const nextRole = roleHint || 'senior';
            setIntentRole(nextRole);
            setRequestedPortalPath(nextRole);
            setView('auth');
            navigateUrl(nextRole === 'family' ? '/family' : '/senior');
          }}
          onOpenDemo={() => {
            setView('demo');
            navigateUrl('/demo');
          }}
          onOpenLegal={setLegalDoc}
        />
      )}
      {view === 'auth' && (
        <AuthScreen
          selectedPortal={intentRole}
          onChangePortal={(nextRole) => {
            setIntentRole(nextRole);
            setRequestedPortalPath(nextRole);
            navigateUrl(nextRole === 'family' ? '/family' : '/senior');
          }}
          onBack={() => {
            setRequestedPortalPath(undefined);
            setView('landing');
            navigateUrl('/');
          }}
          onOpenDemo={() => {
            setView('demo');
            navigateUrl('/demo');
          }}
          onOpenLegal={setLegalDoc}
        />
      )}
      {view === 'demo' && (
        <DemoWorkspace
          onExitDemo={() => {
            setView('landing');
            navigateUrl('/');
          }}
          onStartAuth={() => {
            setView('auth');
            navigateUrl(intentRole === 'family' ? '/family' : '/senior');
          }}
        />
      )}
      <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AccessibilityProvider>
        <CareAppShell />
      </AccessibilityProvider>
    </ErrorBoundary>
  );
}
