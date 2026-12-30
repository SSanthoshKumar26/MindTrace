export const INITIAL_STUDENT_PROFILE = {
  id: 'STU-2026-0412',
  name: 'Rohan Deshmukh',
  email: 'rohan.deshmukh@example.edu',
  phone: '+91 98200 00142',
  role: 'student',
  avatarInitials: 'RD',
  classLevel: 'Class 12',
  board: 'CBSE',
  stream: 'PCM',
  subjects: ['PHY', 'CHM', 'MTH'],
  targetExams: ['JEE Main', 'CBSE Board Finals'],
  targetScore: '97.5 percentile',
  preferredLanguage: 'English',
  dailyStudyHours: 5.5,
  reminderTime: '19:30',
  streakDays: 14,
  longestStreak: 21,
  academicYear: '2026–2027',
  school: 'Sample Public Senior Secondary School',
  isSampleProfile: true,
  plan: 'premium',
  aiScansUsed: 68,
  aiScansQuota: 300,
  consent: {
    parentLinked: true,
    shareMasterySummary: true,
    shareExamReadiness: true,
    shareWeeklyDigest: true,
    shareQuestionImages: false, // Privacy default: strictly off
    shareRawActivityLog: false, // Privacy default: strictly off
    minorConsentVerified: true,
    guardianEmail: 'meera.deshmukh@example.edu',
  },
};

export const INITIAL_PARENT_PROFILE = {
  id: 'PAR-2026-0118',
  name: 'Meera Deshmukh',
  email: 'meera.deshmukh@example.edu',
  role: 'parent',
  avatarInitials: 'MD',
  linkedStudents: [
    {
      studentId: 'STU-2026-0412',
      name: 'Rohan Deshmukh',
      classLevel: 'Class 12 · PCM',
      targetExam: 'JEE Main',
      consentGrantedDate: '2026-10-02',
      scope: 'Summary metrics & exam readiness only',
      rawImagesAllowed: false,
      activityLogAllowed: false,
    },
  ],
  weeklyDigestDay: 'Sunday',
  alertOnOverdueStreak: true,
  alertOnExamProximity: true,
};

export const INITIAL_SESSIONS = [
  {
    id: 'SES-01',
    device: 'Windows Desktop · Chrome 131',
    location: 'Pune, IN (Sample)',
    lastActive: 'Active now',
    current: true,
  },
  {
    id: 'SES-02',
    device: 'iPad Landscape · Safari',
    location: 'Pune, IN (Sample)',
    lastActive: '2 days ago',
    current: false,
  },
];
