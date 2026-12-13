const STORAGE_KEY = 'dexapp_life_os_v5';

const CURRENCY_SYMBOLS = {
  RUB: '₽',
  USD: '$',
  EUR: '€'
};

function getCurrencySymbol(curr) {
  return CURRENCY_SYMBOLS[curr] || CURRENCY_SYMBOLS.RUB;
}

function formatMoney(amount, curr) {
  const code = curr || (typeof appState !== 'undefined' && appState.currency) || 'RUB';
  const sym = getCurrencySymbol(code);
  const num = Number(amount) || 0;
  const formatted = num.toLocaleString(undefined, {
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2
  });
  return code === 'USD' || code === 'EUR' ? `${sym}${formatted}` : `${formatted} ${sym}`;
}

function getTodayStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getLast7DaysKeys() {
  const keys = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
  }
  return keys;
}

const DEFAULT_STATE = {
  onboarded: false,
  userName: '',
  theme: 'light',
  lang: 'ru',
  currency: 'RUB',
  coachEnabled: true,
  lastActiveDate: getTodayStr(),

  calendarBlocks: [],
  timerSessions: [],

  activeSplit: 'Push / Pull / Legs',
  gymExercises: [],
  sportStreak: 0,
  bodyMeasurements: [],

  waterNorm: 2100,
  waterEntries: [],

  sleepNorm: 8.0,
  sleepEntries: [],

  accounts: { 'Карта': 45000, 'Наличные': 8000, 'Вклад': 120000 },
  accountCurrencies: { 'Карта': 'RUB', 'Наличные': 'RUB', 'Вклад': 'RUB' },
  monthlyBudget: 80000,
  transactions: [],
  savingsGoals: [],
  recurringPayments: []
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const state = { ...structuredClone(DEFAULT_STATE), ...JSON.parse(raw) };
    state.accountCurrencies = { ...state.accountCurrencies };
    Object.keys(state.accounts).forEach(acc => {
      if (!state.accountCurrencies[acc]) state.accountCurrencies[acc] = state.currency || 'RUB';
    });

    const today = getTodayStr();
    if (state.lastActiveDate !== today) {
      const workedOut = state.gymExercises.some(e => e.done);
      state.sportStreak = workedOut ? state.sportStreak + 1 : 0;
      state.gymExercises = state.gymExercises.map(e => ({ ...e, done: false }));
      state.lastActiveDate = today;
      saveState(state);
    }
    return state;
  } catch (e) {
    return structuredClone(DEFAULT_STATE);
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}