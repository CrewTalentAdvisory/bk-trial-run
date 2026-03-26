'use client';

import { useState, useEffect } from 'react';

// ─── Data ───────────────────────────────────────────────────────────
const TIER1_QUESTIONS = [
  {
    id: 'q1',
    type: 'drag-order',
    title: 'Pipeline Ordering',
    description: 'Arrange these CI/CD pipeline steps into a logical order for a typical web application deployment.',
    items: ['Build container', 'Deploy to staging', 'Lint', 'Unit tests', 'Push to registry', 'Integration tests', 'Deploy to production', 'Smoke tests'],
    correctOrder: ['Lint', 'Unit tests', 'Build container', 'Integration tests', 'Push to registry', 'Deploy to staging', 'Smoke tests', 'Deploy to production'],
    points: 6,
  },
  {
    id: 'q2',
    type: 'multiple-choice',
    title: 'Build State Reasoning',
    description: 'A build has three jobs. Job A has passed. Job B has failed. Job C is still running. What is the overall build state?',
    options: ['Passed', 'Failed', 'Running', 'Canceling', 'Blocked'],
    correct: 'Running',
    points: 5,
  },
  {
    id: 'q3',
    type: 'matching',
    title: 'Agent Capabilities',
    description: "Match each job to the agent(s) that can run it. An agent can run a job if it has ALL the tags the job requires.",
    agents: [
      { name: 'Agent A', tags: 'queue=default, os=linux, docker=true' },
      { name: 'Agent B', tags: 'queue=deploy, os=linux, docker=true, env=production' },
      { name: 'Agent C', tags: 'queue=default, os=macos' },
    ],
    jobs: [
      { name: 'Job 1', requires: 'queue=default, docker=true', correct: ['Agent A'] },
      { name: 'Job 2', requires: 'queue=deploy, env=production', correct: ['Agent B'] },
      { name: 'Job 3', requires: 'os=macos', correct: ['Agent C'] },
    ],
    points: 6,
  },
  {
    id: 'q4',
    type: 'short-answer',
    title: 'Flaky Test Reasoning',
    description: 'A test passes 95% of the time and fails 5% of the time with no code changes. Your CI pipeline retries failed tests automatically. Describe one risk of this approach.',
    placeholder: 'Describe one risk in 2–3 sentences...',
    points: 8,
    autoScore: false,
  },
  {
    id: 'q5',
    type: 'multiple-choice',
    title: 'Pipeline YAML Interpretation',
    description: 'Given this pipeline YAML, how many jobs will run in parallel after the first wait step?',
    codeBlock: `steps:
  - command: "make lint"
  - wait
  - command: "make test"
    parallelism: 4
  - command: "make integration"
  - wait
  - command: "make deploy"`,
    options: ['1', '4', '5', '6'],
    correct: '5',
    points: 5,
  },
];

const TIER2_QUESTIONS = [
  {
    id: 'q6',
    type: 'structured-scenario',
    title: 'Scaling a Job Dispatcher',
    description: `You're building a job dispatcher for a CI system. Jobs arrive at ~100/second during peak. Agents poll for work.

Option A: Agents poll a central queue every 2 seconds.
Option B: The dispatcher pushes jobs to agents via persistent connections.`,
    prompts: [
      { id: 'q6a', label: 'One advantage and one risk of Option A', placeholder: 'Advantage and risk...' },
      { id: 'q6b', label: 'One advantage and one risk of Option B', placeholder: 'Advantage and risk...' },
      { id: 'q6c', label: 'Which would you choose for a v1 and why?', placeholder: 'Your choice and reasoning...' },
    ],
    points: 20,
    autoScore: false,
  },
  {
    id: 'q7',
    type: 'rank-and-explain',
    title: 'Incident Triage',
    description: `You're on call. At 2am, your monitoring fires: build queue depth has tripled in the last 30 minutes, but agent count hasn't changed. No deploys in the last 6 hours. Builds are not failing — they're just queuing.

Rank these investigation steps from first to last, then briefly explain your ranking.`,
    items: [
      'Check if a large customer triggered an unusually large batch of builds',
      'Check agent health and connectivity',
      'Check if average job duration has increased',
      'Check if the dispatcher has a backlog or is slow to assign',
      'Scale up agents immediately',
    ],
    explainPrompt: 'Briefly explain your ranking (2–3 sentences):',
    points: 20,
    autoScore: false,
  },
];

const TIER3_OPTIONS = [
  {
    id: 'q8a',
    type: 'code-editor',
    title: 'Option A: Pipeline-as-Code',
    description: `Write a pipeline definition (YAML, Bash, or pseudocode) for this scenario:

A monorepo has three services: api, web, and worker. Each has its own test suite. You want to:
1. Only run tests for services that have changed (based on git diff against main)
2. Run linting for all services in parallel regardless of changes
3. After all tests and linting pass, deploy only the changed services to staging

Don't worry about exact syntax — we care about the logic and structure.`,
    placeholder: `# Write your pipeline definition here\n# YAML, Bash, or pseudocode — your choice\n`,
    points: 30,
    autoScore: false,
  },
  {
    id: 'q8b',
    type: 'code-editor',
    title: 'Option B: Build State Logic',
    description: `Write a function (any language or pseudocode) that takes a list of job states and returns the overall build state.

Rules:
• If any job is running or scheduled, the build is running
• If all jobs are passed, the build is passed  
• If all jobs finished and any is failed, the build is failed
• If all jobs finished and any is canceled (no failures), the build is canceled

Include at least one edge case you'd want to test.`,
    placeholder: `// Write your function here\n// Any language or pseudocode\n\nfunction getBuildState(jobStates) {\n  \n}\n\n// Edge case(s) to test:\n// \n`,
    points: 30,
    autoScore: false,
  },
];

// ─── Helpers ────────────────────────────────────────────────────────
const STORAGE_KEY = 'bk_trial_run';

function loadState() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return null;
}

function saveState(state) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, lastSaved: Date.now() }));
  } catch (e) {}
}

function clearSavedState() {
  if (typeof window === 'undefined') return;
  try { localStorage.removeItem(STORAGE_KEY); } catch(e) {}
}

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function formatTime(ms) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${m % 60}m`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

// ─── Question Components ────────────────────────────────────────────

function DragOrder({ question, answer, onChange }) {
  const [items, setItems] = useState(() => answer || shuffleArray(question.items));
  const [dragging, setDragging] = useState(null);
  const [over, setOver] = useState(null);

  useEffect(() => { onChange(items); }, [items]);

  const handleDragStart = (i) => setDragging(i);
  const handleDragOver = (e, i) => { e.preventDefault(); setOver(i); };
  const handleDrop = (i) => {
    if (dragging === null) return;
    const next = [...items];
    const [moved] = next.splice(dragging, 1);
    next.splice(i, 0, moved);
    setItems(next);
    setDragging(null);
    setOver(null);
  };
  const handleDragEnd = () => { setDragging(null); setOver(null); };

  const moveItem = (from, to) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setItems(next);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {items.map((item, i) => (
        <div key={item} draggable onDragStart={() => handleDragStart(i)}
          onDragOver={(e) => handleDragOver(e, i)} onDrop={() => handleDrop(i)} onDragEnd={handleDragEnd}
          style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
            background: dragging === i ? '#e8f5e9' : over === i ? '#f3f4f6' : '#fff',
            border: over === i ? '2px dashed #00d084' : '1px solid #e0e0e0',
            borderRadius: 8, cursor: 'grab',
            fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
            fontSize: 13, transition: 'all 0.15s ease', userSelect: 'none',
          }}>
          <span style={{ color: '#999', fontWeight: 700, fontSize: 11, minWidth: 20 }}>{i + 1}</span>
          <span style={{ flex: 1 }}>{item}</span>
          <span style={{ display: 'flex', gap: 4 }}>
            <button onClick={() => moveItem(i, i - 1)} disabled={i === 0}
              style={{ background: 'none', border: '1px solid #ddd', borderRadius: 4, cursor: i === 0 ? 'default' : 'pointer', padding: '2px 6px', fontSize: 11, opacity: i === 0 ? 0.3 : 1 }}>↑</button>
            <button onClick={() => moveItem(i, i + 1)} disabled={i === items.length - 1}
              style={{ background: 'none', border: '1px solid #ddd', borderRadius: 4, cursor: i === items.length - 1 ? 'default' : 'pointer', padding: '2px 6px', fontSize: 11, opacity: i === items.length - 1 ? 0.3 : 1 }}>↓</button>
          </span>
        </div>
      ))}
      <p style={{ fontSize: 11, color: '#888', marginTop: 4 }}>Drag to reorder, or use the arrow buttons.</p>
    </div>
  );
}

function MultipleChoice({ question, answer, onChange }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {question.codeBlock && (
        <pre style={{
          background: '#1a1a2e', color: '#e0e0e0', padding: 16, borderRadius: 8,
          fontSize: 13, fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
          overflowX: 'auto', lineHeight: 1.6, border: '1px solid #2a2a4a',
        }}>{question.codeBlock}</pre>
      )}
      {question.options.map((opt) => (
        <label key={opt} style={{
          display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
          background: answer === opt ? '#e8f5e9' : '#fff',
          border: answer === opt ? '2px solid #00d084' : '1px solid #e0e0e0',
          borderRadius: 8, cursor: 'pointer', transition: 'all 0.15s ease', fontSize: 14,
        }}>
          <div style={{
            width: 18, height: 18, borderRadius: '50%',
            border: answer === opt ? '5px solid #00d084' : '2px solid #ccc',
            background: '#fff', flexShrink: 0, transition: 'all 0.15s ease',
          }} />
          {opt}
          <input type="radio" name={question.id} value={opt} checked={answer === opt}
            onChange={() => onChange(opt)} style={{ display: 'none' }} />
        </label>
      ))}
    </div>
  );
}

function MatchingQuestion({ question, answer, onChange }) {
  const [selections, setSelections] = useState(() => answer || question.jobs.reduce((acc, j) => ({ ...acc, [j.name]: [] }), {}));

  const toggle = (jobName, agentName) => {
    const current = selections[jobName] || [];
    const next = current.includes(agentName) ? current.filter(a => a !== agentName) : [...current, agentName];
    const updated = { ...selections, [jobName]: next };
    setSelections(updated);
    onChange(updated);
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12, marginBottom: 16 }}>
        {question.agents.map(a => (
          <div key={a.name} style={{ padding: '10px 14px', background: '#f8f9fa', borderRadius: 8, border: '1px solid #e0e0e0' }}>
            <span style={{ fontWeight: 700, fontSize: 13 }}>{a.name}</span>
            <span style={{ fontSize: 12, color: '#666', marginLeft: 8, fontFamily: "'JetBrains Mono', monospace" }}>{a.tags}</span>
          </div>
        ))}
      </div>
      {question.jobs.map(job => (
        <div key={job.name} style={{ marginBottom: 12, padding: 14, background: '#fff', border: '1px solid #e0e0e0', borderRadius: 8 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{job.name}</div>
          <div style={{ fontSize: 12, color: '#666', fontFamily: "'JetBrains Mono', monospace", marginBottom: 10 }}>requires: {job.requires}</div>
          <div style={{ display: 'flex', gap: 8 }}>
            {question.agents.map(a => (
              <button key={a.name} onClick={() => toggle(job.name, a.name)}
                style={{
                  padding: '6px 14px', borderRadius: 6, fontSize: 12, cursor: 'pointer',
                  border: (selections[job.name] || []).includes(a.name) ? '2px solid #00d084' : '1px solid #ddd',
                  background: (selections[job.name] || []).includes(a.name) ? '#e8f5e9' : '#fff',
                  fontWeight: (selections[job.name] || []).includes(a.name) ? 600 : 400,
                  transition: 'all 0.15s ease',
                }}>
                {a.name}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ShortAnswer({ question, answer, onChange }) {
  return (
    <textarea value={answer || ''} onChange={e => onChange(e.target.value)}
      placeholder={question.placeholder}
      style={{
        width: '100%', minHeight: 100, padding: 14, borderRadius: 8,
        border: '1px solid #e0e0e0', fontSize: 14, fontFamily: 'inherit',
        lineHeight: 1.6, resize: 'vertical', boxSizing: 'border-box',
      }} />
  );
}

function StructuredScenario({ question, answer, onChange }) {
  const [responses, setResponses] = useState(() => answer || {});
  const update = (id, val) => {
    const next = { ...responses, [id]: val };
    setResponses(next);
    onChange(next);
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {question.prompts.map(p => (
        <div key={p.id}>
          <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 6 }}>{p.label}</label>
          <textarea value={responses[p.id] || ''} onChange={e => update(p.id, e.target.value)}
            placeholder={p.placeholder}
            style={{
              width: '100%', minHeight: 80, padding: 12, borderRadius: 8,
              border: '1px solid #e0e0e0', fontSize: 14, fontFamily: 'inherit',
              lineHeight: 1.6, resize: 'vertical', boxSizing: 'border-box',
            }} />
        </div>
      ))}
    </div>
  );
}

function RankAndExplain({ question, answer, onChange }) {
  const [items, setItems] = useState(() => answer?.order || [...question.items]);
  const [explanation, setExplanation] = useState(() => answer?.explanation || '');
  const [dragging, setDragging] = useState(null);
  const [over, setOver] = useState(null);

  useEffect(() => { onChange({ order: items, explanation }); }, [items, explanation]);

  const moveItem = (from, to) => {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setItems(next);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {items.map((item, i) => (
        <div key={item} draggable
          onDragStart={() => setDragging(i)}
          onDragOver={(e) => { e.preventDefault(); setOver(i); }}
          onDrop={() => {
            if (dragging === null) return;
            const next = [...items]; const [moved] = next.splice(dragging, 1); next.splice(i, 0, moved);
            setItems(next); setDragging(null); setOver(null);
          }}
          onDragEnd={() => { setDragging(null); setOver(null); }}
          style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
            background: dragging === i ? '#e8f5e9' : over === i ? '#f3f4f6' : '#fff',
            border: over === i ? '2px dashed #00d084' : '1px solid #e0e0e0',
            borderRadius: 8, cursor: 'grab', fontSize: 13, userSelect: 'none',
          }}>
          <span style={{ color: '#00d084', fontWeight: 800, minWidth: 22, fontSize: 14 }}>{i + 1}</span>
          <span style={{ flex: 1, lineHeight: 1.4 }}>{item}</span>
          <span style={{ display: 'flex', gap: 4 }}>
            <button onClick={() => moveItem(i, i - 1)} disabled={i === 0}
              style={{ background: 'none', border: '1px solid #ddd', borderRadius: 4, cursor: i === 0 ? 'default' : 'pointer', padding: '2px 6px', fontSize: 11, opacity: i === 0 ? 0.3 : 1 }}>↑</button>
            <button onClick={() => moveItem(i, i + 1)} disabled={i === items.length - 1}
              style={{ background: 'none', border: '1px solid #ddd', borderRadius: 4, cursor: i === items.length - 1 ? 'default' : 'pointer', padding: '2px 6px', fontSize: 11, opacity: i === items.length - 1 ? 0.3 : 1 }}>↓</button>
          </span>
        </div>
      ))}
      <label style={{ fontSize: 13, fontWeight: 600, marginTop: 10 }}>{question.explainPrompt}</label>
      <textarea value={explanation} onChange={e => setExplanation(e.target.value)}
        placeholder="Your reasoning..."
        style={{
          width: '100%', minHeight: 80, padding: 12, borderRadius: 8,
          border: '1px solid #e0e0e0', fontSize: 14, fontFamily: 'inherit',
          lineHeight: 1.6, resize: 'vertical', boxSizing: 'border-box',
        }} />
    </div>
  );
}

function CodeEditor({ question, answer, onChange }) {
  return (
    <textarea value={answer || question.placeholder} onChange={e => onChange(e.target.value)}
      style={{
        width: '100%', minHeight: 260, padding: 16, borderRadius: 8,
        border: '1px solid #2a2a4a', fontSize: 13,
        fontFamily: "'JetBrains Mono', 'Fira Code', 'Consolas', monospace",
        lineHeight: 1.7, resize: 'vertical', boxSizing: 'border-box',
        background: '#1a1a2e', color: '#e0e0e0', tabSize: 2,
      }}
      onKeyDown={e => {
        if (e.key === 'Tab') {
          e.preventDefault();
          const start = e.target.selectionStart;
          const end = e.target.selectionEnd;
          const val = e.target.value;
          onChange(val.substring(0, start) + '  ' + val.substring(end));
          setTimeout(() => { e.target.selectionStart = e.target.selectionEnd = start + 2; }, 0);
        }
      }}
    />
  );
}

function QuestionRenderer({ question, answer, onChange }) {
  switch (question.type) {
    case 'drag-order': return <DragOrder question={question} answer={answer} onChange={onChange} />;
    case 'multiple-choice': return <MultipleChoice question={question} answer={answer} onChange={onChange} />;
    case 'matching': return <MatchingQuestion question={question} answer={answer} onChange={onChange} />;
    case 'short-answer': return <ShortAnswer question={question} answer={answer} onChange={onChange} />;
    case 'structured-scenario': return <StructuredScenario question={question} answer={answer} onChange={onChange} />;
    case 'rank-and-explain': return <RankAndExplain question={question} answer={answer} onChange={onChange} />;
    case 'code-editor': return <CodeEditor question={question} answer={answer} onChange={onChange} />;
    default: return null;
  }
}

function Tier3Choice({ options, chosen, onChoose, answer, onChange }) {
  if (!chosen) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p style={{ fontSize: 14, color: '#555', lineHeight: 1.6 }}>Choose one of the two options below. Pick whichever suits your background — both carry equal weight.</p>
        {options.map(opt => (
          <button key={opt.id} onClick={() => onChoose(opt.id)} style={{
            padding: '18px 20px', background: '#fff', border: '1px solid #e0e0e0',
            borderRadius: 10, cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s ease', fontFamily: 'inherit',
          }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#00d084'; e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,208,132,0.12)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#e0e0e0'; e.currentTarget.style.boxShadow = 'none'; }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>{opt.title}</div>
            <div style={{ fontSize: 13, color: '#666', lineHeight: 1.5 }}>{opt.description.slice(0, 150)}...</div>
          </button>
        ))}
      </div>
    );
  }
  const q = options.find(o => o.id === chosen);
  return (
    <div>
      <button onClick={() => onChoose(null)} style={{
        fontSize: 12, color: '#888', background: 'none', border: 'none', cursor: 'pointer',
        marginBottom: 12, padding: 0, textDecoration: 'underline', fontFamily: 'inherit',
      }}>← Choose a different option</button>
      <QuestionRenderer question={q} answer={answer} onChange={onChange} />
    </div>
  );
}

// ─── Scoring ────────────────────────────────────────────────────────
function scoreTier1(answers) {
  let score = 0;
  const q1 = answers['q1'];
  if (q1) {
    const correct = TIER1_QUESTIONS[0].correctOrder;
    let matched = 0;
    q1.forEach((item, i) => { if (item === correct[i]) matched++; });
    score += Math.round((matched / correct.length) * TIER1_QUESTIONS[0].points);
  }
  if (answers['q2'] === TIER1_QUESTIONS[1].correct) score += TIER1_QUESTIONS[1].points;
  const q3 = answers['q3'];
  if (q3) {
    let matched = 0;
    TIER1_QUESTIONS[2].jobs.forEach(job => {
      const sel = q3[job.name] || [];
      if (JSON.stringify([...sel].sort()) === JSON.stringify([...job.correct].sort())) matched++;
    });
    score += Math.round((matched / TIER1_QUESTIONS[2].jobs.length) * TIER1_QUESTIONS[2].points);
  }
  if (answers['q4'] && answers['q4'].trim().length > 20) score += 5;
  if (answers['q5'] === TIER1_QUESTIONS[4].correct) score += TIER1_QUESTIONS[4].points;
  return score;
}

// ─── Main App ───────────────────────────────────────────────────────
const TIERS = [
  { id: 1, name: 'The Fundamentals', time: '10–12 min', questions: TIER1_QUESTIONS, maxPoints: 30 },
  { id: 2, name: 'The Trade-off', time: '12–15 min', questions: TIER2_QUESTIONS, maxPoints: 40 },
  { id: 3, name: 'The Build', time: '15–20 min', questions: null, maxPoints: 30 },
];

export default function Home() {
  const [screen, setScreen] = useState('landing');
  const [email, setEmail] = useState('');
  const [currentTier, setCurrentTier] = useState(1);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState({});
  const [tier3Choice, setTier3Choice] = useState(null);
  const [startTime, setStartTime] = useState(null);
  const [tierStartTimes, setTierStartTimes] = useState({});
  const [tierEndTimes, setTierEndTimes] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (screen !== 'challenge' || submitted) return;
    const interval = setInterval(() => {
      if (startTime) setElapsed(Date.now() - startTime);
    }, 1000);
    return () => clearInterval(interval);
  }, [screen, startTime, submitted]);

  useEffect(() => {
    if (screen === 'challenge' && email) {
      saveState({ email, currentTier, currentQ, answers, tier3Choice, startTime, tierStartTimes, tierEndTimes });
    }
  }, [answers, currentTier, currentQ, tier3Choice]);

  useEffect(() => {
    const saved = loadState();
    if (saved && saved.email && saved.startTime) {
      const age = Date.now() - saved.startTime;
      if (age < 7 * 24 * 60 * 60 * 1000) {
        setEmail(saved.email);
        setCurrentTier(saved.currentTier || 1);
        setCurrentQ(saved.currentQ || 0);
        setAnswers(saved.answers || {});
        setTier3Choice(saved.tier3Choice || null);
        setStartTime(saved.startTime);
        setTierStartTimes(saved.tierStartTimes || {});
        setTierEndTimes(saved.tierEndTimes || {});
        setScreen('challenge');
      } else {
        clearSavedState();
      }
    }
  }, []);

  const handleStart = () => {
    if (!email || !email.includes('@')) return;
    const now = Date.now();
    setStartTime(now);
    setTierStartTimes({ 1: now });
    setScreen('challenge');
  };

  const updateAnswer = (qId, val) => setAnswers(prev => ({ ...prev, [qId]: val }));

  const getCurrentQuestions = () => currentTier <= 2 ? TIERS[currentTier - 1].questions : null;

  const nextQuestion = () => {
    const questions = getCurrentQuestions();
    if (questions && currentQ < questions.length - 1) setCurrentQ(currentQ + 1);
  };
  const prevQuestion = () => { if (currentQ > 0) setCurrentQ(currentQ - 1); };

  const goToTier = (tier) => {
    const now = Date.now();
    if (!tierEndTimes[currentTier]) setTierEndTimes(prev => ({ ...prev, [currentTier]: now }));
    if (!tierStartTimes[tier]) setTierStartTimes(prev => ({ ...prev, [tier]: now }));
    setCurrentTier(tier);
    setCurrentQ(0);
  };

  const handleSubmit = () => {
    setTierEndTimes(prev => ({ ...prev, [currentTier]: Date.now() }));
    setSubmitted(true);
    clearSavedState();
  };

  const tier1Score = scoreTier1(answers);

  // ─── Landing ────────────────────────────────────
  if (screen === 'landing') {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(145deg, #0d0d1a 0%, #1a1a2e 40%, #0f2027 100%)', padding: 20,
      }}>
        <div style={{ maxWidth: 540, width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <path d="M4 8l10-5 10 5-10 5L4 8z" fill="#00d084" opacity="0.8"/>
              <path d="M4 14l10 5 10-5" stroke="#00d084" strokeWidth="2" fill="none"/>
              <path d="M4 20l10 5 10-5" stroke="#00d084" strokeWidth="2" fill="none"/>
            </svg>
            <span style={{ color: '#fff', fontWeight: 700, fontSize: 16, letterSpacing: '-0.02em' }}>Buildkite</span>
          </div>
          <h1 style={{ fontSize: 38, fontWeight: 800, color: '#fff', lineHeight: 1.15, letterSpacing: '-0.03em', marginBottom: 16 }}>
            Engineering<br/>Trial Run
          </h1>
          <p style={{ color: '#9ca3af', fontSize: 15, lineHeight: 1.7, marginBottom: 8, maxWidth: 460 }}>
            Curious what it&apos;s like to think about problems at Buildkite? Try our engineering challenge.
          </p>
          <p style={{ color: '#6b7280', fontSize: 14, lineHeight: 1.7, marginBottom: 32, maxWidth: 460 }}>
            Three tiers of CI/CD problems — pipelines, distributed scheduling, test reliability, and systems that can&apos;t go down. Not a leetcode grind. Takes 30–45 minutes. Save your progress and come back within 7 days. AI tools are welcome.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 380 }}>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="your@email.com" onKeyDown={e => e.key === 'Enter' && handleStart()}
              style={{
                padding: '14px 16px', borderRadius: 8, border: '1px solid #333',
                background: '#111827', color: '#fff', fontSize: 15, outline: 'none', fontFamily: 'inherit',
              }} />
            <button onClick={handleStart} disabled={!email || !email.includes('@')}
              style={{
                padding: '14px 24px', borderRadius: 8, border: 'none',
                background: !email || !email.includes('@') ? '#333' : '#00d084',
                color: !email || !email.includes('@') ? '#666' : '#000',
                fontWeight: 700, fontSize: 15, cursor: !email || !email.includes('@') ? 'default' : 'pointer',
                transition: 'all 0.2s ease', fontFamily: 'inherit',
              }}>
              Start the challenge →
            </button>
          </div>
          <p style={{ color: '#4b5563', fontSize: 11, marginTop: 16, lineHeight: 1.5 }}>
            We use your email to save progress and send results. Nothing else.
          </p>
        </div>
      </div>
    );
  }

  // ─── Submitted ────────────────────────────────────
  if (submitted) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(145deg, #0d0d1a 0%, #1a1a2e 40%, #0f2027 100%)', padding: 20,
      }}>
        <div style={{ maxWidth: 500, width: '100%', textAlign: 'center' }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%', background: '#00d084',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 24px', fontSize: 28,
          }}>✓</div>
          <h1 style={{ color: '#fff', fontSize: 28, fontWeight: 800, marginBottom: 12, letterSpacing: '-0.02em' }}>Challenge submitted</h1>
          <p style={{ color: '#9ca3af', fontSize: 15, lineHeight: 1.7, marginBottom: 32 }}>
            Thanks for completing the Buildkite Engineering Trial Run. We&apos;ll review your responses and be in touch.
          </p>
          <div style={{ background: '#111827', border: '1px solid #1f2937', borderRadius: 12, padding: 24, textAlign: 'left' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div>
                <div style={{ color: '#6b7280', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Time</div>
                <div style={{ color: '#fff', fontSize: 18, fontWeight: 700 }}>{formatTime(elapsed)}</div>
              </div>
              <div>
                <div style={{ color: '#6b7280', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Tiers completed</div>
                <div style={{ color: '#fff', fontSize: 18, fontWeight: 700 }}>{currentTier}/3</div>
              </div>
            </div>
            <div>
              <div style={{ color: '#6b7280', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Auto-scored (Tier 1)</div>
              <div style={{ color: '#00d084', fontSize: 18, fontWeight: 700 }}>{tier1Score}/30</div>
            </div>
            <p style={{ color: '#4b5563', fontSize: 12, marginTop: 16, lineHeight: 1.5 }}>
              Tier 2 and 3 responses require human review. You&apos;ll hear from us within 48 hours.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ─── Challenge ────────────────────────────────────
  const questions = getCurrentQuestions();
  const currentQuestion = questions ? questions[currentQ] : null;
  const isLastQ = questions ? currentQ === questions.length - 1 : false;

  return (
    <div style={{ minHeight: '100vh', background: '#f7f8fa' }}>
      <div style={{
        background: '#fff', borderBottom: '1px solid #e5e7eb',
        padding: '12px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        position: 'sticky', top: 0, zIndex: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <svg width="22" height="22" viewBox="0 0 28 28" fill="none">
            <path d="M4 8l10-5 10 5-10 5L4 8z" fill="#00d084" opacity="0.8"/>
            <path d="M4 14l10 5 10-5" stroke="#00d084" strokeWidth="2" fill="none"/>
            <path d="M4 20l10 5 10-5" stroke="#00d084" strokeWidth="2" fill="none"/>
          </svg>
          <span style={{ fontWeight: 700, fontSize: 14, color: '#1a1a1a' }}>Engineering Trial Run</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 12, color: '#6b7280', fontFamily: "'JetBrains Mono', monospace" }}>{formatTime(elapsed)}</span>
          <span style={{ fontSize: 11, color: '#00d084', background: '#e8f5e9', padding: '4px 10px', borderRadius: 12, fontWeight: 600 }}>Saved</span>
        </div>
      </div>

      <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '0 24px', display: 'flex', gap: 0, overflowX: 'auto' }}>
        {TIERS.map(tier => (
          <button key={tier.id} onClick={() => tier.id <= currentTier && goToTier(tier.id)}
            style={{
              padding: '12px 20px', border: 'none', background: 'none', fontSize: 13, fontFamily: 'inherit',
              fontWeight: currentTier === tier.id ? 700 : 400,
              color: currentTier === tier.id ? '#00d084' : tier.id > currentTier ? '#ccc' : '#555',
              borderBottom: currentTier === tier.id ? '2px solid #00d084' : '2px solid transparent',
              cursor: tier.id <= currentTier ? 'pointer' : 'default',
              transition: 'all 0.15s ease', whiteSpace: 'nowrap',
            }}>
            Tier {tier.id}: {tier.name}
          </button>
        ))}
      </div>

      <div style={{ maxWidth: 680, margin: '0 auto', padding: '32px 24px' }}>
        {currentTier <= 2 && currentQuestion && (
          <div>
            <div style={{ fontSize: 11, color: '#00d084', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>
              Question {currentQ + 1} of {questions.length} · {currentQuestion.points} points
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: '#1a1a1a', marginBottom: 8, letterSpacing: '-0.01em' }}>
              {currentQuestion.title}
            </h2>
            <p style={{ fontSize: 14, color: '#555', lineHeight: 1.7, marginBottom: 24, whiteSpace: 'pre-line' }}>
              {currentQuestion.description}
            </p>
            <QuestionRenderer question={currentQuestion} answer={answers[currentQuestion.id]} onChange={val => updateAnswer(currentQuestion.id, val)} />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 32, gap: 12 }}>
              <button onClick={prevQuestion} disabled={currentQ === 0}
                style={{
                  padding: '10px 20px', borderRadius: 8, border: '1px solid #e0e0e0',
                  background: '#fff', fontSize: 13, cursor: currentQ === 0 ? 'default' : 'pointer',
                  opacity: currentQ === 0 ? 0.4 : 1, fontFamily: 'inherit',
                }}>← Previous</button>
              <div style={{ display: 'flex', gap: 8 }}>
                {isLastQ && currentTier < 3 && (
                  <button onClick={() => goToTier(currentTier + 1)}
                    style={{ padding: '10px 20px', borderRadius: 8, border: 'none', background: '#00d084', color: '#000', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
                    Next tier →
                  </button>
                )}
                {isLastQ && (
                  <button onClick={handleSubmit}
                    style={{ padding: '10px 20px', borderRadius: 8, border: '1px solid #e0e0e0', background: '#fff', fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
                    Submit now
                  </button>
                )}
                {!isLastQ && (
                  <button onClick={nextQuestion}
                    style={{ padding: '10px 20px', borderRadius: 8, border: 'none', background: '#00d084', color: '#000', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
                    Next →
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {currentTier === 3 && (
          <div>
            <div style={{ fontSize: 11, color: '#00d084', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Tier 3 · 30 points</div>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: '#1a1a1a', marginBottom: 8, letterSpacing: '-0.01em' }}>The Build</h2>
            <p style={{ fontSize: 14, color: '#555', lineHeight: 1.7, marginBottom: 24 }}>
              Choose one coding task. AI assistance is welcome — we&apos;re evaluating judgment, not recall.
            </p>
            <Tier3Choice options={TIER3_OPTIONS} chosen={tier3Choice} onChoose={setTier3Choice}
              answer={answers[tier3Choice]} onChange={val => updateAnswer(tier3Choice, val)} />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 32 }}>
              <button onClick={() => goToTier(2)}
                style={{ padding: '10px 20px', borderRadius: 8, border: '1px solid #e0e0e0', background: '#fff', fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
                ← Back to Tier 2
              </button>
              <button onClick={handleSubmit}
                style={{ padding: '10px 20px', borderRadius: 8, border: 'none', background: '#00d084', color: '#000', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
                Submit challenge →
              </button>
            </div>
          </div>
        )}

        {currentTier <= 2 && questions && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 32 }}>
            {questions.map((q, i) => (
              <button key={q.id} onClick={() => setCurrentQ(i)}
                style={{
                  width: i === currentQ ? 24 : 8, height: 8, borderRadius: 4, border: 'none',
                  background: answers[q.id] ? '#00d084' : i === currentQ ? '#999' : '#ddd',
                  cursor: 'pointer', transition: 'all 0.2s ease', padding: 0,
                }} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
