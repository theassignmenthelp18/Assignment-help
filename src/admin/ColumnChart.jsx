// One-series column chart over days (dashboard). Follows the data-viz spec:
// <=24px columns, 4px rounded tops (square at the baseline), 2px surface gap between bars,
// hairline solid grid, one peak label, a tooltip per column (hover and keyboard) and a table view.
import { useEffect, useRef, useState } from 'react';

const MARGIN = { top: 22, right: 8, bottom: 26, left: 48 };
const fmtDay = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Clean axis steps: 1, 2, 2.5, 5 x 10^n so the ticks are round numbers (whole numbers for counts). */
function niceTicks(max, count = 4, integer = false) {
  if (!(max > 0)) return [0, 1];
  const rough = max / count;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const r = rough / mag;
  const steps = integer ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10];
  let step = steps.find((x) => r <= x) * mag;
  if (integer) step = Math.max(1, Math.round(step));
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => Math.round(i * step * 100) / 100);
}

/** Axis numbers: in full under 10,000, compact above (10K, 1.2M). */
const axisNumber = (n, maxTick) =>
  maxTick >= 10000 ? new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(n) : n.toLocaleString('en-IN');

function columnPath(x, y, w, h) {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

export default function ColumnChart({ title, data, valueKey, format, unit, loading, integer = false, height = 200 }) {
  const wrapRef = useRef(null);
  const [width, setWidth] = useState(560);
  const [active, setActive] = useState(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(260, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const values = data.map((d) => Number(d[valueKey]) || 0);
  const ticks = niceTicks(Math.max(...values, 0), 4, integer);
  const maxTick = ticks[ticks.length - 1] || 1;
  const plotW = width - MARGIN.left - MARGIN.right;
  const plotH = height - MARGIN.top - MARGIN.bottom;
  const slot = plotW / Math.max(1, data.length);
  const barW = Math.max(1, Math.min(24, slot - 2));
  const yOf = (v) => MARGIN.top + plotH - (v / maxTick) * plotH;
  const peak = values.reduce((best, v, i) => (v > values[best] ? i : best), 0);
  const total = values.reduce((s, v) => s + v, 0);
  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(plotW / 70))));

  const summary =
    total > 0
      ? `${title}: ${format(total)} in total over ${data.length} days; highest ${format(values[peak])} on ${fmtDay(data[peak].date)}.`
      : `${title}: none in the last ${data.length} days.`;

  const onKeyDown = (e) => {
    if (!data.length) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setActive((i) => {
        const start = i ?? data.length - 1;
        return Math.min(data.length - 1, Math.max(0, start + (e.key === 'ArrowRight' ? 1 : -1)));
      });
    } else if (e.key === 'Home') setActive(0);
    else if (e.key === 'End') setActive(data.length - 1);
    else if (e.key === 'Escape') setActive(null);
  };

  const tip = active !== null && data[active];
  const tipLeft = tip ? Math.min(Math.max(MARGIN.left + active * slot + slot / 2, 70), width - 70) : 0;

  return (
    <figure className={`a-chart ${loading ? 'is-refreshing' : ''}`}>
      <figcaption className="a-chart-title">
        <span>{title}</span>
        {unit && <small>{unit}</small>}
      </figcaption>
      <div className="a-chart-plot" ref={wrapRef}>
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={summary}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onFocus={() => setActive((i) => i ?? data.length - 1)}
          onBlur={() => setActive(null)}
          onPointerLeave={() => setActive(null)}
        >
          {/* gridlines + y labels */}
          {ticks.map((t) => (
            <g key={t}>
              <line x1={MARGIN.left} x2={width - MARGIN.right} y1={yOf(t)} y2={yOf(t)} className={t === 0 ? 'a-chart-base' : 'a-chart-grid'} />
              <text x={MARGIN.left - 8} y={yOf(t)} dy="0.32em" textAnchor="end" className="a-chart-tick">
                {axisNumber(t, maxTick)}
              </text>
            </g>
          ))}
          {/* columns */}
          {data.map((d, i) => {
            const v = values[i];
            const h = (v / maxTick) * plotH;
            const x = MARGIN.left + i * slot + (slot - barW) / 2;
            return v > 0 ? <path key={d.date} d={columnPath(x, yOf(v), barW, h)} className={`a-chart-bar ${active === i ? 'is-active' : ''}`} /> : null;
          })}
          {/* the one direct label: the peak */}
          {values[peak] > 0 && (
            <text x={MARGIN.left + peak * slot + slot / 2} y={yOf(values[peak]) - 7} textAnchor="middle" className="a-chart-peak">
              {format(values[peak], true)}
            </text>
          )}
          {/* x labels */}
          {data.map((d, i) =>
            i % labelEvery === 0 || i === data.length - 1 ? (
              (i === data.length - 1 || data.length - 1 - i >= labelEvery / 2) && (
                <text key={d.date} x={MARGIN.left + i * slot + slot / 2} y={height - 8} textAnchor="middle" className="a-chart-tick">
                  {fmtDay(d.date)}
                </text>
              )
            ) : null
          )}
          {/* hit areas: the full column height, wider than the mark */}
          {data.map((d, i) => (
            <rect
              key={`hit-${d.date}`}
              x={MARGIN.left + i * slot}
              y={MARGIN.top}
              width={slot}
              height={plotH}
              fill="transparent"
              onPointerEnter={() => setActive(i)}
              onPointerMove={() => active !== i && setActive(i)}
            />
          ))}
        </svg>
        {tip && (
          <div className="a-chart-tip" style={{ left: tipLeft }} role="status">
            <strong>{format(values[active])}</strong>
            <span>{fmtDay(tip.date)}</span>
          </div>
        )}
      </div>
      <details className="a-chart-table">
        <summary>Show as table</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col" className="num">
                {title}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={d.date}>
                <td>{fmtDay(d.date)}</td>
                <td className="num">{format(values[i])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
