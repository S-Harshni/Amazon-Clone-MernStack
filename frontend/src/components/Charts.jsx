import { money } from '../utils';

// Lightweight SVG charts for the admin dashboard (no external chart CDN).
export function SalesChart({ data }) {
  const width = 640;
  const height = 240;
  const pad = { top: 12, right: 8, bottom: 28, left: 48 };
  const max = Math.max(...data.map((d) => d.sales), 1);
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const step = innerW / data.length;
  const barW = Math.max(4, Math.min(36, step * 0.62));
  const ticks = [0, 0.5, 1].map((t) => Math.round(max * t));
  const labelEvery = Math.ceil(data.length / 7);
  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Daily sales for ${data.length} days, peak ${money(max)}`}>
      {ticks.map((t) => {
        const y = pad.top + innerH - (t / max) * innerH;
        return (
          <g key={t}>
            <line className="grid" x1={pad.left} x2={width - pad.right} y1={y} y2={y} strokeDasharray="3 4" />
            <text x={pad.left - 8} y={y + 4} textAnchor="end">
              ${t}
            </text>
          </g>
        );
      })}
      {data.map((d, i) => {
        const h = (d.sales / max) * innerH;
        const x = pad.left + i * step + (step - barW) / 2;
        return (
          <g key={d._id}>
            <rect className="bar" x={x} y={pad.top + innerH - h} width={barW} height={Math.max(h, 1)} rx="4">
              <title>{`${d._id}: ${money(d.sales)} from ${d.orders} order${d.orders === 1 ? '' : 's'}`}</title>
            </rect>
            {i % labelEvery === 0 && (
              <text x={x + barW / 2} y={height - 8} textAnchor="middle">
                {d._id.slice(5)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function CategoryBars({ data }) {
  const total = data.reduce((a, d) => a + d.count, 0) || 1;
  return (
    <ul className="hbar">
      {data.map((d) => (
        <li key={d._id}>
          <div className="row between">
            <span>{d._id}</span>
            <span className="subtle">
              {d.count} product{d.count === 1 ? '' : 's'} · {Math.round((d.count / total) * 100)}%
            </span>
          </div>
          <div className="hbar-track" aria-hidden="true">
            <div className="hbar-fill" style={{ width: `${(d.count / total) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
