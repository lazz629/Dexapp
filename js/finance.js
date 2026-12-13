function renderFinance() {
  const search = (document.getElementById('fin-search-input')?.value || '').toLowerCase();
  const catFilter = document.getElementById('fin-filter-cat')?.value || 'all';
  const curr = appState.currency || 'RUB';

  const income = appState.transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = appState.transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const balance = income - expense;

  document.getElementById('fin-month-balance').textContent = formatMoney(balance, curr);
  document.getElementById('fin-inc-exp-meta').textContent = `+${formatMoney(income, curr)} · −${formatMoney(expense, curr)}`;
  renderBudgetRing('fin-budget-ring', expense, appState.monthlyBudget);

  const days = getLast7DaysKeys();
  renderBarChart(
    'finance-chart',
    days.map(d => formatShortDay(d, appState.lang)),
    days.map(d => appState.transactions.filter(t => t.date === d && t.type === 'expense').reduce((s, t) => s + t.amount, 0)),
    5000,
    v => `${v}`
  );

  const catTotals = {};
  appState.transactions.filter(t => t.type === 'expense').forEach(t => {
    catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
  });
  const topCats = Object.entries(catTotals).sort((a, b) => b[1] - a[1]).slice(0, 3);
  document.getElementById('fin-top-categories').innerHTML = topCats.length === 0
    ? `<div class="muted-text small">${t('empty_top_cats')}</div>`
    : topCats.map(([cat, sum]) => `
        <div class="list-item"><span class="item-title">${escapeHtml(cat)}</span><strong>${formatMoney(sum, curr)}</strong></div>
      `).join('');

  const filteredTx = appState.transactions.filter(tx => {
    const matchCat = catFilter === 'all' || tx.category === catFilter;
    const matchText = !search || tx.category.toLowerCase().includes(search) || (tx.note || '').toLowerCase().includes(search);
    return matchCat && matchText;
  });

  document.getElementById('fin-tx-list').innerHTML = filteredTx.length === 0
    ? `<div class="empty-state">${t('empty_tx')}</div>`
    : filteredTx.map(tx => {
        const txCurr = tx.currency || appState.accountCurrencies[tx.account] || curr;
        return `
          <div class="list-item">
            <div>
              <div class="item-title">${escapeHtml(tx.category)}${tx.note ? ' · ' + escapeHtml(tx.note) : ''}</div>
              <div class="item-meta">${tx.date} · ${escapeHtml(tx.account)} (${txCurr})</div>
            </div>
            <div class="item-actions">
              <strong>${tx.type === 'income' ? '+' : '−'}${formatMoney(tx.amount, txCurr)}</strong>
              <button class="icon-btn" onclick="editTx('${tx.id}')" title="${t('edit_title')}">✎</button>
              <button class="icon-btn" onclick="deleteTx('${tx.id}')" title="${t('delete_title')}">✕</button>
            </div>
          </div>
        `;
      }).join('');

  const accEntries = Object.entries(appState.accounts);
  document.getElementById('fin-accounts-list').innerHTML = `
    <div class="card" style="padding:12px; margin-bottom:8px;">
      <div class="inline-calc-row" style="margin-top:0;">
        <input type="text" id="new-account-name" class="input" placeholder="${t('new_account_placeholder')}" />
        <select id="new-account-curr" class="input" style="max-width:92px;">
          <option value="RUB" ${curr === 'RUB' ? 'selected' : ''}>RUB</option>
          <option value="USD" ${curr === 'USD' ? 'selected' : ''}>USD</option>
          <option value="EUR" ${curr === 'EUR' ? 'selected' : ''}>EUR</option>
        </select>
        <input type="number" id="new-account-bal" class="input" style="max-width:105px;" step="any" placeholder="0" />
        <button type="button" class="btn btn-sm btn-primary" onclick="addAccount()">+</button>
      </div>
    </div>
    ${accEntries.map(([acc, val]) => {
      const accCurr = appState.accountCurrencies[acc] || curr;
      return `
        <div class="list-item">
          <div class="item-title">${escapeHtml(acc)} <span class="muted-text small">${accCurr}</span></div>
          <div class="item-actions">
            <strong>${formatMoney(val, accCurr)}</strong>
            <button class="icon-btn" onclick="editAccountBalance('${escapeJsStr(acc)}')" title="${t('edit_title')}">✎</button>
            ${accEntries.length > 1 ? `<button class="icon-btn" onclick="deleteAccount('${escapeJsStr(acc)}')" title="${t('delete_title')}">✕</button>` : ''}
          </div>
        </div>
      `;
    }).join('')}
  `;

  const accNames = Object.keys(appState.accounts);
  document.getElementById('fin-goals-list').innerHTML = appState.savingsGoals.length === 0
    ? `<div class="empty-state">${t('empty_goals')}</div>`
    : appState.savingsGoals.map(g => {
        const gCurr = g.currency || curr;
        const pct = Math.min(100, Math.round((g.current / Math.max(1, g.target)) * 100));
        const defaultAcc = accNames[0] || '';
        return `
          <div class="card">
            <div class="row-between" style="margin-bottom:8px;">
              <div>
                <div class="item-title">${escapeHtml(g.name)}</div>
                <div class="item-meta">${formatMoney(g.current, gCurr)} / ${formatMoney(g.target, gCurr)} (${pct}%)</div>
              </div>
              <div class="item-actions">
                <button class="btn btn-sm btn-primary" onclick="transferToGoal('${g.id}', '${escapeJsStr(defaultAcc)}')">${t('top_up_btn')}</button>
                <button class="icon-btn" onclick="editGoal('${g.id}')" title="${t('edit_title')}">✎</button>
                <button class="icon-btn" onclick="deleteGoal('${g.id}')" title="${t('delete_title')}">✕</button>
              </div>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          </div>
        `;
      }).join('');

  document.getElementById('fin-recurring-list').innerHTML = appState.recurringPayments.length === 0
    ? `<div class="empty-state">${t('empty_recurring')}</div>`
    : appState.recurringPayments.map(r => {
        const rCurr = r.currency || curr;
        return `
          <div class="list-item">
            <div><div class="item-title">${escapeHtml(r.name)}</div><div class="item-meta">${t('day_word')}: ${r.day}</div></div>
            <div class="item-actions">
              <strong>${formatMoney(r.amount, rCurr)}</strong>
              <button class="icon-btn" onclick="editRecurring('${r.id}')" title="${t('edit_title')}">✎</button>
              <button class="icon-btn" onclick="deleteRecurring('${r.id}')" title="${t('delete_title')}">✕</button>
            </div>
          </div>
        `;
      }).join('');
}

function addAccount() {
  const nameInp = document.getElementById('new-account-name');
  const currSel = document.getElementById('new-account-curr');
  const balInp = document.getElementById('new-account-bal');
  const name = nameInp.value.trim();
  const accCurr = currSel ? currSel.value : (appState.currency || 'RUB');
  const bal = Number(balInp.value) || 0;
  if (!name) return;
  appState.accounts[name] = bal;
  appState.accountCurrencies[name] = accCurr;
  nameInp.value = '';
  balInp.value = '';
  saveState(appState);
  renderFinance();
}

function editAccountBalance(accName) {
  const current = appState.accounts[accName] || 0;
  const accCurr = appState.accountCurrencies[accName] || appState.currency || 'RUB';
  const nextVal = Number(prompt(`${t('amount_label')} (${accName}, ${accCurr}):`, current));
  if (Number.isNaN(nextVal)) return;
  appState.accounts[accName] = nextVal;
  saveState(appState);
  renderFinance();
}

function deleteAccount(accName) {
  if (Object.keys(appState.accounts).length <= 1) return;
  delete appState.accounts[accName];
  delete appState.accountCurrencies[accName];
  saveState(appState);
  renderFinance();
}

function transferToGoal(goalId, defaultAcc) {
  const goal = appState.savingsGoals.find(x => x.id === goalId);
  if (!goal) return;
  const accounts = Object.keys(appState.accounts);
  const fromAcc = prompt(`${t('from_label')} (${accounts.join(', ')}):`, defaultAcc);
  if (!fromAcc || !Object.prototype.hasOwnProperty.call(appState.accounts, fromAcc)) return;
  const accCurr = appState.accountCurrencies[fromAcc] || appState.currency || 'RUB';
  const amount = Number(prompt(`${t('amount_label')} (${accCurr}) → ${goal.name}:`, 5000));
  if (Number.isNaN(amount) || amount <= 0) return;

  appState.accounts[fromAcc] = (appState.accounts[fromAcc] || 0) - amount;
  goal.current += amount;
  if (!goal.currency) goal.currency = accCurr;
  appState.transactions.unshift({
    id: crypto.randomUUID(),
    date: getTodayStr(),
    type: 'expense',
    amount,
    currency: accCurr,
    category: t('cat_savings'),
    account: fromAcc,
    note: `→ ${goal.name}`
  });
  saveState(appState);
  renderFinance();
}

function editGoal(id) {
  const g = appState.savingsGoals.find(x => x.id === id);
  if (!g) return;
  const name = prompt(t('title_label'), g.name);
  const target = Number(prompt(t('target_label'), g.target));
  if (name && name.trim()) g.name = name.trim();
  if (!Number.isNaN(target) && target > 0) g.target = target;
  saveState(appState);
  renderFinance();
}

function deleteGoal(id) {
  appState.savingsGoals = appState.savingsGoals.filter(x => x.id !== id);
  saveState(appState);
  renderFinance();
}

function editRecurring(id) {
  const r = appState.recurringPayments.find(x => x.id === id);
  if (!r) return;
  const amount = Number(prompt(t('amount_label'), r.amount));
  if (!Number.isNaN(amount) && amount > 0) r.amount = amount;
  saveState(appState);
  renderFinance();
}

function deleteRecurring(id) {
  appState.recurringPayments = appState.recurringPayments.filter(x => x.id !== id);
  saveState(appState);
  renderFinance();
}

function editTx(id) {
  const tx = appState.transactions.find(x => x.id === id);
  if (!tx) return;
  const amount = Number(prompt(t('amount_label'), tx.amount));
  const note = prompt(t('comment_label'), tx.note || '');
  if (!Number.isNaN(amount) && amount > 0) tx.amount = amount;
  if (note !== null) tx.note = note.trim();
  saveState(appState);
  renderFinance();
}

function deleteTx(id) {
  appState.transactions = appState.transactions.filter(x => x.id !== id);
  saveState(appState);
  renderFinance();
}

function escapeJsStr(str) {
  return String(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}