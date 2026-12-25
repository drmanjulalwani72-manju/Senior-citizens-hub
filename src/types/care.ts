export type UserRole = 'senior' | 'family';
export type TextSize = 'normal' | 'large' | 'xlarge';
export type AccessLevel = 'view' | 'edit';

export interface FamilyPermissions {
  profile: boolean;
  medications: boolean;
  measurements: boolean;
  appointments: boolean;
  checkins: boolean;
  emergency: boolean;
  eyeHealth: boolean;
}

export const DEFAULT_FAMILY_PERMISSIONS: FamilyPermissions = {
  profile: true,
  medications: true,
  measurements: true,
  appointments: true,
  checkins: true,
  emergency: true,
  eyeHealth: true,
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
  missingAreas: string[];
}
