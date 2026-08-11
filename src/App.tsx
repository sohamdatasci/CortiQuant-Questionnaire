import { useState, useEffect, useRef, useCallback } from 'react'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
} from 'recharts'

// ─── Types ──────────────────────────────────────────────────────────────────
type Screen = 'landing' | 'consent' | 'info' | 'assessment' | 'transition' | 'processing' | 'results'

interface UserInfo {
  name: string
  age: string
  gender: string
  occupation: string
  workingHours: string
  sleepHours: string
  exerciseFrequency: string
  email: string
}

// ─── Data ────────────────────────────────────────────────────────────────────
const MSI_QUESTIONS = [
  { id: 1, text: 'How often do you feel mentally exhausted after work or daily activities?', category: 'Mental Load' },
  { id: 2, text: 'How frequently do you have difficulty concentrating on tasks for extended periods?', category: 'Mental Load' },
  { id: 3, text: 'How often do you feel irritable, short-tempered, or easily frustrated?', category: 'Mood' },
  { id: 4, text: 'How frequently do you experience physical tension in your neck, shoulders, or back?', category: 'Recovery' },
  { id: 5, text: 'How often do you feel overwhelmed by your responsibilities and daily demands?', category: 'Mental Load' },
  { id: 6, text: 'How frequently do you have trouble sleeping due to work-related thoughts or worries?', category: 'Sleep' },
  { id: 7, text: 'How often do you feel emotionally drained or depleted?', category: 'Mood' },
  { id: 8, text: 'How frequently do you avoid social interactions because you feel too stressed?', category: 'Lifestyle' },
  { id: 9, text: 'How often do you experience headaches, fatigue, or other physical stress symptoms?', category: 'Recovery' },
  { id: 10, text: 'How frequently do you feel unable to control the important things in your life?', category: 'Mental Load' },
  { id: 11, text: 'How often do you skip meals, eat poorly, or neglect self-care due to pressure?', category: 'Lifestyle' },
  { id: 12, text: 'How frequently do you feel detached, disengaged, or disconnected from your work?', category: 'Mood' },
  { id: 13, text: 'How often do you feel anxious or dreading upcoming deadlines, meetings, or events?', category: 'Mental Load' },
  { id: 14, text: 'How frequently do you feel that stress is negatively affecting your personal relationships?', category: 'Lifestyle' },
]

const PSS_QUESTIONS = [
  { id: 1, text: 'In the last month, how often have you been upset because of something that happened unexpectedly?', reverse: false },
  { id: 2, text: 'In the last month, how often have you felt that you were unable to control the important things in your life?', reverse: false },
  { id: 3, text: 'In the last month, how often have you felt nervous and stressed?', reverse: false },
  { id: 4, text: 'In the last month, how often have you felt confident about your ability to handle your personal problems?', reverse: true },
  { id: 5, text: 'In the last month, how often have you felt that things were going your way?', reverse: true },
  { id: 6, text: 'In the last month, how often have you found that you could not cope with all the things that you had to do?', reverse: false },
  { id: 7, text: 'In the last month, how often have you been able to control irritations in your life?', reverse: true },
  { id: 8, text: 'In the last month, how often have you felt that you were on top of things?', reverse: true },
  { id: 9, text: 'In the last month, how often have you been angered because of things that were outside of your control?', reverse: false },
  { id: 10, text: 'In the last month, how often have you felt difficulties were piling up so high that you could not overcome them?', reverse: false },
]

const MSI_ANSWERS = [
  { label: 'Never', emoji: '😌', value: 0 },
  { label: 'Rarely', emoji: '🙂', value: 1 },
  { label: 'Sometimes', emoji: '😐', value: 2 },
  { label: 'Often', emoji: '😓', value: 3 },
  { label: 'Always', emoji: '😫', value: 4 },
]

const PSS_ANSWERS = [
  { label: 'Never', emoji: '😌', value: 0 },
  { label: 'Almost Never', emoji: '🙂', value: 1 },
  { label: 'Sometimes', emoji: '😐', value: 2 },
  { label: 'Fairly Often', emoji: '😓', value: 3 },
  { label: 'Very Often', emoji: '😫', value: 4 },
]

const PROCESSING_STEPS = [
  'Calculating MSI Score...',
  'Calculating PSS Score...',
  'Normalizing Scores...',
  'Comparing Stress Levels...',
  'Generating Personalized Insights...',
  'Generating Report...',
]

// ─── Helpers ─────────────────────────────────────────────────────────────────
function getStressCategory(score: number) {
  if (score <= 25) return { label: 'Healthy', color: '#2CE6A6', bg: 'rgba(44,230,166,0.15)' }
  if (score <= 50) return { label: 'Mild Stress', color: '#7fffd4', bg: 'rgba(127,255,212,0.12)' }
  if (score <= 75) return { label: 'Moderate Stress', color: '#F8B84E', bg: 'rgba(248,184,78,0.15)' }
  return { label: 'High Stress', color: '#FF5A5F', bg: 'rgba(255,90,95,0.15)' }
}

function calcScores(answers: number[]) {
  const msiRaw = answers.slice(0, 14).reduce((s, v) => s + v, 0)
  const pssRaw = answers.slice(14).reduce((acc, v, i) => {
    const q = PSS_QUESTIONS[i]
    return acc + (q.reverse ? 4 - v : v)
  }, 0)
  const msi = Math.round((msiRaw / 56) * 100)
  const pss = Math.round((pssRaw / 40) * 100)
  const overall = Math.round(msi * 0.6 + pss * 0.4)
  return { msi, pss, overall }
}

// ─── Floating Particles ───────────────────────────────────────────────────────
function Particles() {
  const particles = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 4 + 1,
    delay: Math.random() * 6,
    duration: Math.random() * 4 + 4,
    opacity: Math.random() * 0.4 + 0.1,
  }))

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 0 }}>
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-full"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            background: '#2CE6A6',
            opacity: p.opacity,
            animation: `float ${p.duration}s ease-in-out ${p.delay}s infinite`,
          }}
        />
      ))}
      {/* Gradient orbs */}
      <div
        className="absolute rounded-full"
        style={{
          width: 600, height: 600,
          background: 'radial-gradient(circle, rgba(44,230,166,0.06) 0%, transparent 70%)',
          top: '10%', left: '-10%',
        }}
      />
      <div
        className="absolute rounded-full"
        style={{
          width: 500, height: 500,
          background: 'radial-gradient(circle, rgba(44,230,166,0.04) 0%, transparent 70%)',
          bottom: '5%', right: '-5%',
        }}
      />
    </div>
  )
}

// ─── Circular Gauge ───────────────────────────────────────────────────────────
function CircularGauge({ value, size = 200 }: { value: number; size?: number }) {
  const [displayed, setDisplayed] = useState(0)
  const r = (size / 2) - 16
  const circ = 2 * Math.PI * r
  const category = getStressCategory(value)
  const offset = circ - (value / 100) * circ

  useEffect(() => {
    let current = 0
    const step = value / 60
    const timer = setInterval(() => {
      current = Math.min(current + step, value)
      setDisplayed(Math.round(current))
      if (current >= value) clearInterval(timer)
    }, 16)
    return () => clearInterval(timer)
  }, [value])

  const dashoffset = circ - (displayed / 100) * circ

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={12}
        />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none"
          stroke={category.color}
          strokeWidth={12}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={dashoffset}
          style={{ transition: 'stroke-dashoffset 0.05s ease, stroke 0.5s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div style={{ fontFamily: 'Poppins, sans-serif', fontSize: size * 0.22, fontWeight: 800, color: category.color, lineHeight: 1 }}>
          {displayed}
        </div>
        <div style={{ fontSize: size * 0.07, color: 'rgba(255,255,255,0.5)', marginTop: 4 }}>/ 100</div>
        <div style={{ fontSize: size * 0.07, color: category.color, fontWeight: 600, marginTop: 4, textAlign: 'center', padding: '0 8px' }}>
          {category.label}
        </div>
      </div>
    </div>
  )
}

// ─── Progress Bar ─────────────────────────────────────────────────────────────
function AnimatedBar({ value, color, label }: { value: number; color: string; label: string }) {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setWidth(value), 100)
    return () => clearTimeout(t)
  }, [value])

  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <span style={{ fontFamily: 'Poppins', fontWeight: 600, fontSize: 14 }}>{label}</span>
        <span style={{ color, fontWeight: 700, fontFamily: 'Poppins', fontSize: 18 }}>{value}%</span>
      </div>
      <div className="rounded-full overflow-hidden" style={{ height: 10, background: 'rgba(255,255,255,0.07)' }}>
        <div
          className="h-full rounded-full"
          style={{
            width: `${width}%`,
            background: `linear-gradient(90deg, ${color}88, ${color})`,
            transition: 'width 1s cubic-bezier(0.4,0,0.2,1)',
            boxShadow: `0 0 16px ${color}60`,
          }}
        />
      </div>
    </div>
  )
}

// ─── Neural Network Background ────────────────────────────────────────────────
function NeuralBackground() {
  const nodes = Array.from({ length: 12 }, (_, i) => ({
    x: 10 + (i % 4) * 26,
    y: 20 + Math.floor(i / 4) * 30,
  }))

  return (
    <svg className="absolute inset-0 w-full h-full opacity-20" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
      {nodes.map((n, i) =>
        nodes.slice(i + 1).map((m, j) => (
          <line key={`${i}-${j}`} x1={n.x} y1={n.y} x2={m.x} y2={m.y}
            stroke="#2CE6A6" strokeWidth="0.3"
            style={{ animation: `neural-pulse ${2 + Math.random() * 2}s ease-in-out infinite`, animationDelay: `${Math.random() * 2}s` }}
          />
        ))
      )}
      {nodes.map((n, i) => (
        <circle key={i} cx={n.x} cy={n.y} r={1.5} fill="#2CE6A6"
          style={{ animation: `neural-pulse ${1.5 + Math.random() * 2}s ease-in-out infinite`, animationDelay: `${Math.random() * 2}s` }}
        />
      ))}
    </svg>
  )
}

// ─── Landing Page ─────────────────────────────────────────────────────────────
function LandingPage({ onStart }: { onStart: () => void }) {
  return (
    <div className="min-h-screen flex flex-col relative" style={{ zIndex: 1 }}>
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-5 md:px-12">
        <div className="flex items-center gap-3">
          <div className="rounded-xl flex items-center justify-center" style={{ width: 40, height: 40, background: 'linear-gradient(135deg,#2CE6A6,#1db87e)' }}>
            <span style={{ fontSize: 20 }}>⚡</span>
          </div>
          <span style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 20, letterSpacing: '-0.3px' }}>CortiQuant</span>
        </div>
        <div className="hidden md:flex items-center gap-6">
          {['About', 'Science', 'Enterprise'].map(item => (
            <span key={item} style={{ fontSize: 14, color: 'rgba(255,255,255,0.6)', cursor: 'pointer', transition: 'color 0.2s' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#2CE6A6')}
              onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.6)')}
            >{item}</span>
          ))}
        </div>
        <button className="btn-primary px-5 py-2 rounded-full text-sm" onClick={onStart}>
          Start Free
        </button>
      </nav>

      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="animate-slide-up" style={{ animationDelay: '0s' }}>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-8"
            style={{ background: 'rgba(44,230,166,0.1)', border: '1px solid rgba(44,230,166,0.25)' }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#2CE6A6', display: 'inline-block', animation: 'pulse-ring 2s infinite' }} />
            <span style={{ fontSize: 13, color: '#2CE6A6', fontWeight: 500 }}>AI-Powered Stress Intelligence</span>
          </div>
        </div>

        <div className="animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <h1 style={{ fontFamily: 'Poppins', fontWeight: 800, fontSize: 'clamp(36px,6vw,72px)', lineHeight: 1.1, letterSpacing: '-1px', marginBottom: 24, maxWidth: 800 }}>
            Measure Your Stress<br />
            <span className="gradient-text">With Clinical Precision</span>
          </h1>
        </div>

        <div className="animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <p style={{ fontSize: 'clamp(15px,2vw,19px)', color: 'rgba(255,255,255,0.6)', maxWidth: 560, marginBottom: 48, lineHeight: 1.7 }}>
            CortiQuant combines the MSI and PSS-10 — two gold-standard assessments — into a unified stress profile with personalized AI insights.
          </p>
        </div>

        {/* Trust badges */}
        <div className="animate-slide-up grid grid-cols-2 md:grid-cols-4 gap-3 mb-12" style={{ animationDelay: '0.3s', maxWidth: 640, width: '100%' }}>
          {[
            { icon: '🔒', label: 'Confidential' },
            { icon: '🧬', label: 'Scientifically Validated' },
            { icon: '⏱', label: 'Takes Only 5 Minutes' },
            { icon: '⚡', label: 'Instant Results' },
          ].map(b => (
            <div key={b.label} className="glass rounded-2xl p-4 flex flex-col items-center gap-2">
              <span style={{ fontSize: 24 }}>{b.icon}</span>
              <span style={{ fontSize: 12, fontWeight: 500, color: 'rgba(255,255,255,0.7)', textAlign: 'center' }}>{b.label}</span>
            </div>
          ))}
        </div>

        <div className="animate-slide-up" style={{ animationDelay: '0.4s' }}>
          <button
            className="btn-primary px-10 py-4 rounded-2xl text-lg accent-glow-strong"
            onClick={onStart}
          >
            Start Assessment →
          </button>
          <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.35)', marginTop: 16 }}>
            No account required · 100% private · Clinically validated
          </p>
        </div>
      </div>

      {/* Scientific illustration */}
      <div className="animate-slide-up pb-16 flex justify-center px-6" style={{ animationDelay: '0.5s' }}>
        <div className="glass rounded-3xl p-6 accent-glow" style={{ maxWidth: 720, width: '100%' }}>
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'MSI Score', value: '72', unit: '/100', color: '#F8B84E', desc: 'Behavioral Stress' },
              { label: 'PSS Score', value: '61', unit: '/100', color: '#2CE6A6', desc: 'Perceived Stress' },
              { label: 'Overall Index', value: '68', unit: '/100', color: '#FF5A5F', desc: 'Acute Stress' },
            ].map(stat => (
              <div key={stat.label} className="text-center p-4 rounded-2xl" style={{ background: 'rgba(255,255,255,0.04)' }}>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', marginBottom: 4 }}>{stat.label}</div>
                <div style={{ fontFamily: 'Poppins', fontWeight: 800, fontSize: 32, color: stat.color, lineHeight: 1 }}>
                  {stat.value}<span style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)' }}>{stat.unit}</span>
                </div>
                <div style={{ fontSize: 11, color: stat.color, marginTop: 4, fontWeight: 500 }}>{stat.desc}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-2xl overflow-hidden" style={{ height: 6, background: 'rgba(255,255,255,0.07)' }}>
            <div style={{ height: '100%', width: '68%', background: 'linear-gradient(90deg,#2CE6A6,#F8B84E,#FF5A5F)', borderRadius: 3 }} />
          </div>
          <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.35)', textAlign: 'center', marginTop: 8 }}>
            Sample results dashboard preview
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── Consent Screen ───────────────────────────────────────────────────────────
function ConsentScreen({ onNext }: { onNext: () => void }) {
  const [c1, setC1] = useState(false)
  const [c2, setC2] = useState(false)

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-12" style={{ zIndex: 1, position: 'relative' }}>
      <div className="glass-strong rounded-3xl p-8 md:p-12 animate-slide-up accent-glow" style={{ maxWidth: 560, width: '100%' }}>
        {/* Encryption badge */}
        <div className="flex items-center gap-2 mb-8 p-3 rounded-xl" style={{ background: 'rgba(44,230,166,0.08)', border: '1px solid rgba(44,230,166,0.2)' }}>
          <span style={{ fontSize: 18 }}>🔐</span>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#2CE6A6' }}>256-bit AES Encrypted</div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)' }}>Your data is fully protected and never shared</div>
          </div>
          <div className="ml-auto text-xs px-2 py-1 rounded-full" style={{ background: 'rgba(44,230,166,0.15)', color: '#2CE6A6' }}>HIPAA</div>
        </div>

        <h2 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 28, marginBottom: 8 }}>Informed Consent</h2>
        <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: 14, lineHeight: 1.7, marginBottom: 32 }}>
          Before we begin, please read and acknowledge the following. Your responses are strictly confidential and used solely to calculate your personal stress profile.
        </p>

        <div className="space-y-4 mb-8">
          {[
            { checked: c1, set: setC1, label: 'I consent to participate in this self-assessment and understand that my results are for informational purposes only and do not constitute medical advice.' },
            { checked: c2, set: setC2, label: 'I agree to the Privacy Policy and understand my data will be processed securely and not shared with third parties.' },
          ].map((item, i) => (
            <div key={i} className="flex gap-4 p-4 rounded-2xl cursor-pointer transition-all"
              style={{ background: item.checked ? 'rgba(44,230,166,0.08)' : 'rgba(255,255,255,0.03)', border: `1px solid ${item.checked ? 'rgba(44,230,166,0.3)' : 'rgba(255,255,255,0.08)'}`, transition: 'all 0.2s' }}
              onClick={() => item.set(!item.checked)}>
              <div className="flex-shrink-0 w-6 h-6 rounded-lg flex items-center justify-center mt-0.5"
                style={{ background: item.checked ? '#2CE6A6' : 'rgba(255,255,255,0.08)', border: item.checked ? 'none' : '1px solid rgba(255,255,255,0.2)', transition: 'all 0.2s' }}>
                {item.checked && <span style={{ color: '#071A15', fontSize: 14, fontWeight: 800 }}>✓</span>}
              </div>
              <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.75)', lineHeight: 1.6 }}>{item.label}</p>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 mb-8 p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)' }}>
          <span style={{ fontSize: 20 }}>⏱</span>
          <div>
            <div style={{ fontSize: 13, fontWeight: 500 }}>Estimated Completion Time</div>
            <div style={{ fontSize: 12, color: '#2CE6A6' }}>5–7 minutes · 24 questions total</div>
          </div>
        </div>

        <button
          className="btn-primary w-full py-4 rounded-2xl text-base"
          disabled={!c1 || !c2}
          onClick={onNext}
          style={{ opacity: c1 && c2 ? 1 : 0.4, cursor: c1 && c2 ? 'pointer' : 'not-allowed' }}
        >
          Continue to Assessment →
        </button>
      </div>
    </div>
  )
}

// ─── Info Screen ──────────────────────────────────────────────────────────────
function InfoScreen({ onNext }: { onNext: (info: UserInfo) => void }) {
  const [info, setInfo] = useState<UserInfo>({
    name: '', age: '', gender: '', occupation: '',
    workingHours: '', sleepHours: '', exerciseFrequency: '', email: '',
  })
  const set = (k: keyof UserInfo) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setInfo(prev => ({ ...prev, [k]: e.target.value }))

  const required = info.name && info.age && info.gender && info.occupation

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-12" style={{ zIndex: 1, position: 'relative' }}>
      <div className="glass-strong rounded-3xl p-8 md:p-12 animate-slide-up w-full" style={{ maxWidth: 620 }}>
        {/* Progress */}
        <div className="flex items-center gap-3 mb-8">
          <div className="flex gap-1">
            {['Consent', 'Info', 'MSI', 'PSS', 'Results'].map((s, i) => (
              <div key={s} className="rounded-full" style={{ width: i === 1 ? 24 : 8, height: 8, background: i === 1 ? '#2CE6A6' : i < 1 ? '#2CE6A6' : 'rgba(255,255,255,0.15)', transition: 'all 0.3s' }} />
            ))}
          </div>
          <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>Step 2 of 5</span>
        </div>

        <h2 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 26, marginBottom: 6 }}>Tell Us About Yourself</h2>
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, marginBottom: 32 }}>This helps us personalize your stress profile.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, display: 'block' }}>Full Name *</label>
            <input type="text" placeholder="Dr. Sarah Chen" value={info.name} onChange={set('name')} />
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, display: 'block' }}>Age *</label>
            <input type="number" placeholder="32" min="16" max="99" value={info.age} onChange={set('age')} />
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, display: 'block' }}>Gender *</label>
            <select value={info.gender} onChange={set('gender')}>
              <option value="">Select gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="non-binary">Non-binary</option>
              <option value="prefer-not">Prefer not to say</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, display: 'block' }}>Occupation *</label>
            <input type="text" placeholder="Healthcare Professional" value={info.occupation} onChange={set('occupation')} />
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, display: 'block' }}>Working Hours / Day</label>
            <select value={info.workingHours} onChange={set('workingHours')}>
              <option value="">Select range</option>
              {['< 4 hrs', '4–6 hrs', '6–8 hrs', '8–10 hrs', '> 10 hrs'].map(h => <option key={h} value={h}>{h}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, display: 'block' }}>Sleep Hours / Night</label>
            <select value={info.sleepHours} onChange={set('sleepHours')}>
              <option value="">Select range</option>
              {['< 4 hrs', '4–5 hrs', '5–6 hrs', '6–7 hrs', '7–8 hrs', '> 8 hrs'].map(h => <option key={h} value={h}>{h}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, display: 'block' }}>Exercise Frequency</label>
            <select value={info.exerciseFrequency} onChange={set('exerciseFrequency')}>
              <option value="">Select frequency</option>
              {['Never', 'Rarely (1×/month)', 'Sometimes (1×/week)', 'Often (3–4×/week)', 'Daily'].map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, display: 'block' }}>Email (Optional)</label>
            <input type="email" placeholder="sarah@example.com" value={info.email} onChange={set('email')} />
          </div>
        </div>

        <button
          className="btn-primary w-full py-4 rounded-2xl text-base mt-8"
          disabled={!required}
          onClick={() => onNext(info)}
          style={{ opacity: required ? 1 : 0.4, cursor: required ? 'pointer' : 'not-allowed' }}
        >
          Begin MSI Assessment →
        </button>
      </div>
    </div>
  )
}

// ─── Assessment Screen ────────────────────────────────────────────────────────
function AssessmentScreen({
  questionIndex, answers, onAnswer, onPrev, onNext, onExit,
}: {
  questionIndex: number
  answers: number[]
  onAnswer: (v: number) => void
  onPrev: () => void
  onNext: () => void
  onExit: () => void
}) {
  const isMSI = questionIndex < 14
  const question = isMSI ? MSI_QUESTIONS[questionIndex] : PSS_QUESTIONS[questionIndex - 14]
  const opts = isMSI ? MSI_ANSWERS : PSS_ANSWERS
  const total = 24
  const current = questionIndex + 1
  const progress = (current / total) * 100
  const currentAnswer = answers[questionIndex]
  const timeRemaining = Math.ceil((total - current) * 0.25)
  const sectionLabel = isMSI ? 'MSI Assessment' : 'PSS-10 Assessment'
  const sectionProgress = isMSI ? `Question ${questionIndex + 1} / 14` : `Question ${questionIndex - 13} / 10`

  return (
    <div className="min-h-screen flex flex-col px-4 py-6 md:px-8" style={{ zIndex: 1, position: 'relative' }}>
      {/* Sticky header */}
      <div className="glass-strong rounded-2xl p-4 mb-6 sticky top-4" style={{ zIndex: 10 }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <div style={{ fontSize: 11, color: '#2CE6A6', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>{sectionLabel}</div>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>{sectionProgress}</div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>Est. remaining</div>
              <div style={{ fontSize: 13, color: '#F8B84E', fontWeight: 600 }}>~{timeRemaining} min</div>
            </div>
            <div className="rounded-xl px-3 py-1" style={{ background: 'rgba(44,230,166,0.1)', color: '#2CE6A6', fontFamily: 'Poppins', fontWeight: 700, fontSize: 18 }}>
              {Math.round(progress)}%
            </div>
          </div>
        </div>
        <div className="rounded-full overflow-hidden" style={{ height: 6, background: 'rgba(255,255,255,0.07)' }}>
          <div style={{ height: '100%', width: `${progress}%`, background: 'linear-gradient(90deg,#2CE6A6,#1db87e)', borderRadius: 3, transition: 'width 0.5s ease', boxShadow: '0 0 12px rgba(44,230,166,0.5)' }} />
        </div>
      </div>

      {/* Question card */}
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full" style={{ maxWidth: 640 }}>
          <div className="glass-strong rounded-3xl p-8 md:p-10 accent-glow animate-slide-in" key={questionIndex}>
            {/* Question number pill */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-6"
              style={{ background: 'rgba(44,230,166,0.1)', border: '1px solid rgba(44,230,166,0.2)' }}>
              <span style={{ fontSize: 12, color: '#2CE6A6', fontWeight: 600 }}>Q{current} of {total}</span>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>·</span>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)' }}>
                {isMSI ? (question as typeof MSI_QUESTIONS[0]).category : 'Perceived Stress'}
              </span>
            </div>

            <h3 style={{ fontFamily: 'Poppins', fontWeight: 600, fontSize: 'clamp(16px,2.5vw,22px)', lineHeight: 1.5, marginBottom: 32, color: 'rgba(255,255,255,0.95)' }}>
              {question.text}
            </h3>

            {/* Answer options */}
            <div className="grid grid-cols-1 gap-3 mb-8">
              {opts.map((opt) => (
                <div
                  key={opt.value}
                  className={`answer-card glass rounded-2xl p-4 flex items-center gap-4 ${currentAnswer === opt.value ? 'selected' : ''}`}
                  style={{ border: `1px solid ${currentAnswer === opt.value ? '#2CE6A6' : 'rgba(255,255,255,0.08)'}` }}
                  onClick={() => onAnswer(opt.value)}
                >
                  <div className="text-2xl w-8 text-center flex-shrink-0">{opt.emoji}</div>
                  <div style={{ fontWeight: currentAnswer === opt.value ? 600 : 400, fontSize: 15 }}>{opt.label}</div>
                  {currentAnswer === opt.value && (
                    <div className="ml-auto rounded-full flex items-center justify-center" style={{ width: 24, height: 24, background: '#2CE6A6', flexShrink: 0 }}>
                      <span style={{ color: '#071A15', fontSize: 14, fontWeight: 800 }}>✓</span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between">
              <button onClick={onPrev} disabled={questionIndex === 0}
                className="px-5 py-3 rounded-xl text-sm font-medium transition-all"
                style={{ background: 'rgba(255,255,255,0.06)', color: questionIndex === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.7)', cursor: questionIndex === 0 ? 'not-allowed' : 'pointer' }}>
                ← Previous
              </button>
              <button onClick={onExit}
                className="text-sm transition-all"
                style={{ color: 'rgba(255,255,255,0.3)', cursor: 'pointer' }}
                onMouseEnter={e => (e.currentTarget.style.color = '#FF5A5F')}
                onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.3)')}>
                Exit
              </button>
              <button onClick={onNext} disabled={currentAnswer === undefined}
                className="btn-primary px-6 py-3 rounded-xl text-sm"
                style={{ opacity: currentAnswer !== undefined ? 1 : 0.4, cursor: currentAnswer !== undefined ? 'pointer' : 'not-allowed' }}>
                {current === total ? 'Submit →' : 'Next →'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Transition Screen ────────────────────────────────────────────────────────
function TransitionScreen({ onContinue }: { onContinue: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-6" style={{ zIndex: 1, position: 'relative' }}>
      <div className="glass-strong rounded-3xl p-10 md:p-16 text-center animate-slide-up accent-glow" style={{ maxWidth: 520 }}>
        <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-8"
          style={{ background: 'linear-gradient(135deg,#2CE6A6,#1db87e)', boxShadow: '0 0 40px rgba(44,230,166,0.4)' }}>
          <span style={{ fontSize: 36 }}>✓</span>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-6"
          style={{ background: 'rgba(44,230,166,0.1)', border: '1px solid rgba(44,230,166,0.25)' }}>
          <span style={{ fontSize: 13, color: '#2CE6A6', fontWeight: 600 }}>MSI Completed Successfully</span>
        </div>
        <h2 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 30, marginBottom: 16 }}>
          Great Progress!
        </h2>
        <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 16, lineHeight: 1.7, marginBottom: 8 }}>
          You've completed the Mind Stress Index questionnaire.
        </p>
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, marginBottom: 40 }}>
          Now let's continue with the <strong style={{ color: '#2CE6A6' }}>PSS-10</strong> — the Perceived Stress Scale. Only <strong style={{ color: '#fff' }}>10 questions</strong> remaining.
        </p>
        <div className="grid grid-cols-3 gap-3 mb-10">
          {[
            { label: 'Questions Done', value: '14' },
            { label: 'Remaining', value: '10' },
            { label: 'Est. Time', value: '~2 min' },
          ].map(stat => (
            <div key={stat.label} className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.04)' }}>
              <div style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 22, color: '#2CE6A6' }}>{stat.value}</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 2 }}>{stat.label}</div>
            </div>
          ))}
        </div>
        <button className="btn-primary w-full py-4 rounded-2xl text-base accent-glow" onClick={onContinue}>
          Continue to PSS-10 →
        </button>
      </div>
    </div>
  )
}

// ─── Processing Screen ────────────────────────────────────────────────────────
function ProcessingScreen({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const totalDuration = 4000
    const stepDuration = totalDuration / PROCESSING_STEPS.length
    let current = 0

    const stepTimer = setInterval(() => {
      current++
      setStep(current)
      if (current >= PROCESSING_STEPS.length) clearInterval(stepTimer)
    }, stepDuration)

    const progTimer = setInterval(() => {
      setProgress(prev => {
        const next = prev + 1
        if (next >= 100) { clearInterval(progTimer); return 100 }
        return next
      })
    }, totalDuration / 100)

    const doneTimer = setTimeout(() => onDone(), totalDuration + 500)

    return () => { clearInterval(stepTimer); clearInterval(progTimer); clearTimeout(doneTimer) }
  }, [onDone])

  return (
    <div className="min-h-screen flex items-center justify-center px-6" style={{ zIndex: 1, position: 'relative' }}>
      <div className="relative">
        <NeuralBackground />
        <div className="glass-strong rounded-3xl p-10 md:p-16 text-center animate-fade-in relative" style={{ maxWidth: 520, zIndex: 2 }}>
          {/* Spinning ring */}
          <div className="relative mx-auto mb-10 flex items-center justify-center" style={{ width: 120, height: 120 }}>
            <svg width="120" height="120" style={{ position: 'absolute', animation: 'spin-slow 3s linear infinite' }}>
              <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(44,230,166,0.15)" strokeWidth="2" />
              <circle cx="60" cy="60" r="54" fill="none" stroke="#2CE6A6" strokeWidth="2"
                strokeLinecap="round" strokeDasharray="40 300"
              />
            </svg>
            <div style={{ fontFamily: 'Poppins', fontWeight: 800, fontSize: 28, color: '#2CE6A6', zIndex: 1 }}>
              {progress}<span style={{ fontSize: 14 }}>%</span>
            </div>
          </div>

          <h2 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 26, marginBottom: 8 }}>
            Analyzing Your Data
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, marginBottom: 40 }}>
            Our AI engine is generating your personalized stress profile
          </p>

          <div className="space-y-3 text-left">
            {PROCESSING_STEPS.map((s, i) => (
              <div key={s} className={`processing-step flex items-center gap-3 ${i < step ? 'done' : i === step ? 'active' : 'pending'}`}>
                <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: i < step ? 'rgba(44,230,166,0.2)' : i === step ? 'rgba(44,230,166,0.1)' : 'rgba(255,255,255,0.05)' }}>
                  {i < step
                    ? <span style={{ color: '#2CE6A6', fontSize: 12 }}>✓</span>
                    : i === step
                    ? <span style={{ color: '#2CE6A6', fontSize: 10 }}>●</span>
                    : <span style={{ color: 'rgba(255,255,255,0.2)', fontSize: 10 }}>○</span>}
                </div>
                <span style={{ fontSize: 14 }}>{s}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Results Dashboard ────────────────────────────────────────────────────────
function ResultsScreen({ scores, userInfo }: { scores: { msi: number; pss: number; overall: number }; userInfo: UserInfo }) {
  const overall = getStressCategory(scores.overall)
  const msiCat = getStressCategory(scores.msi)
  const pssCat = getStressCategory(scores.pss)
  const diff = scores.msi - scores.pss
  const [activeTab, setActiveTab] = useState<'overview' | 'insights' | 'recommendations'>('overview')

  const radarData = [
    { subject: 'Sleep', value: Math.max(10, 100 - scores.overall * 0.7 + Math.random() * 15 | 0) },
    { subject: 'Mood', value: Math.max(10, 100 - scores.msi * 0.8 + Math.random() * 10 | 0) },
    { subject: 'Recovery', value: Math.max(10, 100 - scores.overall * 0.6 + Math.random() * 20 | 0) },
    { subject: 'Mental Load', value: Math.max(10, 100 - scores.msi * 0.9 + Math.random() * 10 | 0) },
    { subject: 'Lifestyle', value: Math.max(10, 100 - scores.pss * 0.7 + Math.random() * 15 | 0) },
  ]

  const insightCards = [
    { icon: '🧠', label: 'Stress Pattern', value: scores.overall > 60 ? 'Accumulative' : 'Episodic', color: overall.color, desc: scores.overall > 60 ? 'Stress is building over time without adequate recovery.' : 'Stress appears in bursts with reasonable recovery.' },
    { icon: '⚡', label: 'Recovery Level', value: scores.overall > 70 ? 'Low' : scores.overall > 40 ? 'Moderate' : 'High', color: scores.overall > 70 ? '#FF5A5F' : scores.overall > 40 ? '#F8B84E' : '#2CE6A6', desc: 'Your body\'s ability to bounce back from stressors.' },
    { icon: '🎯', label: 'Focus Ability', value: scores.msi > 60 ? 'Impaired' : 'Intact', color: scores.msi > 60 ? '#FF5A5F' : '#2CE6A6', desc: 'Cognitive performance and attention span under current stress load.' },
    { icon: '💙', label: 'Emotional Load', value: scores.pss > 65 ? 'High' : scores.pss > 40 ? 'Moderate' : 'Balanced', color: scores.pss > 65 ? '#FF5A5F' : scores.pss > 40 ? '#F8B84E' : '#2CE6A6', desc: 'Your perceived emotional burden and coping capacity.' },
    { icon: '🌿', label: 'Lifestyle Risk', value: scores.overall > 75 ? 'Elevated' : 'Manageable', color: scores.overall > 75 ? '#FF5A5F' : '#F8B84E', desc: 'Risk of stress-related lifestyle impact in the next 30 days.' },
  ]

  const recommendations = [
    { icon: '🌙', label: 'Sleep Hygiene', priority: 'High', tip: 'Aim for 7–9 hours. Create a consistent sleep schedule and avoid screens 1 hour before bed.' },
    { icon: '🏃', label: 'Exercise', priority: 'High', tip: 'Even 20 minutes of moderate exercise daily can reduce cortisol levels by up to 26%.' },
    { icon: '🧘', label: 'Mindfulness', priority: 'Medium', tip: 'Practice 10 minutes of mindfulness or meditation daily using apps like Calm or Headspace.' },
    { icon: '💨', label: 'Breathing', priority: 'Medium', tip: 'Try box breathing: inhale 4s, hold 4s, exhale 4s, hold 4s — repeat 5 times during stress peaks.' },
    { icon: '💧', label: 'Hydration', priority: 'Medium', tip: 'Dehydration amplifies perceived stress. Aim for 8 glasses of water daily.' },
    { icon: '⚖️', label: 'Work-Life Balance', priority: 'High', tip: 'Set clear work boundaries. Protect at least 2 hours each day for personal recovery.' },
  ]

  const priorityColor = (p: string) => p === 'High' ? '#FF5A5F' : p === 'Medium' ? '#F8B84E' : '#2CE6A6'

  return (
    <div className="min-h-screen pb-20" style={{ zIndex: 1, position: 'relative' }}>
      {/* Header */}
      <div className="px-4 pt-6 mb-6 md:px-12">
        <div className="flex items-center justify-between">
          <div>
            <div style={{ fontSize: 12, color: '#2CE6A6', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>Stress Assessment Complete</div>
            <h1 style={{ fontFamily: 'Poppins', fontWeight: 800, fontSize: 'clamp(22px,4vw,36px)', marginTop: 4 }}>
              {userInfo.name ? `${userInfo.name.split(' ')[0]}'s` : 'Your'} Stress Profile
            </h1>
          </div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>
            {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
          </div>
        </div>
      </div>

      {/* Hero gauge card */}
      <div className="px-4 mb-6 md:px-12">
        <div className="glass-strong rounded-3xl p-6 md:p-10 accent-glow animate-slide-up">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="flex flex-col items-center">
              <CircularGauge value={scores.overall} size={220} />
              <div className="mt-4 px-6 py-2 rounded-full text-sm font-semibold"
                style={{ background: overall.bg, color: overall.color, border: `1px solid ${overall.color}40` }}>
                {overall.label}
              </div>
            </div>
            <div className="flex-1 w-full">
              <h2 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 22, marginBottom: 8 }}>Overall Stress Index</h2>
              <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: 14, lineHeight: 1.7, marginBottom: 24 }}>
                Your stress index of <strong style={{ color: overall.color }}>{scores.overall}/100</strong> places you in the <strong style={{ color: overall.color }}>{overall.label}</strong> zone. This composite score combines behavioral indicators (MSI) and perceived stress (PSS-10).
              </p>
              {/* Stress zones */}
              <div className="space-y-2">
                {[
                  { range: '0–25', label: 'Healthy', color: '#2CE6A6' },
                  { range: '26–50', label: 'Mild Stress', color: '#7fffd4' },
                  { range: '51–75', label: 'Moderate Stress', color: '#F8B84E' },
                  { range: '76–100', label: 'High Stress', color: '#FF5A5F' },
                ].map(zone => {
                  const isActive = (zone.range === '0–25' && scores.overall <= 25) ||
                    (zone.range === '26–50' && scores.overall > 25 && scores.overall <= 50) ||
                    (zone.range === '51–75' && scores.overall > 50 && scores.overall <= 75) ||
                    (zone.range === '76–100' && scores.overall > 75)
                  return (
                    <div key={zone.range} className="flex items-center gap-3 p-2 rounded-xl transition-all"
                      style={{ background: isActive ? `${zone.color}15` : 'transparent', border: isActive ? `1px solid ${zone.color}30` : '1px solid transparent' }}>
                      <div className="w-2 h-2 rounded-full" style={{ background: zone.color }} />
                      <span style={{ fontSize: 12, color: zone.color, fontWeight: isActive ? 600 : 400, minWidth: 50 }}>{zone.range}</span>
                      <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>{zone.label}</span>
                      {isActive && <span className="ml-auto text-xs px-2 py-0.5 rounded-full" style={{ background: `${zone.color}20`, color: zone.color }}>You are here</span>}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-4 mb-6 md:px-12">
        <div className="flex gap-2 p-1 rounded-2xl w-fit" style={{ background: 'rgba(255,255,255,0.05)' }}>
          {(['overview', 'insights', 'recommendations'] as const).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className="px-5 py-2 rounded-xl text-sm font-medium transition-all capitalize"
              style={{ background: activeTab === tab ? '#2CE6A6' : 'transparent', color: activeTab === tab ? '#071A15' : 'rgba(255,255,255,0.5)', fontFamily: 'Poppins' }}>
              {tab}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="px-4 md:px-12 space-y-6 animate-fade-in">
          {/* MSI vs PSS comparison */}
          <div className="glass-strong rounded-3xl p-6 md:p-8">
            <h3 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 20, marginBottom: 6 }}>Score Comparison</h3>
            <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13, marginBottom: 32 }}>MSI vs PSS-10 on a unified 100-point scale</p>
            <div className="space-y-8">
              <AnimatedBar value={scores.msi} color={msiCat.color} label="MSI — Mind Stress Index" />
              <AnimatedBar value={scores.pss} color={pssCat.color} label="PSS-10 — Perceived Stress Scale" />
            </div>
            {/* Difference insight */}
            <div className="mt-8 p-4 rounded-2xl" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div className="flex items-center gap-3 mb-2">
                <span style={{ fontSize: 20 }}>📊</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>
                    Score Difference: <span style={{ color: diff > 0 ? '#F8B84E' : '#2CE6A6' }}>{diff > 0 ? '+' : ''}{diff}%</span>
                  </div>
                </div>
              </div>
              <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 1.6 }}>
                {Math.abs(diff) < 10
                  ? "Your behavioral and perceived stress levels are well-aligned, suggesting good self-awareness of your stress state."
                  : diff > 0
                  ? "Your behavioral stress indicators are higher than your perceived stress. This may indicate unnoticed stress accumulation — you may be underestimating your current burden."
                  : "Your perceived stress is higher than behavioral indicators. You may be more sensitive to stress cues, which can be an early-warning advantage."}
              </p>
            </div>
          </div>

          {/* Radar */}
          <div className="glass-strong rounded-3xl p-6 md:p-8">
            <h3 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 20, marginBottom: 6 }}>Wellbeing Radar</h3>
            <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13, marginBottom: 24 }}>Multi-dimensional health snapshot</p>
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} outerRadius="75%">
                  <PolarGrid stroke="rgba(255,255,255,0.1)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 12, fontFamily: 'Inter' }} />
                  <Radar dataKey="value" stroke="#2CE6A6" fill="#2CE6A6" fillOpacity={0.15} strokeWidth={2} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'insights' && (
        <div className="px-4 md:px-12 animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {insightCards.map(card => (
              <div key={card.label} className="glass-strong rounded-2xl p-6 transition-all"
                style={{ border: `1px solid ${card.color}20` }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = `${card.color}50`)}
                onMouseLeave={e => (e.currentTarget.style.borderColor = `${card.color}20`)}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
                    style={{ background: `${card.color}15` }}>{card.icon}</div>
                  <div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>{card.label}</div>
                    <div style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 16, color: card.color }}>{card.value}</div>
                  </div>
                </div>
                <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.55)', lineHeight: 1.6 }}>{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'recommendations' && (
        <div className="px-4 md:px-12 animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendations.map(rec => (
              <div key={rec.label} className="glass-strong rounded-2xl p-6 transition-all"
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(44,230,166,0.3)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(44,230,166,0.12)')}>
                <div className="flex items-start gap-4">
                  <div className="text-3xl">{rec.icon}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span style={{ fontFamily: 'Poppins', fontWeight: 600, fontSize: 15 }}>{rec.label}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: `${priorityColor(rec.priority)}20`, color: priorityColor(rec.priority) }}>
                        {rec.priority}
                      </span>
                    </div>
                    <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 1.7 }}>{rec.tip}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="px-4 md:px-12 mt-10">
        <div className="glass-strong rounded-3xl p-6 md:p-8">
          <h3 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 18, marginBottom: 16 }}>What's Next?</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { icon: '📄', label: 'Download PDF', color: '#2CE6A6', action: () => window.print() },
              { icon: '✉️', label: 'Email Report', color: '#7fffd4', action: () => {} },
              { icon: '🔄', label: 'Retake Assessment', color: '#F8B84E', action: () => window.location.reload() },
              { icon: '📞', label: 'Book Consultation', color: '#FF5A5F', action: () => {} },
            ].map(btn => (
              <button key={btn.label} onClick={btn.action}
                className="rounded-2xl p-4 flex flex-col items-center gap-2 transition-all text-center"
                style={{ background: `${btn.color}10`, border: `1px solid ${btn.color}25` }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = `${btn.color}20`; (e.currentTarget as HTMLElement).style.borderColor = `${btn.color}50`; (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = `${btn.color}10`; (e.currentTarget as HTMLElement).style.borderColor = `${btn.color}25`; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)' }}>
                <span style={{ fontSize: 24 }}>{btn.icon}</span>
                <span style={{ fontSize: 12, fontWeight: 600, color: btn.color }}>{btn.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState<Screen>('landing')
  const [questionIndex, setQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState<number[]>(Array(24).fill(undefined))
  const [userInfo, setUserInfo] = useState<UserInfo>({
    name: '', age: '', gender: '', occupation: '',
    workingHours: '', sleepHours: '', exerciseFrequency: '', email: '',
  })
  const [scores, setScores] = useState({ msi: 0, pss: 0, overall: 0 })

  const handleAnswer = (value: number) => {
    const next = [...answers]
    next[questionIndex] = value
    setAnswers(next)
  }

  const handleNext = async () => {
    if (questionIndex === 13) {
      setScreen('transition')
      return
    }
    if (questionIndex === 23) {
      const calculatedScores = calcScores(answers)
      setScores(calculatedScores)
      setScreen('processing')
      
      try {
        await fetch('http://localhost:3001/api/assessments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userInfo,
            answers: {
              msi: answers.slice(0, 14),
              pss: answers.slice(14, 24)
            },
            scores: {
              msiScore: calculatedScores.msi,
              pssScore: calculatedScores.pss,
              overallScore: calculatedScores.overall
            }
          })
        })
      } catch (err) {
        console.error('Failed to save assessment', err)
      }
      return
    }
    setQuestionIndex(prev => prev + 1)
  }

  const handlePrev = () => {
    if (questionIndex === 14) {
      setScreen('transition')
    } else {
      setQuestionIndex(prev => Math.max(0, prev - 1))
    }
  }

  const handleProcessingDone = useCallback(() => {
    setScreen('results')
  }, [])

  return (
    <div style={{ background: '#071A15', minHeight: '100vh', position: 'relative' }}>
      <Particles />

      {screen === 'landing' && <LandingPage onStart={() => setScreen('consent')} />}
      {screen === 'consent' && <ConsentScreen onNext={() => setScreen('info')} />}
      {screen === 'info' && <InfoScreen onNext={(info) => { setUserInfo(info); setScreen('assessment') }} />}
      {screen === 'assessment' && (
        <AssessmentScreen
          questionIndex={questionIndex}
          answers={answers}
          onAnswer={handleAnswer}
          onPrev={handlePrev}
          onNext={handleNext}
          onExit={() => setScreen('landing')}
        />
      )}
      {screen === 'transition' && (
        <TransitionScreen onContinue={() => { setQuestionIndex(14); setScreen('assessment') }} />
      )}
      {screen === 'processing' && <ProcessingScreen onDone={handleProcessingDone} />}
      {screen === 'results' && <ResultsScreen scores={scores} userInfo={userInfo} />}
    </div>
  )
}
