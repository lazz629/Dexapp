function buildCoachReply(promptText, state, today) {
  const q = promptText.toLowerCase();
  const curr = state.currency || 'RUB';
  if (!state.coachEnabled) return t('coach_disabled_msg');

  const todayWater = state.waterEntries.filter(e => e.date === today).reduce((s, e) => s + e.amount, 0);
  const waterLeft = Math.max(0, state.waterNorm - todayWater);
  const focusMins = state.timerSessions.filter(s => s.date === today).reduce((s, x) => s + x.mins, 0);
  const spentToday = state.transactions.filter(t => t.date === today && t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const spentFormatted = formatMoney(spentToday, curr);

  if (q.includes('вод') || q.includes('water')) {
    return waterLeft > 0
      ? t('coach_water_left', { have: todayWater, norm: state.waterNorm, left: waterLeft })
      : t('coach_water_done', { norm: state.waterNorm });
  }
  if (q.includes('сон') || q.includes('sleep')) {
    return t('coach_sleep_info', { norm: state.sleepNorm.toFixed(1) });
  }
  if (q.includes('финанс') || q.includes('бюджет') || q.includes('трат') || q.includes('budget') || q.includes('spend')) {
    return t('coach_budget_info', { spent: spentFormatted });
  }
  return t('coach_summary', { mins: focusMins, left: waterLeft, spent: spentFormatted });
}