import { useMemo } from 'react';
import {
  buildGroceryList,
  dateKey,
  GROCERY_GROUP_LABEL,
  GROCERY_GROUP_ORDER,
  type GroceryLine,
  monthAnchor,
  monthDates,
  proteinTally,
} from '../data/plan';
import { resolveChoices, usePlanner } from '../state/plannerStore';
import { Meter } from './viz';

export function Grocery() {
  const choicesMap = usePlanner((s) => s.choices);
  const budget = usePlanner((s) => s.budget);
  const prices = usePlanner((s) => s.prices);
  const purchased = usePlanner((s) => s.purchased);
  const setBudget = usePlanner((s) => s.setBudget);
  const setPrice = usePlanner((s) => s.setPrice);
  const togglePurchased = usePlanner((s) => s.togglePurchased);

  const now = new Date();
  const monthName = now.toLocaleDateString(undefined, { month: 'long' });
  const dates = useMemo(() => monthDates(monthAnchor(now)), [now.getFullYear(), now.getMonth()]);

  const lines = useMemo(
    () => buildGroceryList(dates, (date) => resolveChoices(choicesMap[dateKey(date)], date)),
    [dates, choicesMap],
  );
  const tally = useMemo(() => proteinTally(dates), [dates]);

  const costOf = (l: GroceryLine) => prices[l.key] ?? l.estCost;
  const total = lines.reduce((sum, l) => sum + costOf(l), 0);
  const spent = lines.filter((l) => purchased[l.key]).reduce((sum, l) => sum + costOf(l), 0);
  const over = total > budget;

  const byGroup = GROCERY_GROUP_ORDER.map((group) => ({
    group,
    label: GROCERY_GROUP_LABEL[group],
    items: lines.filter((l) => l.group === group),
  })).filter((g) => g.items.length > 0);

  const exportList = () => {
    const text = byGroup
      .map((g) => `## ${g.label}\n` + g.items.map((l) => `- [${purchased[l.key] ? 'x' : ' '}] ${l.item} — ${l.quantityLabel} (≈₹${costOf(l)})`).join('\n'))
      .join('\n\n');
    const blob = new Blob([`# Vitara — ${monthName} grocery list\n\n${text}\n\nEstimated total ≈ ₹${total} · Budget ₹${budget}\n`], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vitara-grocery-list.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="screen" id="main">
      <header>
        <h1 className="brand">Grocery &amp; Budget</h1>
        <p className="tagline">Auto-calculated from your {monthName} plan · prices are editable estimates</p>
      </header>

      <section className="card" aria-labelledby="budget-h">
        <h2 id="budget-h" className="card-title">Monthly budget</h2>
        <label className="field">
          <span className="field-label">Budget (₹)</span>
          <input className="input" type="number" min={0} value={budget} onChange={(e) => setBudget(Number(e.target.value) || 0)} />
        </label>
        <Meter
          label={over ? 'Estimated total — over budget' : 'Estimated total'}
          value={total}
          max={budget || total || 1}
          valueText={`₹${total} / ₹${budget}`}
          tone={over ? 'warn' : 'accent'}
        />
        <Meter label="Marked purchased" value={spent} max={budget || total || 1} valueText={`₹${spent}`} />
        {over && (
          <output className="notice warn-notice">
            ⚠️ The estimated cost (₹{total}) is above your ₹{budget} budget. Edit prices to your market, or swap pricey
            vegetables/fruit — but your fixed protein schedule stays unchanged.
          </output>
        )}
        <p className="sub">Prices are rough starting estimates. Tap any price to set your real local cost.</p>
        <button className="btn btn-ghost" onClick={exportList}>⬇ Export list (.md)</button>
      </section>

      <section className="card" aria-labelledby="tally-h">
        <h2 id="tally-h" className="card-title">Protein this month</h2>
        <ul className="tally">
          {tally.map((t) => <li key={t.label}><strong>{t.count}×</strong> {t.label}</li>)}
        </ul>
        <p className="sub">Counted from the real calendar — not assumed as four of each weekday.</p>
      </section>

      {byGroup.map((g) => (
        <section key={g.group} aria-labelledby={`grp-${g.group}`}>
          <h2 className="section-h" id={`grp-${g.group}`}>{g.label}</h2>
          <ul className="grocery-list">
            {g.items.map((l) => {
              const checked = purchased[l.key] ?? false;
              return (
                <li key={l.key} className={`grocery-item${checked ? ' bought' : ''}`}>
                  <label className="grocery-check">
                    <input type="checkbox" checked={checked} onChange={() => togglePurchased(l.key)} aria-label={`Mark ${l.item} purchased`} />
                    <span className="grocery-name">{l.item}</span>
                  </label>
                  <span className="grocery-qty">{l.quantityLabel}</span>
                  <span className="grocery-price">
                    ₹
                    <input
                      className="price-input"
                      type="number"
                      min={0}
                      value={costOf(l)}
                      onChange={(e) => setPrice(l.key, Number(e.target.value) || 0)}
                      aria-label={`Estimated cost for ${l.item} in rupees`}
                    />
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <p className="footnote">
        Quantities are summed from every recipe across {monthName}, using your breakfast and snack choices. Spice amounts are
        small and shown as a combined estimate.
      </p>
    </main>
  );
}
