/**
 * Small, accessible visualization primitives for the dashboard.
 *
 * Design (per dataviz guidance):
 * - Magnitude → single-hue meters (the brand accent). No categorical palette.
 * - Change-over-time → one 2px line, recessive, direct-labelled at the end.
 * - Identity is never color-alone: every mark carries a text/ARIA label.
 * - Marks are thin with rounded ends; grid/axes stay recessive.
 */

type Tone = 'accent' | 'good' | 'warn';

const toneVar: Record<Tone, string> = {
  accent: 'var(--accent)',
  good: 'var(--accent)',
  warn: 'var(--warn)',
};

export function ProgressRing({
  value,
  max,
  unit,
  label,
  centerText,
  subText,
  tone = 'accent',
}: {
  value: number;
  max: number;
  unit: string;
  label: string;
  centerText: string;
  subText: string;
  tone?: Tone;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const size = 104;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dash = circ * pct;
  const pctLabel = Math.round(pct * 100);

  return (
    <div
      className="ring"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={Math.round(max)}
      aria-valuenow={Math.round(value)}
      aria-label={`${label}: ${centerText} of ${Math.round(max)}${unit} goal, ${pctLabel} percent`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" focusable="false">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-alt)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={toneVar[tone]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="ring-center" aria-hidden="true">
        <div className="ring-value">{centerText}</div>
        <div className="ring-sub">{subText}</div>
      </div>
    </div>
  );
}

/**
 * Horizontal single-hue magnitude meter with a direct value label.
 * Identity comes from the text label, never color alone.
 */
export function Meter({
  label,
  value,
  max,
  valueText,
  tone = 'accent',
}: {
  label: string;
  value: number;
  max: number;
  valueText: string;
  tone?: Tone;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <div className="meter">
      <div className="meter-head">
        <span className="meter-label">{label}</span>
        <span className="meter-value">{valueText}</span>
      </div>
      <div
        className="meter-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={Math.round(max)}
        aria-valuenow={Math.round(value)}
        aria-label={`${label}: ${valueText}`}
      >
        <div className="meter-fill" style={{ width: `${pct * 100}%`, background: toneVar[tone] }} />
      </div>
    </div>
  );
}

export function Sparkline({
  values,
  ariaLabel,
  width = 120,
  height = 40,
}: {
  values: number[];
  ariaLabel: string;
  width?: number;
  height?: number;
}) {
  if (values.length < 2) {
    return (
      <svg width={width} height={height} role="img" aria-label={ariaLabel}>
        <line x1={4} y1={height - 6} x2={width - 4} y2={height - 6} stroke="var(--border)" strokeWidth={2} strokeDasharray="3 4" />
      </svg>
    );
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 4;
  const w = width - pad * 2;
  const h = height - pad * 2;
  const points = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * w;
    const y = pad + (1 - (v - min) / span) * h;
    return [x, y] as const;
  });
  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const last = points[points.length - 1];

  return (
    <svg width={width} height={height} role="img" aria-label={ariaLabel} focusable="false">
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r={3} fill="var(--accent)" />
    </svg>
  );
}
