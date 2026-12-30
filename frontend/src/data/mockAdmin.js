export const INITIAL_ADMIN_USERS = [
  { id: 'USR-001', name: 'Rohan Deshmukh', email: 'rohan.deshmukh@example.edu', role: 'Student', school: 'Sample Public School', plan: 'Premium', status: 'Active', joined: '2026-09-14', mistakes: 16 },
  { id: 'USR-002', name: 'Ananya Nair', email: 'ananya.nair@example.edu', role: 'Student', school: 'Greenfield Academy (Sample)', plan: 'Free', status: 'Active', joined: '2026-10-03', mistakes: 24 },
  { id: 'USR-003', name: 'Kabir Mehta', email: 'kabir.mehta@example.edu', role: 'Student', school: 'Deccan Science Junior College (Sample)', plan: 'Premium', status: 'Active', joined: '2026-08-29', mistakes: 38 },
  { id: 'USR-004', name: 'Meera Deshmukh', email: 'meera.deshmukh@example.edu', role: 'Parent', school: 'Linked · STU-2026-0412', plan: 'Free', status: 'Active', joined: '2026-10-02', mistakes: 0 },
  { id: 'USR-005', name: 'Pranav Joshi', email: 'pranav.joshi@example.edu', role: 'Student', school: 'Sample Public School', plan: 'Free', status: 'Review', joined: '2026-11-11', mistakes: 9 },
  { id: 'USR-006', name: 'Sana Siddiqui', email: 'sana.siddiqui@example.edu', role: 'Parent', school: 'Linked · STU-2026-0488', plan: 'Premium', status: 'Active', joined: '2026-10-19', mistakes: 0 },
  { id: 'USR-007', name: 'Vikram Rao', email: 'vikram.rao@example.edu', role: 'Student', school: 'Coastal Prep Institute (Sample)', plan: 'Premium', status: 'Suspended', joined: '2026-07-22', mistakes: 12 },
  { id: 'USR-008', name: 'Diya Banerjee', email: 'diya.banerjee@example.edu', role: 'Student', school: 'Greenfield Academy (Sample)', plan: 'Free', status: 'Active', joined: '2026-11-28', mistakes: 19 },
];

export const INITIAL_SCHOOLS = [
  { id: 'SCH-01', name: 'Sample Public Senior Secondary School', city: 'Pune', students: 142, board: 'CBSE', cohortReadiness: 68, status: 'Pilot Active' },
  { id: 'SCH-02', name: 'Greenfield Academy (Sample)', city: 'Bengaluru', students: 96, board: 'ISC', cohortReadiness: 71, status: 'Pilot Active' },
  { id: 'SCH-03', name: 'Deccan Science Junior College (Sample)', city: 'Hyderabad', students: 210, board: 'State / JEE', cohortReadiness: 64, status: 'Onboarding' },
  { id: 'SCH-04', name: 'Coastal Prep Institute (Sample)', city: 'Chennai', students: 58, board: 'CBSE / NEET', cohortReadiness: 62, status: 'Evaluation' },
];

export const INITIAL_AI_JOBS = [
  { id: 'JOB-9421', pipeline: 'OCR + Equation Parse', latencyMs: 1420, model: 'Vision-Parser-Sim v2.1', status: 'OK', chapter: 'PHY-12-03', timestamp: '2026-12-25 20:51' },
  { id: 'JOB-9420', pipeline: 'Mistake Diagnosis', latencyMs: 980, model: 'Diag-Engine-Sim v1.8', status: 'OK', chapter: 'MTH-12-02', timestamp: '2026-12-25 20:44' },
  { id: 'JOB-9419', pipeline: 'OCR + Equation Parse', latencyMs: 4120, model: 'Vision-Parser-Sim v2.1', status: 'RETRY', chapter: 'CHM-12-04', timestamp: '2026-12-25 20:30', note: 'Low-contrast handwritten benzene ring' },
  { id: 'JOB-9418', pipeline: 'Mistake DNA Cluster', latencyMs: 2210, model: 'Pattern-Sim v1.4', status: 'OK', chapter: 'CROSS-SUBJ', timestamp: '2026-12-25 19:58' },
  { id: 'JOB-9417', pipeline: 'OCR + Equation Parse', latencyMs: 5300, model: 'Vision-Parser-Sim v2.1', status: 'FAILED', chapter: 'PHY-11-06', timestamp: '2026-12-25 19:12', note: 'Blurry upload exceeded blur threshold' },
  { id: 'JOB-9416', pipeline: 'Readiness Forecast', latencyMs: 640, model: 'Forecast-Sim v1.2', status: 'OK', chapter: 'ALL', timestamp: '2026-12-25 18:45' },
];

export const INITIAL_AI_METRICS_SERIES = [
  { hour: '08:00', requests: 120, errors: 3, p95ms: 1580 },
  { hour: '11:00', requests: 210, errors: 5, p95ms: 1710 },
  { hour: '14:00', requests: 185, errors: 4, p95ms: 1620 },
  { hour: '17:00', requests: 340, errors: 11, p95ms: 2140 },
  { hour: '20:00', requests: 410, errors: 9, p95ms: 1960 },
  { hour: '22:00', requests: 260, errors: 4, p95ms: 1510 },
];

export const INITIAL_FEEDBACK = [
  { id: 'FDB-301', user: 'Ananya Nair', type: 'Diagnosis Correction', subject: 'PHY-12-03', rating: 4, note: 'Correctly tagged concept gap, but suggested Lenz polarity wording could be clearer.', status: 'Open' },
  { id: 'FDB-302', user: 'Kabir Mehta', type: 'Feature Request', subject: 'Study Planner', rating: 5, note: 'Would love keyboard arrows during Today’s Fix queue sessions.', status: 'Planned' },
  { id: 'FDB-303', user: 'Diya Banerjee', type: 'OCR Quality', subject: 'CHM-12-04', rating: 3, note: 'Struggled on faint pencil reaction arrows under warm lamp lighting.', status: 'Triaged' },
];

export const INITIAL_SUPPORT_TICKETS = [
  { id: 'TCK-882', requester: 'Meera Deshmukh', role: 'Parent', topic: 'Consent scope explanation', priority: 'Medium', status: 'Open', updated: '2026-12-25 14:20' },
  { id: 'TCK-881', requester: 'Pranav Joshi', role: 'Student', topic: 'Duplicate chapter tag on import', priority: 'Low', status: 'In Progress', updated: '2026-12-24 18:05' },
  { id: 'TCK-880', requester: 'Sample School Coord.', role: 'School', topic: 'Bulk syllabus mapping template', priority: 'High', status: 'Open', updated: '2026-12-24 11:40' },
  { id: 'TCK-879', requester: 'Rohan Deshmukh', role: 'Student', topic: 'Export JSON schema fields', priority: 'Low', status: 'Resolved', updated: '2026-12-22 16:15' },
];

export const INITIAL_AUDIT_LOG = [
  { id: 'AUD-19', actor: 'admin@mindtrace.local', action: 'Updated syllabus weight PHY-12-03 → High', target: 'Syllabus Registry', timestamp: '2026-12-25 19:02' },
  { id: 'AUD-18', actor: 'system/scheduler', action: 'Simulated retention batch completed (506 sample profiles)', target: 'Revision Engine', timestamp: '2026-12-25 18:00' },
  { id: 'AUD-17', actor: 'admin@mindtrace.local', action: 'Verified minor-consent policy banner copy', target: 'Governance', timestamp: '2026-12-24 17:22' },
  { id: 'AUD-16', actor: 'admin@mindtrace.local', action: 'Flagged JOB-9417 for OCR contrast threshold review', target: 'AI Monitoring', timestamp: '2026-12-24 13:10' },
];

export const INITIAL_SUBSCRIPTION_RECORDS = [
  { id: 'SUB-01', account: 'Rohan Deshmukh', tier: 'Premium (Preview)', cycle: 'Simulated', status: 'Active', quotaUsed: '68 / 300 scans', renewal: 'Preview Mode' },
  { id: 'SUB-02', account: 'Kabir Mehta', tier: 'Premium (Preview)', cycle: 'Simulated', status: 'Active', quotaUsed: '142 / 300 scans', renewal: 'Preview Mode' },
  { id: 'SUB-03', account: 'Ananya Nair', tier: 'Free (Preview)', cycle: '—', status: 'Active', quotaUsed: '18 / 25 scans', renewal: '—' },
  { id: 'SUB-04', account: 'Sana Siddiqui', tier: 'Premium (Preview)', cycle: 'Simulated', status: 'Active', quotaUsed: '12 / 300 scans', renewal: 'Preview Mode' },
  { id: 'SUB-05', account: 'Vikram Rao', tier: 'Premium (Preview)', cycle: 'Simulated', status: 'Paused', quotaUsed: '4 / 300 scans', renewal: 'On Hold' },
];
