export const RANDOM_LOVE_MESSAGES: string[] = [
  'I hope you know how much I love you.',
  "Don't forget to eat, okay?",
  "I'm always proud of you, bebe.",
  "Just a little reminder that you're my favorite person.",
  'I wish I could hug you right now.',
  "Whatever happens today, remember that I'm always here for you.",
  'You make ordinary days feel worth remembering.',
  'Thank you for being my calm in the middle of everything noisy.',
  'Text me when you get home safe, my love.',
  'I smiled just thinking about your laugh today.',
  'Take a deep breath and drink some water—you are doing wonderfully.',
  "No matter how busy life gets, I'm still saving my best stories for you.",
  'Sending you the softest forehead kiss through this screen.',
  'Being yours is still the gentlest thing that ever happened to me.',
  'If today feels heavy, let me carry a corner of it with you.',
  'I love the quiet way we fit into each other’s mornings.',
  'Even on tired days, coming home to you makes everything lighter.',
  'You deserve rest, warm tea, and every good thing waiting ahead.',
];

export const OPEN_WHEN_SUGGESTIONS: string[] = [
  "Open when you're sad",
  'Open when you miss me',
  'Open when you need motivation',
  "Open when you can't sleep",
  "Open when you're stressed",
  'Open when you need a laugh',
  'Open on our next anniversary',
];

export const DAILY_QUESTIONS: string[] = [
  'What tiny moment with me made you smile this week?',
  'If we had a completely free Sunday morning right now, how should we spend it?',
  'What is a song that always reminds you of us?',
  'What comfort meal should we cook together next?',
  'Which memory of ours would you love to relive for an hour?',
  'What is one small habit of mine that you secretly find endearing?',
  'Where is the next quiet town or cafe we should explore together?',
  'What are you most excited for us to experience this year?',
  'When do you feel most loved and understood by me?',
  'What movie should we watch on our next cozy blanket night?',
  'What is a compliment you have been meaning to give me lately?',
  'If we could teleport anywhere for sunset tonight, where would we go?',
  'What is one promise you want us to keep even when life gets busy?',
  'What was your very first impression of me vs. how you see me now?',
  'What is a simple daily ritual you want us to start together?',
  'Which photo of us is still your absolute favorite?',
  'What is something new you want to learn or try with me?',
  'How can I make tomorrow a little gentler for you?',
];

export function getDailyQuestionForDate(dateKey: string): string {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return DAILY_QUESTIONS[hash % DAILY_QUESTIONS.length];
}

export function pickRandomItem<T>(list: T[], exclude?: T): T {
  if (list.length <= 1) return list[0];
  const pool = exclude === undefined ? list : list.filter((item) => item !== exclude);
  const target = pool.length > 0 ? pool : list;
  return target[Math.floor(Math.random() * target.length)];
}
