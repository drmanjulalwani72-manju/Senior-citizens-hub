export type UserRole = 'senior' | 'family';
export type TextSize = 'normal' | 'large' | 'xlarge';
export type AccessLevel = 'view' | 'edit';
export type MembershipPlanKey = 'basic' | 'care_plus' | 'care_premium' | 'family_care';

export interface FamilyPermissions {
  profile: boolean;
  medications: boolean;
  measurements: boolean;
  appointments: boolean;
  checkins: boolean;
  emergency: boolean;
  eyeHealth: boolean;
  documents?: boolean;
  expenses?: boolean;
  reports?: boolean;
}

export const DEFAULT_FAMILY_PERMISSIONS: FamilyPermissions = {
  profile: true,
  medications: true,
  measurements: true,
  appointments: true,
  checkins: true,
  emergency: true,
  eyeHealth: true,
  documents: true,
  expenses: false,
  reports: true,
};

export interface UserAccount {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: UserRole;
  easyMode: boolean;
  textSize: TextSize;
  highContrast: boolean;
  membershipPlan?: MembershipPlanKey;
  onboardingCompleted: boolean;
  accountStatus: 'active' | 'deletion_requested';
  consentAcceptedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  lastLoginAt?: string;
}

export type LivingArrangement =
  | 'Living alone'
  | 'Living with spouse'
  | 'Living with children'
  | 'Living with other family'
  | 'Other';

export interface SeniorProfile {
  seniorId: string;
  ownerUid: string;
  fullName: string;
  dateOfBirth?: string;
  gender?: string;
  mobile?: string;
  city?: string;
  livingArrangement: LivingArrangement;
  bloodGroup?: string;
  medicalConditions?: string[];
  allergies?: string;
  surgeries?: string;
  mobilityNotes?: string;
  visionNotes?: string;
  hearingNotes?: string;
  primaryContactName?: string;
  primaryContactRelation?: string;
  primaryContactPhone?: string;
  secondaryContactName?: string;
  secondaryContactPhone?: string;
  preferredHospital?: string;
  treatingPhysician?: string;
  emergencyAddress?: string;
  hydrationTargetMl?: number;
  fluidRestricted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface FamilyInvitation {
  invitationId: string;
  seniorId: string;
  seniorName: string;
  invitedEmail: string;
  relationship: string;
  accessLevel: AccessLevel;
  permissions: FamilyPermissions;
  status: 'pending' | 'accepted' | 'revoked';
  expiresAt: string;
  acceptedByUid?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface FamilyAccessRequest {
  requestCode: string;
  familyMemberUid: string;
  familyMemberName: string;
  familyMemberEmail: string;
  relationship: string;
  requestedAccessLevel: AccessLevel;
  status: 'pending' | 'accepted' | 'cancelled';
  expiresAt: string;
  acceptedBySeniorUid?: string;
  acceptedBySeniorName?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface FamilyConnection {
  connectionId: string;
  seniorId: string;
  seniorName: string;
  familyMemberUid: string;
  familyMemberName: string;
  familyMemberEmail: string;
  relationship: string;
  accessLevel: AccessLevel;
  permissions: FamilyPermissions;
  invitationId: string;
  status: 'active' | 'revoked';
  consentVersion: string;
  createdAt?: string;
  updatedAt?: string;
}

export type ParameterType =
  | 'blood_pressure'
  | 'fasting_glucose'
  | 'post_meal_glucose'
  | 'random_glucose'
  | 'hba1c'
  | 'pulse'
  | 'spo2'
  | 'temperature'
  | 'weight'
  | 'height'
  | 'bmi'
  | 'sleep_hours'
  | 'walking_minutes'
  | 'steps'
  | 'water_ml';

export interface HealthMeasurement {
  id: string;
  seniorId: string;
  parameterType: ParameterType;
  value: number;
  secondaryValue?: number;
  unit: string;
  measuredAt: string;
  context?: string;
  device?: string;
  notes?: string;
  recordedByUid: string;
  recordedByName: string;
  createdAt?: string;
}

export type MedicationCategory =
  | 'Tablet'
  | 'Capsule'
  | 'Eye Drops'
  | 'Inhaler'
  | 'Injection'
  | 'Insulin'
  | 'Syrup'
  | 'Other';

export type TimeSlot = 'Morning' | 'Afternoon' | 'Evening' | 'Bedtime';
export type FoodTiming = 'Before food' | 'After food' | 'With food' | 'Anytime';
export type AdherenceStatus = 'taken' | 'delayed' | 'missed' | 'not_applicable';

export interface Medication {
  id: string;
  seniorId: string;
  medicineName: string;
  genericName?: string;
  category: MedicationCategory;
  strength?: string;
  dosage: string;
  timeSlots: TimeSlot[];
  foodTiming: FoodTiming;
  prescribingDoctor?: string;
  refillDate?: string;
  instructions?: string;
  status: 'active' | 'paused' | 'completed';
  recordedByUid: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MedicationLog {
  id: string;
  seniorId: string;
  medicationId: string;
  medicineName: string;
  dateKey: string;
  slot: TimeSlot;
  adherenceStatus: AdherenceStatus;
  recordedByUid: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DailyCheckin {
  id: string;
  seniorId: string;
  dateKey: string;
  mood: 'Very good' | 'Good' | 'Average' | 'Not feeling well' | 'Need assistance';
  sleepQuality: 'Yes' | 'Partially' | 'No';
  medicationStatus: 'Yes' | 'Some' | 'Not yet' | 'Not applicable';
  mealStatus: 'Yes' | 'Partially' | 'Not yet';
  reportedDiscomfort: 'No' | 'Yes' | 'Prefer not to answer';
  assistanceRequested: boolean;
  notes?: string;
  submittedByUid: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface EyeHealthRecord {
  id: string;
  seniorId: string;
  lastExamDate: string;
  nextExamDate?: string;
  rightEyeRx?: string;
  leftEyeRx?: string;
  iopRight?: string;
  iopLeft?: string;
  visualAcuity?: string;
  conditions?: string[];
  eyeDrops?: string;
  surgeries?: string;
  notes?: string;
  recordedByUid: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Appointment {
  id: string;
  seniorId: string;
  doctorName: string;
  specialty: string;
  clinicName?: string;
  appointmentDate: string;
  appointmentTime?: string;
  reason?: string;
  documentsToCarry?: string;
  status: 'Scheduled' | 'Completed' | 'Rescheduled' | 'Cancelled';
  recordedByUid: string;
  createdAt?: string;
  updatedAt?: string;
}

export type DocumentCategory =
  | 'Prescriptions'
  | 'Blood Test Reports'
  | 'Urine Test Reports'
  | 'ECG Reports'
  | 'Echocardiography Reports'
  | 'X-Rays'
  | 'CT Scan Reports'
  | 'MRI Reports'
  | 'Ultrasound Reports'
  | 'Eye Examination Reports'
  | 'Dental Records'
  | 'Hearing Assessment Reports'
  | 'Hospital Discharge Summaries'
  | 'Surgery Records'
  | 'Insurance Documents'
  | 'Vaccination Records'
  | 'Other Documents';

export interface MedicalDocument {
  id: string;
  seniorId: string;
  title: string;
  category: DocumentCategory;
  examDate: string;
  doctorOrHospital?: string;
  fileName?: string;
  mimeType?: string;
  storagePath?: string;
  downloadUrl?: string;
  extractedText?: string;
  aiExplanation?: string;
  uploadedByUid: string;
  uploadedByName: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ChronicConditionRecord {
  id: string;
  seniorId: string;
  conditionName: string;
  diagnosedDate?: string;
  treatingDoctor?: string;
  monitoringNotes?: string;
  status: 'Active' | 'Managed' | 'In Review';
  recordedByUid: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PreventiveExamRecord {
  id: string;
  seniorId: string;
  examCategory: string;
  lastExamDate?: string;
  nextExamDate: string;
  doctorNotes?: string;
  recordedByUid: string;
  createdAt?: string;
  updatedAt?: string;
}

export type WellnessLogType = 'hydration' | 'nutrition' | 'activity' | 'sleep' | 'hobby';

export interface WellnessLog {
  id: string;
  seniorId: string;
  logType: WellnessLogType;
  dateKey: string;
  title: string;
  numericValue?: number;
  unit?: string;
  quality?: string;
  discomfortReported?: boolean;
  notes?: string;
  recordedByUid: string;
  createdAt?: string;
}

export interface PrivateJournalEntry {
  id: string;
  seniorId: string;
  dateKey: string;
  moodLabel: string;
  gratitudeNote?: string;
  entryText: string;
  createdAt?: string;
}

export type ExpenseCategory =
  | 'Doctor Consultation'
  | 'Medicines'
  | 'Diagnostic Tests'
  | 'Hospitalization'
  | 'Surgery'
  | 'Physiotherapy'
  | 'Spectacles'
  | 'Hearing Aids'
  | 'Medical Equipment'
  | 'Health Insurance'
  | 'Other';

export interface MedicalExpense {
  id: string;
  seniorId: string;
  expenseDate: string;
  category: ExpenseCategory;
  amountInr: number;
  paymentMethod: 'Cash' | 'UPI' | 'Card' | 'Bank Transfer' | 'Insurance';
  paidBy: 'Self' | 'Family Member' | 'Insurance';
  reimbursementStatus: 'Not Claimed' | 'Pending' | 'Reimbursed';
  notes?: string;
  recordedByUid: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AssistanceRequest {
  id: string;
  seniorId: string;
  seniorName: string;
  message: string;
  locationText?: string;
  status: 'open' | 'acknowledged';
  deliveryNote: string;
  acknowledgedByUid?: string;
  createdByUid: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface FamilyMessage {
  id: string;
  seniorId: string;
  senderUid: string;
  senderName: string;
  senderRole: UserRole;
  messageType: 'message' | 'call_request' | 'wellbeing_note';
  text: string;
  createdAt?: string;
}

export interface SeniorDataset {
  profile: SeniorProfile | null;
  measurements: HealthMeasurement[];
  medications: Medication[];
  medicationLogs: MedicationLog[];
  checkins: DailyCheckin[];
  eyeRecords: EyeHealthRecord[];
  appointments: Appointment[];
  documents: MedicalDocument[];
  conditions: ChronicConditionRecord[];
  preventiveExams: PreventiveExamRecord[];
  wellnessLogs: WellnessLog[];
  privateJournal: PrivateJournalEntry[];
  expenses: MedicalExpense[];
  assistanceRequests: AssistanceRequest[];
  messages: FamilyMessage[];
  connections: FamilyConnection[];
  invitations: FamilyInvitation[];
}

export interface WeeklySummaryMetrics {
  periodLabel: string;
  checkinCount: number;
  avgSystolic: number | null;
  avgDiastolic: number | null;
  avgGlucose: number | null;
  adherenceRate: number | null;
  takenDoses: number;
  totalLoggedDoses: number;
  upcomingAppointments: number;
  openAssistanceRequests: number;
  avgSleepHours?: number | null;
  activityMinutesTotal?: number;
  documentsUploaded?: number;
  totalExpensesInr?: number;
  missingAreas: string[];
}
