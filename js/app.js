let appState = loadState();
let onboardingStep = 0;
const TOTAL_ONBOARDING_STEPS = 6;
let chatHistory = [];

document.addEventListener('DOMContentLoaded', () => {
  applyTheme(appState.theme);
  applyCurrency(appState.currency);
  applyI18n(appState.lang);
  if (!appState.onboarded) {
    document.getElementById('onboarding').classList.remove('hidden');
    renderOnboardingDots();
  } else {
    showMainApp();
  }
  bindForms();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});

function renderOnboardingDots() {
  const el = document.getElementById('onboarding-dots');
  el.innerHTML = Array.from({ length: TOTAL_ONBOARDING_STEPS }, (_, i) =>
    `<span class="dot ${i === onboardingStep ? 'active' : ''}"></span>`
  ).join('');
}

function nextOnboardingStep() {
  if (onboardingStep < TOTAL_ONBOARDING_STEPS - 1) {
    onboardingStep++;
    document.querySelectorAll('.onboarding-step').forEach((s, i) => s.classList.toggle('active', i === onboardingStep));
    renderOnboardingDots();
  }
}

function showMainApp() {
  document.getElementById('onboarding').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  document.getElementById('settings-name-input').value = appState.userName;
  if (chatHistory.length === 0) {
    chatHistory.push({
      role: 'bot',
      text: t('coach_greeting', { name: appState.userName || t('friend') })
    });
  }
  renderAll();
}

function switchTab(tabName) {
  document.querySelectorAll('.tab-view').forEach(s => s.classList.remove('active'));
  document.getElementById(`tab-${tabName}`).classList.add('active');
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
  renderAll();
}

function switchSubTab(group, subName) {
  const container = document.getElementById(`${group}-subtabs`);
  container.querySelectorAll('.sub-tab').forEach(b => b.classList.toggle('active', b.dataset.sub === subName));
  document.querySelectorAll(`#tab-${group} .sub-view`).forEach(v => v.classList.remove('active'));
  document.getElementById(`${group}-sub-${subName}`).classList.add('active');
  renderAll();
}

function setTheme(theme) {
  appState.theme = theme;
  saveState(appState);
  applyTheme(theme);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.querySelectorAll('#theme-switcher .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.themeVal === theme));
}

function setLanguage(lang) {
  appState.lang = lang;
  saveState(appState);
  document.querySelectorAll('#lang-switcher .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.langVal === lang));
  renderAll();
}

function setCurrency(curr) {
  appState.currency = curr;
  saveState(appState);
  applyCurrency(curr);
  renderAll();
}

function applyCurrency(curr) {
  document.querySelectorAll('#currency-switcher .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.currVal === curr));
}

function saveUserName() {
  const val = document.getElementById('settings-name-input').value.trim();
  if (!val) return;
  appState.userName = val;
  saveState(appState);
  renderAll();
}

function toggleCoachReminders() {
  appState.coachEnabled = !appState.coachEnabled;
  saveState(appState);
  renderAll();
}

function toggleCoachChat() {
  const drawer = document.getElementById('coach-chat-drawer');
  drawer.classList.toggle('hidden');
  if (!drawer.classList.contains('hidden')) renderCoachChat();
}

function renderCoachChat() {
  const chips = [t('chip_water'), t('chip_sleep'), t('chip_budget')];
  document.getElementById('coach-prompt-chips').innerHTML = chips
    .map(c => `<button type="button" class="chip-btn" onclick="sendCoachMessage('${escapeJsStr(c)}')">${escapeHtml(c)}</button>`)
    .join('');

  const box = document.getElementById('coach-chat-messages');
  box.innerHTML = chatHistory.map(m => `<div class="chat-bubble ${m.role}">${escapeHtml(m.text)}</div>`).join('');
  box.scrollTop = box.scrollHeight;
}

function sendCoachMessage(text) {
  const clean = String(text || '').trim();
  if (!clean) return;
  chatHistory.push({ role: 'user', text: clean });
  chatHistory.push({ role: 'bot', text: buildCoachReply(clean, appState, getTodayStr()) });
  renderCoachChat();
}

function populateAccountSelects() {
  const accs = Object.keys(appState.accounts);
  const opts = accs.map(a => {
    const c = appState.accountCurrencies[a] || appState.currency || 'RUB';
    return `<option value="${escapeHtml(a)}">${escapeHtml(a)} (${c})</option>`;
  }).join('');
  const txAcc = document.getElementById('tx-account');
  const trFrom = document.getElementById('tr-from');
  const trTo = document.getElementById('tr-to');
  if (txAcc) txAcc.innerHTML = opts;
  if (trFrom) trFrom.innerHTML = opts;
  if (trTo) {
    trTo.innerHTML = opts;
    if (accs.length > 1) trTo.selectedIndex = 1;
  }
}

function openModal(id) {
  if (id === 'modal-water-entry') {
    const now = new Date();
    document.getElementById('water-time-input').value = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }
  if (id === 'modal-sleep-entry') {
    document.getElementById('sleep-date-input').value = getTodayStr();
  }
  if (id === 'modal-tx' || id === 'modal-transfer') {
    populateAccountSelects();
  }
  document.getElementById(id).classList.remove('hidden');
}

function closeModal(id) { document.getElementById(id).classList.add('hidden'); }
function closeModalOnBackdrop(e, id) { if (e.target.id === id) closeModal(id); }

function renderAll() {
  applyI18n(appState.lang);
  applyCurrency(appState.currency);
  const locale = appState.lang === 'en' ? 'en-US' : 'ru-RU';
  const displayName = appState.userName || t('friend');
  document.getElementById('current-date-label').textContent =
    new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  document.getElementById('user-name-display').textContent = displayName;

  const sidebarNameEl = document.getElementById('sidebar-user-name');
  const sidebarAvatarEl = document.getElementById('sidebar-user-avatar');
  if (sidebarNameEl) sidebarNameEl.textContent = displayName;
  if (sidebarAvatarEl) sidebarAvatarEl.textContent = displayName.charAt(0).toUpperCase();

  document.getElementById('coach-toggle-btn').textContent = appState.coachEnabled ? t('enabled') : t('disabled');

  renderCalendar();
  renderHealth();
  renderFinance();
  renderAnalytics();
}

function bindForms() {
  document.getElementById('onboarding-form').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('onboarding-name-input').value.trim();
    if (!name) return;
    appState.userName = name;
    appState.onboarded = true;
    saveState(appState);
    showMainApp();
  });

  document.getElementById('coach-chat-form').addEventListener('submit', e => {
    e.preventDefault();
    const inp = document.getElementById('coach-chat-input');
    sendCoachMessage(inp.value);
    inp.value = '';
  });

  document.getElementById('cal-block-form').addEventListener('submit', e => {
    e.preventDefault();
    appState.calendarBlocks.push({
      id: crypto.randomUUID(),
      date: getTodayStr(),
      start: document.getElementById('cal-start-input').value,
      planMins: Number(document.getElementById('cal-plan-mins-input').value),
      factMins: 0,
      title: document.getElementById('cal-title-input').value.trim(),
      category: document.getElementById('cal-cat-input').value,
      done: false
    });
    saveState(appState);
    closeModal('modal-cal-block');
    renderCalendar();
  });

  document.getElementById('gym-ex-form').addEventListener('submit', e => {
    e.preventDefault();
    appState.gymExercises.push({
      id: crypto.randomUUID(),
      name: document.getElementById('gym-ex-name').value.trim(),
      sets: Number(document.getElementById('gym-ex-sets').value),
      reps: Number(document.getElementById('gym-ex-reps').value),
      weight: Number(document.getElementById('gym-ex-weight').value),
      rpe: Number(document.getElementById('gym-ex-rpe').value),
      note: document.getElementById('gym-ex-note').value.trim(),
      done: false
    });
    saveState(appState);
    closeModal('modal-gym-ex');
    renderHealth();
  });

  document.getElementById('body-form').addEventListener('submit', e => {
    e.preventDefault();
    appState.bodyMeasurements.unshift({
      id: crypto.randomUUID(),
      date: getTodayStr(),
      weight: Number(document.getElementById('body-weight').value),
      chest: Number(document.getElementById('body-chest').value),
      waist: Number(document.getElementById('body-waist').value),
      hips: Number(document.getElementById('body-hips').value),
      stage: document.getElementById('body-stage').value
    });
    saveState(appState);
    closeModal('modal-body');
    renderHealth();
  });

  document.getElementById('water-norm-form').addEventListener('submit', e => {
    e.preventDefault();
    const w = Number(document.getElementById('water-weight-input').value);
    const a = Number(document.getElementById('water-activity-input').value);
    const c = Number(document.getElementById('water-climate-input').value);
    appState.waterNorm = Math.round(w * 30 * a * c);
    saveState(appState);
    closeModal('modal-water-norm');
    renderHealth();
  });

  document.getElementById('water-entry-form').addEventListener('submit', e => {
    e.preventDefault();
    addWaterEntry(document.getElementById('water-amount-input').value, document.getElementById('water-time-input').value);
    closeModal('modal-water-entry');
  });

  document.getElementById('sleep-norm-form').addEventListener('submit', e => {
    e.preventDefault();
    const age = Number(document.getElementById('sleep-age-input').value);
    const act = Number(document.getElementById('sleep-activity-input').value);
    const str = Number(document.getElementById('sleep-stress-input').value);
    const base = age < 18 ? 9.0 : (age >= 65 ? 7.5 : 8.0);
    appState.sleepNorm = Number((base + act * 0.3 + str * 0.3).toFixed(1));
    saveState(appState);
    closeModal('modal-sleep-norm');
    renderHealth();
  });

  document.getElementById('sleep-entry-form').addEventListener('submit', e => {
    e.preventDefault();
    const start = document.getElementById('sleep-start-input').value;
    const end = document.getElementById('sleep-end-input').value;
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    let diff = (eh * 60 + em) - (sh * 60 + sm);
    if (diff <= 0) diff += 1440;
    appState.sleepEntries.unshift({
      id: crypto.randomUUID(),
      date: document.getElementById('sleep-date-input').value,
      start,
      end,
      hours: Number((diff / 60).toFixed(1)),
      quality: Number(document.getElementById('sleep-quality-input').value),
      deepPct: Number(document.getElementById('sleep-deep-input').value),
      note: document.getElementById('sleep-note-input').value.trim()
    });
    saveState(appState);
    closeModal('modal-sleep-entry');
    renderHealth();
  });

  document.getElementById('tx-form').addEventListener('submit', e => {
    e.preventDefault();
    const type = document.getElementById('tx-type').value;
    const amount = Number(document.getElementById('tx-amount').value);
    const category = document.getElementById('tx-cat').value;
    const account = document.getElementById('tx-account').value;
    const note = document.getElementById('tx-note').value.trim();
    const txCurr = appState.accountCurrencies[account] || appState.currency || 'RUB';

    appState.transactions.unshift({
      id: crypto.randomUUID(),
      date: getTodayStr(),
      type,
      amount,
      currency: txCurr,
      category,
      account,
      note
    });
    appState.accounts[account] = (appState.accounts[account] || 0) + (type === 'income' ? amount : -amount);
    saveState(appState);
    closeModal('modal-tx');
    renderFinance();
  });

  document.getElementById('transfer-form').addEventListener('submit', e => {
    e.preventDefault();
    const from = document.getElementById('tr-from').value;
    const to = document.getElementById('tr-to').value;
    const amount = Number(document.getElementById('tr-amount').value);
    if (from !== to && amount > 0) {
      appState.accounts[from] = (appState.accounts[from] || 0) - amount;
      appState.accounts[to] = (appState.accounts[to] || 0) + amount;
      saveState(appState);
    }
    closeModal('modal-transfer');
    renderFinance();
  });

  document.getElementById('goal-form').addEventListener('submit', e => {
    e.preventDefault();
    appState.savingsGoals.push({
      id: crypto.randomUUID(),
      name: document.getElementById('goal-name').value.trim(),
      current: 0,
      target: Number(document.getElementById('goal-target').value),
      currency: appState.currency || 'RUB'
    });
    saveState(appState);
    closeModal('modal-goal');
    renderFinance();
  });

  document.getElementById('recurring-form').addEventListener('submit', e => {
    e.preventDefault();
    appState.recurringPayments.push({
      id: crypto.randomUUID(),
      name: document.getElementById('rec-name').value.trim(),
      amount: Number(document.getElementById('rec-amount').value),
      day: Number(document.getElementById('rec-day').value),
      currency: appState.currency || 'RUB'
    });
    saveState(appState);
    closeModal('modal-recurring');
    renderFinance();
  });
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}