import { gaugeReading } from "../lib/sales-gauge";
import { GAUGE_LABEL } from "../types/dashboard-messages";

const CX = 130;
const CY = 126;
const R = 100;
const TICKS = 21;

function pointAt(radius: number, fraction: number): [number, number] {
  const angle = Math.PI - fraction * Math.PI;
  return [CX + radius * Math.cos(angle), CY - radius * Math.sin(angle)];
}

function arc(from: number, to: number): string {
  const [x1, y1] = pointAt(R, from);
  const [x2, y2] = pointAt(R, to);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${String(R)} ${String(R)} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

export function SalesGauge({
  currentCentavos,
  previousCentavos,
}: {
  currentCentavos: number;
  previousCentavos: number;
}) {
  const reading = gaugeReading(currentCentavos, previousCentavos);
  const [markOuterX, markOuterY] = pointAt(R + 12, reading.previous);
  const [markInnerX, markInnerY] = pointAt(R - 12, reading.previous);
  const [needleX, needleY] = pointAt(R - 28, reading.current);

  return (
    <svg
      role="img"
      aria-label={GAUGE_LABEL}
      viewBox="-8 -8 276 148"
      className="h-auto w-full max-w-72"
    >
      <path
        d={arc(0, 1)}
        fill="none"
        strokeWidth={14}
        className="stroke-highlight"
      />
      {reading.current > 0 ? (
        <path
          d={arc(0, reading.current)}
          fill="none"
          strokeWidth={14}
          className="stroke-primary"
        />
      ) : null}
      {Array.from({ length: TICKS }, (_, index) => {
        const fraction = index / (TICKS - 1);
        const [x1, y1] = pointAt(R - 12, fraction);
        const [x2, y2] = pointAt(R - (index % 5 ? 17 : 22), fraction);
        return (
          <line
            key={index}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            strokeWidth={1.25}
            strokeLinecap="round"
            className="stroke-muted"
          />
        );
      })}
      <line
        x1={markOuterX}
        y1={markOuterY}
        x2={markInnerX}
        y2={markInnerY}
        strokeWidth={2.5}
        strokeLinecap="round"
        className="stroke-foreground"
      />
      <line
        x1={CX}
        y1={CY}
        x2={needleX}
        y2={needleY}
        strokeWidth={3}
        strokeLinecap="round"
        className="stroke-foreground"
      />
      <circle cx={CX} cy={CY} r={7} className="fill-foreground" />
      <circle cx={CX} cy={CY} r={2.5} className="fill-surface" />
    </svg>
  );
}
