/**
 * Research-backed trauma-informed safety datasets for Solace.
 * Zero external dependencies. Local-first, non-clinical, agency-centered voice.
 */

function svgDataUri(svgMarkup) {
  return `data:image/svg+xml,${encodeURIComponent(svgMarkup)}`;
}

// Neutral disguise presets — MUST NEVER contain the application name anywhere.
export const DISGUISE_PRESETS = [
  {
    id: 'work-notes',
    label: 'Work Notes & Drafts',
    title: 'Weekly Project Notes — Draft',
    coverHeading: 'Weekly Project Notes — Draft',
    coverSubtext: 'Local scratchpad · Last edited just now',
    coverLines: [
      'Q3 timeline check-in: confirm milestone dates and share updated spreadsheet before Thursday afternoon.',
      'Follow up with operations regarding room booking, agenda distribution, and slide deck formatting.',
      'Archive completed invoices in the shared accounting folder and review quarterly supply inventory.',
      'Draft brief summary of upcoming team priorities for Monday morning standup.'
    ],
    faviconSvgDataUri: svgDataUri(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#4A5D6A"/><path d="M9 10h14M9 16h14M9 22h9" stroke="#F8FAFC" stroke-width="2.5" stroke-linecap="round"/></svg>'
    ),
    exitUrl: 'https://www.weather.gov',
    exitLabel: 'National Weather Service'
  },
  {
    id: 'local-weather',
    label: 'Local Weather & Forecast',
    title: '7-Day Weather & Air Quality',
    coverHeading: 'Local Forecast & Seasonal Outlook',
    coverSubtext: 'Partly cloudy · Mild breeze · Air quality index: Good',
    coverLines: [
      'Today: High 68°F / Low 54°F. Light morning cloud cover clearing to mild afternoon sun.',
      'Tonight: Calm winds from the southwest at 5 mph. Low chance of light overnight mist.',
      'Tomorrow: Mostly sunny with comfortable humidity and crisp evening temperatures.',
      'Extended Outlook: Seasonal averages continuing through the weekend with light rain possible Sunday.'
    ],
    faviconSvgDataUri: svgDataUri(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#3B6E8C"/><circle cx="13" cy="13" r="5" fill="#F6D57A"/><path d="M11 22h11a4 4 0 0 0 0-8 5 5 0 0 0-9.6-1.5A3.5 3.5 0 0 0 11 22Z" fill="#F8FAFC"/></svg>'
    ),
    exitUrl: 'https://www.weather.gov',
    exitLabel: 'National Weather Service'
  },
  {
    id: 'everyday-recipes',
    label: 'Everyday Recipe Notes',
    title: 'Simple Weeknight Pantry Recipes',
    coverHeading: 'Weeknight Pantry & Tea Notes',
    coverSubtext: '20-minute staples · Saved kitchen notes',
    coverLines: [
      'Lemon Herb Pasta: Simmer olive oil, two cloves garlic, lemon zest, and black pepper; toss with warm pasta and parsley.',
      'Roasted Carrots & Thyme: Coat sliced carrots in olive oil and pinch of sea salt; roast at 400°F for 25 minutes.',
      'Evening Oat Milk Tea: Steep chamomile and lemon balm for 6 minutes; stir in warm oat milk, cinnamon, and a touch of honey.',
      'Grocery reminders: rolled oats, lemons, fresh spinach, sourdough bread, and green lentils.'
    ],
    faviconSvgDataUri: svgDataUri(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#6B705C"/><path d="M8 15h16a8 8 0 0 1-16 0Z" fill="#FAF7F2"/><path d="M13 10c0-1.5 1-2.5 1-4M19 10c0-1.5 1-2.5 1-4" stroke="#FAF7F2" stroke-width="2" stroke-linecap="round"/></svg>'
    ),
    exitUrl: 'https://www.weather.gov',
    exitLabel: 'National Weather Service'
  },
  {
    id: 'reading-list',
    label: 'Reading List & Library Holds',
    title: 'Library Holds & Reading Notes',
    coverHeading: 'Library Holds & Essay Queue',
    coverSubtext: 'Personal reading log · Non-fiction & essays',
    coverLines: [
      'Currently reading: Braiding Sweetgrass — chapters on reciprocity and seasonal ecology.',
      'Library hold ready for pickup: The Art of Noticing (due back in 14 days).',
      'Weekend essay list: Urban tree canopies, public library architecture, and slow cooking traditions.',
      'Note to return two hardcover books before Friday afternoon.'
    ],
    faviconSvgDataUri: svgDataUri(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#5A5366"/><path d="M9 8h11a3 3 0 0 1 3 3v13H11a2 2 0 0 0-2 2V8Z" fill="#FAF7F2"/></svg>'
    ),
    exitUrl: 'https://en.wikipedia.org/wiki/Main_Page',
    exitLabel: 'Wikipedia'
  }
];

export const ACUTE_RESET_FLOW = {
  title: 'Something Just Happened — 90-Second Reset',
  subtitle:
    'You do not have to explain, decide, or type anything right now. Let your nervous system settle first, one quiet step at a time.',
  validationNote:
    'If you froze, went quiet, smiled politely, or felt your hands shake, your nervous system did its job to keep you safe. Research shows about 70% of women experience involuntary freezing under threat—freezing or fawning is a brainstem survival reflex, never weakness or consent.',
  steps: [
    {
      id: 'validate-reflex',
      title: '1. Un-Blame the Survival Reflex',
      durationSec: 15,
      cue: 'Place both feet flat on the floor and silently remind yourself: "My body reacted to protect me. I am allowed to pause right here."',
      somaticAction:
        'Press your heels gently into the ground and drop your shoulders two inches away from your ears.',
      reducedMotionNote:
        'Take three unhurried breaths at your own pace while reading this reminder—no moving timer needed.'
    },
    {
      id: 'cyclic-sigh',
      title: '2. Cyclic Sighing (Vagal Brake)',
      durationSec: 30,
      cue: 'Inhale gently through your nose, take one short second top-up sip of air at the top, then sigh out slowly through your mouth for twice as long.',
      somaticAction:
        'Repeat 3 to 4 slow cyclic sighs. Extended exhalations send a direct physical signal to slow your heart rate.',
      reducedMotionNote:
        'Follow the simple count quietly in your mind: inhale (2) · top-up sip (1) · long soft exhale (6).'
    },
    {
      id: 'tipp-cool-release',
      title: '3. Cool Temperature & Adrenaline Release (TIPP)',
      durationSec: 25,
      cue: 'If cool water or a cold glass is nearby, press it to your wrists, cheekbones, or splash your face to activate your body’s natural calming reflex.',
      somaticAction:
        'Unclench your back teeth, soften your tongue, and gently shake out your hands for five seconds to discharge leftover adrenaline.',
      reducedMotionNote:
        'Hold a cool object or press your palms together firmly for 5 seconds, then release completely.'
    },
    {
      id: 'room-orienting',
      title: '4. 5-4-3-2-1 Safety Orienting',
      durationSec: 20,
      cue: 'Slowly turn your head to look around your space. Notice exits, light, solid walls, and three ordinary objects that confirm you are in this moment now.',
      somaticAction:
        'Name quietly to yourself: 3 things you see, 2 textures you can touch, and 1 steady sound nearby.',
      reducedMotionNote:
        'Let your gaze rest softly on one neutral, reassuring object in the room until your breath feels steadier.'
    }
  ],
  postActions: [
    {
      id: 'post-log',
      label: 'Log 3 factual details while fresh',
      description: 'Save a quiet, timestamped reality anchor—observable facts only, while details are clear.',
      targetAction: 'log'
    },
    {
      id: 'post-scripts',
      label: 'Open safe-exit & de-escalation scripts',
      description: 'Borrow calm, pre-written language so you do not have to improvise through adrenaline.',
      targetAction: 'scripts'
    },
    {
      id: 'post-breathe',
      label: 'Stay with slow breathing a bit longer',
      description: 'Continue with the unhurried breathing pacer if your chest or pulse still feels elevated.',
      targetAction: 'breathe'
    },
    {
      id: 'post-rest',
      label: 'Permission to step away & rest',
      description: 'You do not owe anyone an immediate reply, explanation, or polite performance right now.',
      targetAction: 'rest'
    }
  ]
};

export const ARMOR_CHECKIN_DATA = {
  title: 'Set Down the Armor',
  subtitle:
    'Moving through streets, workplaces, and online spaces requires invisible "safety work." Name what you carried today—no streaks, no guilt—and let your body come off watch.',
  loadTags: [
    { id: 'commute-alert', label: 'Commuted or walked on high alert' },
    { id: 'route-clothing', label: 'Altered my route, timing, or clothes for safety' },
    { id: 'public-intrusion', label: 'Fended off unwanted comments, staring, or following' },
    { id: 'workplace-guard', label: 'Managed workplace hostility, dismissal, or tone-policing' },
    { id: 'digital-vigilance', label: 'Muted, blocked, or braced for unwanted messages' },
    { id: 'freeze-fawn', label: 'Smiled, froze, or smoothed things over to stay safe' },
    { id: 'home-eggshells', label: 'Walked on eggshells to keep the peace at home' },
    { id: 'somatic-bracing', label: 'Carried jaw, shoulder, or stomach tension all day' }
  ],
  releasePrompts: [
    'Unclench your back teeth, drop your tongue from the roof of your mouth, and let one slow exhale fall all the way down.',
    'Check that you are physically safe right now—and tell your shoulders they are officially off duty for the next twenty minutes.',
    'Place one hand on your sternum and one on your belly; notice the warmth of your own steady presence.',
    'Roll your shoulders back once, open your palms face-up, and release any phantom keys or tension you were gripping.',
    'Turn notifications face-down for 15 minutes; no message deserves access to your nervous system tonight.',
    'Drink a glass of cool or warm water slowly—signaling to your body that the rush is over.'
  ],
  fierceCompassionPrompts: [
    'Hypervigilance is not a personality flaw—it is an intelligent adaptation to living in spaces that ask women to do constant safety work.',
    'If you froze, stayed quiet, or kept the peace today, you were protecting yourself. Survival reflexes never deserve self-punishment.',
    'Your anger, exhaustion, or unease is accurate information about a boundary that was crossed—not "overreacting."',
    'Millions of women carry this exact invisible load today. You are not weak, broken, or alone for feeling tired by it.',
    'Self-compassion is not dropping your guard blindly; it is fierce solidarity with yourself so you do not turn the world’s harshness inward.',
    'You are allowed to take up space, change your mind, and choose rest even when the world has not yet become fair.'
  ]
};

export const PATTERN_DECODER_DOMAINS = [
  {
    id: 'darvo-gaslighting',
    title: 'DARVO & Gaslighting',
    contentWarning:
      'Contains calm descriptions of emotional manipulation, memory doubt, and blame reversal.',
    summary:
      'When you bring up a real hurt or crossed boundary, the conversation somehow flips until you are defending your sanity, your tone, or your right to feel upset. Researchers call this pattern DARVO: Deny, Attack, and Reverse Victim and Offender.',
    examples: [
      'Flatly denying something you clearly witnessed or insisting "you’re remembering it wrong" or "making it up."',
      'Derailing from what happened to attack how you said it ("I can’t talk to you when you’re this emotional / hysterical").',
      'Turning your boundary into proof that you are the cruel or "abusive" one, leaving you apologizing after bringing up a concern.',
      'Weaponizing stereotypes about hormones, stress, or mental health to undermine your credibility with friends, HR, or doctors.'
    ],
    bodySignals: [
      'A sudden dense mental fog right after a conversation that felt clear five minutes earlier.',
      'Compulsive replaying of texts or conversations trying to prove to yourself you aren’t imagining things.',
      'A sinking feeling in your stomach before raising even a small, reasonable need.'
    ],
    realityAnchor:
      'Naming DARVO breaks its spell. Discomfort about your tone does not erase the original harm, and confusion is often a symptom of manipulation—not proof that your memory is unreliable.',
    gentleNextSteps: [
      'Write down 2–3 verbatim facts right after an interaction in your private Reality-Anchor log before self-doubt sets in.',
      'Step out of circular debates where your reality is being litigated—you do not need someone’s permission for your perception to be true.',
      'Reality-check privately with one grounded friend, therapist, or confidential helpline advocate.'
    ]
  },
  {
    id: 'boundary-testing',
    title: 'Boundary Testing & Love-Bombing Cycles',
    contentWarning:
      'Contains descriptions of escalating boundary pushing, guilt-tripping, and hot-and-cold relational cycles.',
    summary:
      'Healthy care respects a small "no" the first time. Predatory or coercive dynamics often test minor limits early—using charm, sulking, guilt, or sudden intensity—to learn how far they can push before you stop holding the line.',
    examples: [
      'Ignoring a polite "no" and asking repeatedly, joking it off, or sulking until you give in to end the tension.',
      'Rushing intimacy or making sweeping promises early on ("love-bombing"), then using that intensity to demand fast trust or exceptions.',
      'Grand apologies or gifts after a violation that skip accountability and expect immediate forgiveness.',
      'Punishing a clear boundary with cold silence, passive aggression, or subtle sabotage.'
    ],
    bodySignals: [
      'Feeling oddly guilty or selfish immediately after expressing a simple preference.',
      'Bracing for someone’s mood to drop whenever you say you are tired, busy, or unavailable.',
      'Feeling whiplash between intense warmth and sudden coldness.'
    ],
    realityAnchor:
      'Notice how someone responds to a gentle "no"—that response tells you far more than how charming they are when everything goes their way.',
    gentleNextSteps: [
      'Hold one small, low-stakes boundary and observe the reaction calmly without over-explaining.',
      'Use brief, pre-written boundary scripts when brain fog or guilt makes it hard to think in the moment.',
      'Give yourself permission to slow the pace of any relationship that feels rushed or disorienting.'
    ]
  },
  {
    id: 'isolation-control',
    title: 'Isolation & Everyday Micro-Regulation',
    contentWarning:
      'Contains descriptions of social isolation, monitoring, and gradual restriction of independence.',
    summary:
      'Coercive control rarely starts with dramatic rules; it often builds through quiet friction that makes seeing friends, resting, or making independent choices feel exhausting until your world gradually shrinks.',
    examples: [
      'Picking fights right before you see friends, family, or attend work events so it feels easier to just stay home.',
      'Subtle criticism of your closest allies ("they don’t really have your back" or "they’re a bad influence").',
      'Monitoring how long errands take, expecting constant check-ins, or questioning what you wore and who you spoke to.',
      'Editing what you share with loved ones because you dread managing someone’s reaction afterward.'
    ],
    bodySignals: [
      'Quietly shrinking your calendar or hobbies to avoid tension or interrogation.',
      'A knot in your chest when your phone buzzes while you are out with friends.',
      'Feeling lonely even when you are rarely physically alone.'
    ],
    realityAnchor:
      'Healthy connection expands your life and welcomes your friendships. Shrinking your world to keep someone else calm is a sign of control, not closeness.',
    gentleNextSteps: [
      'Keep at least one quiet, steady lifeline open with a friend, relative, or colleague you trust.',
      'Notice small areas where you have started self-censoring—just noticing without judgment restores clarity.',
      'Explore the Personal Safety Plan builder at your own pace if you want a discreet code word or backup plan.'
    ]
  },
  {
    id: 'financial-reproductive',
    title: 'Financial & Reproductive Coercion',
    contentWarning:
      'Contains descriptions of economic restriction, work sabotage, and interference with reproductive autonomy.',
    summary:
      'Autonomy over your money, work, and body is foundational to safety. Research shows economic abuse appears in nearly all coercive domestic situations, and reproductive coercion is often hidden behind claims of "care" or "commitment."',
    examples: [
      'Discouraging you from working, sabotaging interviews or childcare, or creating crises before important workdays.',
      'Controlling access to shared bank accounts, demanding receipts for basic purchases, or pressuring debt in your name.',
      'Interfering with contraception—hiding pills, tampering with or removing condoms without consent, or blocking clinic appointments.',
      'Pressuring, guilting, or threatening you around pregnancy decisions rather than respecting your bodily autonomy.'
    ],
    bodySignals: [
      'Feeling trapped or panicked when thinking about independent living expenses or medical choices.',
      'Hiding small personal purchases or appointments to avoid scrutiny or anger.',
      'Feeling that your body or paycheck no longer fully belongs to you.'
    ],
    realityAnchor:
      'Economic and bodily autonomy are basic human rights—not luxuries you have to negotiate for. Feeling stuck because of money or health barriers is a structural trap, never a personal failure.',
    gentleNextSteps: [
      'If it is safe to do so, quietly gather knowledge about your own accounts, credit, and personal documents without announcing changes.',
      'Clinicians and confidential domestic-violence advocates can discuss discreet contraception options and economic safety planning.',
      'Remember: take steps on your timeline—safety planning comes before any abrupt confrontation.'
    ]
  },
  {
    id: 'digital-coercion',
    title: 'Digital Coercion, Surveillance & Tech Abuse',
    contentWarning:
      'Contains descriptions of phone monitoring, location tracking, relentless messaging, and online intimidation.',
    summary:
      'Everyday tools—shared cloud accounts, location apps, smart home devices, and messaging platforms—can be turned into 24/7 surveillance or intimidation when someone refuses to respect digital boundaries.',
    examples: [
      'Demanding passcodes, reading private messages, or framing 24/7 location sharing as proof of loyalty ("if you have nothing to hide...").',
      'Relentless texting, calling, or jumping across platforms (including payment apps or burner numbers) after you asked for space or blocked them.',
      'Using shared Apple ID / Google accounts, smart doorbells, cameras, or Bluetooth trackers to monitor your movements.',
      'Threatening to share private photos, impersonating you online, or encouraging pile-ons to intimidate or silence you.'
    ],
    bodySignals: [
      'Startling whenever a notification chimes or feeling watched even in private spaces.',
      'Deleting ordinary texts or browser tabs out of fear of how they might be twisted.',
      'Exhaustion from feeling like there is no truly private corner left.'
    ],
    realityAnchor:
      'Privacy is not secrecy or betrayal—every adult has the right to private thoughts, unmonitored devices, and uninterrupted rest.',
    gentleNextSteps: [
      'Before changing passwords or turning off tracking, read the Safety-Timing Warning in the Digital Hygiene tab so changes do not unexpectedly escalate risk.',
      'If you suspect device monitoring, consider planning sensitive steps from a trusted friend’s device or public library computer.',
      'Explore the Verified Crisis & Takedown Hub for confidential tech-abuse specialists and rapid image-removal tools.'
    ]
  }
];

export const INCIDENT_CONTEXT_TAGS = [
  { id: 'street-transit', label: 'Street & Public Transit' },
  { id: 'workplace', label: 'Workplace & Career' },
  { id: 'intimate-home', label: 'Intimate Partner & Home' },
  { id: 'digital-online', label: 'Digital, DMs & Social' },
  { id: 'institutional', label: 'Medical, Legal & Institutional' },
  { id: 'other', label: 'Other Context' }
];

export const SAFETY_BOUNDARY_SCRIPTS = [
  {
    id: 'public-bystander-anchor',
    tier: 'public',
    tierLabel: 'Public & Transit',
    title: 'Enlisting a Nearby Bystander or Staff Member',
    situation: 'When someone is following, crowding, or persisting in a public place and you want quiet physical safety.',
    script:
      'Hi—sorry to interrupt, that person behind me has been following me for two blocks. Could I stand right here near the counter with you for a couple of minutes until they move on?',
    safetyNote:
      'Directing a specific, calm request to one visible employee or commuter cuts through bystander hesitation without escalating directly with the harasser.'
  },
  {
    id: 'public-transit-exit',
    tier: 'public',
    tierLabel: 'Public & Transit',
    title: 'Non-Escalatory Transit Seat Shift',
    situation: 'When someone is staring, leaning in, or making unwelcome remarks on a train or bus.',
    script:
      'Excuse me, I’m getting off up ahead—need to move toward the front near the driver.',
    safetyNote:
      'You do not owe a truthful explanation or polite conversation. Moving closer to the operator, conductor, or a populated car prioritizes your physical exit over confrontation.'
  },
  {
    id: 'public-flat-boundary',
    tier: 'public',
    tierLabel: 'Public & Transit',
    title: 'Short, Neutral Shutdown (No Debate)',
    situation: 'When a stranger demands your attention, smile, or number in a relatively populated area.',
    script:
      'No thank you, I’m not interested. Please give me space.',
    safetyNote:
      'Keep your voice steady and avoid adding justifications that invite negotiation. If the person seems volatile or isolated, prioritize walking toward a lit, populated space instead of engaging.'
  },
  {
    id: 'work-paper-trail-recap',
    tier: 'workplace',
    tierLabel: 'Workplace Paper-Trail',
    title: 'Retaliation-Aware Written Recap After a Boundary Crossing',
    situation: 'Documenting an inappropriate comment, unilateral change, or verbal hostility in calm, objective writing.',
    script:
      'Hi [Name], following up in writing on our conversation today at [time] so we are aligned. During the meeting, you stated [brief factual quote/action]. As I shared, I would like our communication to stay focused on project deliverables and timelines. Please let me know if anything in this summary needs clarification.',
    safetyNote:
      'Research shows roughly 75% of workers who report harassment face retaliation. Keep written recaps strictly factual, neutral, and professional—and forward copies of key emails to a personal account only if permitted by company policy, or keep contemporaneous notes offline.'
  },
  {
    id: 'work-meeting-redirect',
    tier: 'workplace',
    tierLabel: 'Workplace Paper-Trail',
    title: 'Calmly Redirecting Hostile or Dismissive Remarks',
    situation: 'When a colleague or manager uses condescending jokes, interruptions, or tone-policing in a meeting.',
    script:
      'Let’s pause there—I want to make sure we keep the discussion respectful and focused on the data. To finish the point I was outlining on [topic]...',
    safetyNote:
      'Short, composed redirects shine light on the behavior in front of witnesses without giving a hostile coworker ammunition to label you "emotional."'
  },
  {
    id: 'work-hr-factual-summary',
    tier: 'workplace',
    tierLabel: 'Workplace Paper-Trail',
    title: 'Neutral, Factual HR / Leadership Documentation Note',
    situation: 'When you decide to create a formal record with HR, a union rep, or an ombudsperson.',
    script:
      'I am writing to document specific workplace incidents affecting my ability to perform my role safely. On [date/time] at [location/channel], [Name] did/said [observable fact], witnessed by [names if any]. I am requesting written confirmation of receipt and the next steps under company policy.',
    safetyNote:
      'Remember HR represents the organization’s legal risk. Stick to dates, verbatim quotes, and impact on work duties, and consult an employment attorney or union rep first if you anticipate retaliation.'
  },
  {
    id: 'hc-grey-rock-bait',
    tier: 'high-conflict',
    tierLabel: 'High-Conflict / Grey Rock & BIFF',
    title: 'Grey Rock Reply to Provocation or Guilt-Tripping',
    situation: 'When a high-conflict or controlling person sends a long, accusatory message fishing for an emotional reaction.',
    script:
      'Noted. I’ll review the schedule and confirm by Friday.',
    safetyNote:
      'Grey Rock deprives high-conflict dynamics of emotional fuel. Short, dull, unemotional replies protect your energy and avoid handing over words that can be twisted later.'
  },
  {
    id: 'hc-biff-logistics',
    tier: 'high-conflict',
    tierLabel: 'High-Conflict / Grey Rock & BIFF',
    title: 'BIFF Written Reply (Brief, Informative, Friendly, Firm)',
    situation: 'Handling co-parenting, shared finances, or separation logistics where messages may be read by mediators or courts.',
    script:
      'Thanks for sending the update. I will handle the 3:00 PM pickup on Saturday at the main entrance as outlined in our agreement. No further changes are needed on my end.',
    safetyNote:
      'Write every message as though a calm neutral third party might read it later: brief, factual, non-hostile, and closing the loop without defending or blaming.'
  },
  {
    id: 'hc-darvo-step-out',
    tier: 'high-conflict',
    tierLabel: 'High-Conflict / Grey Rock & BIFF',
    title: 'Stepping Out of a DARVO / Circular Argument',
    situation: 'When raising a boundary turns into blame reversal, attacks on your character, or circular exhaustion.',
    script:
      'I’m not going to debate my memory or argue about this tonight. I’m stepping away from this conversation now.',
    safetyNote:
      'You cannot reason someone out of DARVO while they are actively deploying it. Only use verbal disengagement if you are physically safe to leave the room or put down the phone.'
  },
  {
    id: 'hc-digital-nonreply',
    tier: 'high-conflict',
    tierLabel: 'High-Conflict / Grey Rock & BIFF',
    title: 'Single Final Boundary Before Muting (Stalking / Cyber-Persistence)',
    situation: 'When establishing a clear written record that contact is unwanted before muting or documenting further messages.',
    script:
      'Do not contact me again by phone, text, email, social media, or in person.',
    safetyNote:
      'After one clear, plain written boundary, avoid further back-and-forth—every reply resets persistence. Consider muting rather than deleting if you need to preserve evidence of continued harassment, and review the Digital Hygiene safety-timing guidance first.'
  }
];

export const DIGITAL_HYGIENE_AUDITS = [
  {
    id: 'accounts-cloud',
    title: '1. Accounts, Shared Logins & Cloud Sync',
    safetyTimingWarning:
      'Safety-Timing Pause: Abruptly changing shared passwords or signing another device out can immediately alert someone monitoring your accounts and escalate physical risk. Review this list quietly first, and plan changes from an unmonitored device when you are safe.',
    items: [
      {
        id: 'acc-devices',
        label: 'Review "Signed-In Devices" on Apple ID, Google, Microsoft, and email',
        detail:
          'Check account security settings for unfamiliar phones, tablets, or old laptops that still sync your photos, notes, or messages.'
      },
      {
        id: 'acc-family',
        label: 'Audit Family Sharing, shared calendars, and shared photo albums',
        detail:
          'Shared cloud ecosystems often mirror notes, Safari/Chrome tabs, purchase history, and photo metadata automatically.'
      },
      {
        id: 'acc-mfa',
        label: 'Prefer app-based MFA over SMS if on a shared phone carrier plan',
        detail:
          'Shared cellular account holders can sometimes view call/text logs or request SIM changes; authenticator apps keep codes on your device.'
      },
      {
        id: 'acc-recovery',
        label: 'Check recovery emails, backup phone numbers, and autofill password managers',
        detail:
          'Ensure password-reset links cannot route to an inbox or phone number someone else controls.'
      }
    ]
  },
  {
    id: 'location-trackers',
    title: '2. Location Sharing & Bluetooth Trackers (AirTags / Tile)',
    safetyTimingWarning:
      'Safety-Timing Pause: If you find an unknown AirTag or Bluetooth tracker, removing the battery immediately lets the owner know you found it. If you feel unsafe, go to a public place, document the tracker serial number/screenshots first, and consider consulting an advocate or law enforcement.',
    items: [
      {
        id: 'loc-apps',
        label: 'Check built-in location sharing (Find My, Google Maps, Life360, Snap Map)',
        detail:
          'Verify whether location sharing was left on under pressure or enabled briefly while your phone was unlocked.'
      },
      {
        id: 'loc-alerts',
        label: 'Confirm OS Unknown Tracker Alerts are turned ON (iOS & Android)',
        detail:
          'Both iOS and modern Android detect unfamiliar AirTags and compatible Bluetooth trackers traveling with you.'
      },
      {
        id: 'loc-fitness',
        label: 'Review fitness, rideshare, and retail accounts (Strava, Uber/Lyft, Amazon)',
        detail:
          'Running maps, saved "Home/Work" addresses, and delivery histories can reveal daily routines.'
      },
      {
        id: 'loc-physical',
        label: 'Inspect personal bags, coat linings, strollers, and vehicle if stalking is suspected',
        detail:
          'Bluetooth beacons can be tucked inside zippered pockets, wheel wells, or glove compartments.'
      }
    ]
  },
  {
    id: 'smart-home-wifi',
    title: '3. Smart Home Devices, Cameras & Home Wi-Fi',
    safetyTimingWarning:
      'Safety-Timing Pause: Resetting a home Wi-Fi router, smart lock, or doorbell camera immediately disconnects anyone with admin access and sends notifications to their app. Plan housing and physical safety before altering shared home hardware.',
    items: [
      {
        id: 'home-admin',
        label: 'List every connected device and who holds the primary administrator account',
        detail:
          'Include smart locks, doorbell cameras (e.g., Ring), indoor cameras, smart speakers, thermostats, and garage openers.'
      },
      {
        id: 'home-router',
        label: 'Check Wi-Fi router administrator access and connected device logs',
        detail:
          'Whoever controls the home router can sometimes view domain logs or remotely cut off internet access.'
      },
      {
        id: 'home-guest',
        label: 'Use cellular data rather than monitored home Wi-Fi for sensitive searches',
        detail:
          'Cellular data bypasses local home-router logs (though shared carrier plans still log phone/SMS metadata).'
      },
      {
        id: 'home-reset',
        label: 'Factory-reset inherited smart devices only when physically safe to take full ownership',
        detail:
          'Removing a former partner as a "shared user" is not enough if they remain the primary account owner.'
      }
    ]
  },
  {
    id: 'anti-doxxing-pileon',
    title: '4. Anti-Doxxing, Privacy Hardening & Pile-On Containment',
    safetyTimingWarning:
      'Safety-Timing Pause: During an active online pile-on or harassment wave, reading every message floods your nervous system. You do not have to monitor abuse alone—assign a trusted friend to mute, block, and capture screenshots while you step offline.',
    items: [
      {
        id: 'dox-airdrop',
        label: 'Set AirDrop / Nearby Share to "Receiving Off" or "Contacts Only"',
        detail:
          'Blocks unsolicited explicit images ("cyberflashing") in transit, cafes, and crowded public spaces.'
      },
      {
        id: 'dox-dms',
        label: 'Restrict DMs, replies, and mentions to people you follow or know',
        detail:
          'Locking down message requests and filtering abusive keywords reduces sudden ambush exposure.'
      },
      {
        id: 'dox-brokers',
        label: 'Search your name + city and opt out of major people-search data brokers',
        detail:
          'Removing home addresses, relatives’ names, and phone numbers lowers real-world doxxing risk.'
      },
      {
        id: 'dox-ally',
        label: 'Pre-designate a "digital ally" for pile-on tag-team moderation',
        detail:
          'Agree in advance with a trusted friend who can log in or review notifications to document threats and block accounts for you.'
      }
    ]
  },
  {
    id: 'ncii-deepfake-takedown',
    title: '5. NCII & Deepfake Rapid Takedown (48-Hour Action Guide)',
    safetyTimingWarning:
      'Safety-Timing Pause: Do NOT pay extortion demands—paying rarely stops sharing—and do not engage with the person threatening you. Preserve calm evidence of URLs and usernames first, then use privacy-preserving hash tools so your images never have to be uploaded openly.',
    items: [
      {
        id: 'ncii-evidence',
        label: 'Capture full URLs, usernames, dates, and native screenshots safely (or ask an ally)',
        detail:
          'Keep original files in a secure private folder outside shared cloud albums in case you later file a legal or platform report.'
      },
      {
        id: 'ncii-stopncii',
        label: 'Generate a local-only digital fingerprint on StopNCII.org (adults 18+)',
        detail:
          'StopNCII creates a hash right on your device—the image itself never leaves your phone—and blocks matches across participating platforms.'
      },
      {
        id: 'ncii-under18',
        label: 'Use Take It Down (takeitdown.ncmec.org) for images involving anyone under 18',
        detail:
          'Free, privacy-preserving on-device hashing operated by NCMEC to help remove and block circulation.'
      },
      {
        id: 'ncii-ftc',
        label: 'Submit platform takedown notices & escalate non-compliance (TAKE IT DOWN Act)',
        detail:
          'Under the U.S. TAKE IT DOWN Act, covered platforms must remove authentic or AI deepfake NCII within 48 hours of a valid notice; non-compliant platforms can be reported at takeitdown.ftc.gov.'
      }
    ]
  }
];

export const PERSONAL_SAFETY_PLAN_FIELDS = [
  {
    id: 'safe-people',
    label: 'Trusted People & Safe Contacts',
    placeholder: 'e.g., Maya (sister — knows my situation), Dr. Patel, neighbor in 4B...',
    hint: '1–3 people who believe you without interrogation and can answer or check in.'
  },
  {
    id: 'code-word',
    label: 'Discreet Code Word or Emoji Signal',
    placeholder: 'e.g., Texting a green tea emoji means "Call me right now with an urgent excuse to leave."',
    hint: 'An ordinary phrase or emoji agreed in advance that asks for an exit call or wellness check.'
  },
  {
    id: 'digital-ally',
    label: 'Trusted "Digital Ally" (Pile-On / Evidence Support)',
    placeholder: 'e.g., Jordan — can review DMs, block harassers, and hold backup screenshots if I get targeted.',
    hint: 'Someone who can step in to mute, document, and absorb digital noise so you don’t have to read abuse.'
  },
  {
    id: 'digital-curfew',
    label: 'Digital Curfew & Containment Rules',
    placeholder: 'e.g., Phone on Do Not Disturb at 9 PM; never reply while shaking; mute unknown callers.',
    hint: 'Pre-decided boundaries so you do not have to make tough choices under adrenaline.'
  },
  {
    id: 'safe-device',
    label: 'Unmonitored Device & Separate Contact Plan',
    placeholder: 'e.g., Public library desktop, work laptop, or a separate email not linked to shared cloud accounts.',
    hint: 'Where you can browse, plan, or reach support safely if your primary phone or home Wi-Fi may be monitored.'
  },
  {
    id: 'essential-anchors',
    label: 'Safe Places, Key Documents & Grounding Anchors',
    placeholder: 'e.g., Copy of ID/bank info at Maya’s; 24h pharmacy on Oak St; cold water + cyclic sighing.',
    hint: 'Practical locations, copies of essential items, and one physical anchor that steadies your body.'
  }
];

export const REGIONAL_CRISIS_DIRECTORY = {
  US: [
    {
      id: 'us-ndvh',
      name: 'National Domestic Violence Hotline',
      focus: '24/7 confidential intimate partner violence, coercive control & safety planning',
      phone: '1-800-799-7233',
      sms: '88788',
      smsBody: 'START',
      url: 'https://www.thehotline.org',
      availability: '24/7 · Free · Confidential · Call, Text & Live Chat',
      note: 'TTY: 1-800-787-3224. Advocates help with discreet safety planning even if you are unsure what to do next.'
    },
    {
      id: 'us-rainn',
      name: 'RAINN — National Sexual Assault Hotline',
      focus: '24/7 sexual assault, workplace harassment & online sexual abuse support',
      phone: '1-800-656-4673',
      sms: '',
      smsBody: '',
      url: 'https://www.rainn.org',
      availability: '24/7 · Free · Confidential · Phone & Online Chat',
      note: 'Connects you with trained local support staff without requiring you to file a police report.'
    },
    {
      id: 'us-ccri',
      name: 'Cyber Civil Rights Initiative (CCRI)',
      focus: 'Non-consensual intimate images (NCII), AI deepfakes & image-based abuse',
      phone: '1-844-878-2274',
      sms: '',
      smsBody: '',
      url: 'https://www.cybercivilrights.org',
      availability: 'Free · Confidential Crisis Helpline & Removal Guides',
      note: 'Specialized guidance on image takedowns, legal options, and emotional support.'
    },
    {
      id: 'us-ftc-takeitdown',
      name: 'FTC TAKE IT DOWN Reporting Portal',
      focus: 'Report platforms failing to remove NCII or AI deepfakes within 48 hours',
      phone: '',
      sms: '',
      smsBody: '',
      url: 'https://takeitdown.ftc.gov',
      availability: 'Online Reporting Portal · U.S. Federal Enforcement',
      note: 'Supports enforcement of the federal TAKE IT DOWN Act requiring covered platforms to remove non-consensual intimate imagery within 48 hours.'
    },
    {
      id: 'us-988',
      name: '988 Suicide & Crisis Lifeline',
      focus: '24/7 acute emotional distress, panic, trauma overwhelm & mental health crisis',
      phone: '988',
      sms: '988',
      smsBody: '',
      url: 'https://988lifeline.org',
      availability: '24/7 · Free · Confidential · Call, Text & Chat',
      note: 'Available in English and Spanish across the U.S. and Canada.'
    },
    {
      id: 'us-ctl',
      name: 'Crisis Text Line',
      focus: 'Silent, text-based emotional crisis support when speaking aloud isn’t safe',
      phone: '',
      sms: '741741',
      smsBody: 'HOME',
      url: 'https://www.crisistextline.org',
      availability: '24/7 · Free · Confidential · Text Only',
      note: 'Text HOME to 741741 to connect quietly with a trained crisis counselor.'
    },
    {
      id: 'us-loveisrespect',
      name: 'Love is Respect',
      focus: 'Dating abuse, digital boundaries & coercive control for teens and young adults',
      phone: '1-866-331-9474',
      sms: '22522',
      smsBody: 'LOVEIS',
      url: 'https://www.loveisrespect.org',
      availability: '24/7 · Free · Confidential · Call, Text & Chat',
      note: 'Helpful for sorting through early red flags, boundary pushing, or digital monitoring.'
    },
    {
      id: 'us-victimconnect',
      name: 'VictimConnect Resource Center',
      focus: 'Stalking, cyberstalking, doxxing, workplace crime & survivor navigation',
      phone: '1-855-484-2846',
      sms: '1-855-484-2846',
      smsBody: '',
      url: 'https://victimconnect.org',
      availability: '24/7 · Confidential · Call, Text & Chat',
      note: 'Connects survivors to local legal, stalking, and specialized advocacy resources.'
    },
    {
      id: 'us-nnedv',
      name: 'NNEDV Safety Net — Tech Safety',
      focus: 'Practical guides on stalkerware, shared accounts, AirTags & DocuSAFE',
      phone: '',
      sms: '',
      smsBody: '',
      url: 'https://www.techsafety.org',
      availability: 'Online Toolkits & Safety-Timing Guides',
      note: 'Trusted national resource on navigating technology-facilitated abuse safely.'
    }
  ],
  UK: [
    {
      id: 'uk-refuge',
      name: 'Refuge — National Domestic Abuse Helpline',
      focus: '24/7 freephone domestic abuse, coercive control & specialist tech-abuse support',
      phone: '0808 2000 247',
      sms: '',
      smsBody: '',
      url: 'https://www.nationaldahelpline.org.uk',
      availability: '24/7 · Freephone · Confidential · Phone & Live Chat',
      note: 'Also see Refuge Tech Safety guides at refugetechsafety.org for smart-home and device privacy.'
    },
    {
      id: 'uk-stalking',
      name: 'National Stalking Helpline (Suzy Lamplugh Trust)',
      focus: 'Offline stalking, cyberstalking, tracking & safety planning advice',
      phone: '0808 802 0300',
      sms: '',
      smsBody: '',
      url: 'https://www.suzylamplugh.org/national-stalking-helpline',
      availability: 'Freephone · Confidential Advice Line & Online Tool',
      note: 'Practical, non-judgmental guidance on documenting stalking and improving personal safety.'
    },
    {
      id: 'uk-rph',
      name: 'Revenge Porn Helpline (SWGfL)',
      focus: 'Adult intimate image abuse (NCII) & deepfake takedown support in the UK',
      phone: '0345 6000 459',
      sms: '',
      smsBody: '',
      url: 'https://revengepornhelpline.org.uk',
      availability: 'Free · Confidential · Specialist Takedown Support',
      note: 'Operated by SWGfL; helps adults remove non-consensual intimate images across platforms.'
    },
    {
      id: 'uk-rapecrisis',
      name: 'Rape Crisis (England & Wales)',
      focus: '24/7 support for anyone aged 16+ affected by sexual violence or harassment',
      phone: '0808 500 2222',
      sms: '',
      smsBody: '',
      url: 'https://247sexualabusesupport.org.uk',
      availability: '24/7 · Freephone · Confidential · Phone & Online Chat',
      note: 'Supportive, trauma-informed listeners whether an incident happened today or years ago.'
    },
    {
      id: 'uk-shout',
      name: 'Shout / Crisis Text Line UK',
      focus: '24/7 silent text support for acute anxiety, overwhelm, or crisis',
      phone: '',
      sms: '85258',
      smsBody: 'SHOUT',
      url: 'https://www.crisistextline.org',
      availability: '24/7 · Free on Major UK Networks · Silent Text',
      note: 'Text SHOUT or HOME to 85258 when you cannot speak out loud.'
    }
  ],
  CA: [
    {
      id: 'ca-sheltersafe',
      name: 'ShelterSafe Canada',
      focus: 'Interactive directory of local 24/7 women’s shelter & domestic abuse helplines',
      phone: '',
      sms: '',
      smsBody: '',
      url: 'https://www.sheltersafe.ca',
      availability: '24/7 Local Lines Nationwide · Online Map',
      note: 'Quickly connects you to confidential provincial and community shelters and crisis lines across Canada.'
    },
    {
      id: 'ca-988',
      name: '988 Suicide Crisis Helpline (Canada)',
      focus: '24/7 bilingual trauma-informed crisis call and text support',
      phone: '988',
      sms: '988',
      smsBody: '',
      url: 'https://988.ca',
      availability: '24/7 · Free · English & French · Call & Text',
      note: 'Immediate support when distress, panic, or exhaustion feels too heavy to hold alone.'
    },
    {
      id: 'ca-ctl',
      name: 'Crisis Text Line (Canada)',
      focus: '24/7 silent text-based emotional crisis support',
      phone: '',
      sms: '741741',
      smsBody: 'HOME',
      url: 'https://www.crisistextline.org',
      availability: '24/7 · Free · Confidential · Text Only',
      note: 'Text HOME to 741741 for quiet text-only support.'
    }
  ],
  AU: [
    {
      id: 'au-1800respect',
      name: '1800RESPECT',
      focus: '24/7 national domestic, family & sexual violence counseling and safety planning',
      phone: '1800 737 732',
      sms: '0458 737 732',
      smsBody: '',
      url: 'https://www.1800respect.org.au',
      availability: '24/7 · Free · Confidential · Call, Text & Online Chat',
      note: 'Trained counselors available by phone, SMS, and web chat with interpreter access.'
    },
    {
      id: 'au-esafety',
      name: 'eSafety Commissioner (Australia)',
      focus: 'Statutory reporting & removal for image-based abuse, deepfakes & severe cyberabuse',
      phone: '',
      sms: '',
      smsBody: '',
      url: 'https://www.esafety.gov.au',
      availability: 'Online Reporting Portal & Tech Safety Guides',
      note: 'Can issue formal removal notices for non-consensual intimate imagery and serious adult cyberabuse.'
    }
  ],
  GLOBAL: [
    {
      id: 'global-stopncii',
      name: 'StopNCII.org (SWGfL)',
      focus: 'Global (18+) privacy-preserving local hashing to stop intimate image spread',
      phone: '',
      sms: '',
      smsBody: '',
      url: 'https://stopncii.org',
      availability: 'Free · Global Web Tool · On-Device Hashing',
      note: 'Generates a digital fingerprint right on your device so participating platforms can block uploads without your image ever leaving your device.'
    },
    {
      id: 'global-takeitdown-ncmec',
      name: 'Take It Down (NCMEC)',
      focus: 'Global free on-device hashing for intimate images taken when under 18',
      phone: '',
      sms: '',
      smsBody: '',
      url: 'https://takeitdown.ncmec.org',
      availability: 'Free · Global Web Tool · Confidential',
      note: 'Helps remove or stop online sharing of nude, partially nude, or explicit images/videos involving minors.'
    },
    {
      id: 'global-chayn',
      name: 'Chayn — Survivor Healing & Global Directory',
      focus: 'Multilingual trauma-informed healing courses, tech-safety guides & global directory',
      phone: '',
      sms: '',
      smsBody: '',
      url: 'https://chayn.co/global-directory',
      availability: 'Free · Multilingual · Online Resources',
      note: 'Survivor-led nonprofit offering private self-paced support and country-specific directories.'
    },
    {
      id: 'global-findahelpline',
      name: 'Find A Helpline',
      focus: 'Verified free, confidential crisis and domestic abuse helplines in 130+ countries',
      phone: '',
      sms: '',
      smsBody: '',
      url: 'https://findahelpline.com',
      availability: '24/7 Global Directory · Filter by Country & Topic',
      note: 'Lists phone, SMS, WhatsApp, and web chat services vetted for confidentiality.'
    },
    {
      id: 'global-stalkerware',
      name: 'Coalition Against Stalkerware',
      focus: 'Guidance on recognizing and safely responding to spyware / stalkerware',
      phone: '',
      sms: '',
      smsBody: '',
      url: 'https://stopstalkerware.org',
      availability: 'Free · Multilingual Survivor Tech Guides',
      note: 'Explains how to check for monitoring apps safely without tipping off an abusive partner.'
    },
    {
      id: 'global-wave',
      name: 'WAVE Network (Europe)',
      focus: 'Directory of 190+ women’s support NGOs and national helplines across Europe',
      phone: '',
      sms: '',
      smsBody: '',
      url: 'https://wave-network.org',
      availability: 'Online European "Find Help" Database',
      note: 'Connects women across European countries with specialist domestic and sexual violence services.'
    }
  ]
};
