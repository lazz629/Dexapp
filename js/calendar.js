let chronoInterval = null;
let chronoSeconds = 0;

function renderCalendar() {
  const today = getTodayStr();
  const blocks = appState.calendarBlocks
    .filter(b => b.date === today)
    .sort((a, b) => a.start.localeCompare(b.start));
  const listEl = document.getElementById('cal-timeline-list');

  if (blocks.length === 0) {
    listEl.innerHTML = `<div class="empty-state">${t('empty_blocks')}</div>`;
  } else {
    listEl.innerHTML = blocks.map(b => `
      <div class="list-item">
        <div class="item-left">
          <button class="checkbox-btn ${b.done ? 'checked' : ''}" onclick="toggleCalBlock('${b.id}')">${b.done ? '✓' : ''}</button>
          <div>
            <div class="item-title ${b.done ? 'done' : ''}">${escapeHtml(b.title)}</div>
            <div class="item-meta">${b.start} · ${t('plan_short')}: ${b.planMins}${t('min_short')} · ${t('fact_short')}: ${b.factMins || 0}${t('min_short')}</div>
          </div>
        </div>
        <div class="item-actions">
          <button class="icon-btn" onclick="editCalBlock('${b.id}')" title="${t('edit_title')}">✎</button>
          <button class="icon-btn" onclick="deleteCalBlock('${b.id}')" title="${t('delete_title')}">✕</button>
        </div>
      </div>
    `).join('');
  }

  const sessEl = document.getElementById('chronometer-sessions-list');
  const todaySessions = appState.timerSessions.filter(s => s.date === today);
  sessEl.innerHTML = todaySessions.length === 0
    ? `<div class="empty-state">${t('empty_sessions')}</div>`
    : todaySessions.map(s => `
        <div class="list-item">
          <div>
            <div class="item-title">${escapeHtml(s.title)}</div>
            <div class="item-meta">${escapeHtml(s.category)} · ${s.mins} ${t('min_short')}</div>
          </div>
          <div class="item-actions">
            <button class="icon-btn" onclick="editTimerSession('${s.id}')" title="${t('edit_title')}">✎</button>
            <button class="icon-btn" onclick="deleteTimerSession('${s.id}')" title="${t('delete_title')}">✕</button>
          </div>
        </div>
      `).join('');

  const cats = ['work', 'study', 'sport', 'personal'];
  const catLabels = [t('cat_work'), t('cat_study'), t('cat_sport'), t('cat_personal')];
  const catHours = cats.map(c => {
    const mins = appState.timerSessions.filter(s => s.category === c).reduce((sum, s) => sum + s.mins, 0);
    return Number((mins / 60).toFixed(1));
  });
  renderBarChart('calendar-week-chart', catLabels, catHours, 10, v => `${v}${t('hour_short')}`);

  const pvfEl = document.getElementById('plan-vs-fact-list');
  pvfEl.innerHTML = cats.map((c, i) => {
    const planH = (appState.calendarBlocks.filter(b => b.category === c).reduce((s, b) => s + b.planMins, 0) / 60).toFixed(1);
    const factH = catHours[i].toFixed(1);
    return `
      <div class="list-item">
        <span class="item-title">${catLabels[i]}</span>
        <span class="item-meta">${t('plan_short')}: <strong>${planH}${t('hour_short')}</strong> · ${t('fact_short')}: <strong>${factH}${t('hour_short')}</strong></span>
      </div>
    `;
  }).join('');
}

function toggleCalBlock(id) {
  const b = appState.calendarBlocks.find(x => x.id === id);
  if (b) {
    b.done = !b.done;
    b.factMins = b.done ? b.planMins : 0;
  }
  saveState(appState);
  renderCalendar();
}

function editCalBlock(id) {
  const b = appState.calendarBlocks.find(x => x.id === id);
  if (!b) return;
  const nextTitle = prompt(t('title_label'), b.title);
  if (!nextTitle || !nextTitle.trim()) return;
  const nextMins = Number(prompt(t('plan_mins_label'), b.planMins));
  b.title = nextTitle.trim();
  if (!Number.isNaN(nextMins) && nextMins > 0) b.planMins = nextMins;
  saveState(appState);
  renderCalendar();
}

function deleteCalBlock(id) {
  appState.calendarBlocks = appState.calendarBlocks.filter(x => x.id !== id);
  saveState(appState);
  renderCalendar();
}

function editTimerSession(id) {
  const s = appState.timerSessions.find(x => x.id === id);
  if (!s) return;
  const nextTitle = prompt(t('title_label'), s.title);
  if (!nextTitle || !nextTitle.trim()) return;
  const nextMins = Number(prompt(t('plan_mins_label'), s.mins));
  s.title = nextTitle.trim();
  if (!Number.isNaN(nextMins) && nextMins > 0) s.mins = nextMins;
  saveState(appState);
  renderCalendar();
}

function deleteTimerSession(id) {
  appState.timerSessions = appState.timerSessions.filter(x => x.id !== id);
  saveState(appState);
  renderCalendar();
}

function toggleChronometer() {
  const btn = document.getElementById('chronometer-toggle-btn');
  const display = document.getElementById('chronometer-display');

  if (chronoInterval) {
    clearInterval(chronoInterval);
    chronoInterval = null;
    btn.textContent = t('start_btn');
    const mins = Math.max(1, Math.round(chronoSeconds / 60));
    const title = document.getElementById('chronometer-task-input').value.trim() || t('focus_session_default');
    const category = document.getElementById('chronometer-category-select').value;
    appState.timerSessions.unshift({ id: crypto.randomUUID(), date: getTodayStr(), title, category, mins });
    chronoSeconds = 0;
    display.textContent = '00:00:00';
    saveState(appState);
    renderCalendar();
  } else {
    btn.textContent = t('stop_save_btn');
    chronoInterval = setInterval(() => {
      chronoSeconds++;
      const h = String(Math.floor(chronoSeconds / 3600)).padStart(2, '0');
      const m = String(Math.floor((chronoSeconds % 3600) / 60)).padStart(2, '0');
      const s = String(chronoSeconds % 60).padStart(2, '0');
      display.textContent = `${h}:${m}:${s}`;
    }, 1000);
  }
}