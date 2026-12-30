import React from 'react';

interface PulseChartProps {
  data: { date: string; value: number }[];
  color?: string;
  height?: number;
  showAxis?: boolean;
}

/**
 * Deterministic, server-renderable SVG sparkline.
 * Replaces Recharts ResponsiveContainer, which required client measurement
 * (width(-1) prerender warnings + hydration work) for a purely decorative chart.
 */
export default function PulseChart({
  data,
  color = '#3b82f6',
  height = 200,
}: PulseChartProps) {
  if (!data || data.length === 0) {
    return (
      <div
        className="flex items-center justify-center bg-white/5 rounded-xl border border-white/10"
        style={{ height }}
      >
        <span className="text-xs text-gray-500 font-mono">No chart data available</span>
      </div>
    );
  }

  const width = 600;
  const padding = 8;
  const values = data.map((d) => Number(d.value) || 0);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const stepX = (width - padding * 2) / Math.max(1, data.length - 1);

  const points = values.map((value, i) => ({
    x: padding + i * stepX,
    y: height - padding - ((value - min) / range) * (height - padding * 2),
  }));

  const line = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const area = `${line} L ${points[points.length - 1].x.toFixed(1)} ${height} L ${points[0].x.toFixed(1)} ${height} Z`;
  const gradientId = `pulse-gradient-${color.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      style={{ width: '100%', height, display: 'block' }}
      role="img"
      aria-label="Pulse Score activity trend"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="5%" stopColor={color} stopOpacity={0.3} />
          <stop offset="95%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
