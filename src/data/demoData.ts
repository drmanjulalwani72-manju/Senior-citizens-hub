import { getTodayDateKey } from '../lib/careStore';
import type {
  Appointment,
  DailyCheckin,
  EyeHealthRecord,
  FamilyConnection,
  FamilyMessage,
  HealthMeasurement,
  Medication,
  MedicationLog,
  SeniorDataset,
  SeniorProfile,
} from '../types/care';

function daysAgoIso(days: number, hour = 8, minute = 30): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function daysAgoKey(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function daysAheadKey(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface DemoPersona {
  id: string;
  label: string;
  age: number;
  conditionSummary: string;
  relationshipToDemoFamily: string;
  dataset: SeniorDataset;
}

function buildMeasurements(
  seniorId: string,
  seniorName: string,
  baseSys: number,
  baseDia: number,
  baseGlucose: number,
  baseWeight: number
): HealthMeasurement[] {
  const items: HealthMeasurement[] = [];
  const sampleDays = [84, 70, 56, 42, 28, 21, 14, 10, 6, 4, 2, 1, 0];
  sampleDays.forEach((d, idx) => {
    const wave = (idx % 3) - 1;
    items.push({
      id: `${seniorId}_bp_${d}`,
      seniorId,
      parameterType: 'blood_pressure',
      value: baseSys + wave * 3,
      secondaryValue: baseDia + wave * 2,
      unit: 'mmHg',
      measuredAt: daysAgoIso(d, 8, 15),
      context: 'Morning seated rest',
      device: 'Home upper-arm monitor',
      recordedByUid: seniorId,
      recordedByName: seniorName,
      createdAt: daysAgoIso(d, 8, 15),
    });
    if (d <= 28) {
      items.push({
        id: `${seniorId}_glu_${d}`,
        seniorId,
        parameterType: 'fasting_glucose',
        value: baseGlucose + wave * 5,
        unit: 'mg/dL',
        measuredAt: daysAgoIso(d, 7, 45),
        context: 'Fasting before breakfast',
        device: 'Home glucometer',
        recordedByUid: seniorId,
        recordedByName: seniorName,
        createdAt: daysAgoIso(d, 7, 45),
      });
    }
    if (d === 0 || d === 1 || d === 4) {
      items.push({
        id: `${seniorId}_water_${d}`,
        seniorId,
        parameterType: 'water_ml',
        value: d === 0 ? 1250 : 1750,
        unit: 'mL',
        measuredAt: daysAgoIso(d, 14, 0),
        recordedByUid: seniorId,
        recordedByName: seniorName,
        createdAt: daysAgoIso(d, 14, 0),
      });
    }
    if (d === 0 || d === 2) {
      items.push({
        id: `${seniorId}_walk_${d}`,
        seniorId,
        parameterType: 'walking_minutes',
        value: d === 0 ? 25 : 30,
        unit: 'min',
        measuredAt: daysAgoIso(d, 7, 0),
        context: 'Morning park walk',
        recordedByUid: seniorId,
        recordedByName: seniorName,
        createdAt: daysAgoIso(d, 7, 0),
      });
    }
  });
  items.push({
    id: `${seniorId}_wt_0`,
    seniorId,
    parameterType: 'weight',
    value: baseWeight,
    unit: 'kg',
    measuredAt: daysAgoIso(2, 8, 0),
    recordedByUid: seniorId,
    recordedByName: seniorName,
    createdAt: daysAgoIso(2, 8, 0),
  });
  return items.sort((a, b) => b.measuredAt.localeCompare(a.measuredAt));
}

function buildDemoPersona(config: {
  id: string;
  fullName: string;
  dob: string;
  age: number;
  city: string;
  livingArrangement: SeniorProfile['livingArrangement'];
  bloodGroup: string;
  conditions: string[];
  conditionSummary: string;
  relationship: string;
  primaryContactName: string;
  primaryContactPhone: string;
  hospital: string;
  physician: string;
  baseSys: number;
  baseDia: number;
  baseGlucose: number;
  baseWeight: number;
  meds: Array<{ name: string; strength: string; dosage: string; category: Medication['category']; slots: Medication['timeSlots']; food: Medication['foodTiming'] }>;
  eyeConditions: string[];
  eyeDrops: string;
}): DemoPersona {
  const todayKey = getTodayDateKey();
  const profile: SeniorProfile = {
    seniorId: config.id,
    ownerUid: config.id,
    fullName: config.fullName,
    dateOfBirth: config.dob,
    city: config.city,
    livingArrangement: config.livingArrangement,
    bloodGroup: config.bloodGroup,
    medicalConditions: config.conditions,
    allergies: 'No known drug allergies recorded',
    primaryContactName: config.primaryContactName,
    primaryContactRelation: config.relationship,
    primaryContactPhone: config.primaryContactPhone,
    secondaryContactName: 'Neighbor / Local Support',
    secondaryContactPhone: '+91 98200 11223',
    preferredHospital: config.hospital,
    treatingPhysician: config.physician,
    hydrationTargetMl: 2000,
    updatedAt: daysAgoIso(0, 8, 30),
  };

  const medications: Medication[] = config.meds.map((m, idx) => ({
    id: `${config.id}_med_${idx}`,
    seniorId: config.id,
    medicineName: m.name,
    category: m.category,
    strength: m.strength,
    dosage: m.dosage,
    timeSlots: m.slots,
    foodTiming: m.food,
    prescribingDoctor: config.physician,
    refillDate: daysAheadKey(12 + idx * 5),
    status: 'active',
    recordedByUid: config.id,
    createdAt: daysAgoIso(30),
    updatedAt: daysAgoIso(2),
  }));

  const medicationLogs: MedicationLog[] = [];
  [3, 2, 1, 0].forEach((d) => {
    const dk = daysAgoKey(d);
    medications.forEach((med) => {
      med.timeSlots.forEach((slot) => {
        if (d === 0 && (slot === 'Evening' || slot === 'Bedtime')) return;
        medicationLogs.push({
          id: `${dk}_${med.id}_${slot}`,
          seniorId: config.id,
          medicationId: med.id,
          medicineName: med.medicineName,
          dateKey: dk,
          slot,
          adherenceStatus: d === 2 && slot === 'Evening' ? 'delayed' : 'taken',
          recordedByUid: config.id,
          createdAt: daysAgoIso(d, slot === 'Morning' ? 9 : 20, 0),
          updatedAt: daysAgoIso(d, slot === 'Morning' ? 9 : 20, 0),
        });
      });
    });
  });

  const checkins: DailyCheckin[] = [
    {
      id: `checkin_${daysAgoKey(1)}`,
      seniorId: config.id,
      dateKey: daysAgoKey(1),
      mood: 'Good',
      sleepQuality: 'Yes',
      medicationStatus: 'Yes',
      mealStatus: 'Yes',
      reportedDiscomfort: 'No',
      assistanceRequested: false,
      notes: 'Enjoyed an evening walk and felt rested.',
      submittedByUid: config.id,
      createdAt: daysAgoIso(1, 9, 10),
      updatedAt: daysAgoIso(1, 9, 10),
    },
    {
      id: `checkin_${daysAgoKey(2)}`,
      seniorId: config.id,
      dateKey: daysAgoKey(2),
      mood: 'Very good',
      sleepQuality: 'Yes',
      medicationStatus: 'Yes',
      mealStatus: 'Yes',
      reportedDiscomfort: 'No',
      assistanceRequested: false,
      submittedByUid: config.id,
      createdAt: daysAgoIso(2, 8, 50),
      updatedAt: daysAgoIso(2, 8, 50),
    },
  ];

  const eyeRecords: EyeHealthRecord[] = [
    {
      id: `${config.id}_eye_1`,
      seniorId: config.id,
      lastExamDate: daysAgoKey(75),
      nextExamDate: daysAheadKey(45),
      rightEyeRx: '-1.25 DS / +2.00 Add',
      leftEyeRx: '-1.50 DS / +2.00 Add',
      iopRight: '15 mmHg',
      iopLeft: '16 mmHg',
      visualAcuity: '6/6 with spectacles',
      conditions: config.eyeConditions,
      eyeDrops: config.eyeDrops,
      notes: 'Routine 6-month follow-up advised by ophthalmologist.',
      recordedByUid: config.id,
      createdAt: daysAgoIso(75),
      updatedAt: daysAgoIso(75),
    },
  ];

  const appointments: Appointment[] = [
    {
      id: `${config.id}_appt_1`,
      seniorId: config.id,
      doctorName: config.physician,
      specialty: 'General Physician',
      clinicName: config.hospital,
      appointmentDate: daysAheadKey(6),
      appointmentTime: '10:30 AM',
      reason: 'Routine 3-month health review',
      documentsToCarry: 'Recent blood pressure log and prescription',
      status: 'Scheduled',
      recordedByUid: config.id,
      createdAt: daysAgoIso(10),
      updatedAt: daysAgoIso(10),
    },
    {
      id: `${config.id}_appt_2`,
      seniorId: config.id,
      doctorName: 'Dr. Manju T. Lalwani',
      specialty: 'Ophthalmologist',
      clinicName: 'Vision Care Eye Centre',
      appointmentDate: daysAheadKey(24),
      appointmentTime: '11:15 AM',
      reason: 'Annual eye pressure and retina check',
      documentsToCarry: 'Current spectacles and previous eye card',
      status: 'Scheduled',
      recordedByUid: config.id,
      createdAt: daysAgoIso(5),
      updatedAt: daysAgoIso(5),
    },
  ];

  const connections: FamilyConnection[] = [
    {
      connectionId: `${config.id}_demo_family`,
      seniorId: config.id,
      seniorName: config.fullName,
      familyMemberUid: 'demo_family',
      familyMemberName: config.primaryContactName,
      familyMemberEmail: 'family.demo@example.com',
      relationship: config.relationship,
      accessLevel: 'edit',
      permissions: {
        profile: true,
        medications: true,
        measurements: true,
        appointments: true,
        checkins: true,
        emergency: true,
        eyeHealth: true,
      },
      invitationId: 'CARE-DEMO01',
      status: 'active',
      consentVersion: '1.0',
      createdAt: daysAgoIso(60),
      updatedAt: daysAgoIso(60),
    },
  ];

  const messages: FamilyMessage[] = [
    {
      id: `${config.id}_msg_1`,
      seniorId: config.id,
      senderUid: 'demo_family',
      senderName: config.primaryContactName,
      senderRole: 'family',
      messageType: 'wellbeing_note',
      text: 'Good morning! Saw your BP reading looks steady. Let us speak at 7 PM today.',
      createdAt: daysAgoIso(0, 8, 45),
    },
    {
      id: `${config.id}_msg_2`,
      seniorId: config.id,
      senderUid: config.id,
      senderName: config.fullName,
      senderRole: 'senior',
      messageType: 'message',
      text: 'Took morning medicines after breakfast. Looking forward to our call!',
      createdAt: daysAgoIso(0, 9, 5),
    },
  ];

  // Keep todayKey referenced so demo check-in stays ready for instant interactive testing
  void todayKey;

  return {
    id: config.id,
    label: config.fullName,
    age: config.age,
    conditionSummary: config.conditionSummary,
    relationshipToDemoFamily: config.relationship,
    dataset: {
      profile,
      measurements: buildMeasurements(
        config.id,
        config.fullName,
        config.baseSys,
        config.baseDia,
        config.baseGlucose,
        config.baseWeight
      ),
      medications,
      medicationLogs,
      checkins,
      eyeRecords,
      appointments,
      assistanceRequests: [],
      messages,
      connections,
      invitations: [],
    },
  };
}

export function createInitialDemoPersonas(): DemoPersona[] {
  return [
    buildDemoPersona({
      id: 'demo_rajesh',
      fullName: 'Rajesh Mehta',
      dob: '1954-04-12',
      age: 72,
      city: 'Pune',
      livingArrangement: 'Living alone',
      bloodGroup: 'B+',
      conditions: ['Hypertension'],
      conditionSummary: 'Hypertension',
      relationship: 'Son',
      primaryContactName: 'Siddharth Mehta (London)',
      primaryContactPhone: '+91 98201 55410',
      hospital: 'Sahyadri Hospital, Pune',
      physician: 'Dr. A. Kulkarni',
      baseSys: 128,
      baseDia: 82,
      baseGlucose: 102,
      baseWeight: 69,
      meds: [
        { name: 'Amlodipine', strength: '5 mg', dosage: '1 tablet', category: 'Tablet', slots: ['Morning'], food: 'After food' },
        { name: 'Lubricating Eye Drops', strength: '0.5%', dosage: '1 drop each eye', category: 'Eye Drops', slots: ['Morning', 'Bedtime'], food: 'Anytime' },
        { name: 'Vitamin D3', strength: '1000 IU', dosage: '1 capsule', category: 'Capsule', slots: ['Afternoon'], food: 'After food' },
      ],
      eyeConditions: ['Dry eyes'],
      eyeDrops: 'Carboxymethylcellulose 0.5% twice daily',
    }),
    buildDemoPersona({
      id: 'demo_sunita',
      fullName: 'Sunita Sharma',
      dob: '1958-09-20',
      age: 68,
      city: 'Mumbai',
      livingArrangement: 'Living with spouse',
      bloodGroup: 'O+',
      conditions: ['Diabetes mellitus'],
      conditionSummary: 'Diabetes',
      relationship: 'Daughter',
      primaryContactName: 'Ananya Sharma (Bengaluru)',
      primaryContactPhone: '+91 98192 44218',
      hospital: 'Kokilaben Hospital, Mumbai',
      physician: 'Dr. R. Deshmukh',
      baseSys: 124,
      baseDia: 78,
      baseGlucose: 118,
      baseWeight: 61,
      meds: [
        { name: 'Metformin', strength: '500 mg', dosage: '1 tablet', category: 'Tablet', slots: ['Morning', 'Evening'], food: 'After food' },
        { name: 'B-Complex', strength: 'Standard', dosage: '1 tablet', category: 'Tablet', slots: ['Afternoon'], food: 'After food' },
      ],
      eyeConditions: ['Routine diabetic eye check'],
      eyeDrops: 'No medicated drops currently',
    }),
    buildDemoPersona({
      id: 'demo_vijay',
      fullName: 'Vijay Kapoor',
      dob: '1946-02-05',
      age: 80,
      city: 'Nagpur',
      livingArrangement: 'Living with spouse',
      bloodGroup: 'A+',
      conditions: ['Glaucoma', 'Hypertension'],
      conditionSummary: 'Glaucoma',
      relationship: 'Daughter',
      primaryContactName: 'Kavita Kapoor (Toronto)',
      primaryContactPhone: '+91 98230 77812',
      hospital: 'Orange City Hospital, Nagpur',
      physician: 'Dr. N. Joshi',
      baseSys: 132,
      baseDia: 84,
      baseGlucose: 98,
      baseWeight: 66,
      meds: [
        { name: 'Timolol Eye Drops', strength: '0.5%', dosage: '1 drop each eye', category: 'Eye Drops', slots: ['Morning', 'Bedtime'], food: 'Anytime' },
        { name: 'Telmisartan', strength: '40 mg', dosage: '1 tablet', category: 'Tablet', slots: ['Morning'], food: 'Before food' },
      ],
      eyeConditions: ['Glaucoma', 'Pseudophakia (Post-cataract)'],
      eyeDrops: 'Timolol 0.5% morning & bedtime (5 min gap if using other drops)',
    }),
    buildDemoPersona({
      id: 'demo_asha',
      fullName: 'Asha Patel',
      dob: '1961-11-14',
      age: 65,
      city: 'Ahmedabad',
      livingArrangement: 'Living alone',
      bloodGroup: 'AB+',
      conditions: ['Thyroid disorders'],
      conditionSummary: 'Thyroid disorder',
      relationship: 'Son',
      primaryContactName: 'Rohan Patel (Singapore)',
      primaryContactPhone: '+91 98250 33109',
      hospital: 'Apollo Hospital, Ahmedabad',
      physician: 'Dr. S. Shah',
      baseSys: 120,
      baseDia: 76,
      baseGlucose: 94,
      baseWeight: 59,
      meds: [
        { name: 'Levothyroxine', strength: '50 mcg', dosage: '1 tablet', category: 'Tablet', slots: ['Morning'], food: 'Before food' },
        { name: 'Calcium + D3', strength: '500 mg', dosage: '1 tablet', category: 'Tablet', slots: ['Evening'], food: 'After food' },
      ],
      eyeConditions: ['Reading presbyopia'],
      eyeDrops: 'Preservative-free tear drops as needed',
    }),
    buildDemoPersona({
      id: 'demo_prakash',
      fullName: 'Prakash Shah',
      dob: '1950-07-08',
      age: 76,
      city: 'Surat',
      livingArrangement: 'Living with children',
      bloodGroup: 'O+',
      conditions: ['Arthritis'],
      conditionSummary: 'Arthritis',
      relationship: 'Son',
      primaryContactName: 'Nikhil Shah (Surat)',
      primaryContactPhone: '+91 98241 66402',
      hospital: 'Sunshine Global Hospital, Surat',
      physician: 'Dr. M. Parekh',
      baseSys: 126,
      baseDia: 80,
      baseGlucose: 105,
      baseWeight: 72,
      meds: [
        { name: 'Glucosamine Supplement', strength: '750 mg', dosage: '1 tablet', category: 'Tablet', slots: ['Morning', 'Evening'], food: 'After food' },
      ],
      eyeConditions: ['Early cataract monitoring'],
      eyeDrops: 'None prescribed',
    }),
    buildDemoPersona({
      id: 'demo_meena',
      fullName: 'Meena Desai',
      dob: '1952-01-30',
      age: 74,
      city: 'Vadodara',
      livingArrangement: 'Living with children',
      bloodGroup: 'B+',
      conditions: ['Osteoporosis'],
      conditionSummary: 'Osteoporosis',
      relationship: 'Granddaughter',
      primaryContactName: 'Riya Desai (Mumbai)',
      primaryContactPhone: '+91 98252 90124',
      hospital: 'Sterling Hospital, Vadodara',
      physician: 'Dr. P. Mehta',
      baseSys: 122,
      baseDia: 78,
      baseGlucose: 96,
      baseWeight: 56,
      meds: [
        { name: 'Calcium Citrate', strength: '500 mg', dosage: '1 tablet', category: 'Tablet', slots: ['Morning', 'Bedtime'], food: 'After food' },
      ],
      eyeConditions: ['Annual spectacle check'],
      eyeDrops: 'None prescribed',
    }),
  ];
}
