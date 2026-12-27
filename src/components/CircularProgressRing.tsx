interface CircularProgressRingProps {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  label?: string;
  sublabel?: string;
}

export function CircularProgressRing({
  value,
  max,
  size = 88,
  strokeWidth = 8,
  color = '#00897B',
  trackColor = '#EDE0F7',
  label,
  sublabel,
}: CircularProgressRingProps) {
  const safeMax = max > 0 ? max : 1;
  const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((value / safeMax) * 100))) : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={label ? `${label}: ${pct}%` : `${pct}% complete`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-300 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight px-1">
        <span className="font-mono-num font-bold text-[#252238] text-base">
          {label ?? `${pct}%`}
        </span>
        {sublabel && (
          <span className="text-[11px] font-semibold text-[#5B5366]">{sublabel}</span>
        )}
      </div>
    </div>
  );
}
