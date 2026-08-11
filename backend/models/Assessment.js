import mongoose from 'mongoose';

const AssessmentSchema = new mongoose.Schema({
  // Demographic Information
  userInfo: {
    name: { type: String, required: true },
    age: { type: String, required: true },
    gender: { type: String, required: true },
    occupation: { type: String, required: true },
    workingHours: { type: String, required: false },
    sleepHours: { type: String, required: false },
    exerciseFrequency: { type: String, required: false },
    email: { type: String, required: false }
  },
  
  // Raw Answers
  answers: {
    msi: { type: [Number], required: true }, 
    pss: { type: [Number], required: true }  
  },
  
  // Calculated Scores
  scores: {
    msiScore: { type: Number, required: true },
    pssScore: { type: Number, required: true },
    overallScore: { type: Number, required: true }
  },
  
  // Timestamp
  createdAt: { type: Date, default: Date.now }
});

export const Assessment = mongoose.model('Assessment', AssessmentSchema);
