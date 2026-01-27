import {
  createMockPatient,
  createMockUserPatient,
  createMockNote,
  createMockMedication,
  createMockVitalSign,
  createMockMedicalRound,
  createMockQuestion,
  createMockVisitor,
  createMockMedicationLog,
  createMockNotification,
  createMockNotificationSettings,
} from "../__mocks__/prisma";

// Standard test patient
export const testPatient = createMockPatient({
  id: "patient-1",
  name: "Test Patient",
  roomNumber: "101",
  floor: "1",
  hospital: "General Hospital",
  admissionDate: new Date("2024-01-15"),
});

// Secondary patient (for multi-patient tests)
export const secondaryPatient = createMockPatient({
  id: "patient-2",
  name: "Secondary Patient",
  roomNumber: "202",
  floor: "2",
  hospital: "General Hospital",
  admissionDate: new Date("2024-02-01"),
});

// User-Patient relationships
export const ownerUserPatient = createMockUserPatient({
  id: "up-1",
  userId: "user-1",
  patientId: "patient-1",
  role: "OWNER",
  isPrimary: true,
});

export const caregiverUserPatient = createMockUserPatient({
  id: "up-2",
  userId: "user-2",
  patientId: "patient-1",
  role: "CAREGIVER",
  isPrimary: false,
});

export const viewerUserPatient = createMockUserPatient({
  id: "up-3",
  userId: "viewer-1",
  patientId: "patient-1",
  role: "VIEWER",
  isPrimary: false,
});

// Sample notes
export const textNote = createMockNote({
  id: "note-1",
  patientId: "patient-1",
  authorId: "user-1",
  content: "Patient is doing well today. Vitals are stable.",
  type: "TEXT",
});

export const voiceNote = createMockNote({
  id: "note-2",
  patientId: "patient-1",
  authorId: "user-1",
  content: "Voice transcription: Patient mentioned feeling better.",
  type: "VOICE",
  audioUrl: "https://example.com/audio/note-2.mp3",
});

// Sample medications
export const activeMedication = createMockMedication({
  id: "med-1",
  patientId: "patient-1",
  name: "Aspirin",
  dosage: "100mg",
  frequency: "Once daily",
  startDate: new Date("2024-01-15"),
  active: true,
});

export const inactiveMedication = createMockMedication({
  id: "med-2",
  patientId: "patient-1",
  name: "Ibuprofen",
  dosage: "200mg",
  frequency: "As needed",
  startDate: new Date("2024-01-10"),
  endDate: new Date("2024-01-20"),
  active: false,
});

// Sample medication logs
export const medicationLog = createMockMedicationLog({
  id: "med-log-1",
  medicationId: "med-1",
  administeredBy: "user-1",
  administeredAt: new Date(),
  notes: "Administered without issues",
});

// Sample vital signs
export const bloodPressureVital = createMockVitalSign({
  id: "vital-1",
  patientId: "patient-1",
  type: "BLOOD_PRESSURE",
  value: "120/80",
  unit: "mmHg",
  recordedBy: "user-1",
});

export const temperatureVital = createMockVitalSign({
  id: "vital-2",
  patientId: "patient-1",
  type: "TEMPERATURE",
  value: "98.6",
  unit: "°F",
  recordedBy: "user-1",
});

export const oxygenVital = createMockVitalSign({
  id: "vital-3",
  patientId: "patient-1",
  type: "OXYGEN",
  value: "98",
  unit: "%",
  recordedBy: "user-1",
});

// Sample medical rounds
export const completedRound = createMockMedicalRound({
  id: "round-1",
  patientId: "patient-1",
  doctorName: "Dr. Smith",
  specialty: "Cardiology",
  notes: "Heart sounds normal. Continue current treatment.",
  completedAt: new Date(),
  createdById: "user-1",
});

export const scheduledRound = createMockMedicalRound({
  id: "round-2",
  patientId: "patient-1",
  doctorName: "Dr. Johnson",
  specialty: "Neurology",
  notes: "Follow-up for headaches",
  scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
  completedAt: null,
  createdById: "user-1",
});

// Sample questions
export const pendingQuestion = createMockQuestion({
  id: "question-1",
  patientId: "patient-1",
  content: "What is the expected recovery time?",
  category: "Recovery",
  priority: "HIGH",
  status: "PENDING",
  createdById: "user-1",
});

export const answeredQuestion = createMockQuestion({
  id: "question-2",
  patientId: "patient-1",
  content: "Are there any dietary restrictions?",
  category: "Diet",
  priority: "MEDIUM",
  status: "ANSWERED",
  answer: "Low sodium diet recommended.",
  answeredById: "user-1",
  answeredAt: new Date(),
  createdById: "user-1",
});

export const aiExtractedQuestion = createMockQuestion({
  id: "question-3",
  patientId: "patient-1",
  content: "When can physical therapy begin?",
  category: "Treatment",
  priority: "MEDIUM",
  status: "PENDING",
  extractedByAI: true,
  createdById: "user-1",
});

// Sample visitors
export const currentVisitor = createMockVisitor({
  id: "visitor-1",
  patientId: "patient-1",
  name: "Jane Doe",
  relationship: "Daughter",
  visitedAt: new Date(),
  leftAt: null,
  loggedBy: "user-1",
});

export const pastVisitor = createMockVisitor({
  id: "visitor-2",
  patientId: "patient-1",
  name: "John Smith",
  relationship: "Friend",
  visitedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
  leftAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
  loggedBy: "user-1",
});

// Sample notifications
export const pendingNotification = createMockNotification({
  id: "notif-1",
  patientId: "patient-1",
  type: "ROUND_REMINDER",
  title: "Upcoming Round",
  body: "Dr. Johnson will be visiting in 1 hour.",
  status: "PENDING",
  scheduledFor: new Date(Date.now() + 60 * 60 * 1000),
  referenceId: "round-2",
});

export const sentNotification = createMockNotification({
  id: "notif-2",
  patientId: "patient-1",
  type: "GENERAL",
  title: "Update",
  body: "New note added to patient record.",
  status: "SENT",
  sentAt: new Date(Date.now() - 60 * 60 * 1000),
});

// Notification settings
export const defaultNotificationSettings = createMockNotificationSettings({
  id: "notif-settings-1",
  patientId: "patient-1",
  enabled: true,
  roundReminderMinutes: 60,
});

export const disabledNotificationSettings = createMockNotificationSettings({
  id: "notif-settings-2",
  patientId: "patient-1",
  enabled: false,
  roundReminderMinutes: 60,
});
