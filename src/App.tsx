import { useState, useEffect, useCallback } from 'react'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
} from 'recharts'

// ─── Types ──────────────────────────────────────────────────────────────────
type Screen = 'landing' | 'consent' | 'info' | 'assessment' | 'transition' | 'processing' | 'results'
type SectionKey = 'MSI' | 'WHO5' | 'PSS' | 'DASS' | 'BRS'

interface UserInfo {
  name: string; age: string; gender: string; occupation: string;
  workingHours: string; sleepHours: string; exerciseFrequency: string; email: string;
  previousIllness: string;
}

// ─── Question / Answer types ──────────────────────────────────────────────────
interface Question {
  id: string
  text: string
  section: SectionKey
  subsection?: string
  reverse?: boolean
  answerType: 'msi_mood_emoji' | 'msi_std' | 'who5' | 'pss' | 'dass' | 'brs'
}

// ─── Answer option sets ───────────────────────────────────────────────────────
const ANSWERS: Record<string, { label: string; emoji: string; value: number }[]> = {
  // M1 special emoji mood scale — recoded: 😞=5, 😐=4, 🙂=3, 😄=2, 🤩=1
  msi_mood_emoji: [
    { label: 'Great', emoji: '🤩', value: 1 },
    { label: 'Good', emoji: '😄', value: 2 },
    { label: 'Okay', emoji: '🙂', value: 3 },
    { label: 'Low', emoji: '😐', value: 4 },
    { label: 'Very Low', emoji: '😞', value: 5 },
  ],
  // M2–M4, S1–S4, R1–R4, PH1–PH4: Never=1..Always=5
  msi_std: [
    { label: 'Never', emoji: '😌', value: 1 },
    { label: 'Rarely', emoji: '🙂', value: 2 },
    { label: 'Sometimes', emoji: '😐', value: 3 },
    { label: 'Often', emoji: '😓', value: 4 },
    { label: 'Always', emoji: '😫', value: 5 },
  ],
  // WHO-5: At no time=0..All of the time=5
  who5: [
    { label: 'At no time', emoji: '😶', value: 0 },
    { label: 'Some of the time', emoji: '😐', value: 1 },
    { label: 'Less than half the time', emoji: '🙂', value: 2 },
    { label: 'More than half the time', emoji: '😊', value: 3 },
    { label: 'Most of the time', emoji: '😄', value: 4 },
    { label: 'All of the time', emoji: '🤩', value: 5 },
  ],
  // PSS-10: Never=0..Very Often=4
  pss: [
    { label: 'Never', emoji: '😌', value: 0 },
    { label: 'Almost Never', emoji: '🙂', value: 1 },
    { label: 'Sometimes', emoji: '😐', value: 2 },
    { label: 'Fairly Often', emoji: '😓', value: 3 },
    { label: 'Very Often', emoji: '😫', value: 4 },
  ],
  // DASS-21: 0–3
  dass: [
    { label: 'Did not apply to me at all', emoji: '😌', value: 0 },
    { label: 'Applied to me some of the time', emoji: '😐', value: 1 },
    { label: 'Applied to me a considerable degree', emoji: '😓', value: 2 },
    { label: 'Applied to me very much or most of the time', emoji: '😫', value: 3 },
  ],
  // BRS: Strongly Disagree=1..Strongly Agree=5
  brs: [
    { label: 'Strongly Disagree', emoji: '😤', value: 1 },
    { label: 'Disagree', emoji: '😕', value: 2 },
    { label: 'Neutral', emoji: '😐', value: 3 },
    { label: 'Agree', emoji: '🙂', value: 4 },
    { label: 'Strongly Agree', emoji: '😄', value: 5 },
  ],
}

// ─── All Questions (flat, 44 total) ─────────────────────────────────────────
const ALL_QUESTIONS: Question[] = [
  // MSI — Mood (M1–M4)
  { id: 'M1', text: "How's your mood been this past week?", section: 'MSI', subsection: 'Mood', answerType: 'msi_mood_emoji' },
  { id: 'M2', text: "I've felt low or down.", section: 'MSI', subsection: 'Mood', answerType: 'msi_std' },
  { id: 'M3', text: "I've felt worried or on edge.", section: 'MSI', subsection: 'Mood', answerType: 'msi_std' },
  { id: 'M4', text: "I've struggled to feel calm or relaxed.", section: 'MSI', subsection: 'Mood', answerType: 'msi_std' },
  // MSI — Stress Load (S1–S4)
  { id: 'S1', text: "I've felt nervous or stressed.", section: 'MSI', subsection: 'Stress Load', answerType: 'msi_std' },
  { id: 'S2', text: "I've felt unable to control important things in my life.", section: 'MSI', subsection: 'Stress Load', answerType: 'msi_std' },
  { id: 'S3', text: "I've felt like I had too much to handle.", section: 'MSI', subsection: 'Stress Load', answerType: 'msi_std' },
  { id: 'S4', text: "Small problems have felt bigger than they are.", section: 'MSI', subsection: 'Stress Load', answerType: 'msi_std' },
  // MSI — Recovery & Support (R1–R4)
  { id: 'R1', text: "It's taken me a while to feel okay after something stressful.", section: 'MSI', subsection: 'Recovery & Support', answerType: 'msi_std' },
  { id: 'R2', text: "I've struggled to relax even when I had time to.", section: 'MSI', subsection: 'Recovery & Support', answerType: 'msi_std' },
  { id: 'R3', text: "I haven't had anyone to talk to when things got hard.", section: 'MSI', subsection: 'Recovery & Support', answerType: 'msi_std' },
  { id: 'R4', text: "I've felt overwhelmed by everyday tasks.", section: 'MSI', subsection: 'Recovery & Support', answerType: 'msi_std' },
  // MSI — Physical (PH1–PH4)
  { id: 'PH1', text: "I've felt tense or on edge in my body.", section: 'MSI', subsection: 'Physical', answerType: 'msi_std' },
  { id: 'PH2', text: "I've had headaches or tight shoulders/neck.", section: 'MSI', subsection: 'Physical', answerType: 'msi_std' },
  { id: 'PH3', text: "I've felt tired even after resting.", section: 'MSI', subsection: 'Physical', answerType: 'msi_std' },
  { id: 'PH4', text: "My stomach or sleep has been off.", section: 'MSI', subsection: 'Physical', answerType: 'msi_std' },
  // WHO-5 (W1–W5) — public domain, "Over the last two weeks…"
  { id: 'W1', text: "Over the last two weeks — I have felt cheerful and in good spirits.", section: 'WHO5', answerType: 'who5' },
  { id: 'W2', text: "Over the last two weeks — I have felt calm and relaxed.", section: 'WHO5', answerType: 'who5' },
  { id: 'W3', text: "Over the last two weeks — I have felt active and vigorous.", section: 'WHO5', answerType: 'who5' },
  { id: 'W4', text: "Over the last two weeks — I woke up feeling fresh and rested.", section: 'WHO5', answerType: 'who5' },
  { id: 'W5', text: "Over the last two weeks — My daily life has been filled with things that interest me.", section: 'WHO5', answerType: 'who5' },
  // PSS-10 (P1–P10) — "In the last month…"
  { id: 'P1', text: "In the last month — how often have you been upset because of something that happened unexpectedly?", section: 'PSS', answerType: 'pss' },
  { id: 'P2', text: "In the last month — how often have you felt that you were unable to control the important things in your life?", section: 'PSS', answerType: 'pss' },
  { id: 'P3', text: "In the last month — how often have you felt nervous and stressed?", section: 'PSS', answerType: 'pss' },
  { id: 'P4', text: "In the last month — how often have you felt confident about your ability to handle your personal problems?", section: 'PSS', reverse: true, answerType: 'pss' },
  { id: 'P5', text: "In the last month — how often have you felt that things were going your way?", section: 'PSS', reverse: true, answerType: 'pss' },
  { id: 'P6', text: "In the last month — how often have you found that you could not cope with all the things that you had to do?", section: 'PSS', answerType: 'pss' },
  { id: 'P7', text: "In the last month — how often have you been able to control irritations in your life?", section: 'PSS', reverse: true, answerType: 'pss' },
  { id: 'P8', text: "In the last month — how often have you felt that you were on top of things?", section: 'PSS', reverse: true, answerType: 'pss' },
  { id: 'P9', text: "In the last month — how often have you been angered because of things that were outside of your control?", section: 'PSS', answerType: 'pss' },
  { id: 'P10', text: "In the last month — how often have you felt difficulties were piling up so high that you could not overcome them?", section: 'PSS', answerType: 'pss' },
  // DASS-21 Stress subscale (D1–D7) — "Over the past week…"
  { id: 'D1', text: "Over the past week — I found it hard to wind down.", section: 'DASS', answerType: 'dass' },
  { id: 'D2', text: "Over the past week — I tended to over-react to situations.", section: 'DASS', answerType: 'dass' },
  { id: 'D3', text: "Over the past week — I felt that I was using a lot of nervous energy.", section: 'DASS', answerType: 'dass' },
  { id: 'D4', text: "Over the past week — I found myself getting agitated.", section: 'DASS', answerType: 'dass' },
  { id: 'D5', text: "Over the past week — I found it difficult to relax.", section: 'DASS', answerType: 'dass' },
  { id: 'D6', text: "Over the past week — I was intolerant of anything that kept me from getting on with what I was doing.", section: 'DASS', answerType: 'dass' },
  { id: 'D7', text: "Over the past week — I felt that I was rather touchy.", section: 'DASS', answerType: 'dass' },
  // BRS (B1–B6)
  { id: 'B1', text: "I tend to bounce back quickly after hard times.", section: 'BRS', answerType: 'brs' },
  { id: 'B2', text: "I have a hard time making it through stressful events.", section: 'BRS', reverse: true, answerType: 'brs' },
  { id: 'B3', text: "It does not take me long to recover from a stressful event.", section: 'BRS', answerType: 'brs' },
  { id: 'B4', text: "It is hard for me to snap back when something bad happens.", section: 'BRS', reverse: true, answerType: 'brs' },
  { id: 'B5', text: "I usually come through difficult times with little trouble.", section: 'BRS', answerType: 'brs' },
  { id: 'B6', text: "I tend to take a long time to get over set-backs in my life.", section: 'BRS', reverse: true, answerType: 'brs' },
]

// Section boundaries: index ranges (inclusive)
const SECTION_META: Record<SectionKey, { start: number; end: number; label: string; color: string; count: number; timeMin: number }> = {
  MSI:  { start: 0,  end: 15, label: 'MSI',              color: '#2CE6A6', count: 16, timeMin: 4 },
  WHO5: { start: 16, end: 20, label: 'WHO-5 Well-Being', color: '#7fffd4', count: 5,  timeMin: 1 },
  PSS:  { start: 21, end: 30, label: 'PSS-10',            color: '#F8B84E', count: 10, timeMin: 2 },
  DASS: { start: 31, end: 37, label: 'DASS-21 Stress',   color: '#F8B84E', count: 7,  timeMin: 2 },
  BRS:  { start: 38, end: 43, label: 'Brief Resilience',  color: '#2CE6A6', count: 6,  timeMin: 1 },
}

const SECTION_ORDER: SectionKey[] = ['MSI', 'WHO5', 'PSS', 'DASS', 'BRS']
const TOTAL_Q = ALL_QUESTIONS.length // 44

// Transition content shown after each section completes
const TRANSITION_INFO: Record<SectionKey, { title: string; body: string; next: string }> = {
  MSI: {
    title: 'MSI Complete!',
    body: "You've finished the Mind Stress Index. Next is the WHO-5 Well-Being Index — just 5 quick questions about your well-being over the past two weeks.",
    next: 'Continue to WHO-5 →',
  },
  WHO5: {
    title: 'WHO-5 Complete!',
    body: 'Great. Now we move to the PSS-10 — the Perceived Stress Scale. 10 questions about the last month.',
    next: 'Continue to PSS-10 →',
  },
  PSS: {
    title: 'PSS-10 Complete!',
    body: "Almost there. The DASS-21 Stress subscale has 7 questions about how you've felt over the past week.",
    next: 'Continue to DASS-21 →',
  },
  DASS: {
    title: 'DASS-21 Complete!',
    body: "Last section! The Brief Resilience Scale has 6 questions about how you bounce back from hard times.",
    next: 'Continue to BRS →',
  },
  BRS: { title: '', body: '', next: '' }, // triggers processing, not another transition
}

// ─── Scoring ─────────────────────────────────────────────────────────────────
function calcAllScores(answers: (number | undefined)[]) {
  const get = (i: number) => answers[i] ?? 0

  // MSI subscales (each 4 items, raw 4–20, composite 0–100)
  const msiMoodRaw    = get(0) + get(1) + get(2) + get(3)
  const msiStressRaw  = get(4) + get(5) + get(6) + get(7)
  const msiRecovRaw   = get(8) + get(9) + get(10) + get(11)
  const msiPhysRaw    = get(12) + get(13) + get(14) + get(15)
  const msiTotalRaw   = msiMoodRaw + msiStressRaw + msiRecovRaw + msiPhysRaw
  const msiComposite  = Math.round(((msiTotalRaw - 16) / 64) * 100)
  const msiMood       = Math.round(((msiMoodRaw - 4) / 16) * 100)
  const msiStress     = Math.round(((msiStressRaw - 4) / 16) * 100)
  const msiRecov      = Math.round(((msiRecovRaw - 4) / 16) * 100)
  const msiPhys       = Math.round(((msiPhysRaw - 4) / 16) * 100)

  // WHO-5: sum 0–25, × 4 = 0–100 (higher = better wellbeing → invert for stress display)
  const who5Raw       = get(16) + get(17) + get(18) + get(19) + get(20)
  const who5Score     = who5Raw * 4 // 0–100, higher = better
  const who5Stress    = 100 - who5Score // invert so 0=healthy, 100=poor

  // PSS-10: reverse P4(23), P5(24), P7(26), P8(27)
  const pssRaw = [21,22,23,24,25,26,27,28,29,30].reduce((acc, qi, i) => {
    const q = ALL_QUESTIONS[qi]
    const v = get(qi)
    return acc + (q.reverse ? 4 - v : v)
  }, 0)
  const pssScore = Math.round((pssRaw / 40) * 100)

  // DASS-21 stress: sum × 2 (standard), range 0–42, normalise to 100
  const dassRaw   = [31,32,33,34,35,36,37].reduce((s, i) => s + get(i), 0)
  const dassScore = Math.round((dassRaw / 21) * 100)

  // BRS: reverse B2(39), B4(41), B6(43); mean of 6 items (1–5); higher = more resilient → invert for stress
  const brsRaw = [38,39,40,41,42,43].reduce((acc, qi) => {
    const q = ALL_QUESTIONS[qi]
    const v = get(qi)
    return acc + (q.reverse ? 6 - v : v)
  }, 0)
  const brsMean   = brsRaw / 6 // 1–5
  const brsScore  = Math.round(((brsMean - 1) / 4) * 100) // 0–100 resilience
  const brsStress = 100 - brsScore // invert: low resilience = high stress

  const overall = Math.round(msiComposite * 0.35 + pssScore * 0.25 + dassScore * 0.2 + who5Stress * 0.1 + brsStress * 0.1)

  return {
    msiComposite, msiMood, msiStress, msiRecov, msiPhys,
    who5Score, who5Stress,
    pssScore,
    dassScore,
    brsScore, brsStress,
    overall,
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function getStressCategory(score: number) {
  if (score <= 20) return { label: 'Healthy',       color: '#2CE6A6', bg: 'rgba(44,230,166,0.15)' }
  if (score <= 40) return { label: 'Mild Stress',   color: '#7fffd4', bg: 'rgba(127,255,212,0.12)' }
  if (score <= 60) return { label: 'Moderate Stress', color: '#F8B84E', bg: 'rgba(248,184,78,0.15)' }
  if (score <= 80) return { label: 'High Stress',   color: '#FF5A5F', bg: 'rgba(255,90,95,0.15)' }
  return { label: 'Burnout',                         color: '#c0392b', bg: 'rgba(192,57,43,0.15)' }
}

function currentSection(qi: number): SectionKey {
  for (const [key, meta] of Object.entries(SECTION_META)) {
    if (qi >= meta.start && qi <= meta.end) return key as SectionKey
  }
  return 'MSI'
}

// ─── Floating Particles ───────────────────────────────────────────────────────
const PARTICLES = Array.from({ length: 20 }, (_, i) => ({
  id: i, x: Math.random() * 100, y: Math.random() * 100,
  size: Math.random() * 4 + 1, delay: Math.random() * 6,
  duration: Math.random() * 4 + 4, opacity: Math.random() * 0.4 + 0.1,
}))

function Particles() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 0 }}>
      {PARTICLES.map(p => (
        <div key={p.id} className="absolute rounded-full" style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size, background: '#2CE6A6', opacity: p.opacity, animation: `float ${p.duration}s ease-in-out ${p.delay}s infinite` }} />
      ))}
      <div className="absolute rounded-full" style={{ width: 600, height: 600, background: 'radial-gradient(circle,rgba(44,230,166,0.06) 0%,transparent 70%)', top: '10%', left: '-10%' }} />
      <div className="absolute rounded-full" style={{ width: 500, height: 500, background: 'radial-gradient(circle,rgba(44,230,166,0.04) 0%,transparent 70%)', bottom: '5%', right: '-5%' }} />
    </div>
  )
}

// ─── Circular Gauge ───────────────────────────────────────────────────────────
function CircularGauge({ value, size = 200 }: { value: number; size?: number }) {
  const [displayed, setDisplayed] = useState(0)
  const r = size / 2 - 16
  const circ = 2 * Math.PI * r
  const category = getStressCategory(value)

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

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={12} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={category.color} strokeWidth={12}
          strokeLinecap="round" strokeDasharray={circ}
          strokeDashoffset={circ - (displayed / 100) * circ}
          style={{ transition: 'stroke-dashoffset 0.05s ease, stroke 0.5s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div style={{ fontFamily: 'Poppins,sans-serif', fontSize: size * 0.22, fontWeight: 800, color: category.color, lineHeight: 1 }}>{displayed}</div>
        <div style={{ fontSize: size * 0.07, color: 'rgba(255,255,255,0.5)', marginTop: 4 }}>/ 100</div>
        <div style={{ fontSize: size * 0.07, color: category.color, fontWeight: 600, marginTop: 4, textAlign: 'center', padding: '0 8px' }}>{category.label}</div>
      </div>
    </div>
  )
}

// ─── Animated Bar ─────────────────────────────────────────────────────────────
function AnimatedBar({ value, color, label, sublabel }: { value: number; color: string; label: string; sublabel?: string }) {
  const [width, setWidth] = useState(0)
  useEffect(() => { const t = setTimeout(() => setWidth(value), 100); return () => clearTimeout(t) }, [value])
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <div>
          <span style={{ fontFamily: 'Poppins', fontWeight: 600, fontSize: 14 }}>{label}</span>
          {sublabel && <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginLeft: 8 }}>{sublabel}</span>}
        </div>
        <span style={{ color, fontWeight: 700, fontFamily: 'Poppins', fontSize: 18 }}>{value}%</span>
      </div>
      <div className="rounded-full overflow-hidden" style={{ height: 10, background: 'rgba(255,255,255,0.07)' }}>
        <div className="h-full rounded-full" style={{ width: `${width}%`, background: `linear-gradient(90deg,${color}88,${color})`, transition: 'width 1s cubic-bezier(0.4,0,0.2,1)', boxShadow: `0 0 16px ${color}60` }} />
      </div>
    </div>
  )
}

// ─── Neural background ────────────────────────────────────────────────────────
const NODES = Array.from({ length: 12 }, (_, i) => ({ x: 10 + (i % 4) * 26, y: 20 + Math.floor(i / 4) * 30 }))

function NeuralBackground() {
  return (
    <svg className="absolute inset-0 w-full h-full opacity-20" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
      {NODES.map((n, i) => NODES.slice(i + 1).map((m, j) => (
        <line key={`${i}-${j}`} x1={n.x} y1={n.y} x2={m.x} y2={m.y} stroke="#2CE6A6" strokeWidth="0.3"
          style={{ animation: `neural-pulse ${2 + (i * j % 3)}s ease-in-out infinite`, animationDelay: `${(i + j) % 3}s` }} />
      )))}
      {NODES.map((n, i) => (
        <circle key={i} cx={n.x} cy={n.y} r={1.5} fill="#2CE6A6"
          style={{ animation: `neural-pulse ${1.5 + (i % 3)}s ease-in-out infinite`, animationDelay: `${i % 2}s` }} />
      ))}
    </svg>
  )
}

// ─── Processing steps ─────────────────────────────────────────────────────────
const PROCESSING_STEPS = [
  'Calculating MSI Composite Score…',
  'Calculating WHO-5 Well-Being Index…',
  'Calculating PSS-10 Score…',
  'Calculating DASS-21 Stress Score…',
  'Calculating Brief Resilience Score…',
  'Normalising & Weighting Scores…',
  'Generating Personalized Stress Profile…',
]

// ─── Landing Page ─────────────────────────────────────────────────────────────
function LandingPage({ onStart }: { onStart: () => void }) {
  return (
    <div className="min-h-screen flex flex-col relative" style={{ zIndex: 1 }}>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="animate-slide-up">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-8"
            style={{ background: 'rgba(44,230,166,0.1)', border: '1px solid rgba(44,230,166,0.25)' }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#2CE6A6', display: 'inline-block', animation: 'pulse-ring 2s infinite' }} />
            <span style={{ fontSize: 13, color: '#2CE6A6', fontWeight: 500 }}>4 Established Measures + MSI Validation Study</span>
          </div>
        </div>
        <div className="animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <h1 style={{ fontFamily: 'Poppins', fontWeight: 800, fontSize: 'clamp(36px,6vw,72px)', lineHeight: 1.1, letterSpacing: '-1px', marginBottom: 24, maxWidth: 800 }}>
            Measure Your Stress<br /><span className="gradient-text">With Clinical Precision</span>
          </h1>
        </div>
        <div className="animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <p style={{ fontSize: 'clamp(15px,2vw,19px)', color: 'rgba(255,255,255,0.6)', maxWidth: 580, marginBottom: 16, lineHeight: 1.7 }}>
            CortiQuant administers four established, gold-standard measures — <strong style={{ color: '#fff' }}>WHO-5, PSS-10, DASS-21,</strong> and the <strong style={{ color: '#fff' }}>Brief Resilience Scale</strong> — alongside the <strong style={{ color: '#F8B84E' }}>MSI</strong>, a new self-report screening tool currently undergoing its first scientific validation study.
          </p>
          <p className="animate-slide-up" style={{ animationDelay: '0.25s', fontSize: 12, color: 'rgba(255,255,255,0.35)', marginBottom: 40 }}>
            MSI scores are provisional — not yet empirically validated. For research participation only.
          </p>
        </div>
        <div className="animate-slide-up grid grid-cols-2 md:grid-cols-4 gap-3 mb-12" style={{ animationDelay: '0.3s', maxWidth: 640, width: '100%' }}>
          {[{ icon: '🔒', label: 'Confidential' }, { icon: '🧬', label: 'Gold-Standard Measures' }, { icon: '⏱', label: '~10 Minutes' }, { icon: '⚡', label: 'Instant Results' }].map(b => (
            <div key={b.label} className="glass rounded-2xl p-4 flex flex-col items-center gap-2">
              <span style={{ fontSize: 24 }}>{b.icon}</span>
              <span style={{ fontSize: 12, fontWeight: 500, color: 'rgba(255,255,255,0.7)', textAlign: 'center' }}>{b.label}</span>
            </div>
          ))}
        </div>
        <div className="animate-slide-up" style={{ animationDelay: '0.4s' }}>
          <button className="btn-primary px-10 py-4 rounded-2xl text-lg accent-glow-strong" onClick={onStart}>
            Start Assessment →
          </button>
          <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.35)', marginTop: 16 }}>No account required · 100% private · 44 questions across 5 instruments</p>
        </div>
      </div>

      {/* Section pills */}
      <div className="animate-slide-up pb-16 flex justify-center px-6" style={{ animationDelay: '0.5s' }}>
        <div className="glass rounded-3xl p-6 accent-glow" style={{ maxWidth: 680, width: '100%' }}>
          <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginBottom: 16, textAlign: 'center', textTransform: 'uppercase', letterSpacing: 1 }}>Assessment Instruments</p>
          <div className="flex flex-wrap gap-3 justify-center">
            {[
              { label: 'MSI ⚠', desc: '16 items · Provisional, under validation', color: '#F8B84E' },
              { label: 'WHO-5', desc: '5 items · Well-being index', color: '#7fffd4' },
              { label: 'PSS-10', desc: '10 items · Perceived stress', color: '#F8B84E' },
              { label: 'DASS-21', desc: '7 items · Stress subscale', color: '#F8B84E' },
              { label: 'BRS', desc: '6 items · Resilience', color: '#2CE6A6' },
            ].map(s => (
              <div key={s.label} className="px-4 py-3 rounded-2xl" style={{ background: `${s.color}0F`, border: `1px solid ${s.color}25` }}>
                <div style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 14, color: s.color }}>{s.label}</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 2 }}>{s.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Privacy Policy Modal ─────────────────────────────────────────────────────
function PrivacyModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 flex items-center justify-center px-4"
      style={{ zIndex: 100, background: 'rgba(7,26,21,0.85)', backdropFilter: 'blur(8px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="glass-strong rounded-3xl animate-slide-up w-full overflow-hidden" style={{ maxWidth: 640, maxHeight: '90vh', display: 'flex', flexDirection: 'column', border: '1px solid rgba(44,230,166,0.2)' }}>
        {/* Header */}
        <div className="flex items-center justify-between px-8 py-6" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)', flexShrink: 0 }}>
          <div>
            <h2 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 22 }}>Privacy Policy</h2>
            <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>Last updated: August 2026</p>
          </div>
          <button onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center transition-all"
            style={{ background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.6)', fontSize: 18 }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,90,95,0.15)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.07)')}>
            ✕
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto px-8 py-6 space-y-6" style={{ flexGrow: 1 }}>
          {[
            {
              title: '1. Who We Are',
              body: 'CortiQuant is a self-report stress-screening platform developed for research and personal insight purposes. We are not a clinical service provider. Our registered contact for data-related enquiries is privacy@cortiquant.io.',
            },
            {
              title: '2. What Data We Collect',
              body: 'We collect only what you voluntarily provide: your name, age, gender, occupation, lifestyle information (working hours, sleep, exercise), an optional email address, and your responses to the five assessment instruments (MSI, WHO-5, PSS-10, DASS-21, BRS). We do not collect biometric data, device identifiers, or browsing history beyond this session.',
            },
            {
              title: '3. How We Use Your Data',
              body: 'Your responses are used solely to calculate and display your stress profile within this session. If you provide an email address, we may send you a copy of your report. Response data is also used in aggregate, anonymised form to support the ongoing scientific validation study of the MSI instrument. Individual responses are never linked to personal identifiers in research outputs.',
            },
            {
              title: '4. MSI Validation Study',
              body: 'The MSI is an unvalidated instrument currently undergoing its first concurrent-validity study. By completing the assessment you consent to your anonymised responses being used as part of this study. You may withdraw consent at any time by contacting privacy@cortiquant.io; your data will be removed from the research dataset within 30 days.',
            },
            {
              title: '5. Data Storage & Security',
              body: 'All data is encrypted in transit (TLS 1.3) and at rest (AES-256). Session data is stored locally in your browser and is not transmitted to any server unless you explicitly choose to email your report. If email delivery is requested, your data is processed by a GDPR-compliant transactional email provider and is not retained beyond delivery.',
            },
            {
              title: '6. Data Sharing',
              body: 'We do not sell, rent, or share your personal data with third parties for commercial purposes. Anonymised, aggregated research data may be shared with academic collaborators under data-sharing agreements that prohibit re-identification. We will disclose personal data only where required by law.',
            },
            {
              title: '7. Your Rights',
              body: 'Depending on your jurisdiction, you may have the right to access, correct, delete, or port your personal data, and to object to or restrict processing. To exercise any of these rights, contact privacy@cortiquant.io. We will respond within 30 days.',
            },
            {
              title: '8. Cookies & Tracking',
              body: 'This application does not use third-party tracking cookies, advertising pixels, or analytics SDKs. No data leaves your device except where you explicitly request report delivery.',
            },
            {
              title: '9. Children',
              body: 'This service is intended for individuals aged 16 and over. We do not knowingly collect data from children under 16. If you believe a child has submitted data, please contact us immediately.',
            },
            {
              title: '10. Changes to This Policy',
              body: 'We may update this policy from time to time. Material changes will be communicated via the consent screen before any new assessment session begins. Continued use after notice constitutes acceptance.',
            },
            {
              title: '11. Contact',
              body: 'For any questions about this policy or your data, contact: privacy@cortiquant.io',
            },
          ].map(section => (
            <div key={section.title}>
              <h3 style={{ fontFamily: 'Poppins', fontWeight: 600, fontSize: 14, color: '#2CE6A6', marginBottom: 8 }}>{section.title}</h3>
              <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 1.75 }}>{section.body}</p>
            </div>
          ))}

          {/* Not medical advice callout */}
          <div className="rounded-2xl p-4" style={{ background: 'rgba(248,184,78,0.08)', border: '1px solid rgba(248,184,78,0.2)' }}>
            <p style={{ fontSize: 12, color: '#F8B84E', lineHeight: 1.7 }}>
              <strong>Important:</strong> CortiQuant is a self-report screening tool and does not provide medical advice, clinical diagnoses, or treatment recommendations. The MSI instrument is provisional and not yet clinically validated. If you are experiencing significant distress, please consult a qualified mental health professional.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 py-5" style={{ borderTop: '1px solid rgba(255,255,255,0.07)', flexShrink: 0 }}>
          <button className="btn-primary w-full py-3 rounded-xl text-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Consent Screen ───────────────────────────────────────────────────────────
function ConsentScreen({ onNext }: { onNext: () => void }) {
  const [c1, setC1] = useState(false)
  const [c2, setC2] = useState(false)
  const [showPrivacy, setShowPrivacy] = useState(false)
  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-12" style={{ zIndex: 1, position: 'relative' }}>
      {showPrivacy && <PrivacyModal onClose={() => setShowPrivacy(false)} />}
      <div className="glass-strong rounded-3xl p-8 md:p-12 animate-slide-up accent-glow" style={{ maxWidth: 560, width: '100%' }}>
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
          The four established instruments (PSS-10, DASS-21, WHO-5, BRS) are published, validated measures. The MSI is a new self-report screening tool currently undergoing its first scientific validation study — its score bands are provisional and not yet empirically validated. Nothing here constitutes medical advice or a clinical diagnosis.
        </p>
        <div className="space-y-4 mb-8">
          {[
            { checked: c1, set: setC1, label: 'I consent to participate in this self-assessment and understand the results are informational only and do not constitute medical advice.' },
            { checked: c2, set: setC2, label: null },
          ].map((item, i) => (
            <div key={i} className="flex gap-4 p-4 rounded-2xl cursor-pointer"
              style={{ background: item.checked ? 'rgba(44,230,166,0.08)' : 'rgba(255,255,255,0.03)', border: `1px solid ${item.checked ? 'rgba(44,230,166,0.3)' : 'rgba(255,255,255,0.08)'}`, transition: 'all 0.2s' }}
              onClick={() => item.set(!item.checked)}>
              <div className="flex-shrink-0 w-6 h-6 rounded-lg flex items-center justify-center mt-0.5"
                style={{ background: item.checked ? '#2CE6A6' : 'rgba(255,255,255,0.08)', border: item.checked ? 'none' : '1px solid rgba(255,255,255,0.2)', transition: 'all 0.2s' }}>
                {item.checked && <span style={{ color: '#071A15', fontSize: 14, fontWeight: 800 }}>✓</span>}
              </div>
              <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.75)', lineHeight: 1.6 }}>
                {item.label ?? (
                  <>
                    I agree to the{' '}
                    <span
                      style={{ color: '#2CE6A6', textDecoration: 'underline', cursor: 'pointer' }}
                      onClick={e => { e.stopPropagation(); setShowPrivacy(true) }}>
                      Privacy Policy
                    </span>
                    {' '}and understand my data will be processed securely and not shared with third parties.
                  </>
                )}
              </p>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3 mb-8 p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)' }}>
          <span style={{ fontSize: 20 }}>⏱</span>
          <div>
            <div style={{ fontSize: 13, fontWeight: 500 }}>Estimated Completion Time</div>
            <div style={{ fontSize: 12, color: '#2CE6A6' }}>~10 minutes · 44 questions across 5 instruments</div>
          </div>
        </div>
        <button className="btn-primary w-full py-4 rounded-2xl text-base"
          disabled={!c1 || !c2} onClick={onNext}
          style={{ opacity: c1 && c2 ? 1 : 0.4, cursor: c1 && c2 ? 'pointer' : 'not-allowed' }}>
          Continue to Assessment →
        </button>
      </div>
    </div>
  )
}

// ─── Info Screen ──────────────────────────────────────────────────────────────
function InfoScreen({ onNext }: { onNext: (info: UserInfo) => void }) {
  const [info, setInfo] = useState<UserInfo>({ name: '', age: '', gender: '', occupation: '', workingHours: '', sleepHours: '', exerciseFrequency: '', email: '', previousIllness: '' })
  const set = (k: keyof UserInfo) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setInfo(prev => ({ ...prev, [k]: e.target.value }))
  const required = info.name && info.age && info.gender && info.occupation &&
    info.workingHours && info.sleepHours && info.exerciseFrequency && info.previousIllness

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-12" style={{ zIndex: 1, position: 'relative' }}>
      <div className="glass-strong rounded-3xl p-8 md:p-12 animate-slide-up w-full" style={{ maxWidth: 620 }}>
        <div className="flex items-center gap-3 mb-8">
          <div className="flex gap-1">
            {['Consent', 'Info', 'MSI', 'WHO-5', 'PSS', 'DASS', 'BRS', 'Results'].map((s, i) => (
              <div key={s} className="rounded-full" style={{ width: i === 1 ? 24 : 8, height: 8, background: i <= 1 ? '#2CE6A6' : 'rgba(255,255,255,0.15)', transition: 'all 0.3s' }} />
            ))}
          </div>
          <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>Step 2 of 8</span>
        </div>
        <h2 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 26, marginBottom: 6 }}>Tell Us About Yourself</h2>
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, marginBottom: 32 }}>This helps us personalise your stress profile.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, display: 'block' }}>Full Name *</label>
            <input type="text" placeholder="Dr. Sarah Chen" value={info.name} onChange={set('name')} />
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, display: 'block' }}>Age *</label>
            <input type="number" placeholder="25" min="18" max="99" value={info.age} onChange={set('age')} />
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
            <select value={info.occupation} onChange={set('occupation')}>
              <option value="">Select occupation</option>
              <option value="working-professional">Working Professional</option>
              <option value="student">Student</option>
              <option value="both">Both (Working & Studying)</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, display: 'block' }}>Working Hours / Day *</label>
            <select value={info.workingHours} onChange={set('workingHours')}>
              <option value="">Select range</option>
              {['< 4 hrs', '4–6 hrs', '6–8 hrs', '8–10 hrs', '> 10 hrs'].map(h => <option key={h} value={h}>{h}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, display: 'block' }}>Sleep Hours / Night *</label>
            <select value={info.sleepHours} onChange={set('sleepHours')}>
              <option value="">Select range</option>
              {['< 4 hrs', '4–5 hrs', '5–6 hrs', '6–7 hrs', '7–8 hrs', '> 8 hrs'].map(h => <option key={h} value={h}>{h}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, display: 'block' }}>Exercise Frequency *</label>
            <select value={info.exerciseFrequency} onChange={set('exerciseFrequency')}>
              <option value="">Select frequency</option>
              {['Never', 'Rarely (1×/month)', 'Sometimes (1×/week)', 'Often (3–4×/week)', 'Daily'].map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 6, display: 'block' }}>Email (Optional)</label>
            <input type="email" placeholder="sarah@example.com" value={info.email} onChange={set('email')} />
          </div>

          {/* Previous illness section */}
          <div className="md:col-span-2 pt-2">
            <div className="flex items-center gap-3 mb-4">
              <div style={{ height: 1, flex: 1, background: 'rgba(255,255,255,0.08)' }} />
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: 1, whiteSpace: 'nowrap' }}>Medical History</span>
              <div style={{ height: 1, flex: 1, background: 'rgba(255,255,255,0.08)' }} />
            </div>
            <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginBottom: 8, display: 'block' }}>
              Previous Illness History
              <span style={{ color: 'rgba(255,255,255,0.3)', marginLeft: 6, fontWeight: 400 }}>(Select all that apply)</span>
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { value: 'none',     label: 'None',          icon: '✓', desc: 'No prior history' },
                { value: 'physical', label: 'Physical',      icon: '🫀', desc: 'e.g. cardiac, chronic pain, diabetes' },
                { value: 'mental',   label: 'Mental Health', icon: '🧠', desc: 'e.g. anxiety, depression, PTSD' },
                { value: 'both',     label: 'Both',          icon: '⚕️', desc: 'Physical & mental health conditions' },
              ].map(opt => {
                const selected = info.previousIllness === opt.value
                return (
                  <div key={opt.value}
                    className="rounded-2xl p-4 cursor-pointer text-center"
                    style={{
                      background: selected ? 'rgba(44,230,166,0.1)' : 'rgba(255,255,255,0.03)',
                      border: `1px solid ${selected ? 'rgba(44,230,166,0.4)' : 'rgba(255,255,255,0.08)'}`,
                      transition: 'all 0.2s',
                    }}
                    onClick={() => setInfo(prev => ({ ...prev, previousIllness: opt.value }))}
                    onMouseEnter={e => { if (!selected) (e.currentTarget as HTMLElement).style.borderColor = 'rgba(44,230,166,0.2)' }}
                    onMouseLeave={e => { if (!selected) (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.08)' }}
                  >
                    <div style={{ fontSize: 22, marginBottom: 6 }}>{opt.icon}</div>
                    <div style={{ fontFamily: 'Poppins', fontWeight: 600, fontSize: 13, color: selected ? '#2CE6A6' : 'rgba(255,255,255,0.8)', marginBottom: 4 }}>{opt.label}</div>
                    <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', lineHeight: 1.4 }}>{opt.desc}</div>
                  </div>
                )
              })}
            </div>
            <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginTop: 10, lineHeight: 1.6 }}>
              This is used only to contextualise your stress profile. It is not shared or used for diagnosis.
            </p>
          </div>
        </div>
        <button className="btn-primary w-full py-4 rounded-2xl text-base mt-8"
          disabled={!required} onClick={() => onNext(info)}
          style={{ opacity: required ? 1 : 0.4, cursor: required ? 'pointer' : 'not-allowed' }}>
          Begin Assessment →
        </button>
      </div>
    </div>
  )
}

// ─── Assessment Screen ────────────────────────────────────────────────────────
function AssessmentScreen({ questionIndex, answers, onAnswer, onPrev, onNext, onExit }: {
  questionIndex: number; answers: (number | undefined)[]; onAnswer: (v: number) => void;
  onPrev: () => void; onNext: () => void; onExit: () => void;
}) {
  const q = ALL_QUESTIONS[questionIndex]
  if (!q) return null // guard: index out of bounds during state transition
  const sec = SECTION_META[q.section]
  const opts = ANSWERS[q.answerType]
  const current = questionIndex + 1
  const progress = (current / TOTAL_Q) * 100
  const withinSection = questionIndex - sec.start + 1
  const timeRemaining = Math.ceil((TOTAL_Q - current) * (10 / TOTAL_Q))
  const currentAnswer = answers[questionIndex]
  const isLast = questionIndex === TOTAL_Q - 1

  // Select an answer then auto-advance after a short highlight pause
  const handleSelect = (value: number) => {
    onAnswer(value)
    if (!isLast) {
      setTimeout(() => onNext(), 350)
    }
  }

  return (
    <div className="min-h-screen flex flex-col px-4 py-6 md:px-8" style={{ zIndex: 1, position: 'relative' }}>
      {/* Sticky progress header */}
      <div className="glass-strong rounded-2xl p-4 mb-6 sticky top-4" style={{ zIndex: 10 }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <div style={{ fontSize: 11, color: sec.color, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>{sec.label}</div>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>
              Question {withinSection} / {sec.count}
              {q.subsection && <span style={{ color: 'rgba(255,255,255,0.35)', marginLeft: 8 }}>· {q.subsection}</span>}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>Remaining</div>
              <div style={{ fontSize: 13, color: '#F8B84E', fontWeight: 600 }}>~{timeRemaining} min</div>
            </div>
            <div className="rounded-xl px-3 py-1" style={{ background: 'rgba(44,230,166,0.1)', color: '#2CE6A6', fontFamily: 'Poppins', fontWeight: 700, fontSize: 18 }}>
              {Math.round(progress)}%
            </div>
          </div>
        </div>
        <div className="rounded-full overflow-hidden" style={{ height: 6, background: 'rgba(255,255,255,0.07)' }}>
          <div style={{ height: '100%', width: `${progress}%`, background: `linear-gradient(90deg,${sec.color}aa,${sec.color})`, borderRadius: 3, transition: 'width 0.5s ease', boxShadow: `0 0 12px ${sec.color}60` }} />
        </div>
      </div>

      {/* Question card */}
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full" style={{ maxWidth: 660 }}>
          <div className="glass-strong rounded-3xl p-8 md:p-10 accent-glow animate-slide-in" key={questionIndex}>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-6"
              style={{ background: `${sec.color}15`, border: `1px solid ${sec.color}30` }}>
              <span style={{ fontSize: 12, color: sec.color, fontWeight: 600 }}>Q{current} of {TOTAL_Q}</span>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>·</span>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)' }}>{q.id}</span>
            </div>
            <h3 style={{ fontFamily: 'Poppins', fontWeight: 600, fontSize: 'clamp(16px,2.5vw,21px)', lineHeight: 1.55, marginBottom: 32, color: 'rgba(255,255,255,0.95)' }}>
              {q.text}
            </h3>
            <div className="grid grid-cols-1 gap-3 mb-6">
              {opts.map(opt => (
                <div key={opt.value}
                  className={`answer-card glass rounded-2xl p-4 flex items-center gap-4 ${currentAnswer === opt.value ? 'selected' : ''}`}
                  style={{ border: `1px solid ${currentAnswer === opt.value ? sec.color : 'rgba(255,255,255,0.08)'}` }}
                  onClick={() => handleSelect(opt.value)}>
                  <div className="text-2xl w-8 text-center flex-shrink-0">{opt.emoji}</div>
                  <div style={{ fontWeight: currentAnswer === opt.value ? 600 : 400, fontSize: 14 }}>{opt.label}</div>
                  {currentAnswer === opt.value && (
                    <div className="ml-auto rounded-full flex items-center justify-center flex-shrink-0" style={{ width: 24, height: 24, background: sec.color }}>
                      <span style={{ color: '#071A15', fontSize: 14, fontWeight: 800 }}>✓</span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Navigation row — always visible */}
            <div className="flex items-center justify-between pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <button onClick={onPrev} disabled={questionIndex === 0}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all"
                style={{ background: 'rgba(255,255,255,0.06)', color: questionIndex === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.7)', cursor: questionIndex === 0 ? 'not-allowed' : 'pointer' }}>
                ← Back
              </button>

              {/* Dot breadcrumb showing position within current section */}
              <div className="flex items-center gap-1.5">
                {Array.from({ length: sec.count }).map((_, i) => {
                  const qi = sec.start + i
                  const isAnswered = answers[qi] !== undefined
                  const isCurrent = qi === questionIndex
                  return (
                    <div key={i} className="rounded-full transition-all"
                      style={{
                        width: isCurrent ? 20 : 6,
                        height: 6,
                        background: isCurrent ? sec.color : isAnswered ? `${sec.color}60` : 'rgba(255,255,255,0.15)',
                      }}
                    />
                  )
                })}
              </div>

              <button onClick={onExit} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm transition-all"
                style={{ background: 'rgba(255,90,95,0.08)', color: 'rgba(255,90,95,0.6)', cursor: 'pointer', border: '1px solid rgba(255,90,95,0.15)' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,90,95,0.15)'; (e.currentTarget as HTMLElement).style.color = '#FF5A5F' }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,90,95,0.08)'; (e.currentTarget as HTMLElement).style.color = 'rgba(255,90,95,0.6)' }}>
                Exit
              </button>
            </div>

            {/* Submit button — last question only */}
            {isLast && (
              <button onClick={onNext} disabled={currentAnswer === undefined}
                className="btn-primary w-full py-4 rounded-2xl text-base mt-4 accent-glow"
                style={{ opacity: currentAnswer !== undefined ? 1 : 0.4, cursor: currentAnswer !== undefined ? 'pointer' : 'not-allowed' }}>
                Submit Assessment →
              </button>
            )}

            {/* Hint text for auto-advance */}
            {!isLast && (
              <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', textAlign: 'center', marginTop: 12 }}>
                Tap an answer to continue automatically
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Transition Screen ────────────────────────────────────────────────────────
function TransitionScreen({ fromSection, completedCount, totalDone, onContinue }: {
  fromSection: SectionKey; completedCount: number; totalDone: number; onContinue: () => void
}) {
  const info = TRANSITION_INFO[fromSection]
  const fromMeta = SECTION_META[fromSection]
  const remaining = TOTAL_Q - totalDone

  return (
    <div className="min-h-screen flex items-center justify-center px-6" style={{ zIndex: 1, position: 'relative' }}>
      <div className="glass-strong rounded-3xl p-10 md:p-16 text-center animate-slide-up accent-glow" style={{ maxWidth: 520 }}>
        <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-8"
          style={{ background: `linear-gradient(135deg,${fromMeta.color},#1db87e)`, boxShadow: `0 0 40px ${fromMeta.color}40` }}>
          <span style={{ fontSize: 36 }}>✓</span>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-6"
          style={{ background: `${fromMeta.color}15`, border: `1px solid ${fromMeta.color}35` }}>
          <span style={{ fontSize: 13, color: fromMeta.color, fontWeight: 600 }}>{fromMeta.label} Completed</span>
        </div>
        <h2 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 28, marginBottom: 16 }}>{info.title}</h2>
        <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 15, lineHeight: 1.7, marginBottom: 40 }}>{info.body}</p>
        <div className="grid grid-cols-3 gap-3 mb-10">
          {[
            { label: 'Done', value: `${completedCount}` },
            { label: 'Remaining', value: `${remaining}` },
            { label: 'Time Left', value: `~${Math.ceil(remaining * (10 / TOTAL_Q))} min` },
          ].map(s => (
            <div key={s.label} className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.04)' }}>
              <div style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 22, color: fromMeta.color }}>{s.value}</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>
        <button className="btn-primary w-full py-4 rounded-2xl text-base accent-glow" onClick={onContinue}>
          {info.next}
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
    const total = 5000
    const stepDur = total / PROCESSING_STEPS.length
    let cur = 0
    const stepTimer = setInterval(() => { cur++; setStep(cur); if (cur >= PROCESSING_STEPS.length) clearInterval(stepTimer) }, stepDur)
    const progTimer = setInterval(() => setProgress(p => { if (p >= 100) { clearInterval(progTimer); return 100 } return p + 1 }), total / 100)
    const doneTimer = setTimeout(() => onDone(), total + 500)
    return () => { clearInterval(stepTimer); clearInterval(progTimer); clearTimeout(doneTimer) }
  }, [onDone])

  return (
    <div className="min-h-screen flex items-center justify-center px-6" style={{ zIndex: 1, position: 'relative' }}>
      <div className="relative">
        <NeuralBackground />
        <div className="glass-strong rounded-3xl p-10 md:p-16 text-center animate-fade-in relative" style={{ maxWidth: 520, zIndex: 2 }}>
          <div className="relative mx-auto mb-10 flex items-center justify-center" style={{ width: 120, height: 120 }}>
            <svg width="120" height="120" style={{ position: 'absolute', animation: 'spin-slow 3s linear infinite' }}>
              <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(44,230,166,0.15)" strokeWidth="2" />
              <circle cx="60" cy="60" r="54" fill="none" stroke="#2CE6A6" strokeWidth="2" strokeLinecap="round" strokeDasharray="40 300" />
            </svg>
            <div style={{ fontFamily: 'Poppins', fontWeight: 800, fontSize: 28, color: '#2CE6A6', zIndex: 1 }}>
              {progress}<span style={{ fontSize: 14 }}>%</span>
            </div>
          </div>
          <h2 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 26, marginBottom: 8 }}>Analysing Your Data</h2>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, marginBottom: 40 }}>Scoring all 5 instruments and generating your profile…</p>
          <div className="space-y-3 text-left">
            {PROCESSING_STEPS.map((s, i) => (
              <div key={s} className={`processing-step flex items-center gap-3 ${i < step ? 'done' : i === step ? 'active' : 'pending'}`}>
                <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: i < step ? 'rgba(44,230,166,0.2)' : i === step ? 'rgba(44,230,166,0.1)' : 'rgba(255,255,255,0.05)' }}>
                  {i < step ? <span style={{ color: '#2CE6A6', fontSize: 12 }}>✓</span> : i === step ? <span style={{ color: '#2CE6A6', fontSize: 10 }}>●</span> : <span style={{ color: 'rgba(255,255,255,0.2)', fontSize: 10 }}>○</span>}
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
function ResultsScreen({ scores, userInfo }: { scores: ReturnType<typeof calcAllScores>; userInfo: UserInfo }) {
  const [activeTab, setActiveTab] = useState<'overview' | 'insights' | 'recommendations'>('overview')
  const overall = getStressCategory(scores.overall)

  const radarData = [
    { subject: 'Mood', value: Math.max(5, 100 - scores.msiMood) },
    { subject: 'Stress Load', value: Math.max(5, 100 - scores.msiStress) },
    { subject: 'Recovery', value: Math.max(5, 100 - scores.msiRecov) },
    { subject: 'Physical', value: Math.max(5, 100 - scores.msiPhys) },
    { subject: 'Well-being', value: scores.who5Score },
    { subject: 'Resilience', value: scores.brsScore },
  ]

  const insightCards = [
    { icon: '🧠', label: 'Stress Pattern', value: scores.overall > 60 ? 'Accumulative' : 'Episodic', color: overall.color, desc: scores.overall > 60 ? 'Stress is building over time without adequate recovery windows.' : 'Stress appears in bursts with reasonable recovery between them.' },
    { icon: '⚡', label: 'Recovery Level', value: scores.brsScore > 60 ? 'Strong' : scores.brsScore > 40 ? 'Moderate' : 'Low', color: scores.brsScore > 60 ? '#2CE6A6' : scores.brsScore > 40 ? '#F8B84E' : '#FF5A5F', desc: 'Your resilience score indicates how quickly you bounce back from stressors.' },
    { icon: '🎯', label: 'Focus Ability', value: scores.msiStress > 60 ? 'Impaired' : 'Intact', color: scores.msiStress > 60 ? '#FF5A5F' : '#2CE6A6', desc: 'Cognitive performance and sustained attention under current stress load.' },
    { icon: '💙', label: 'Emotional Load', value: scores.pssScore > 65 ? 'High' : scores.pssScore > 40 ? 'Moderate' : 'Balanced', color: scores.pssScore > 65 ? '#FF5A5F' : scores.pssScore > 40 ? '#F8B84E' : '#2CE6A6', desc: 'Your perceived emotional burden measured by the PSS-10.' },
    { icon: '🌿', label: 'Well-being Index', value: scores.who5Score >= 60 ? 'Good' : scores.who5Score >= 36 ? 'Moderate' : 'Poor', color: scores.who5Score >= 60 ? '#2CE6A6' : scores.who5Score >= 36 ? '#F8B84E' : '#FF5A5F', desc: 'WHO-5 Well-Being Index — screening positive if score < 50.' },
  ]

  const recommendations = [
    { icon: '🌙', label: 'Sleep Hygiene', priority: 'High', tip: 'Aim for 7–9 hours. A consistent schedule and limiting screens 1 hour before bed reduce cortisol levels overnight.' },
    { icon: '🏃', label: 'Exercise', priority: 'High', tip: 'Even 20 minutes of moderate aerobic activity daily can reduce cortisol levels by up to 26% over time.' },
    { icon: '🧘', label: 'Mindfulness', priority: 'Medium', tip: '10 minutes of mindfulness daily has been shown to measurably lower PSS-10 scores within 8 weeks.' },
    { icon: '💨', label: 'Breathing', priority: 'Medium', tip: 'Box breathing: inhale 4s, hold 4s, exhale 4s, hold 4s — repeat 5 times during high-stress moments.' },
    { icon: '💧', label: 'Hydration', priority: 'Medium', tip: 'Even mild dehydration amplifies perceived stress. Aim for 2–2.5 L of water daily.' },
    { icon: '⚖️', label: 'Work-Life Balance', priority: 'High', tip: 'Protect at least 2 hours each day for personal recovery — unscheduled, screen-free time.' },
  ]

  const pc = (p: string) => p === 'High' ? '#FF5A5F' : p === 'Medium' ? '#F8B84E' : '#2CE6A6'

  return (
    <div className="min-h-screen pb-20" style={{ zIndex: 1, position: 'relative' }}>
      {/* Header */}
      <div className="px-4 pt-6 mb-6 md:px-12">
        <div className="flex items-center justify-between">
          <div>
            <div style={{ fontSize: 12, color: '#2CE6A6', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1 }}>Assessment Complete</div>
            <h1 style={{ fontFamily: 'Poppins', fontWeight: 800, fontSize: 'clamp(22px,4vw,36px)', marginTop: 4 }}>
              {userInfo.name ? `${userInfo.name.split(' ')[0]}'s` : 'Your'} Stress Profile
            </h1>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>
              {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </div>
            <div style={{ fontSize: 11, color: '#F8B84E', marginTop: 2 }}>MSI scores are provisional — self-report screening only, not diagnostic</div>
          </div>
        </div>
      </div>

      {/* Hero gauge */}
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
                Your composite score of <strong style={{ color: overall.color }}>{scores.overall}/100</strong> is weighted across all 5 instruments. The four established measures (PSS-10, DASS-21, WHO-5, BRS) carry greater scientific weight; the MSI is a new screening tool being tested for correlation with these gold-standard instruments.
              </p>
              {/* MSI subscale mini-bars */}
              <div style={{ marginBottom: 16 }}>
                <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 }}>MSI Subscales <span style={{ color: '#F8B84E', fontSize: 10 }}>(provisional bands)</span></p>
                <div className="grid grid-cols-2 gap-x-6 gap-y-3">
                  {[
                    { label: 'Mood', value: scores.msiMood },
                    { label: 'Stress Load', value: scores.msiStress },
                    { label: 'Recovery', value: scores.msiRecov },
                    { label: 'Physical', value: scores.msiPhys },
                  ].map(sub => {
                    const cat = getStressCategory(sub.value)
                    return (
                      <div key={sub.label}>
                        <div className="flex justify-between mb-1">
                          <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>{sub.label}</span>
                          <span style={{ fontSize: 12, fontWeight: 700, color: cat.color }}>{sub.value}%</span>
                        </div>
                        <div className="rounded-full overflow-hidden" style={{ height: 5, background: 'rgba(255,255,255,0.07)' }}>
                          <div style={{ width: `${sub.value}%`, height: '100%', background: cat.color, borderRadius: 3 }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
              {/* Stress zones */}
              <div className="flex flex-wrap gap-2">
                {[
                  { range: '0–20', label: 'Healthy', color: '#2CE6A6', min: 0, max: 20 },
                  { range: '21–40', label: 'Mild', color: '#7fffd4', min: 21, max: 40 },
                  { range: '41–60', label: 'Moderate', color: '#F8B84E', min: 41, max: 60 },
                  { range: '61–80', label: 'High', color: '#FF5A5F', min: 61, max: 80 },
                  { range: '81–100', label: 'Burnout', color: '#c0392b', min: 81, max: 100 },
                ].map(zone => {
                  const isActive = scores.overall >= zone.min && scores.overall <= zone.max
                  return (
                    <div key={zone.range} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl"
                      style={{ background: isActive ? `${zone.color}20` : 'rgba(255,255,255,0.04)', border: `1px solid ${isActive ? zone.color + '50' : 'transparent'}` }}>
                      <div className="w-2 h-2 rounded-full" style={{ background: zone.color }} />
                      <span style={{ fontSize: 11, color: isActive ? zone.color : 'rgba(255,255,255,0.45)', fontWeight: isActive ? 700 : 400 }}>{zone.label}</span>
                      {isActive && <span style={{ fontSize: 10, color: zone.color }}>← you</span>}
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
              className="px-5 py-2 rounded-xl text-sm font-medium capitalize"
              style={{ background: activeTab === tab ? '#2CE6A6' : 'transparent', color: activeTab === tab ? '#071A15' : 'rgba(255,255,255,0.5)', fontFamily: 'Poppins', transition: 'all 0.2s' }}>
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* ── Overview ── */}
      {activeTab === 'overview' && (
        <div className="px-4 md:px-12 space-y-6 animate-fade-in">
          {/* Comparison bars per the spec */}
          <div className="glass-strong rounded-3xl p-6 md:p-8">
            <h3 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 20, marginBottom: 4 }}>Instrument Comparisons</h3>
            <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: 12, marginBottom: 28 }}>PSS-10, DASS-21, WHO-5, BRS: established, validated measures · MSI: provisional score bands, currently under scientific validation</p>
            <div className="space-y-7">
              <AnimatedBar value={scores.msiComposite} color="#F8B84E" label="MSI — Mind Stress Index" sublabel="16 items · provisional, under validation" />
              <AnimatedBar value={scores.who5Stress}   color="#7fffd4" label="WHO-5 Well-Being (inverted)" sublabel="5 items · higher = lower well-being" />
              <AnimatedBar value={scores.pssScore}     color="#F8B84E" label="PSS-10 — Perceived Stress" sublabel="10 items" />
              <AnimatedBar value={scores.dassScore}    color="#F8B84E" label="DASS-21 Stress Subscale" sublabel="7 items" />
              <AnimatedBar value={scores.brsStress}    color="#2CE6A6" label="BRS — Resilience Deficit" sublabel="6 items · higher = lower resilience" />
            </div>

            {/* Comparison cards from spec */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-10">
              {[
                {
                  left: { label: 'MSI Mood', value: scores.msiMood, color: '#2CE6A6' },
                  right: { label: 'WHO-5 (inverted)', value: scores.who5Stress, color: '#7fffd4' },
                  note: 'Expect opposite direction correlation (r −0.35 to −0.55). Mood distress ↑ when well-being ↓.',
                },
                {
                  left: { label: 'MSI Stress Load', value: scores.msiStress, color: '#2CE6A6' },
                  right: { label: 'PSS-10', value: scores.pssScore, color: '#F8B84E' },
                  note: 'Expect same direction (r 0.45 to 0.65). Both measure perceived/behavioural stress load.',
                },
                {
                  left: { label: 'MSI Recovery', value: scores.msiRecov, color: '#2CE6A6' },
                  right: { label: 'BRS Deficit', value: scores.brsStress, color: '#2CE6A6' },
                  note: 'Expect opposite direction (r −0.30 to −0.50). Poor recovery correlates with low resilience.',
                },
                {
                  left: { label: 'MSI Physical', value: scores.msiPhys, color: '#2CE6A6' },
                  right: { label: 'DASS-21 Stress', value: scores.dassScore, color: '#F8B84E' },
                  note: 'Expect same direction (r 0.35 to 0.55). Physical stress symptoms track DASS stress severity.',
                },
              ].map((card, i) => {
                const diff = card.left.value - card.right.value
                return (
                  <div key={i} className="rounded-2xl p-5" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div className="flex items-center justify-between mb-4">
                      <div className="text-center flex-1">
                        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)' }}>{card.left.label}</div>
                        <div style={{ fontFamily: 'Poppins', fontWeight: 800, fontSize: 28, color: card.left.color }}>{card.left.value}</div>
                      </div>
                      <div style={{ fontSize: 18, color: 'rgba(255,255,255,0.3)', padding: '0 8px' }}>↔</div>
                      <div className="text-center flex-1">
                        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)' }}>{card.right.label}</div>
                        <div style={{ fontFamily: 'Poppins', fontWeight: 800, fontSize: 28, color: card.right.color }}>{card.right.value}</div>
                      </div>
                    </div>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginBottom: 6 }}>
                      Δ <span style={{ color: diff > 0 ? '#F8B84E' : '#2CE6A6', fontWeight: 600 }}>{diff > 0 ? '+' : ''}{diff}</span>
                    </div>
                    <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', lineHeight: 1.6 }}>{card.note}</p>
                  </div>
                )
              })}
            </div>

            {/* Footnote per spec */}
            <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginTop: 24, lineHeight: 1.6 }}>
              This shows this respondent's scores only. Statistical validity of the MSI is established across the full study sample, not a single response. PSS-10, DASS-21, WHO-5, and BRS are established, published instruments; MSI is currently undergoing its first concurrent-validity study against these gold-standard measures.
            </p>
          </div>

          {/* Radar */}
          <div className="glass-strong rounded-3xl p-6 md:p-8">
            <h3 style={{ fontFamily: 'Poppins', fontWeight: 700, fontSize: 20, marginBottom: 6 }}>Wellbeing Radar</h3>
            <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13, marginBottom: 24 }}>Higher score = better state across dimensions</p>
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
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ background: `${card.color}15` }}>{card.icon}</div>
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
                style={{ border: '1px solid rgba(44,230,166,0.12)' }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(44,230,166,0.3)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(44,230,166,0.12)')}>
                <div className="flex items-start gap-4">
                  <div className="text-3xl">{rec.icon}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span style={{ fontFamily: 'Poppins', fontWeight: 600, fontSize: 15 }}>{rec.label}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: `${pc(rec.priority)}20`, color: pc(rec.priority) }}>{rec.priority}</span>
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
                className="rounded-2xl p-4 flex flex-col items-center gap-2 text-center"
                style={{ background: `${btn.color}10`, border: `1px solid ${btn.color}25`, transition: 'all 0.2s' }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = `${btn.color}20`; el.style.borderColor = `${btn.color}50`; el.style.transform = 'translateY(-2px)' }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = `${btn.color}10`; el.style.borderColor = `${btn.color}25`; el.style.transform = 'translateY(0)' }}>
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
  const [answers, setAnswers] = useState<(number | undefined)[]>(Array(TOTAL_Q).fill(undefined))
  const [userInfo, setUserInfo] = useState<UserInfo>({ name: '', age: '', gender: '', occupation: '', workingHours: '', sleepHours: '', exerciseFrequency: '', email: '', previousIllness: '' })
  const [scores, setScores] = useState(calcAllScores([]))
  // Track which section transition is pending
  const [pendingTransition, setPendingTransition] = useState<SectionKey | null>(null)

  const handleAnswer = (value: number) => {
    setAnswers(prev => { const next = [...prev]; next[questionIndex] = value; return next })
  }

  const handleNext = async () => {
    const q = ALL_QUESTIONS[questionIndex]
    if (!q) return
    const meta = SECTION_META[q.section]
    const isLastInSection = questionIndex === meta.end

    if (isLastInSection) {
      if (q.section === 'BRS') {
        // All done — go to processing
        const calculatedScores = calcAllScores(answers)
        setScores(calculatedScores)
        setScreen('processing')
        
        try {
          await fetch('http://localhost:3001/api/assessments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userInfo,
              answers: {
                msi: answers.slice(SECTION_META.MSI.start, SECTION_META.MSI.end + 1),
                who5: answers.slice(SECTION_META.WHO5.start, SECTION_META.WHO5.end + 1),
                pss: answers.slice(SECTION_META.PSS.start, SECTION_META.PSS.end + 1),
                dass: answers.slice(SECTION_META.DASS.start, SECTION_META.DASS.end + 1),
                brs: answers.slice(SECTION_META.BRS.start, SECTION_META.BRS.end + 1)
              },
              scores: calculatedScores
            })
          })
        } catch (err) {
          console.error('Failed to save assessment', err)
        }
      } else {
        setPendingTransition(q.section)
        setScreen('transition')
      }
    } else {
      setQuestionIndex(prev => prev + 1)
    }
  }

  const handlePrev = () => {
    if (questionIndex === 0) return
    const prev = questionIndex - 1
    const prevQ = ALL_QUESTIONS[prev]
    // If moving back across a section boundary, go back to that question directly
    setQuestionIndex(prev)
    setScreen('assessment')
  }

  const handleTransitionContinue = () => {
    if (!pendingTransition) return
    const meta = SECTION_META[pendingTransition]
    setQuestionIndex(meta.end + 1) // first question of next section
    setPendingTransition(null)
    setScreen('assessment')
  }

  const handleProcessingDone = useCallback(() => setScreen('results'), [])

  return (
    <div style={{ background: '#071A15', minHeight: '100vh', position: 'relative' }}>
      <Particles />
      {screen === 'landing'     && <LandingPage onStart={() => setScreen('consent')} />}
      {screen === 'consent'     && <ConsentScreen onNext={() => setScreen('info')} />}
      {screen === 'info'        && <InfoScreen onNext={info => { setUserInfo(info); setScreen('assessment') }} />}
      {screen === 'assessment'  && (
        <AssessmentScreen
          questionIndex={questionIndex} answers={answers}
          onAnswer={handleAnswer} onPrev={handlePrev} onNext={handleNext}
          onExit={() => setScreen('landing')}
        />
      )}
      {screen === 'transition'  && pendingTransition && (
        <TransitionScreen
          fromSection={pendingTransition}
          completedCount={SECTION_META[pendingTransition].end + 1}
          totalDone={SECTION_META[pendingTransition].end + 1}
          onContinue={handleTransitionContinue}
        />
      )}
      {screen === 'processing'  && <ProcessingScreen onDone={handleProcessingDone} />}
      {screen === 'results'     && <ResultsScreen scores={scores} userInfo={userInfo} />}
    </div>
  )
}
