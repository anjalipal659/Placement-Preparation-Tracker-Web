function computeStats(rows, today) {
  const low = v => (v || '').trim().toLowerCase();
  const of = t => rows.filter(r => r.type === t);
  const value = r => r.amount ?? (r.type === 'study' ? 0 : 1);
  const sum = a => a.reduce((n, r) => n + value(r), 0);
  const day = new Date(today + 'T00:00:00Z');
  day.setUTCDate(day.getUTCDate() - (day.getUTCDay() + 6) % 7);
  const monday = day.toISOString().slice(0, 10);
  const from = { total: '0000-01-01', daily: today, weekly: monday, monthly: today.slice(0, 8) + '01' };
  const tally = a => a.reduce((o, r) => { const k = low(r.status) || 'not set'; o[k] = (o[k] || 0) + value(r); return o; }, {});
  const tasks = of('task'), open = tasks.filter(r => low(r.status) !== 'done');
  const goals = of('goal').map(g => {
    const kind = low(g.category), period = low(g.status), target = g.amount;
    if (!['study', 'coding', 'company', 'task', 'interview'].includes(kind) || !from[period] || !(target > 0)) return { title: g.title, invalid: true };
    const done = sum(of(kind).filter(r => r.date >= from[period] && (period === 'total' || r.date <= today)));
    return { id: g.id, kind, title: g.title, done, target, remaining: Math.max(target - done, 0), percent: Math.min(Math.round(done / target * 100), 100) };
  });
  // Same rules as the original StudyService and CompanyService
  const study = of('study'), days = [...new Set(study.map(r => r.date))].sort();
  let run = 0, streak = 0;
  days.forEach((d, i) => { run = i && Date.parse(d) - Date.parse(days[i - 1]) === 86400000 ? run + 1 : 1; streak = Math.max(streak, run); });
  const top = study.reduce((a, r) => (r.amount || 0) > (a?.amount || 0) ? r : a, null);
  const selected = of('company').filter(r => low(r.status) === 'selected').length;
  return {
    studyRecords: study.length, studyDays: days.length, streak,
    mostStudied: top ? `${top.category || top.title} (${top.amount} hrs)` : 'No Data',
    bestDay: top ? `${top.date} (${top.amount} hrs)` : 'No Data',
    selected, awaiting: of('company').filter(r => ['applied', 'pending'].includes(low(r.status))).length,
    success: of('company').length ? Math.floor(selected * 100 / of('company').length) : 0,
    plans: tasks.length, notes: of('interview').length,
    hours: sum(of('study')), coding: sum(of('coding')), companies: of('company').length,
    difficulty: tally(of('coding')), applications: tally(of('company')),
    done: tasks.length - open.length, pending: open.length, overdue: open.filter(r => r.date < today).length, goals
  };
}
computeStats.advise = (rows, today) => {
  const s = computeStats(rows, today), out = [];
  const week = new Date(Date.parse(today) - 6 * 86400000).toISOString().slice(0, 10);
  if (!rows.some(r => r.type === 'study' && r.date >= week && r.date <= today)) out.push('No study logged in the last 7 days. Plan a short session.');
  if (!s.difficulty.medium) out.push('No medium coding problems yet. Try a few.');
  if (s.overdue) out.push(`Clear ${s.overdue} overdue task(s).`);
  if (!s.companies) out.push('Add your first company application.');
  if (s.companies && !s.notes) out.push('Write interview notes to track questions asked.');
  return out.length ? out : ['No gaps found by these checks.'];
};
if (typeof module !== 'undefined') module.exports = computeStats;
