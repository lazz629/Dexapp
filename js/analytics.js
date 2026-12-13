let analyticsPeriod = 'day';
let retroIndex = 0;

function setAnalyticsPeriod(period, btnEl) {
  analyticsPeriod = period;
  btnEl.parentElement.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
  btnEl.classList.add('active');
  renderAnalytics();
}

function renderAnalytics() {
  const today = getTodayStr();
  const curr = appState.currency || 'RUB';
  const focusMins = appState.timerSessions.reduce((s, x) => s + x.mins, 0);
  const waterToday = appState.waterEntries.filter(e => e.date === today).reduce((s, e) => s + e.amount, 0);
  const spentTotal = appState.transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const periodLabel = t(`period_${analyticsPeriod}`);

  document.getElementById('analytics-kpi-grid').innerHTML = `
    <div class="summary-card"><div class="summary-label">${t('focus_kpi', { p: periodLabel })}</div><div class="summary-value">${(focusMins / 60).toFixed(1)} ${t('hour_short')}</div></div>
    <div class="summary-card"><div class="summary-label">${t('water_kpi')}</div><div class="summary-value">${waterToday} ml</div></div>
    <div class="summary-card"><div class="summary-label">${t('expense_kpi')}</div><div class="summary-value">${formatMoney(spentTotal, curr)}</div></div>
  `;

  document.getElementById('analytics-ai-recommendation').textContent =
    buildCoachReply('analytics', appState, today);

  document.getElementById('analytics-correlations').innerHTML = `
    <div class="list-item"><span class="item-title">${t('corr_1_title')}</span><span class="item-meta">${t('corr_1_meta')}</span></div>
    <div class="list-item"><span class="item-title">${t('corr_2_title')}</span><span class="item-meta">${t('corr_2_meta')}</span></div>
  `;

  renderRetroQuestions();

  document.getElementById('year-in-numbers').innerHTML = `
    <div class="metric-pill"><span class="muted-text">${t('stat_sessions')}</span><strong>${appState.timerSessions.length}</strong></div>
    <div class="metric-pill"><span class="muted-text">${t('stat_sleeps')}</span><strong>${appState.sleepEntries.length}</strong></div>
    <div class="metric-pill"><span class="muted-text">${t('stat_txs')}</span><strong>${appState.transactions.length}</strong></div>
    <div class="metric-pill"><span class="muted-text">${t('stat_streak')}</span><strong>${appState.sportStreak} d</strong></div>
  `;
}

function generateRetroQuestions() {
  retroIndex++;
  renderRetroQuestions();
}

function renderRetroQuestions() {
  const sets = appState.lang === 'en'
    ? [
        ['What gave you the most energy this week?', 'Where did time drift compared to plan?', 'What one habit will you lock in for 7 days?'],
        ['Which day felt most focused?', 'Which purchases brought real value?', 'What helped you sleep best?']
      ]
    : [
        ['Что дало больше всего энергии на этой неделе?', 'Где утекало время по сравнению с планом?', 'Какую одну привычку закрепим на следующие 7 дней?'],
        ['Какой день недели оказался самым сфокусированным?', 'Какие траты принесли реальную пользу?', 'Что помогло лучше всего выспаться?']
      ];
  const current = sets[retroIndex % sets.length];
  document.getElementById('retro-questions-list').innerHTML = current
    .map(q => `<div class="list-item"><span class="item-title">${q}</span></div>`)
    .join('');
}