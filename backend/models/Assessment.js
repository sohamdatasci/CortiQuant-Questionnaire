import mongoose from 'mongoose';

const AssessmentSchema = new mongoose.Schema({
  // Demographic Information
  userInfo: {
    name: { type: String, required: false },
    age: { type: String, required: false },
    gender: { type: String, required: false },
    occupation: { type: String, required: false },
    workingHours: { type: String, required: false },
    sleepHours: { type: String, required: false },
    exerciseFrequency: { type: String, required: false },
    email: { type: String, required: false },
    previousIllness: { type: String, required: false }
  },
  
  // Raw Answers
  answers: {
    msi: { type: [Number], required: true }, 
    who5: { type: [Number], required: true },
    pss: { type: [Number], required: true },
    dass: { type: [Number], required: true },
    brs: { type: [Number], required: true }
  },

  // Calculated Scores
  scores: {
    msiComposite: { type: Number },
    msiMood: { type: Number },
    msiStress: { type: Number },
    msiRecov: { type: Number },
    msiPhys: { type: Number },
    who5Score: { type: Number },
    who5Stress: { type: Number },
    pssScore: { type: Number },
    dassScore: { type: Number },
    brsScore: { type: Number },
    brsStress: { type: Number },
    overall: { type: Number }
  },
  
  // Timestamp
  createdAt: { type: Date, default: Date.now }
});

export const Assessment = mongoose.model('Assessment', AssessmentSchema);
