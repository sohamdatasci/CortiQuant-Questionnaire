import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import { Assessment } from './models/Assessment.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/cortiquant', {
  serverSelectionTimeoutMS: 30000,
  socketTimeoutMS: 45000,
})
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

// Health check
app.get('/', (req, res) => res.json({ status: 'ok', service: 'CortiQuant API' }));

// Routes
app.post('/api/assessments', async (req, res) => {
  try {
    const { userInfo, answers, scores } = req.body;

    // Validate request body
    if (!answers) {
      return res.status(400).json({ success: false, error: 'Missing answers' });
    }

    const newAssessment = new Assessment({
      userInfo: userInfo || {},
      answers,
      scores: scores || {}
    });

    const savedAssessment = await newAssessment.save();
    console.log('Assessment saved:', savedAssessment._id);

    res.status(201).json({
      success: true,
      message: 'Assessment saved successfully',
      assessment: { id: savedAssessment._id },
      // Also expose the full document so the frontend can read _id directly
      _id: savedAssessment._id,
    });
  } catch (error) {
    console.error('Error saving assessment:', error);
    res.status(500).json({ success: false, error: 'Failed to save assessment', details: error.message });
  }
});


// Get all assessments
app.get('/api/assessments', async (req, res) => {
  try {
    const assessments = await Assessment.find().sort({ createdAt: -1 });
    res.json(assessments);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch assessments' });
  }
});

// Get a single assessment by ID
app.get('/api/assessments/:id', async (req, res) => {
  console.log('GET /api/assessments/:id', req.params.id);
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid assessment ID' });
    }
    const assessment = await Assessment.findById(req.params.id);
    if (!assessment) return res.status(404).json({ error: 'Assessment not found' });
    res.json(assessment);
  } catch (error) {
    console.error('Error fetching assessment:', error);
    res.status(500).json({ error: 'Failed to fetch assessment' });
  }
});

// Export all assessments as JSON (analytics-ready)
app.get('/api/export', async (req, res) => {
  try {
    const assessments = await Assessment.find().sort({ createdAt: -1 }).lean();
    
    // Flatten for CSV-like export
    const flat = assessments.map(a => ({
      id: a._id,
      createdAt: a.createdAt,
      // User info
      name: a.userInfo?.name || '',
      age: a.userInfo?.age || '',
      gender: a.userInfo?.gender || '',
      occupation: a.userInfo?.occupation || '',
      workingHours: a.userInfo?.workingHours || '',
      sleepHours: a.userInfo?.sleepHours || '',
      exerciseFrequency: a.userInfo?.exerciseFrequency || '',
      email: a.userInfo?.email || '',
      previousIllness: a.userInfo?.previousIllness || '',
      // MSI answers
      ...Object.fromEntries((a.answers?.msi || []).map((v, i) => [`MSI_Q${i + 1}`, v])),
      // WHO-5 answers
      ...Object.fromEntries((a.answers?.who5 || []).map((v, i) => [`WHO5_Q${i + 1}`, v])),
      // PSS-10 answers
      ...Object.fromEntries((a.answers?.pss || []).map((v, i) => [`PSS_Q${i + 1}`, v])),
      // DASS-21 answers
      ...Object.fromEntries((a.answers?.dass || []).map((v, i) => [`DASS_Q${i + 1}`, v])),
      // BRS answers
      ...Object.fromEntries((a.answers?.brs || []).map((v, i) => [`BRS_Q${i + 1}`, v])),
      // Scores
      msiComposite: a.scores?.msiComposite ?? '',
      msiMood: a.scores?.msiMood ?? '',
      msiStress: a.scores?.msiStress ?? '',
      msiRecov: a.scores?.msiRecov ?? '',
      msiPhys: a.scores?.msiPhys ?? '',
      who5Score: a.scores?.who5Score ?? '',
      who5Stress: a.scores?.who5Stress ?? '',
      pssScore: a.scores?.pssScore ?? '',
      dassScore: a.scores?.dassScore ?? '',
      brsScore: a.scores?.brsScore ?? '',
      brsStress: a.scores?.brsStress ?? '',
      overall: a.scores?.overall ?? '',
    }));
    
    res.json(flat);
  } catch (error) {
    res.status(500).json({ error: 'Failed to export assessments' });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
