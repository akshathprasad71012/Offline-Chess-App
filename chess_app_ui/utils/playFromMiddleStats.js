export const ELO_LEVELS = [1500, 1800, 2200];

export const GRADE_META = {
  brilliant: {
    key: 'brilliant',
    label: 'Brilliant!',
    badge: '!! Brilliant!',
    color: '#72efdd',
    bg: '#103c4a',
    border: '#2ec4b6',
  },
  best: {
    key: 'best',
    label: 'Best',
    badge: 'Best',
    color: '#b7e4c7',
    bg: '#2a4d28',
    border: '#739552',
  },
  wrong: {
    key: 'wrong',
    label: 'Wrong',
    badge: 'Wrong',
    color: '#ffb3b3',
    bg: '#5c1e1e',
    border: '#e53935',
  },
};

export function classifyPlayResult(bestOutcome, gameResult) {
  if (bestOutcome === 'drawish' && gameResult === 'win') {
    return 'brilliant';
  }
  if (
    (bestOutcome === 'winning' && gameResult === 'win') ||
    (bestOutcome === 'drawish' && gameResult === 'draw')
  ) {
    return 'best';
  }
  return 'wrong';
}

export function getHistoryEntryGrade(entry) {
  if (!entry) return 'wrong';
  if (entry.grade && GRADE_META[entry.grade]) {
    return entry.grade;
  }
  if (entry.bestOutcome && entry.gameResult) {
    return classifyPlayResult(entry.bestOutcome, entry.gameResult);
  }
  return entry.positive ? 'best' : 'wrong';
}

export function aggregateByElo(history = [], defaultElos = ELO_LEVELS) {
  const buckets = new Map();
  for (const elo of defaultElos) {
    buckets.set(Number(elo), { elo: Number(elo), total: 0, brilliant: 0, best: 0, wrong: 0 });
  }

  const totals = { total: 0, brilliant: 0, best: 0, wrong: 0 };

  for (const item of history || []) {
    const grade = getHistoryEntryGrade(item);
    const eloKey = Number(item.targetElo) || 1500;
    if (!buckets.has(eloKey)) {
      buckets.set(eloKey, { elo: eloKey, total: 0, brilliant: 0, best: 0, wrong: 0 });
    }
    const row = buckets.get(eloKey);
    row.total += 1;
    row[grade] += 1;
    totals.total += 1;
    totals[grade] += 1;
  }

  const byElo = Array.from(buckets.values()).sort((a, b) => a.elo - b.elo);
  return { totals, byElo };
}
