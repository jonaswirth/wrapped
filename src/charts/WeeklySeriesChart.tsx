import { scaleLinear } from 'd3-scale'
import { area, curveMonotoneX, line } from 'd3-shape'
import { useId } from 'react'
import type { ChartTick } from './weekly'

export interface SeriesPoint {
  value: number
  title: string
}

export interface WeeklySeriesChartProps {
  points: SeriesPoint[]
  color: string
  formatTick(value: number): string
  ticks: ChartTick[]
  /** Draw the x-axis tick labels and reserve bottom space for them. */
  showTicks: boolean
}

const CHART_WIDTH = 720
const CHART_HEIGHT = 170

/** Line + area SVG chart shared by the story weekly-trend slide and the dashboard. */
export function WeeklySeriesChart({
  points,
  color,
  formatTick,
  ticks,
  showTicks,
}: WeeklySeriesChartProps) {
  const chartId = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const gradientId = `weekly-gradient-${chartId}`

  const margin = {
    top: 12,
    right: 10,
    bottom: showTicks ? 22 : 8,
    left: 44,
  }
  const maxValue = Math.max(1, ...points.map((point) => point.value))
  const x = scaleLinear()
    .domain([0, Math.max(1, points.length - 1)])
    .range([margin.left, CHART_WIDTH - margin.right])
  const y = scaleLinear()
    .domain([0, maxValue])
    .nice()
    .range([CHART_HEIGHT - margin.bottom, margin.top])

  const coords = points.map((point, index) => [x(index), y(point.value)] as [number, number])
  const linePath =
    line<[number, number]>()
      .x((point) => point[0])
      .y((point) => point[1])
      .curve(curveMonotoneX)(coords) ?? ''
  const areaPath =
    area<[number, number]>()
      .x((point) => point[0])
      .y0(y(0))
      .y1((point) => point[1])
      .curve(curveMonotoneX)(coords) ?? ''

  let peakIndex = 0
  points.forEach((point, index) => {
    if (point.value > points[peakIndex].value) peakIndex = index
  })
  const peak = points[peakIndex]

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
      className="h-auto w-full"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      {y.ticks(3).map((tick) => (
        <g key={tick}>
          <line
            x1={margin.left}
            x2={CHART_WIDTH - margin.right}
            y1={y(tick)}
            y2={y(tick)}
            stroke="rgba(255,255,255,0.08)"
            strokeDasharray="3 5"
          />
          <text
            x={margin.left - 8}
            y={y(tick) + 3}
            textAnchor="end"
            className="fill-slate-500 text-[9px]"
          >
            {formatTick(tick)}
          </text>
        </g>
      ))}

      <path d={areaPath} fill={`url(#${gradientId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {points.map((point, index) => (
        <circle key={index} cx={x(index)} cy={y(point.value)} r="7" fill="transparent">
          <title>{point.title}</title>
        </circle>
      ))}

      {peak && peak.value > 0 ? (
        <circle
          cx={x(peakIndex)}
          cy={y(peak.value)}
          r="3.5"
          fill={color}
          stroke="#050c14"
          strokeWidth="1.5"
        />
      ) : null}

      {showTicks
        ? ticks.map((tick) => (
            <text
              key={tick.label}
              x={x(tick.index)}
              y={CHART_HEIGHT - 4}
              textAnchor="middle"
              className="fill-slate-500 text-[9px]"
            >
              {tick.label}
            </text>
          ))
        : null}
    </svg>
  )
}
