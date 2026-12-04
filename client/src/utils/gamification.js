export const LEVELS = [
  { name: 'Eco Beginner', min: 0, max: 100, color: 'tone-green' },
  { name: 'Green Explorer', min: 101, max: 300, color: 'tone-blue' },
  { name: 'Waste Warrior', min: 301, max: 500, color: 'tone-purple' },
  { name: 'Green Guardian', min: 501, max: 1000, color: 'tone-amber' },
  { name: 'Planet Protector', min: 1001, max: Infinity, color: 'tone-green' }
];

export const BADGE_DEFINITIONS = [
  {
    id: 'eco-beginner',
    name: 'Eco Beginner',
    description: 'Start your sustainability journey on EcoWise (0+ Eco Score).',
    minScore: 0,
    icon: 'Sprout'
  },
  {
    id: 'green-explorer',
    name: 'Green Explorer',
    description: 'Reach 101+ Eco Score through sorting, challenges, or quizzes.',
    minScore: 101,
    icon: 'Compass'
  },
  {
    id: 'waste-warrior',
    name: 'Waste Warrior',
    description: 'Reach 301+ Eco Score and master everyday waste sorting.',
    minScore: 301,
    icon: 'Recycle'
  },
  {
    id: 'green-guardian',
    name: 'Green Guardian',
    description: 'Reach 501+ Eco Score with consistent sustainable actions.',
    minScore: 501,
    icon: 'ShieldCheck'
  },
  {
    id: 'planet-protector',
    name: 'Planet Protector',
    description: 'Surpass 1,000 Eco Score as a top sustainability champion.',
    minScore: 1001,
    icon: 'Globe'
  }
];

export function getLevelInfo(ecoScore) {
  const score = Math.max(0, Number(ecoScore) || 0);
  const current = LEVELS.find((lvl) => score >= lvl.min && score <= lvl.max) || LEVELS[0];
  const currentIndex = LEVELS.indexOf(current);
  const next = LEVELS[currentIndex + 1] || null;
  const pointsToNext = next ? Math.max(0, next.min - score) : 0;

  return { current, next, pointsToNext };
}

export function getEarnedBadges(ecoScore) {
  const score = Math.max(0, Number(ecoScore) || 0);
  return BADGE_DEFINITIONS.filter((badge) => score >= badge.minScore);
}

/**
 * Calculate consecutive day streak from real activity timestamps (UTC/local calendar days).
 */
export function calculateDayStreak(activityLogs = []) {
  if (!activityLogs.length) return 0;

  const daySet = new Set(
    activityLogs
      .map((item) => {
        const d = new Date(item.created_at);
        if (Number.isNaN(d.getTime())) return null;
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
          d.getDate()
        ).padStart(2, '0')}`;
      })
      .filter(Boolean)
  );

  if (daySet.size === 0) return 0;

  const today = new Date();
  const formatKey = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;

  const cursor = new Date(today);
  // If no activity today yet, allow streak continuing from yesterday
  if (!daySet.has(formatKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!daySet.has(formatKey(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (daySet.has(formatKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
