let restSeconds = 90;
let restInterval = null;

function renderHealth() {
  const today = getTodayStr();
  renderGym();
  renderWater(today);
  renderSleep();
  renderBody();
}

function renderGym() {
  document.getElementById('gym-streak-val').textContent = `${appState.sportStreak} d`;
  document.getElementById('active-split-label').textContent = `${t('active_split_prefix')}: ${appState.activeSplit}`;

  const tonnage = appState.gymExercises
    .filter(e => e.done)
    .reduce((sum, e) => sum + (e.sets * e.reps * (e.weight || 0)), 0);
  document.getElementById('gym-tonnage-val').textContent = `${tonnage} kg`;
  document.getElementById('gym-minutes-val').textContent = `${appState.gymExercises.filter(e => e.done).length * 12} ${t('min_short')}`;

  const listEl = document.getElementById('gym-workout-list');
  if (appState.gymExercises.length === 0) {
    listEl.innerHTML = `<div class="empty-state">${t('empty_gym')}</div>`;
  } else {
    listEl.innerHTML = appState.gymExercises.map(ex => `
      <div class="list-item">
        <div class="item-left">
          <button class="checkbox-btn ${ex.done ? 'checked' : ''}" onclick="toggleGymEx('${ex.id}')">${ex.done ? '✓' : ''}</button>
          <div>
            <div class="item-title ${ex.done ? 'done' : ''}">${escapeHtml(ex.name)}</div>
            <div class="item-meta">${ex.sets}×${ex.reps} · ${ex.weight} kg · RPE ${ex.rpe}/10</div>
            ${ex.note ? `<div class="item-meta">${escapeHtml(ex.note)}</div>` : ''}
          </div>
        </div>
        <div class="item-actions">
          <button class="icon-btn" onclick="editGymEx('${ex.id}')" title="${t('edit_title')}">✎</button>
          <button class="icon-btn" onclick="deleteGymEx('${ex.id}')" title="${t('delete_title')}">✕</button>
        </div>
      </div>
    `).join('');
  }

  const prMap = {};
  appState.gymExercises.forEach(ex => {
    if (!prMap[ex.name] || ex.weight > prMap[ex.name]) prMap[ex.name] = ex.weight;
  });
  const prEntries = Object.entries(prMap);
  document.getElementById('gym-pr-list').innerHTML = prEntries.length === 0
    ? `<div class="muted-text small">${t('empty_pr')}</div>`
    : prEntries.map(([name, w]) => `
        <div class="list-item">
          <span class="item-title">${escapeHtml(name)}</span>
          <strong>PR: ${w} kg</strong>
        </div>
      `).join('');

  const days = getLast7DaysKeys();
  renderBarChart(
    'gym-progress-chart',
    days.map(d => formatShortDay(d, appState.lang)),
    days.map((_, i) => (i === 6 ? tonnage : 0)),
    1000,
    v => `${v}`
  );
}

function toggleGymEx(id) {
  const ex = appState.gymExercises.find(x => x.id === id);
  if (ex) ex.done = !ex.done;
  saveState(appState);
  renderHealth();
}

function editGymEx(id) {
  const ex = appState.gymExercises.find(x => x.id === id);
  if (!ex) return;
  const w = Number(prompt(t('weight_kg_label'), ex.weight));
  const sets = Number(prompt(t('sets_label'), ex.sets));
  const reps = Number(prompt(t('reps_label'), ex.reps));
  if (!Number.isNaN(w) && w >= 0) ex.weight = w;
  if (!Number.isNaN(sets) && sets > 0) ex.sets = sets;
  if (!Number.isNaN(reps) && reps > 0) ex.reps = reps;
  saveState(appState);
  renderHealth();
}

function deleteGymEx(id) {
  appState.gymExercises = appState.gymExercises.filter(x => x.id !== id);
  saveState(appState);
  renderHealth();
}

function applySplitTemplate(name) {
  appState.activeSplit = name;
  saveState(appState);
  closeModal('modal-split');
  renderHealth();
}

function setRestPreset(sec) {
  clearInterval(restInterval);
  restInterval = null;
  restSeconds = sec;
  updateRestDisplay();
  document.getElementById('rest-timer-btn').textContent = t('start_btn');
}

function updateRestDisplay() {
  const m = String(Math.floor(restSeconds / 60)).padStart(2, '0');
  const s = String(restSeconds % 60).padStart(2, '0');
  document.getElementById('rest-timer-display').textContent = `${m}:${s}`;
}

function toggleRestTimer() {
  const btn = document.getElementById('rest-timer-btn');
  if (restInterval) {
    clearInterval(restInterval);
    restInterval = null;
    btn.textContent = t('start_btn');
  } else {
    btn.textContent = t('pause_btn');
    restInterval = setInterval(() => {
      if (restSeconds > 0) {
        restSeconds--;
        updateRestDisplay();
      } else {
        clearInterval(restInterval);
        restInterval = null;
        btn.textContent = t('start_btn');
        if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      }
    }, 1000);
  }
}

function renderWater(today) {
  const norm = appState.waterNorm;
  const entries = appState.waterEntries.filter(e => e.date === today);
  const total = entries.reduce((s, e) => s + e.amount, 0);
  const pct = Math.min(100, Math.round((total / norm) * 100));

  document.getElementById('water-norm-value').textContent = norm;
  document.getElementById('water-today-value').textContent = total;
  document.getElementById('water-today-norm').textContent = norm;
  document.getElementById('water-progress-bar').style.width = `${pct}%`;
  document.getElementById('water-pace-hint').textContent = total >= norm
    ? t('water_done')
    : t('water_left', { n: norm - total });

  const days = getLast7DaysKeys();
  renderBarChart(
    'water-chart',
    days.map(d => formatShortDay(d, appState.lang)),
    days.map(d => appState.waterEntries.filter(e => e.date === d).reduce((s, e) => s + e.amount, 0)),
    norm,
    v => (v >= 1000 ? `${(v / 1000).toFixed(1)}L` : `${v}`)
  );

  const listEl = document.getElementById('water-log-list');
  listEl.innerHTML = entries.length === 0
    ? `<div class="empty-state">${t('empty_water')}</div>`
    : entries.map(item => `
        <div class="list-item">
          <div><div class="item-title">+${item.amount} ml</div><div class="item-meta">${item.time}</div></div>
          <button class="icon-btn" onclick="deleteWaterEntry('${item.id}')" title="${t('delete_title')}">✕</button>
        </div>
      `).join('');
}

function addWaterEntry(amount, customTime = null) {
  const now = new Date();
  const time = customTime || `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  appState.waterEntries.unshift({ id: crypto.randomUUID(), date: getTodayStr(), time, amount: Number(amount) });
  saveState(appState);
  renderAll();
}

function deleteWaterEntry(id) {
  appState.waterEntries = appState.waterEntries.filter(e => e.id !== id);
  saveState(appState);
  renderAll();
}

function renderSleep() {
  const norm = appState.sleepNorm;
  document.getElementById('sleep-norm-value').textContent = norm.toFixed(1);

  const days = getLast7DaysKeys();
  const weekLogs = appState.sleepEntries.filter(e => days.includes(e.date));
  const loggedDays = new Set(weekLogs.map(e => e.date)).size;
  const totalH = weekLogs.reduce((s, e) => s + e.hours, 0);
  const avg = loggedDays ? totalH / loggedDays : 0;
  const debt = Math.max(0, loggedDays * norm - totalH);
  const avgQual = weekLogs.length ? (weekLogs.reduce((s, e) => s + (e.quality || 4), 0) / weekLogs.length).toFixed(1) : '0';

  document.getElementById('sleep-avg-value').textContent = `${avg.toFixed(1)} ${t('hour_short')}`;
  document.getElementById('sleep-deficit-value').textContent = `${debt.toFixed(1)} ${t('hour_short')}`;
  document.getElementById('sleep-reg-value').textContent = `${Math.round((loggedDays / 7) * 100)}%`;
  document.getElementById('sleep-qual-value').textContent = `${avgQual} / 5`;

  renderLineChart(
    'sleep-chart',
    days.map(d => formatShortDay(d, appState.lang)),
    days.map(d => appState.sleepEntries.filter(e => e.date === d).reduce((s, e) => s + e.hours, 0)),
    norm
  );

  const listEl = document.getElementById('sleep-log-list');
  listEl.innerHTML = appState.sleepEntries.length === 0
    ? `<div class="empty-state">${t('empty_sleep')}</div>`
    : appState.sleepEntries.map(item => `
        <div class="list-item">
          <div>
            <div class="item-title">${item.start} → ${item.end} · <strong>${item.hours.toFixed(1)} ${t('hour_short')}</strong> · Q ${item.quality || 4}/5</div>
            <div class="item-meta">${item.date} · ${t('deep_phase_short')}: ${item.deepPct || 20}%${item.note ? ' · ' + escapeHtml(item.note) : ''}</div>
          </div>
          <div class="item-actions">
            <button class="icon-btn" onclick="editSleepEntry('${item.id}')" title="${t('edit_title')}">✎</button>
            <button class="icon-btn" onclick="deleteSleepEntry('${item.id}')" title="${t('delete_title')}">✕</button>
          </div>
        </div>
      `).join('');
}

function editSleepEntry(id) {
  const s = appState.sleepEntries.find(x => x.id === id);
  if (!s) return;
  const h = Number(prompt(t('sleep_norm_label'), s.hours));
  const q = Number(prompt(t('quality_label'), s.quality || 4));
  if (!Number.isNaN(h) && h > 0) s.hours = Number(h.toFixed(1));
  if (!Number.isNaN(q) && q >= 1 && q <= 5) s.quality = q;
  saveState(appState);
  renderAll();
}

function calculateBedtimes() {
  const wakeVal = document.getElementById('wake-time-input').value;
  if (!wakeVal) return;
  const [wh, wm] = wakeVal.split(':').map(Number);
  const wakeTotal = wh * 60 + wm;
  const box = document.getElementById('bedtime-results');
  box.classList.remove('hidden');
  box.innerHTML = [6, 5, 4].map(c => {
    let m = (wakeTotal - (c * 90 + 15)) % 1440;
    if (m < 0) m += 1440;
    return `<div class="cycle-pill"><strong>${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}</strong><span>(${c} ${t('cycles_word')})</span></div>`;
  }).join('');
}

function deleteSleepEntry(id) {
  appState.sleepEntries = appState.sleepEntries.filter(e => e.id !== id);
  saveState(appState);
  renderAll();
}

function renderBody() {
  const listEl = document.getElementById('body-metrics-list');
  listEl.innerHTML = appState.bodyMeasurements.length === 0
    ? `<div class="empty-state">${t('empty_body')}</div>`
    : appState.bodyMeasurements.map(m => `
        <div class="list-item">
          <div>
            <div class="item-title">${m.weight} kg · <strong>${escapeHtml(m.stage)}</strong></div>
            <div class="item-meta">${m.date} · ${m.chest} / ${m.waist} / ${m.hips} cm</div>
          </div>
          <div class="item-actions">
            <button class="icon-btn" onclick="editBodyMetric('${m.id}')" title="${t('edit_title')}">✎</button>
            <button class="icon-btn" onclick="deleteBodyMetric('${m.id}')" title="${t('delete_title')}">✕</button>
          </div>
        </div>
      `).join('');
}

function editBodyMetric(id) {
  const m = appState.bodyMeasurements.find(x => x.id === id);
  if (!m) return;
  const w = Number(prompt(t('weight_kg_label'), m.weight));
  const waist = Number(prompt(t('waist_cm_label'), m.waist));
  if (!Number.isNaN(w) && w > 0) m.weight = w;
  if (!Number.isNaN(waist) && waist > 0) m.waist = waist;
  saveState(appState);
  renderHealth();
}

function deleteBodyMetric(id) {
  appState.bodyMeasurements = appState.bodyMeasurements.filter(x => x.id !== id);
  saveState(appState);
  renderHealth();
}