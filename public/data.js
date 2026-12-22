export const AFFIRMATIONS = [
  'You do not have to carry everything perfectly to deserve rest, care, and gentleness today.',
  'Your nervous system is not broken—it is responding to everything you have been holding.',
  'Saying no to what drains you is saying yes to your steadiness and health.',
  'Fluctuating energy is part of being human, not a personal failure.',
  'You are allowed to take up space, ask for support, and move at a humane pace.',
  'Rest is not something you earn after burnout; it is part of staying whole.',
  'Notice what feels heavy today without turning it into a verdict about your worth.'
];

export const MOODS = [
  'Grounded',
  'Hopeful',
  'Grateful',
  'Tender',
  'Anxious',
  'Overwhelmed',
  'Exhausted',
  'Irritable',
  'Sad',
  'Foggy',
  'Numb',
  'Proud'
];

export const ENERGY_LABELS = {
  1: '1 / 5 — Depleted',
  2: '2 / 5 — Low & Slow',
  3: '3 / 5 — Steady',
  4: '4 / 5 — Energized',
  5: '5 / 5 — Vibrant'
};

export const PHASE_LABELS = {
  general: 'General',
  menstrual: 'Menstrual',
  follicular: 'Follicular',
  ovulatory: 'Ovulatory',
  luteal: 'Luteal / PMS',
  perimenopause: 'Perimenopause',
  postpartum: 'Postpartum'
};

export const BREATH_PATTERNS = {
  sigh: {
    name: 'Physiological Sigh',
    guidance: 'Two gentle inhales through your nose (the second tops off the lungs), followed by one long, unhurried exhale.',
    steps: [
      { cue: 'Inhale', seconds: 2, cls: 'phase-inhale', note: 'Breathe in through your nose...' },
      { cue: 'Top-Up Inhale', seconds: 1, cls: 'phase-inhale2', note: 'One short second sip of air...' },
      { cue: 'Long Exhale', seconds: 6, cls: 'phase-exhale', note: 'Sigh out slowly through your mouth...' }
    ]
  },
  '478': {
    name: '4-7-8 Restorative',
    guidance: 'Lengthening your exhale activates the parasympathetic brake—helpful for racing evening thoughts.',
    steps: [
      { cue: 'Inhale', seconds: 4, cls: 'phase-inhale', note: 'Inhale quietly through your nose...' },
      { cue: 'Soft Hold', seconds: 7, cls: 'phase-hold', note: 'Rest gently at the top without straining...' },
      { cue: 'Slow Exhale', seconds: 8, cls: 'phase-exhale', note: 'Exhale smoothly and release your shoulders...' }
    ]
  },
  box: {
    name: 'Box Breath (4-4-4-4)',
    guidance: 'Even, rhythmic counts bring clarity and grounding when everything feels urgent at once.',
    steps: [
      { cue: 'Inhale', seconds: 4, cls: 'phase-inhale', note: 'Breathe in steadily...' },
      { cue: 'Hold', seconds: 4, cls: 'phase-hold', note: 'Pause gently...' },
      { cue: 'Exhale', seconds: 4, cls: 'phase-exhale', note: 'Breathe out evenly...' },
      { cue: 'Rest Empty', seconds: 4, cls: 'phase-exhale', note: 'Pause before the next breath...' }
    ]
  },
  coherent: {
    name: 'Coherent (5-5)',
    guidance: 'A smooth, balanced five-second rhythm that supports heart-rate variability and calm focus.',
    steps: [
      { cue: 'Inhale', seconds: 5, cls: 'phase-inhale', note: 'Smooth, unhurried inhale...' },
      { cue: 'Exhale', seconds: 5, cls: 'phase-exhale', note: 'Smooth, unhurried exhale...' }
    ]
  }
};

export const GROUNDING_STEPS = [
  { count: 5, sense: 'Things you can see', placeholder: 'e.g., light on the wall, a mug, plant leaves...' },
  { count: 4, sense: 'Things you can physically feel', placeholder: 'e.g., chair supporting your back, feet on the floor...' },
  { count: 3, sense: 'Sounds you can hear', placeholder: 'e.g., distant traffic, hum of a fan, your breath...' },
  { count: 2, sense: 'Scents you notice (or favorite smells)', placeholder: 'e.g., tea, soap, fresh air...' },
  { count: 1, sense: 'Kind anchor or taste right now', placeholder: 'e.g., sip of water, hand over heart...' }
];

export const SOMATIC_AREAS = [
  { id: 'jaw', title: 'Jaw & Tongue', cue: 'Unclench your back teeth and let your tongue rest softly from the roof of your mouth.' },
  { id: 'shoulders', title: 'Neck & Shoulders', cue: 'Drop your shoulders two inches away from your ears on your next exhale.' },
  { id: 'hands', title: 'Hands & Wrists', cue: 'Open your palms face-up in your lap and soften your fingers.' },
  { id: 'belly', title: 'Belly & Hips', cue: 'Let your belly soften—no need to hold it in while you breathe.' }
];

export const SYMPTOM_SIGNALS = [
  'Emotional sensitivity',
  'Brain fog',
  'Sleep disruption',
  'Fatigue / low stamina',
  'Anxiety spike',
  'Irritability / short fuse',
  'Cramps or body aches',
  'Headache / tension',
  'Hot flash / temperature shift',
  'Calm clarity',
  'Steady mood',
  'Strong energy'
];

export const PHASE_GUIDES = {
  menstrual: {
    label: 'Menstrual',
    badge: 'Days 1–5 · Rest & Reset',
    biology: 'Estrogen and progesterone are at their lowest baseline. Lower energy and an inward pull are physiologically normal—not laziness.',
    care: [
      'Lower non-essential expectations and protect quiet recovery windows.',
      'Prioritize warm nourishment, hydration, iron-rich foods, and gentle movement.',
      'Notice if self-criticism shows up when energy dips—reframe rest as maintenance.'
    ]
  },
  follicular: {
    label: 'Follicular',
    badge: 'Rising Estrogen · Fresh Bandwidth',
    biology: 'Gradually rising estrogen often supports clearer focus, cognitive flexibility, and easier emotional regulation.',
    care: [
      'Great window for planning, tackling deferred admin tasks, or setting up supportive routines.',
      'Build gentle buffers into your calendar now for lower-energy days later in the month.',
      'Notice what habits feel effortless right now so you can scale them down kindly later.'
    ]
  },
  ovulatory: {
    label: 'Ovulatory',
    badge: 'Peak Estrogen · Connection',
    biology: 'Estrogen peaks around ovulation, often boosting verbal fluency and sociability—though some women feel mid-cycle anxiety or physical sensitivity.',
    care: [
      'Good time for meaningful conversations, collaboration, or advocating for your needs.',
      'Watch out for over-committing your future self when your energy feels high today.',
      'Stay hydrated and honor any subtle fatigue or sensory overload.'
    ]
  },
  luteal: {
    label: 'Luteal / PMDD',
    badge: 'Progesterone Shift · Heightened Sensitivity',
    biology: 'After ovulation, progesterone rises and then both hormones drop sharply before bleeding. For many women—especially those with PMS or PMDD—neurotransmitter sensitivity (serotonin/GABA) can heighten anxiety, irritability, rejection sensitivity, or tearfulness.',
    care: [
      'Avoid making major self-judgments during late-luteal low moods—remember the biological lens.',
      'Steady blood sugar with regular protein/complex carbs and protect sleep fiercely.',
      'If severe mood drops recur cyclically before your period, bring 2–3 months of pattern logs to an OB-GYN or psychiatrist to discuss PMDD support.'
    ]
  },
  perimenopause: {
    label: 'Perimenopause / Menopause',
    badge: 'Hormonal Transition · Neuroendocrine Shift',
    biology: 'Unpredictable estrogen fluctuations during perimenopause can directly affect sleep architecture, anxiety, word-finding (brain fog), temperature regulation, and mood—even years before periods stop.',
    care: [
      'Track sleep disruption, anxiety spikes, and brain fog together so you have objective data for a menopause-informed clinician.',
      'Prioritize nervous-system cooling (slow exhale breathing, breath-led pauses, cool sleep environment).',
      'Remember: sudden anxiety or cognitive fog in your late 30s–50s is often treatable biology, not "losing your edge."'
    ]
  },
  postpartum: {
    label: 'Postpartum / Matrescence',
    badge: 'Identity & Hormonal Recalibration',
    biology: 'Postpartum brings the steepest hormonal drop in human biology alongside profound sleep fragmentation and identity transition (matrescence). Intrusive thoughts, rage, tearfulness, or numbness are common—and treatable.',
    care: [
      'Protect at least one uninterrupted block of sleep or hands-free rest whenever possible.',
      'Intrusive scary thoughts are a well-documented symptom of perinatal anxiety/OCD—not a reflection of who you are as a mother.',
      'Reach out early to Postpartum Support International (1-800-944-4773) or the Maternal Mental Health Hotline (1-833-852-6262).'
    ]
  },
  general: {
    label: 'General Rhythm',
    badge: 'Everyday Nervous System Care',
    biology: 'Even without tracking a menstrual cycle, sleep quality, stress hormones (cortisol), light exposure, nutrition, and invisible caregiving load shape daily emotional resilience.',
    care: [
      'Notice your highest-clarity hours versus your afternoon or evening depletion windows.',
      'Pair demanding emotional or cognitive tasks with short somatic resets.',
      'Review your weekly log to spot what reliably restores your steadiness.'
    ]
  }
};

export const PROMPT_THEMES = {
  load: {
    label: 'Mental Load & Burnout',
    prompts: [
      'What invisible responsibility am I carrying today that does not have to belong solely to me?',
      'If I lowered my standard from "flawless" to "good enough for a human" on one task today, what would shift?',
      'Where am I mistaking exhaustion for a personal shortcoming?'
    ]
  },
  boundaries: {
    label: 'Boundaries & People-Pleasing',
    prompts: [
      'Where did I say yes out of guilt when my body wanted to say no—and what small boundary can I honor next?',
      'Whose discomfort am I trying to prevent at the expense of my own peace?',
      'What is one honest, kind sentence I wish I could say without over-explaining?'
    ]
  },
  compassion: {
    label: 'Self-Compassion',
    prompts: [
      'If my closest friend felt exactly the way I feel right now, what warm words would I offer her?',
      'What quiet strength got me through this week that I have not acknowledged yet?',
      'What part of me needs reassurance rather than criticism today?'
    ]
  },
  body: {
    label: 'Body & Hormonal Kindness',
    prompts: [
      'What is my body asking for right now—rest, warmth, nourishment, movement, or stillness?',
      'How can I speak to my body today as an ally rather than a project to fix?',
      'When did I last feel genuinely comfortable or at ease in my physical space?'
    ]
  },
  transitions: {
    label: 'Life Transitions & Identity',
    prompts: [
      'What role or expectation have I outgrown, and what feels truer to who I am becoming?',
      'What grief and what hope are sitting side by side in this chapter of my life?',
      'What would support look like if I didn\'t have to prove I could do it all alone?'
    ]
  }
};

export const THINKING_TRAPS = [
  'Perfectionism / "Shoulds"',
  'All-or-Nothing Thinking',
  'Mind Reading',
  'Catastrophizing',
  'Over-Responsibility',
  'Emotional Reasoning'
];

export const BOUNDARY_SCRIPTS = [
  {
    id: 'work-cap',
    category: 'Work',
    title: 'Protecting Bandwidth Without Over-Apologizing',
    context: 'When asked to absorb urgent extra work on an already full plate.',
    script: 'I want to give my current priorities the attention they need, so I don\'t have capacity to take this on before Thursday. Which item would you like me to pause if this needs to move first?'
  },
  {
    id: 'partner-load',
    category: 'Home & Load',
    title: 'Sharing the Invisible Mental Load',
    context: 'Transitioning from "asking for favors" to shared ownership of recurring tasks.',
    script: 'Holding both the planning and the reminders for our week is burning me out. Can we pick two areas—like school forms and weeknight groceries—that you fully own from noticing through completion?'
  },
  {
    id: 'social-rest',
    category: 'Social',
    title: 'Declining Plans When Depleted',
    context: 'Honoring low emotional or hormonal bandwidth with warmth.',
    script: 'I care about you and was really looking forward to catching up, and I\'m also running on empty tonight. I need to rest so I can be present—can we reschedule for next weekend?'
  },
  {
    id: 'family-advice',
    category: 'Family',
    title: 'Gently Stopping Unsolicited Opinions',
    context: 'When family critiques your choices, body, career, or parenting.',
    script: 'I know you share that because you care about me. Right now I\'m not looking for advice on this—I\'d really appreciate your support while I handle it in the way that fits my life.'
  },
  {
    id: 'medical-advocacy',
    category: 'Healthcare',
    title: 'Advocating When Symptoms Are Dismissed',
    context: 'Standing firm at a doctor\'s visit for pain, PMDD, postpartum, or perimenopause symptoms.',
    script: 'These symptoms are significantly disrupting my daily life and sleep—here is my written log from the past few weeks. If we aren\'t investigating or treating this today, could you document that in my chart and share what our next differential step would be?'
  },
  {
    id: 'caregiving-pause',
    category: 'Home & Load',
    title: 'Taking a 20-Minute Nervous System Pause',
    context: 'When sensory overload or caregiver burnout peaks.',
    script: 'My nervous system is overloaded right now and I want to show up calmly. I\'m taking 20 quiet minutes in the other room to reset, and I\'ll be right back at 7:30.'
  }
];

export function createStarterState() {
  const now = Date.now();
  const day = 86400000;
  return {
    lifeStage: 'cycle',
    checkins: [
      {
        id: 'seed-1',
        createdAt: new Date(now - day * 2).toISOString(),
        moods: ['Overwhelmed', 'Exhausted'],
        energy: 2,
        nervousState: 'overwhelmed',
        phase: 'luteal',
        note: 'Back-to-back meetings and poor sleep; stepped outside for 10 minutes.'
      },
      {
        id: 'seed-2',
        createdAt: new Date(now - day).toISOString(),
        moods: ['Tender', 'Grounded'],
        energy: 3,
        nervousState: 'tender',
        phase: 'luteal',
        note: 'Said no to an extra evening errand and went to bed earlier.'
      },
      {
        id: 'seed-3',
        createdAt: new Date(now - 3600000 * 3).toISOString(),
        moods: ['Hopeful', 'Grounded'],
        energy: 4,
        nervousState: 'regulated',
        phase: 'menstrual',
        note: 'Slower morning with warm tea helped steady my chest.'
      }
    ],
    rhythmLogs: [
      {
        id: 'rseed-1',
        createdAt: new Date(now - day).toISOString(),
        phase: 'luteal',
        signals: ['Emotional sensitivity', 'Sleep disruption', 'Brain fog'],
        note: 'Lowered afternoon commitments and drank chamomile tea.'
      }
    ],
    journal: [
      {
        id: 'jseed-1',
        type: 'reframe',
        createdAt: new Date(now - day).toISOString(),
        theme: 'CBT Reframe',
        heavy: 'I am falling behind on everything because I had to cancel dinner plans.',
        traps: ['Perfectionism / "Shoulds"', 'All-or-Nothing Thinking'],
        kind: 'Listening to my exhaustion prevented a bigger burnout spiral. My friends care about my wellbeing, not a perfect attendance record.'
      }
    ],
    mentalLoad: [
      { id: 'lseed-1', text: 'Send reply to doctor portal', bucket: 'today', done: false },
      { id: 'lseed-2', text: 'Reorganize linen closet', bucket: 'wait', done: false },
      { id: 'lseed-3', text: 'Coordinate weekend grocery run', bucket: 'delegate', done: false },
      { id: 'lseed-4', text: 'Handmade themed snacks for every event', bucket: 'letgo', done: false }
    ],
    carePlan: {
      signals: 'Clenching my jaw, feeling teary over small friction, scrolling late at night instead of sleeping.',
      anchors: '3 rounds of physiological sigh, warm shower, stepping onto the porch for fresh air.',
      people: '',
      professionals: ''
    }
  };
}
