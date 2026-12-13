function formatShortDay(dateStr, lang) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(lang === 'en' ? 'en-US' : 'ru-RU', { weekday: 'short' });
}

function renderBarChart(containerId, labels, values, maxRef, formatter = v => v) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const maxVal = Math.max(maxRef || 1, ...values, 1);
  const width = 360;
  const height = 164;
  const count = Math.max(1, labels.length);
  const usableW = width - 24;
  const slotW = usableW / count;
  const barWidth = Math.min(28, Math.max(12, slotW * 0.52));

  let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}">`;
  labels.forEach((lbl, idx) => {
    const val = values[idx] || 0;
    const barH = val === 0 ? 4 : Math.max(8, Math.round((val / maxVal) * 90));
    const cx = 12 + idx * slotW + slotW / 2;
    const x = cx - barWidth / 2;
    const y = 124 - barH;
    const opacity = val === 0 ? 0.18 : (idx === count - 1 ? 1 : 0.65);

    svg += `
      <text x="${cx}" y="${y - 6}" text-anchor="middle"
            font-size="10" font-weight="600" fill="var(--text-secondary)">${val > 0 ? formatter(val) : ''}</text>
      <rect x="${x}" y="${y}" width="${barWidth}" height="${barH}" rx="6"
            fill="currentColor" fill-opacity="${opacity}" />
      <text x="${cx}" y="146" text-anchor="middle"
            font-size="10.5" font-weight="500" fill="var(--text-muted)">${lbl}</text>
    `;
  });
  svg += `</svg>`;
  el.innerHTML = svg;
}

function renderLineChart(containerId, labels, values, normVal) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const maxVal = Math.max((normVal || 8) + 1.5, ...values, 10);
  const width = 360;
  const height = 164;
  const padX = 22;
  const stepX = (width - padX * 2) / Math.max(1, labels.length - 1);

  const points = values.map((val, idx) => ({
    x: padX + idx * stepX,
    y: 120 - (val / maxVal) * 84,
    val,
    lbl: labels[idx]
  }));

  const poly = points.map(p => `${p.x},${p.y}`).join(' ');
  const normY = 120 - ((normVal || 8) / maxVal) * 84;

  let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}">
    <line x1="${padX}" y1="${normY}" x2="${width - padX}" y2="${normY}" stroke="var(--border-strong)" stroke-dasharray="4 4" stroke-width="1" />
    <polyline fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" points="${poly}" />`;

  points.forEach(p => {
    svg += `
      <text x="${p.x}" y="${p.y - 8}" text-anchor="middle" font-size="10" font-weight="600" fill="var(--text-secondary)">${p.val > 0 ? p.val.toFixed(1) : ''}</text>
      <circle cx="${p.x}" cy="${p.y}" r="4" fill="var(--bg-surface)" stroke="currentColor" stroke-width="2" />
      <text x="${p.x}" y="146" text-anchor="middle" font-size="10.5" font-weight="500" fill="var(--text-muted)">${p.lbl}</text>
    `;
  });
  svg += `</svg>`;
  el.innerHTML = svg;
}

function renderBudgetRing(containerId, spent, budget) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const pct = Math.min(100, Math.round((spent / Math.max(1, budget)) * 100));
  const r = 24;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;

  el.innerHTML = `
    <svg width="62" height="62" viewBox="0 0 62 62">
      <circle cx="31" cy="31" r="${r}" fill="none" stroke="var(--bg-surface-elevated)" stroke-width="6" />
      <circle cx="31" cy="31" r="${r}" fill="none" stroke="currentColor" stroke-width="6"
              stroke-dasharray="${c}" stroke-dashoffset="${offset}" stroke-linecap="round"
              transform="rotate(-90 31 31)" />
      <text x="31" y="35" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text-primary)">${pct}%</text>
    </svg>
  `;
}