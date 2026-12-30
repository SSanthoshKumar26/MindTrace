const mongoose = require('mongoose');
const { env } = require('./env');

async function connectDatabase(uri = env.MONGODB_URI) {
  await mongoose.connect(uri, { autoIndex: false });
  const models = [
    require('../models/User').User,
    require('../models/Session').Session,
    require('../models/Syllabus').Syllabus,
    require('../models/Mistake').Mistake,
    require('../models/ParentStudent').ParentStudent,
    require('../models/Consent').Consent,
    require('../models/Exam').Exam,
    require('../models/Question').Question,
    require('../models/AiUsage').AiUsage,
    require('../models/AiDailyQuota').AiDailyQuota,
    require('../models/PlatformConfig').PlatformConfig,
    require('../models/StudyTask').StudyTask,
    require('../models/Notification').Notification,
    require('../models/RevisionSession').RevisionSession,
    require('../models/TutorConversation').TutorConversation,
    require('../models/Subscription').Subscription,
    require('../models/AdminActivity').AdminActivity,
  ];
  await Promise.all(models.map((model) => model.init()));
  const { Syllabus } = require('../models/Syllabus');
  const starter = require('../data/cbse-syllabus-2026-27.json');
  const subjectCodes = { Physics: 'PHY', Chemistry: 'CHM', Mathematics: 'MTH', Science: 'SCI', 'Mathematics Advanced': 'MTH-ADV', 'Science Advanced': 'SCI-ADV' };
  const seedRows = Object.entries(starter.classes).flatMap(([classLevel, subjects]) => Object.entries(subjects).flatMap(([subject, chapters]) => chapters.map((chapter, index) => ({
    classLevel: Number(classLevel), board: starter.board, curriculumYear: starter.curriculumYear, sourceUrl: starter.sourceUrl,
    subject, subjectCode: subjectCodes[subject],
    chapter, chapterCode: `CBSE-${starter.curriculumYear.slice(2, 4)}-${classLevel}-${subjectCodes[subject]}-${String(index + 1).padStart(2, '0')}`,
    order: index + 1, active: true,
  }))));
  await Promise.all(seedRows.map((row) => Syllabus.updateOne({ classLevel: row.classLevel, board: row.board, chapterCode: row.chapterCode }, { $set: row }, { upsert: true })));
  return mongoose.connection;
}

module.exports = { connectDatabase };
