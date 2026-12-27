import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref as storageRef, uploadBytesResumable } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from './firebase';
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
  MedicationLog,
  PreventiveExamRecord,
  PrivateJournalEntry,
  SeniorDataset,
  SeniorProfile,
  TimeSlot,
  UserAccount,
  UserRole,
  WeeklySummaryMetrics,
  WellnessLog,
} from '../types/care';

const EMERGENCY_CACHE_KEY = 'scc360_offline_emergency_v1';

export interface OfflineEmergencyInfo {
  fullName: string;
  bloodGroup?: string;
  allergies?: string;
  primaryContactName?: string;
  primaryContactPhone?: string;
  secondaryContactName?: string;
  secondaryContactPhone?: string;
  preferredHospital?: string;
  savedAt: string;
}

export function cacheOfflineEmergencyInfo(profile: SeniorProfile) {
  try {
    const payload: OfflineEmergencyInfo = {
      fullName: profile.fullName,
      bloodGroup: profile.bloodGroup,
      allergies: profile.allergies,
      primaryContactName: profile.primaryContactName,
      primaryContactPhone: profile.primaryContactPhone,
      secondaryContactName: profile.secondaryContactName,
      secondaryContactPhone: profile.secondaryContactPhone,
      preferredHospital: profile.preferredHospital,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(EMERGENCY_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function readOfflineEmergencyInfo(): OfflineEmergencyInfo | null {
  try {
    const raw = localStorage.getItem(EMERGENCY_CACHE_KEY);
    return raw ? (JSON.parse(raw) as OfflineEmergencyInfo) : null;
  } catch {
    return null;
  }
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calculateAge(dob?: string): number | null {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age >= 0 && age < 130 ? age : null;
}

function toIso(val: unknown): string | undefined {
  if (!val) return undefined;
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return undefined;
}

function cleanStr(val: string | undefined, maxLen: number): string | undefined {
  if (val === undefined) return undefined;
  const trimmed = val.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : undefined;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `CARE-${suffix}`;
}

function generateFamilyRequestCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let partA = '';
  let partB = '';
  for (let i = 0; i < 4; i++) {
    partA += chars[Math.floor(Math.random() * chars.length)];
    partB += chars[Math.floor(Math.random() * chars.length)];
  }
  return `FAM-${partA}-${partB}`;
}

export async function getOrCreateUserAccount(params: {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
}): Promise<UserAccount> {
  if (!db) throw new Error('Firestore is not configured.');
  const path = `users/${params.uid}`;
  const ref = doc(db, 'users', params.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      await updateDoc(ref, {
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        uid: data.uid,
        displayName: data.displayName,
        email: data.email,
        photoURL: data.photoURL,
        role: data.role as UserRole,
        easyMode: Boolean(data.easyMode),
        textSize: data.textSize || 'normal',
        highContrast: Boolean(data.highContrast),
        onboardingCompleted: Boolean(data.onboardingCompleted),
        accountStatus: data.accountStatus || 'active',
        membershipPlan: data.membershipPlan,
        consentAcceptedAt: toIso(data.consentAcceptedAt),
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
        lastLoginAt: toIso(data.lastLoginAt),
      };
    }

    const payload = stripUndefined({
      uid: params.uid,
      displayName: cleanStr(params.displayName, 120) || 'Care User',
      email: params.email.trim().toLowerCase().slice(0, 200),
      photoURL: cleanStr(params.photoURL, 500),
      role: 'senior',
      easyMode: false,
      textSize: 'normal',
      highContrast: false,
      onboardingCompleted: false,
      accountStatus: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    });

    await setDoc(ref, payload);
    return {
      uid: params.uid,
      displayName: (payload.displayName as string) || 'Care User',
      email: payload.email as string,
      photoURL: payload.photoURL as string | undefined,
      role: 'senior',
      easyMode: false,
      textSize: 'normal',
      highContrast: false,
      onboardingCompleted: false,
      accountStatus: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  updates: Partial<
    Pick<UserAccount, 'easyMode' | 'textSize' | 'highContrast' | 'displayName' | 'accountStatus' | 'membershipPlan'>
  >
) {
  if (!db) return;
  const path = `users/${uid}`;
  try {
    const clean = stripUndefined({
      displayName: updates.displayName ? cleanStr(updates.displayName, 120) : undefined,
      easyMode: updates.easyMode,
      textSize: updates.textSize,
      highContrast: updates.highContrast,
      membershipPlan: updates.membershipPlan,
      accountStatus: updates.accountStatus,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', uid), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function completeUserOnboarding(params: {
  uid: string;
  role: UserRole;
  displayName: string;
  seniorProfile?: Omit<SeniorProfile, 'seniorId' | 'ownerUid' | 'createdAt' | 'updatedAt'>;
}) {
  if (!db) throw new Error('Firestore is not configured.');
  const userPath = `users/${params.uid}`;
  try {
    await updateDoc(doc(db, 'users', params.uid), {
      role: params.role,
      displayName: cleanStr(params.displayName, 120) || 'Care Member',
      onboardingCompleted: true,
      consentAcceptedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (params.role === 'senior' && params.seniorProfile) {
      await saveSeniorProfile(params.uid, params.seniorProfile, true);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function saveSeniorProfile(
  seniorId: string,
  input: Omit<SeniorProfile, 'seniorId' | 'ownerUid' | 'createdAt' | 'updatedAt'>,
  isCreate = false
): Promise<SeniorProfile> {
  if (!db) throw new Error('Firestore is not configured.');
  const path = `senior_profiles/${seniorId}`;
  const ref = doc(db, 'senior_profiles', seniorId);
  const sanitized = stripUndefined({
    fullName: cleanStr(input.fullName, 120) || 'Senior Citizen',
    dateOfBirth: cleanStr(input.dateOfBirth, 20),
    gender: cleanStr(input.gender, 40),
    mobile: cleanStr(input.mobile, 30),
    city: cleanStr(input.city, 80),
    livingArrangement: input.livingArrangement || 'Living alone',
    bloodGroup: cleanStr(input.bloodGroup, 16),
    medicalConditions: (input.medicalConditions || []).slice(0, 20).map((s) => s.slice(0, 60)),
    allergies: cleanStr(input.allergies, 300),
    surgeries: cleanStr(input.surgeries, 300),
    mobilityNotes: cleanStr(input.mobilityNotes, 200),
    visionNotes: cleanStr(input.visionNotes, 200),
    hearingNotes: cleanStr(input.hearingNotes, 200),
    primaryContactName: cleanStr(input.primaryContactName, 100),
    primaryContactRelation: cleanStr(input.primaryContactRelation, 40),
    primaryContactPhone: cleanStr(input.primaryContactPhone, 30),
    secondaryContactName: cleanStr(input.secondaryContactName, 100),
    secondaryContactPhone: cleanStr(input.secondaryContactPhone, 30),
    preferredHospital: cleanStr(input.preferredHospital, 160),
    treatingPhysician: cleanStr(input.treatingPhysician, 160),
    emergencyAddress: cleanStr(input.emergencyAddress, 300),
    hydrationTargetMl:
      typeof input.hydrationTargetMl === 'number'
        ? Math.min(6000, Math.max(0, input.hydrationTargetMl))
        : undefined,
    fluidRestricted: typeof input.fluidRestricted === 'boolean' ? input.fluidRestricted : undefined,
    updatedAt: serverTimestamp(),
  });

  try {
    const existingSnap = isCreate ? null : await getDoc(ref);
    if (!existingSnap || !existingSnap.exists()) {
      await setDoc(ref, {
        ...sanitized,
        seniorId,
        ownerUid: seniorId,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, sanitized);
    }

    const result: SeniorProfile = {
      seniorId,
      ownerUid: seniorId,
      fullName: sanitized.fullName as string,
      livingArrangement: sanitized.livingArrangement as SeniorProfile['livingArrangement'],
      dateOfBirth: sanitized.dateOfBirth as string | undefined,
      gender: sanitized.gender as string | undefined,
      mobile: sanitized.mobile as string | undefined,
      city: sanitized.city as string | undefined,
      bloodGroup: sanitized.bloodGroup as string | undefined,
      medicalConditions: sanitized.medicalConditions as string[] | undefined,
      allergies: sanitized.allergies as string | undefined,
      surgeries: sanitized.surgeries as string | undefined,
      mobilityNotes: sanitized.mobilityNotes as string | undefined,
      visionNotes: sanitized.visionNotes as string | undefined,
      hearingNotes: sanitized.hearingNotes as string | undefined,
      primaryContactName: sanitized.primaryContactName as string | undefined,
      primaryContactRelation: sanitized.primaryContactRelation as string | undefined,
      primaryContactPhone: sanitized.primaryContactPhone as string | undefined,
      secondaryContactName: sanitized.secondaryContactName as string | undefined,
      secondaryContactPhone: sanitized.secondaryContactPhone as string | undefined,
      preferredHospital: sanitized.preferredHospital as string | undefined,
      treatingPhysician: sanitized.treatingPhysician as string | undefined,
      emergencyAddress: sanitized.emergencyAddress as string | undefined,
      hydrationTargetMl: sanitized.hydrationTargetMl as number | undefined,
      updatedAt: new Date().toISOString(),
    };
    cacheOfflineEmergencyInfo(result);
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadFamilyConnectionsForUser(
  uid: string,
  role: UserRole
): Promise<FamilyConnection[]> {
  if (!db) return [];
  const path = 'family_connections';
  try {
    const field = role === 'senior' ? 'seniorId' : 'familyMemberUid';
    const q = query(collection(db, path), where(field, '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        connectionId: d.id,
        seniorId: data.seniorId,
        seniorName: data.seniorName,
        familyMemberUid: data.familyMemberUid,
        familyMemberName: data.familyMemberName,
        familyMemberEmail: data.familyMemberEmail,
        relationship: data.relationship,
        accessLevel: data.accessLevel,
        permissions: data.permissions,
        invitationId: data.invitationId,
        status: data.status,
        consentVersion: data.consentVersion,
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      } as FamilyConnection;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeFamilyConnectionsForUser(
  uid: string,
  role: UserRole,
  onChange: (connections: FamilyConnection[]) => void
): () => void {
  if (!db) return () => {};
  const path = 'family_connections';
  const field = role === 'senior' ? 'seniorId' : 'familyMemberUid';
  const q = query(collection(db, path), where(field, '==', uid), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          connectionId: d.id,
          seniorId: data.seniorId,
          seniorName: data.seniorName,
          familyMemberUid: data.familyMemberUid,
          familyMemberName: data.familyMemberName,
          familyMemberEmail: data.familyMemberEmail,
          relationship: data.relationship,
          accessLevel: data.accessLevel,
          permissions: data.permissions,
          invitationId: data.invitationId,
          status: data.status,
          consentVersion: data.consentVersion,
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
        } as FamilyConnection;
      });
      onChange(list);
    },
    (error) => {
      console.warn('Family connections listener error:', error);
    }
  );
}

export async function loadSeniorDataset(
  seniorId: string,
  permissions?: FamilyPermissions,
  includeOwnerManagement = true
): Promise<SeniorDataset> {
  if (!db) {
    return {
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
  }

  const can = (key: keyof FamilyPermissions) => !permissions || permissions[key];

  let profile: SeniorProfile | null = null;
  if (can('profile') || can('emergency')) {
    try {
      const pSnap = await getDoc(doc(db, 'senior_profiles', seniorId));
      if (pSnap.exists()) {
        const d = pSnap.data();
        profile = {
          seniorId: d.seniorId,
          ownerUid: d.ownerUid,
          fullName: d.fullName,
          dateOfBirth: d.dateOfBirth,
          gender: d.gender,
          mobile: d.mobile,
          city: d.city,
          livingArrangement: d.livingArrangement,
          bloodGroup: d.bloodGroup,
          medicalConditions: d.medicalConditions || [],
          allergies: d.allergies,
          surgeries: d.surgeries,
          mobilityNotes: d.mobilityNotes,
          visionNotes: d.visionNotes,
          hearingNotes: d.hearingNotes,
          primaryContactName: d.primaryContactName,
          primaryContactRelation: d.primaryContactRelation,
          primaryContactPhone: d.primaryContactPhone,
          secondaryContactName: d.secondaryContactName,
          secondaryContactPhone: d.secondaryContactPhone,
          preferredHospital: d.preferredHospital,
          treatingPhysician: d.treatingPhysician,
          emergencyAddress: d.emergencyAddress,
          hydrationTargetMl: d.hydrationTargetMl,
          fluidRestricted: Boolean(d.fluidRestricted),
          createdAt: toIso(d.createdAt),
          updatedAt: toIso(d.updatedAt),
        };
        if (includeOwnerManagement) cacheOfflineEmergencyInfo(profile);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `senior_profiles/${seniorId}`);
    }
  }

  const [
    measurements,
    medications,
    medicationLogs,
    checkins,
    eyeRecords,
    appointments,
    documents,
    conditions,
    preventiveExams,
    wellnessLogs,
    privateJournal,
    expenses,
    assistanceRequests,
    messages,
    connections,
    invitations,
  ] = await Promise.all([
    can('measurements')
      ? getDocs(
          query(
            collection(db, 'senior_profiles', seniorId, 'health_measurements'),
            orderBy('createdAt', 'desc'),
            limit(120)
          )
        ).then((s) =>
          s.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<HealthMeasurement, 'id'>),
            createdAt: toIso(d.data().createdAt),
          }))
        )
      : Promise.resolve([]),
    can('medications')
      ? getDocs(
          query(collection(db, 'senior_profiles', seniorId, 'medications'), limit(50))
        ).then((s) =>
          s.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Medication, 'id'>),
            createdAt: toIso(d.data().createdAt),
            updatedAt: toIso(d.data().updatedAt),
          }))
        )
      : Promise.resolve([]),
    can('medications')
      ? getDocs(
          query(
            collection(db, 'senior_profiles', seniorId, 'medication_logs'),
            orderBy('createdAt', 'desc'),
            limit(120)
          )
        ).then((s) =>
          s.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<MedicationLog, 'id'>),
            createdAt: toIso(d.data().createdAt),
            updatedAt: toIso(d.data().updatedAt),
          }))
        )
      : Promise.resolve([]),
    can('checkins')
      ? getDocs(
          query(
            collection(db, 'senior_profiles', seniorId, 'daily_checkins'),
            orderBy('createdAt', 'desc'),
            limit(30)
          )
        ).then((s) =>
          s.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<DailyCheckin, 'id'>),
            createdAt: toIso(d.data().createdAt),
            updatedAt: toIso(d.data().updatedAt),
          }))
        )
      : Promise.resolve([]),
    can('eyeHealth')
      ? getDocs(
          query(
            collection(db, 'senior_profiles', seniorId, 'eye_health_records'),
            orderBy('createdAt', 'desc'),
            limit(20)
          )
        ).then((s) =>
          s.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<EyeHealthRecord, 'id'>),
            createdAt: toIso(d.data().createdAt),
            updatedAt: toIso(d.data().updatedAt),
          }))
        )
      : Promise.resolve([]),
    can('appointments')
      ? getDocs(
          query(
            collection(db, 'senior_profiles', seniorId, 'appointments'),
            orderBy('createdAt', 'desc'),
            limit(30)
          )
        ).then((s) =>
          s.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Appointment, 'id'>),
            createdAt: toIso(d.data().createdAt),
            updatedAt: toIso(d.data().updatedAt),
          }))
        )
      : Promise.resolve([]),
    can('documents')
      ? getDocs(
          query(
            collection(db, 'senior_profiles', seniorId, 'medical_documents'),
            orderBy('createdAt', 'desc'),
            limit(60)
          )
        )
          .then((s) =>
            s.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<MedicalDocument, 'id'>),
              createdAt: toIso(d.data().createdAt),
              updatedAt: toIso(d.data().updatedAt),
            }))
          )
          .catch(() => [] as MedicalDocument[])
      : Promise.resolve([]),
    can('profile')
      ? getDocs(
          query(
            collection(db, 'senior_profiles', seniorId, 'health_conditions'),
            orderBy('createdAt', 'desc'),
            limit(40)
          )
        )
          .then((s) =>
            s.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<ChronicConditionRecord, 'id'>),
              createdAt: toIso(d.data().createdAt),
              updatedAt: toIso(d.data().updatedAt),
            }))
          )
          .catch(() => [] as ChronicConditionRecord[])
      : Promise.resolve([]),
    can('appointments')
      ? getDocs(
          query(
            collection(db, 'senior_profiles', seniorId, 'preventive_calendar'),
            orderBy('createdAt', 'desc'),
            limit(40)
          )
        )
          .then((s) =>
            s.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<PreventiveExamRecord, 'id'>),
              createdAt: toIso(d.data().createdAt),
              updatedAt: toIso(d.data().updatedAt),
            }))
          )
          .catch(() => [] as PreventiveExamRecord[])
      : Promise.resolve([]),
    can('checkins')
      ? getDocs(
          query(
            collection(db, 'senior_profiles', seniorId, 'wellness_logs'),
            orderBy('createdAt', 'desc'),
            limit(80)
          )
        )
          .then((s) =>
            s.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<WellnessLog, 'id'>),
              createdAt: toIso(d.data().createdAt),
            }))
          )
          .catch(() => [] as WellnessLog[])
      : Promise.resolve([]),
    includeOwnerManagement
      ? getDocs(
          query(
            collection(db, 'senior_profiles', seniorId, 'private_journal'),
            orderBy('createdAt', 'desc'),
            limit(40)
          )
        )
          .then((s) =>
            s.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<PrivateJournalEntry, 'id'>),
              createdAt: toIso(d.data().createdAt),
            }))
          )
          .catch(() => [] as PrivateJournalEntry[])
      : Promise.resolve([]),
    can('expenses')
      ? getDocs(
          query(
            collection(db, 'senior_profiles', seniorId, 'medical_expenses'),
            orderBy('createdAt', 'desc'),
            limit(100)
          )
        )
          .then((s) =>
            s.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<MedicalExpense, 'id'>),
              createdAt: toIso(d.data().createdAt),
              updatedAt: toIso(d.data().updatedAt),
            }))
          )
          .catch(() => [] as MedicalExpense[])
      : Promise.resolve([]),
    can('emergency')
      ? getDocs(
          query(
            collection(db, 'senior_profiles', seniorId, 'assistance_requests'),
            orderBy('createdAt', 'desc'),
            limit(20)
          )
        ).then((s) =>
          s.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AssistanceRequest, 'id'>),
            createdAt: toIso(d.data().createdAt),
            updatedAt: toIso(d.data().updatedAt),
          }))
        )
      : Promise.resolve([]),
    getDocs(
      query(
        collection(db, 'senior_profiles', seniorId, 'family_messages'),
        orderBy('createdAt', 'desc'),
        limit(40)
      )
    ).then((s) =>
      s.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FamilyMessage, 'id'>),
          createdAt: toIso(d.data().createdAt),
        }))
        .reverse()
    ),
    includeOwnerManagement ? loadFamilyConnectionsForUser(seniorId, 'senior') : Promise.resolve([]),
    includeOwnerManagement
      ? getDocs(
          query(collection(db, 'family_invitations'), where('seniorId', '==', seniorId), limit(30))
        ).then((s) =>
          s.docs.map((d) => ({
            invitationId: d.id,
            ...(d.data() as Omit<FamilyInvitation, 'invitationId'>),
            expiresAt: toIso(d.data().expiresAt) || '',
            createdAt: toIso(d.data().createdAt),
            updatedAt: toIso(d.data().updatedAt),
          }))
        )
      : Promise.resolve([]),
  ]);

  return {
    profile,
    measurements,
    medications,
    medicationLogs,
    checkins,
    eyeRecords,
    appointments,
    documents,
    conditions,
    preventiveExams,
    wellnessLogs,
    privateJournal,
    expenses,
    assistanceRequests,
    messages,
    connections,
    invitations,
  };
}

export async function addHealthMeasurement(
  seniorId: string,
  entry: Omit<HealthMeasurement, 'id' | 'seniorId' | 'createdAt'>
): Promise<HealthMeasurement> {
  if (!db) throw new Error('Firestore is not configured.');
  const id = generateId('meas');
  const path = `senior_profiles/${seniorId}/health_measurements/${id}`;
  const payload = stripUndefined({
    seniorId,
    parameterType: entry.parameterType,
    value: Number(entry.value),
    secondaryValue: entry.secondaryValue !== undefined ? Number(entry.secondaryValue) : undefined,
    unit: entry.unit.slice(0, 24),
    measuredAt: entry.measuredAt.slice(0, 40),
    context: cleanStr(entry.context, 100),
    device: cleanStr(entry.device, 80),
    notes: cleanStr(entry.notes, 300),
    recordedByUid: entry.recordedByUid,
    recordedByName: cleanStr(entry.recordedByName, 120) || 'Member',
    createdAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'senior_profiles', seniorId, 'health_measurements', id), payload);
    return {
      ...entry,
      id,
      seniorId,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addMedication(
  seniorId: string,
  entry: Omit<Medication, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>
): Promise<Medication> {
  if (!db) throw new Error('Firestore is not configured.');
  const id = generateId('med');
  const path = `senior_profiles/${seniorId}/medications/${id}`;
  const payload = stripUndefined({
    seniorId,
    medicineName: cleanStr(entry.medicineName, 120) || 'Medicine',
    genericName: cleanStr(entry.genericName, 120),
    category: entry.category,
    strength: cleanStr(entry.strength, 40),
    dosage: cleanStr(entry.dosage, 60) || '1 dose',
    timeSlots: entry.timeSlots.slice(0, 4),
    foodTiming: entry.foodTiming,
    prescribingDoctor: cleanStr(entry.prescribingDoctor, 100),
    refillDate: cleanStr(entry.refillDate, 20),
    instructions: cleanStr(entry.instructions, 240),
    status: entry.status,
    recordedByUid: entry.recordedByUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'senior_profiles', seniorId, 'medications', id), payload);
    return {
      ...entry,
      id,
      seniorId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeMedication(seniorId: string, medicationId: string) {
  if (!db) return;
  const path = `senior_profiles/${seniorId}/medications/${medicationId}`;
  try {
    await deleteDoc(doc(db, 'senior_profiles', seniorId, 'medications', medicationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertMedicationLog(params: {
  seniorId: string;
  medicationId: string;
  medicineName: string;
  dateKey: string;
  slot: TimeSlot;
  adherenceStatus: AdherenceStatus;
  recordedByUid: string;
}): Promise<MedicationLog> {
  if (!db) throw new Error('Firestore is not configured.');
  // Deterministic ID prevents duplicate daily dose logs
  const logId = `${params.dateKey}_${params.medicationId}_${params.slot}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `senior_profiles/${params.seniorId}/medication_logs/${logId}`;
  const ref = doc(db, 'senior_profiles', params.seniorId, 'medication_logs', logId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        adherenceStatus: params.adherenceStatus,
        recordedByUid: params.recordedByUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        seniorId: params.seniorId,
        medicationId: params.medicationId,
        medicineName: cleanStr(params.medicineName, 120) || 'Medicine',
        dateKey: params.dateKey,
        slot: params.slot,
        adherenceStatus: params.adherenceStatus,
        recordedByUid: params.recordedByUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      id: logId,
      ...params,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function submitDailyCheckin(
  seniorId: string,
  entry: Omit<DailyCheckin, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>
): Promise<DailyCheckin> {
  if (!db) throw new Error('Firestore is not configured.');
  // Deterministic ID prevents duplicate daily check-ins
  const checkinId = `checkin_${entry.dateKey}`;
  const path = `senior_profiles/${seniorId}/daily_checkins/${checkinId}`;
  const ref = doc(db, 'senior_profiles', seniorId, 'daily_checkins', checkinId);
  const sanitized = stripUndefined({
    seniorId,
    dateKey: entry.dateKey,
    mood: entry.mood,
    sleepQuality: entry.sleepQuality,
    medicationStatus: entry.medicationStatus,
    mealStatus: entry.mealStatus,
    reportedDiscomfort: entry.reportedDiscomfort,
    assistanceRequested: Boolean(entry.assistanceRequested),
    notes: cleanStr(entry.notes, 300),
    submittedByUid: entry.submittedByUid,
    updatedAt: serverTimestamp(),
  });
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, sanitized);
    } else {
      await setDoc(ref, { ...sanitized, createdAt: serverTimestamp() });
    }
    return {
      ...entry,
      id: checkinId,
      seniorId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addEyeHealthRecord(
  seniorId: string,
  entry: Omit<EyeHealthRecord, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>
): Promise<EyeHealthRecord> {
  if (!db) throw new Error('Firestore is not configured.');
  const id = generateId('eye');
  const path = `senior_profiles/${seniorId}/eye_health_records/${id}`;
  const payload = stripUndefined({
    seniorId,
    lastExamDate: entry.lastExamDate.slice(0, 20),
    nextExamDate: cleanStr(entry.nextExamDate, 20),
    rightEyeRx: cleanStr(entry.rightEyeRx, 80),
    leftEyeRx: cleanStr(entry.leftEyeRx, 80),
    iopRight: cleanStr(entry.iopRight, 30),
    iopLeft: cleanStr(entry.iopLeft, 30),
    visualAcuity: cleanStr(entry.visualAcuity, 60),
    conditions: (entry.conditions || []).slice(0, 10),
    eyeDrops: cleanStr(entry.eyeDrops, 240),
    surgeries: cleanStr(entry.surgeries, 240),
    notes: cleanStr(entry.notes, 300),
    recordedByUid: entry.recordedByUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'senior_profiles', seniorId, 'eye_health_records', id), payload);
    return { ...entry, id, seniorId, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addAppointment(
  seniorId: string,
  entry: Omit<Appointment, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>
): Promise<Appointment> {
  if (!db) throw new Error('Firestore is not configured.');
  const id = generateId('appt');
  const path = `senior_profiles/${seniorId}/appointments/${id}`;
  const payload = stripUndefined({
    seniorId,
    doctorName: cleanStr(entry.doctorName, 120) || 'Doctor',
    specialty: cleanStr(entry.specialty, 60) || 'General Physician',
    clinicName: cleanStr(entry.clinicName, 140),
    appointmentDate: entry.appointmentDate.slice(0, 20),
    appointmentTime: cleanStr(entry.appointmentTime, 20),
    reason: cleanStr(entry.reason, 200),
    documentsToCarry: cleanStr(entry.documentsToCarry, 200),
    status: entry.status,
    recordedByUid: entry.recordedByUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'senior_profiles', seniorId, 'appointments', id), payload);
    return { ...entry, id, seniorId, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAppointmentStatus(
  seniorId: string,
  appointmentId: string,
  status: Appointment['status']
) {
  if (!db) return;
  const path = `senior_profiles/${seniorId}/appointments/${appointmentId}`;
  try {
    await updateDoc(doc(db, 'senior_profiles', seniorId, 'appointments', appointmentId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createFamilyInvitation(params: {
  seniorId: string;
  seniorName: string;
  invitedEmail: string;
  relationship: string;
  accessLevel: AccessLevel;
  permissions: FamilyPermissions;
}): Promise<FamilyInvitation> {
  if (!db) throw new Error('Firestore is not configured.');
  const invitationId = generateInviteCode();
  const path = `family_invitations/${invitationId}`;
  const expiresDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const payload = {
    invitationId,
    seniorId: params.seniorId,
    seniorName: cleanStr(params.seniorName, 120) || 'Senior Citizen',
    invitedEmail: params.invitedEmail.trim().toLowerCase().slice(0, 200),
    relationship: cleanStr(params.relationship, 50) || 'Family Member',
    accessLevel: params.accessLevel,
    permissions: params.permissions,
    status: 'pending' as const,
    expiresAt: Timestamp.fromDate(expiresDate),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'family_invitations', invitationId), payload);
    return {
      ...payload,
      expiresAt: expiresDate.toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function revokeFamilyInvitation(invitationId: string) {
  if (!db) return;
  const path = `family_invitations/${invitationId}`;
  try {
    await updateDoc(doc(db, 'family_invitations', invitationId), {
      status: 'revoked',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function acceptFamilyInvitation(params: {
  invitationCode: string;
  familyUid: string;
  familyName: string;
  familyEmail: string;
}): Promise<FamilyConnection> {
  if (!db) throw new Error('Firestore is not configured.');
  const code = params.invitationCode.trim().toUpperCase();
  const invPath = `family_invitations/${code}`;
  try {
    const invRef = doc(db, 'family_invitations', code);
    const invSnap = await getDoc(invRef);
    if (!invSnap.exists()) {
      throw new Error('Invitation code not found. Please verify the code with your parent.');
    }
    const inv = invSnap.data();
    if (inv.status !== 'pending') {
      throw new Error(`This invitation is already ${inv.status}.`);
    }
    const expDate = inv.expiresAt instanceof Timestamp ? inv.expiresAt.toDate() : new Date(0);
    if (expDate.getTime() <= Date.now()) {
      throw new Error('This invitation code has expired. Please ask for a new code.');
    }
    const normalizedEmail = params.familyEmail.trim().toLowerCase();
    if (inv.invitedEmail !== normalizedEmail) {
      throw new Error('This code was sent to a different Google email address.');
    }

    const connectionId = `${inv.seniorId}_${params.familyUid}`;
    const connRef = doc(db, 'family_connections', connectionId);
    const batch = writeBatch(db);

    batch.set(connRef, {
      connectionId,
      seniorId: inv.seniorId,
      seniorName: inv.seniorName,
      familyMemberUid: params.familyUid,
      familyMemberName: cleanStr(params.familyName, 120) || 'Family Member',
      familyMemberEmail: normalizedEmail,
      relationship: inv.relationship,
      accessLevel: inv.accessLevel,
      permissions: inv.permissions,
      invitationId: code,
      status: 'active',
      consentVersion: '1.0',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(invRef, {
      status: 'accepted',
      acceptedByUid: params.familyUid,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    return {
      connectionId,
      seniorId: inv.seniorId,
      seniorName: inv.seniorName,
      familyMemberUid: params.familyUid,
      familyMemberName: cleanStr(params.familyName, 120) || 'Family Member',
      familyMemberEmail: normalizedEmail,
      relationship: inv.relationship,
      accessLevel: inv.accessLevel,
      permissions: inv.permissions,
      invitationId: code,
      status: 'active',
      consentVersion: '1.0',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    if (error instanceof Error && (error.message.includes('Invitation') || error.message.includes('expired') || error.message.includes('different Google'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, invPath);
  }
}

export async function updateFamilyConnection(
  connectionId: string,
  updates: {
    permissions?: FamilyPermissions;
    accessLevel?: AccessLevel;
    status?: 'active' | 'revoked';
  }
) {
  if (!db) return;
  const path = `family_connections/${connectionId}`;
  try {
    await updateDoc(doc(db, 'family_connections', connectionId), {
      ...stripUndefined(updates as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createFamilyAccessRequest(params: {
  familyUid: string;
  familyName: string;
  familyEmail: string;
  relationship: string;
  requestedAccessLevel: AccessLevel;
}): Promise<FamilyAccessRequest> {
  if (!db) throw new Error('Firestore is not configured.');
  const requestCode = generateFamilyRequestCode();
  const path = `family_access_requests/${requestCode}`;
  const expiresDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const payload = {
    requestCode,
    familyMemberUid: params.familyUid,
    familyMemberName: cleanStr(params.familyName, 120) || 'Family Member',
    familyMemberEmail: params.familyEmail.trim().toLowerCase().slice(0, 200),
    relationship: cleanStr(params.relationship, 50) || 'Family Member',
    requestedAccessLevel: params.requestedAccessLevel,
    status: 'pending' as const,
    expiresAt: Timestamp.fromDate(expiresDate),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'family_access_requests', requestCode), payload);
    return {
      ...payload,
      expiresAt: expiresDate.toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadFamilyAccessRequestsForUser(
  familyUid: string
): Promise<FamilyAccessRequest[]> {
  if (!db) return [];
  const path = 'family_access_requests';
  try {
    const q = query(
      collection(db, path),
      where('familyMemberUid', '==', familyUid),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          requestCode: d.id,
          familyMemberUid: data.familyMemberUid,
          familyMemberName: data.familyMemberName,
          familyMemberEmail: data.familyMemberEmail,
          relationship: data.relationship,
          requestedAccessLevel: data.requestedAccessLevel as AccessLevel,
          status: data.status as FamilyAccessRequest['status'],
          expiresAt: toIso(data.expiresAt) || '',
          acceptedBySeniorUid: data.acceptedBySeniorUid,
          acceptedBySeniorName: data.acceptedBySeniorName,
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
        };
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function cancelFamilyAccessRequest(requestCode: string) {
  if (!db) return;
  const path = `family_access_requests/${requestCode}`;
  try {
    await updateDoc(doc(db, 'family_access_requests', requestCode), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function lookupFamilyAccessRequest(
  rawCode: string
): Promise<FamilyAccessRequest> {
  if (!db) throw new Error('Firestore is not configured.');
  const code = rawCode.trim().toUpperCase().replace(/\s+/g, '');
  if (code.length < 8 || !/^[A-Z0-9-]+$/.test(code)) {
    throw new Error('Please enter a valid family code (for example, FAM-7K9P-2M4Q).');
  }
  const path = `family_access_requests/${code}`;
  try {
    const snap = await getDoc(doc(db, 'family_access_requests', code));
    if (!snap.exists()) {
      throw new Error('Code not found or already used. Please check the code with your family member.');
    }
    const data = snap.data();
    if (data.status !== 'pending') {
      throw new Error(`This code has already been ${data.status}.`);
    }
    const expDate = data.expiresAt instanceof Timestamp ? data.expiresAt.toDate() : new Date(0);
    if (expDate.getTime() <= Date.now()) {
      throw new Error('This code has expired. Please ask your family member for a fresh code.');
    }
    return {
      requestCode: snap.id,
      familyMemberUid: data.familyMemberUid,
      familyMemberName: data.familyMemberName,
      familyMemberEmail: data.familyMemberEmail,
      relationship: data.relationship,
      requestedAccessLevel: data.requestedAccessLevel as AccessLevel,
      status: data.status,
      expiresAt: expDate.toISOString(),
      createdAt: toIso(data.createdAt),
      updatedAt: toIso(data.updatedAt),
    };
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('Code not found') ||
        error.message.includes('already been') ||
        error.message.includes('expired') ||
        error.message.includes('valid family code'))
    ) {
      throw error;
    }
    throw new Error(
      'Code not found, expired, or already used. Please ask your family member to generate a fresh code.'
    );
  }
}

export async function approveFamilyAccessRequest(params: {
  requestCode: string;
  seniorUid: string;
  seniorName: string;
  accessLevel: AccessLevel;
  permissions: FamilyPermissions;
}): Promise<FamilyConnection> {
  if (!db) throw new Error('Firestore is not configured.');
  const code = params.requestCode.trim().toUpperCase().replace(/\s+/g, '');
  const reqPath = `family_access_requests/${code}`;
  try {
    const reqRef = doc(db, 'family_access_requests', code);
    const reqSnap = await getDoc(reqRef);
    if (!reqSnap.exists()) {
      throw new Error('Family code not found. Please verify the code.');
    }
    const req = reqSnap.data();
    if (req.status !== 'pending') {
      throw new Error(`This code is already ${req.status}.`);
    }
    if (req.familyMemberUid === params.seniorUid) {
      throw new Error('You cannot approve your own code. Please sign in with a separate family Google account.');
    }
    const expDate = req.expiresAt instanceof Timestamp ? req.expiresAt.toDate() : new Date(0);
    if (expDate.getTime() <= Date.now()) {
      throw new Error('This family code has expired. Please ask your family member for a new code.');
    }

    const connectionId = `${params.seniorUid}_${req.familyMemberUid}`;
    const connRef = doc(db, 'family_connections', connectionId);
    const existingConn = await getDoc(connRef);
    const batch = writeBatch(db);
    const cleanSeniorName = cleanStr(params.seniorName, 120) || 'Senior Citizen';

    if (existingConn.exists()) {
      batch.update(connRef, {
        permissions: params.permissions,
        accessLevel: params.accessLevel,
        status: 'active',
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(connRef, {
        connectionId,
        seniorId: params.seniorUid,
        seniorName: cleanSeniorName,
        familyMemberUid: req.familyMemberUid,
        familyMemberName: req.familyMemberName,
        familyMemberEmail: req.familyMemberEmail,
        relationship: req.relationship,
        accessLevel: params.accessLevel,
        permissions: params.permissions,
        invitationId: code,
        status: 'active',
        consentVersion: '1.0',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(reqRef, {
      status: 'accepted',
      acceptedBySeniorUid: params.seniorUid,
      acceptedBySeniorName: cleanSeniorName,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    return {
      connectionId,
      seniorId: params.seniorUid,
      seniorName: cleanSeniorName,
      familyMemberUid: req.familyMemberUid,
      familyMemberName: req.familyMemberName,
      familyMemberEmail: req.familyMemberEmail,
      relationship: req.relationship,
      accessLevel: params.accessLevel,
      permissions: params.permissions,
      invitationId: code,
      status: 'active',
      consentVersion: '1.0',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('Family code') ||
        error.message.includes('already') ||
        error.message.includes('expired') ||
        error.message.includes('own code'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, reqPath);
  }
}

export async function createAssistanceRequest(params: {
  seniorId: string;
  seniorName: string;
  message: string;
  locationText?: string;
  deliveryNote: string;
  createdByUid: string;
}): Promise<AssistanceRequest> {
  if (!db) throw new Error('Firestore is not configured.');
  const id = generateId('sos');
  const path = `senior_profiles/${params.seniorId}/assistance_requests/${id}`;
  const payload = stripUndefined({
    seniorId: params.seniorId,
    seniorName: cleanStr(params.seniorName, 120) || 'Senior Citizen',
    message: cleanStr(params.message, 300) || 'Requested family assistance',
    locationText: cleanStr(params.locationText, 200),
    status: 'open',
    deliveryNote: cleanStr(params.deliveryNote, 200) || 'Saved in family dashboard',
    createdByUid: params.createdByUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'senior_profiles', params.seniorId, 'assistance_requests', id), payload);
    return {
      id,
      seniorId: params.seniorId,
      seniorName: payload.seniorName as string,
      message: payload.message as string,
      locationText: payload.locationText as string | undefined,
      status: 'open',
      deliveryNote: payload.deliveryNote as string,
      createdByUid: params.createdByUid,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function acknowledgeAssistanceRequest(
  seniorId: string,
  requestId: string,
  uid: string
) {
  if (!db) return;
  const path = `senior_profiles/${seniorId}/assistance_requests/${requestId}`;
  try {
    await updateDoc(doc(db, 'senior_profiles', seniorId, 'assistance_requests', requestId), {
      status: 'acknowledged',
      acknowledgedByUid: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function sendFamilyMessage(params: {
  seniorId: string;
  senderUid: string;
  senderName: string;
  senderRole: UserRole;
  messageType: FamilyMessage['messageType'];
  text: string;
}): Promise<FamilyMessage> {
  if (!db) throw new Error('Firestore is not configured.');
  const id = generateId('msg');
  const path = `senior_profiles/${params.seniorId}/family_messages/${id}`;
  const payload = {
    seniorId: params.seniorId,
    senderUid: params.senderUid,
    senderName: cleanStr(params.senderName, 120) || 'Member',
    senderRole: params.senderRole,
    messageType: params.messageType,
    text: cleanStr(params.text, 500) || 'Hello',
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'senior_profiles', params.seniorId, 'family_messages', id), payload);
    return {
      id,
      ...params,
      text: payload.text,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addMedicalDocument(
  seniorId: string,
  entry: Omit<MedicalDocument, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>,
  file?: File | null,
  onProgress?: (percent: number) => void
): Promise<MedicalDocument> {
  if (!db) throw new Error('Firestore is not configured.');
  const id = generateId('doc');
  const path = `senior_profiles/${seniorId}/medical_documents/${id}`;

  let storagePath = entry.storagePath;
  let downloadUrl = entry.downloadUrl;
  let fileName = entry.fileName;
  let mimeType = entry.mimeType;

  if (file) {
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('File must be smaller than 10 MB.');
    }
    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      throw new Error('Please upload a PDF or an image file (JPG/PNG).');
    }
    fileName = file.name.slice(0, 180);
    mimeType = file.type;

    if (storage) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
      storagePath = `senior-profiles/${seniorId}/medical-documents/${id}_${safeName}`;
      const fileRef = storageRef(storage, storagePath);
      await new Promise<void>((resolve, reject) => {
        const task = uploadBytesResumable(fileRef, file, { contentType: file.type });
        task.on(
          'state_changed',
          (snap) => {
            if (snap.totalBytes > 0) {
              onProgress?.(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
            }
          },
          (err) => reject(err),
          () => resolve()
        );
      });
      downloadUrl = await getDownloadURL(fileRef);
    }
  }

  const payload = stripUndefined({
    seniorId,
    title: cleanStr(entry.title, 160) || 'Medical Document',
    category: entry.category,
    examDate: cleanStr(entry.examDate, 20) || getTodayDateKey(),
    doctorOrHospital: cleanStr(entry.doctorOrHospital, 140),
    fileName: cleanStr(fileName, 200),
    mimeType: cleanStr(mimeType, 80),
    storagePath: cleanStr(storagePath, 300),
    downloadUrl: cleanStr(downloadUrl, 1000),
    extractedText: cleanStr(entry.extractedText, 4000),
    aiExplanation: cleanStr(entry.aiExplanation, 4000),
    uploadedByUid: entry.uploadedByUid,
    uploadedByName: cleanStr(entry.uploadedByName, 120) || 'Member',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(doc(db, 'senior_profiles', seniorId, 'medical_documents', id), payload);
    return {
      id,
      seniorId,
      title: payload.title as string,
      category: entry.category,
      examDate: payload.examDate as string,
      doctorOrHospital: payload.doctorOrHospital as string | undefined,
      fileName: payload.fileName as string | undefined,
      mimeType: payload.mimeType as string | undefined,
      storagePath: payload.storagePath as string | undefined,
      downloadUrl: payload.downloadUrl as string | undefined,
      extractedText: payload.extractedText as string | undefined,
      aiExplanation: payload.aiExplanation as string | undefined,
      uploadedByUid: entry.uploadedByUid,
      uploadedByName: payload.uploadedByName as string,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMedicalDocument(
  seniorId: string,
  docId: string,
  updates: Partial<Pick<MedicalDocument, 'title' | 'extractedText' | 'aiExplanation'>>
) {
  if (!db) return;
  const path = `senior_profiles/${seniorId}/medical_documents/${docId}`;
  try {
    await updateDoc(
      doc(db, 'senior_profiles', seniorId, 'medical_documents', docId),
      stripUndefined({
        title: updates.title ? cleanStr(updates.title, 160) : undefined,
        extractedText:
          updates.extractedText !== undefined ? cleanStr(updates.extractedText, 4000) : undefined,
        aiExplanation:
          updates.aiExplanation !== undefined ? cleanStr(updates.aiExplanation, 4000) : undefined,
        updatedAt: serverTimestamp(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMedicalDocument(seniorId: string, docId: string) {
  if (!db) return;
  const path = `senior_profiles/${seniorId}/medical_documents/${docId}`;
  try {
    await deleteDoc(doc(db, 'senior_profiles', seniorId, 'medical_documents', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addChronicCondition(
  seniorId: string,
  entry: Omit<ChronicConditionRecord, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>
): Promise<ChronicConditionRecord> {
  if (!db) throw new Error('Firestore is not configured.');
  const id = generateId('cond');
  const path = `senior_profiles/${seniorId}/health_conditions/${id}`;
  const payload = stripUndefined({
    seniorId,
    conditionName: cleanStr(entry.conditionName, 100) || 'Health Condition',
    diagnosedDate: cleanStr(entry.diagnosedDate, 20),
    treatingDoctor: cleanStr(entry.treatingDoctor, 120),
    monitoringNotes: cleanStr(entry.monitoringNotes, 400),
    status: entry.status,
    recordedByUid: entry.recordedByUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'senior_profiles', seniorId, 'health_conditions', id), payload);
    return {
      id,
      seniorId,
      conditionName: payload.conditionName as string,
      diagnosedDate: payload.diagnosedDate as string | undefined,
      treatingDoctor: payload.treatingDoctor as string | undefined,
      monitoringNotes: payload.monitoringNotes as string | undefined,
      status: entry.status,
      recordedByUid: entry.recordedByUid,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeChronicCondition(seniorId: string, id: string) {
  if (!db) return;
  const path = `senior_profiles/${seniorId}/health_conditions/${id}`;
  try {
    await deleteDoc(doc(db, 'senior_profiles', seniorId, 'health_conditions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addPreventiveExam(
  seniorId: string,
  entry: Omit<PreventiveExamRecord, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>
): Promise<PreventiveExamRecord> {
  if (!db) throw new Error('Firestore is not configured.');
  const id = generateId('prev');
  const path = `senior_profiles/${seniorId}/preventive_calendar/${id}`;
  const payload = stripUndefined({
    seniorId,
    examCategory: cleanStr(entry.examCategory, 80) || 'Health Check-up',
    lastExamDate: cleanStr(entry.lastExamDate, 20),
    nextExamDate: cleanStr(entry.nextExamDate, 20) || getTodayDateKey(),
    doctorNotes: cleanStr(entry.doctorNotes, 300),
    recordedByUid: entry.recordedByUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'senior_profiles', seniorId, 'preventive_calendar', id), payload);
    return {
      id,
      seniorId,
      examCategory: payload.examCategory as string,
      lastExamDate: payload.lastExamDate as string | undefined,
      nextExamDate: payload.nextExamDate as string,
      doctorNotes: payload.doctorNotes as string | undefined,
      recordedByUid: entry.recordedByUid,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removePreventiveExam(seniorId: string, id: string) {
  if (!db) return;
  const path = `senior_profiles/${seniorId}/preventive_calendar/${id}`;
  try {
    await deleteDoc(doc(db, 'senior_profiles', seniorId, 'preventive_calendar', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addWellnessLog(
  seniorId: string,
  entry: Omit<WellnessLog, 'id' | 'seniorId' | 'createdAt'>
): Promise<WellnessLog> {
  if (!db) throw new Error('Firestore is not configured.');
  const id = generateId('well');
  const path = `senior_profiles/${seniorId}/wellness_logs/${id}`;
  const payload = stripUndefined({
    seniorId,
    logType: entry.logType,
    dateKey: entry.dateKey || getTodayDateKey(),
    title: cleanStr(entry.title, 140) || 'Wellness Activity',
    numericValue: typeof entry.numericValue === 'number' ? entry.numericValue : undefined,
    unit: cleanStr(entry.unit, 24),
    quality: cleanStr(entry.quality, 40),
    discomfortReported:
      typeof entry.discomfortReported === 'boolean' ? entry.discomfortReported : undefined,
    notes: cleanStr(entry.notes, 300),
    recordedByUid: entry.recordedByUid,
    createdAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'senior_profiles', seniorId, 'wellness_logs', id), payload);
    return {
      id,
      seniorId,
      logType: entry.logType,
      dateKey: payload.dateKey as string,
      title: payload.title as string,
      numericValue: payload.numericValue as number | undefined,
      unit: payload.unit as string | undefined,
      quality: payload.quality as string | undefined,
      discomfortReported: payload.discomfortReported as boolean | undefined,
      notes: payload.notes as string | undefined,
      recordedByUid: entry.recordedByUid,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addPrivateJournalEntry(
  seniorId: string,
  entry: Omit<PrivateJournalEntry, 'id' | 'seniorId' | 'createdAt'>
): Promise<PrivateJournalEntry> {
  if (!db) throw new Error('Firestore is not configured.');
  const id = generateId('jrnl');
  const path = `senior_profiles/${seniorId}/private_journal/${id}`;
  const payload = stripUndefined({
    seniorId,
    dateKey: entry.dateKey || getTodayDateKey(),
    moodLabel: cleanStr(entry.moodLabel, 40) || 'Calm',
    gratitudeNote: cleanStr(entry.gratitudeNote, 300),
    entryText: cleanStr(entry.entryText, 1500) || '',
    createdAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'senior_profiles', seniorId, 'private_journal', id), payload);
    return {
      id,
      seniorId,
      dateKey: payload.dateKey as string,
      moodLabel: payload.moodLabel as string,
      gratitudeNote: payload.gratitudeNote as string | undefined,
      entryText: payload.entryText as string,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePrivateJournalEntry(seniorId: string, id: string) {
  if (!db) return;
  const path = `senior_profiles/${seniorId}/private_journal/${id}`;
  try {
    await deleteDoc(doc(db, 'senior_profiles', seniorId, 'private_journal', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addMedicalExpense(
  seniorId: string,
  entry: Omit<MedicalExpense, 'id' | 'seniorId' | 'createdAt' | 'updatedAt'>
): Promise<MedicalExpense> {
  if (!db) throw new Error('Firestore is not configured.');
  const id = generateId('exp');
  const path = `senior_profiles/${seniorId}/medical_expenses/${id}`;
  const payload = stripUndefined({
    seniorId,
    expenseDate: cleanStr(entry.expenseDate, 20) || getTodayDateKey(),
    category: entry.category,
    amountInr: Math.max(0, Number(entry.amountInr) || 0),
    paymentMethod: entry.paymentMethod,
    paidBy: entry.paidBy,
    reimbursementStatus: entry.reimbursementStatus,
    notes: cleanStr(entry.notes, 250),
    recordedByUid: entry.recordedByUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  try {
    await setDoc(doc(db, 'senior_profiles', seniorId, 'medical_expenses', id), payload);
    return {
      id,
      seniorId,
      expenseDate: payload.expenseDate as string,
      category: entry.category,
      amountInr: payload.amountInr as number,
      paymentMethod: entry.paymentMethod,
      paidBy: entry.paidBy,
      reimbursementStatus: entry.reimbursementStatus,
      notes: payload.notes as string | undefined,
      recordedByUid: entry.recordedByUid,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExpenseReimbursement(
  seniorId: string,
  expenseId: string,
  reimbursementStatus: MedicalExpense['reimbursementStatus']
) {
  if (!db) return;
  const path = `senior_profiles/${seniorId}/medical_expenses/${expenseId}`;
  try {
    await updateDoc(doc(db, 'senior_profiles', seniorId, 'medical_expenses', expenseId), {
      reimbursementStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeMedicalExpense(seniorId: string, id: string) {
  if (!db) return;
  const path = `senior_profiles/${seniorId}/medical_expenses/${id}`;
  try {
    await deleteDoc(doc(db, 'senior_profiles', seniorId, 'medical_expenses', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Deterministic calculation for weekly (7-day) or monthly (30-day) family care summaries.
 * Never invents measurements; missing areas are listed transparently.
 */
export function computePeriodSummaryMetrics(
  dataset: SeniorDataset,
  days: 7 | 30 = 7
): WeeklySummaryMetrics {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  const recentCheckins = dataset.checkins.filter(
    (c) => new Date(c.dateKey + 'T00:00:00').getTime() >= cutoff
  );
  const recentMeasurements = dataset.measurements.filter(
    (m) => new Date(m.measuredAt).getTime() >= cutoff
  );

  const bpList = recentMeasurements.filter((m) => m.parameterType === 'blood_pressure');
  const avgSystolic = bpList.length
    ? Math.round(bpList.reduce((acc, item) => acc + item.value, 0) / bpList.length)
    : null;
  const avgDiastolic = bpList.length
    ? Math.round(
        bpList.reduce((acc, item) => acc + (item.secondaryValue ?? 0), 0) / bpList.length
      )
    : null;

  const glucoseList = recentMeasurements.filter((m) =>
    ['fasting_glucose', 'post_meal_glucose', 'random_glucose'].includes(m.parameterType)
  );
  const avgGlucose = glucoseList.length
    ? Math.round(glucoseList.reduce((acc, item) => acc + item.value, 0) / glucoseList.length)
    : null;

  const recentLogs = dataset.medicationLogs.filter(
    (l) => new Date(l.dateKey + 'T00:00:00').getTime() >= cutoff
  );
  const takenDoses = recentLogs.filter((l) => l.adherenceStatus === 'taken').length;
  const totalLoggedDoses = recentLogs.length;
  const adherenceRate = totalLoggedDoses
    ? Math.round((takenDoses / totalLoggedDoses) * 100)
    : null;

  const recentWellness = (dataset.wellnessLogs || []).filter(
    (w) => new Date(w.dateKey + 'T00:00:00').getTime() >= cutoff
  );
  const sleepLogs = recentWellness.filter((w) => w.logType === 'sleep' && typeof w.numericValue === 'number');
  const avgSleepHours = sleepLogs.length
    ? Number((sleepLogs.reduce((acc, s) => acc + (s.numericValue || 0), 0) / sleepLogs.length).toFixed(1))
    : null;
  const activityMinutesTotal = recentWellness
    .filter((w) => w.logType === 'activity')
    .reduce((acc, a) => acc + (a.numericValue || 0), 0);

  const documentsUploaded = (dataset.documents || []).filter(
    (d) => new Date(d.examDate + 'T00:00:00').getTime() >= cutoff
  ).length;

  const totalExpensesInr = (dataset.expenses || [])
    .filter((e) => new Date(e.expenseDate + 'T00:00:00').getTime() >= cutoff)
    .reduce((acc, e) => acc + (e.amountInr || 0), 0);

  const todayStr = getTodayDateKey();
  const upcomingAppointments = dataset.appointments.filter(
    (a) => a.status === 'Scheduled' && a.appointmentDate >= todayStr
  ).length;

  const openAssistanceRequests = dataset.assistanceRequests.filter(
    (r) => r.status === 'open'
  ).length;

  const periodText = days === 7 ? 'Last 7 Days' : 'Last 30 Days';
  const missingAreas: string[] = [];
  if (recentCheckins.length === 0) missingAreas.push(`No daily check-ins recorded in the ${periodText.toLowerCase()}`);
  if (bpList.length === 0) missingAreas.push(`No blood pressure readings recorded in the ${periodText.toLowerCase()}`);
  if (glucoseList.length === 0) missingAreas.push(`No blood glucose readings recorded in the ${periodText.toLowerCase()}`);
  if (totalLoggedDoses === 0) missingAreas.push(`No medication logs recorded in the ${periodText.toLowerCase()}`);

  return {
    periodLabel: periodText,
    checkinCount: recentCheckins.length,
    avgSystolic,
    avgDiastolic,
    avgGlucose,
    adherenceRate,
    takenDoses,
    totalLoggedDoses,
    upcomingAppointments,
    openAssistanceRequests,
    avgSleepHours,
    activityMinutesTotal,
    documentsUploaded,
    totalExpensesInr,
    missingAreas,
  };
}

export function computeWeeklySummaryMetrics(dataset: SeniorDataset): WeeklySummaryMetrics {
  return computePeriodSummaryMetrics(dataset, 7);
}
