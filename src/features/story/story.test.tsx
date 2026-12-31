import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from '../../App'
import demoGarmin from '../../data/demo-garmin.csv?raw'
import { importCsv } from '../../lib/adapters'
import { MONTH_FULL_LABELS } from '../../lib/dates'
import {
  formatDistance,
  formatDurationLong,
  formatElevation,
  formatNumber,
  formatPercent,
} from '../../lib/format'
import {
  computeTotals,
  filterActivities,
  mostActiveMonth,
  topActivities,
  weeklySummariesForYear,
} from '../../lib/stats'

const imported = importCsv(demoGarmin, { unitSystem: 'metric' })
const year2026 = filterActivities(imported.activities, { year: 2026 })
const totals2026 = computeTotals(year2026)
const mostCommon = totals2026.byType[0]

async function openStory() {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: /try sample data/i }))
  await screen.findByRole('heading', { name: /garmin connect export detected/i })
  fireEvent.click(screen.getByLabelText(/^metric/i))
  fireEvent.click(screen.getByRole('button', { name: /import 308 activities/i }))
  await screen.findByRole('heading', { level: 1, name: /you recorded your first activity/i })
}

function goToSlide(label: string) {
  fireEvent.click(
    screen.getByRole('button', { name: new RegExp(`go to slide \\d+: ${label}`, 'i') }),
  )
}

describe('story deck', () => {
  it('opens on the first activity of the selected year', async () => {
    await openStory()

    expect(screen.getByText('First activity · 2026')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'You recorded your first activity of 2026 on Thursday, January 1.',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Progressive run' })).toBeInTheDocument()
    expect(screen.getByText(/It was the first of/)).toBeInTheDocument()
    expect(screen.getByText(`${formatNumber(totals2026.count)} activities`)).toBeInTheDocument()
    expect(screen.getByText(/it all started here/i)).toBeInTheDocument()
    expect(screen.getByText('Thursday at 18:11')).toBeInTheDocument()
    expect(screen.getByText('2026 · Day 1')).toBeInTheDocument()
    expect(screen.getByText('Run')).toBeInTheDocument()
    expect(screen.getByText(/Treadmill Running/)).toBeInTheDocument()
    expect(screen.getByText('9.1 km')).toBeInTheDocument()
    expect(screen.getByText('51m')).toBeInTheDocument()
    expect(screen.getByText('1 / 8')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /go to slide 1: first activity/i })).toHaveAttribute(
      'aria-current',
      'step',
    )
  })

  it('shows the total overview with heatmap and totals by activity type', async () => {
    await openStory()
    fireEvent.click(screen.getByRole('button', { name: /next slide/i }))

    expect(screen.getByText('Total overview · 2026')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: `You showed up on ${formatNumber(totals2026.activeDays)} of 365 days.`,
      }),
    ).toBeInTheDocument()
    expect(screen.getByText(/that's how your 2026 added up/i)).toBeInTheDocument()
    expect(screen.getByText(formatNumber(totals2026.count))).toBeInTheDocument()
    expect(screen.getByText(formatNumber(totals2026.activeDays))).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: `Activity calendar for 2026: ${totals2026.activeDays} active days out of 365. Hover a day for details.`,
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Your sport mix' })).toBeInTheDocument()

    const topType = totals2026.byType[0]
    const topRow = screen.getByText(`${formatNumber(topType.count)}×`).closest('li')
    expect(topRow).toHaveTextContent(topType.type)
    expect(topRow).toHaveTextContent(formatDistance(topType.distanceM, 'metric'))
    expect(topRow).toHaveTextContent(formatDurationLong(topType.movingTimeS))

    const ride = totals2026.byType.find((entry) => entry.type === 'Ride')
    expect(ride).toBeDefined()
    const rideRow = screen.getByText(`${formatNumber(ride?.count ?? 0)}×`).closest('li')
    expect(rideRow).toHaveTextContent('Ride')
    expect(rideRow).toHaveTextContent(formatDistance(ride?.distanceM ?? 0, 'metric'))
  })

  it('shows total time and distance for the most common activity type', async () => {
    await openStory()
    goToSlide('Most common activity')

    expect(mostCommon).toBeDefined()
    expect(mostCommon.type).toBe('Run')
    expect(screen.getByText('Most common activity · 2026')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: "You're a runner at heart." }),
    ).toBeInTheDocument()
    expect(screen.getByText(formatNumber(mostCommon.count))).toBeInTheDocument()
    expect(
      screen.getByText(
        new RegExp(`${formatPercent(mostCommon.count / totals2026.count)} of everything you did`),
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('Total time')).toBeInTheDocument()
    expect(screen.getByText(formatDurationLong(mostCommon.movingTimeS))).toBeInTheDocument()
    expect(screen.getByText('Total distance')).toBeInTheDocument()
    expect(screen.getByText(formatDistance(mostCommon.distanceM, 'metric'))).toBeInTheDocument()
    expect(
      screen.getByText(
        `${formatDistance(mostCommon.distanceM / mostCommon.count, 'metric')} per activity on average`,
      ),
    ).toBeInTheDocument()
    expect(screen.getByText(/That's about the distance of/)).toBeInTheDocument()
    expect(screen.getByText('35.6 marathons')).toBeInTheDocument()
    expect(screen.getByText('(42.2 km each)')).toBeInTheDocument()
    if (mostCommon.elevationGainM > 0) {
      expect(
        screen.getByText(formatElevation(mostCommon.elevationGainM, 'metric')),
      ).toBeInTheDocument()
    }
  })

  it('shows a pie-chart breakdown that switches between time, distance and count', async () => {
    await openStory()
    goToSlide('Breakdown by activity')

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: `This is how you spent your ${formatDurationLong(totals2026.movingTimeS)}.`,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', { name: /^Moving time by activity in 2026:/ }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Time' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Distance' }))

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: `This is how you covered your ${formatDistance(totals2026.distanceM, 'metric')}.`,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', { name: /^Distance by activity in 2026:/ }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Distance' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Activities' }))

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: `This is how your ${formatNumber(totals2026.count)} activities break down.`,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', { name: /^Activities by sport in 2026:/ }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Activities' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('highlights the biggest month, weekly trends and top activities', async () => {
    await openStory()

    const winner = mostActiveMonth(year2026)
    expect(winner).toBeDefined()
    const monthName = MONTH_FULL_LABELS[winner?.month ?? 0]

    goToSlide('Biggest month')
    expect(
      screen.getByRole('heading', { level: 1, name: `${monthName} was your month.` }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: new RegExp(
          `^Monthly moving time in 2026\\. ${monthName} was the most active month with `,
        ),
      }),
    ).toBeInTheDocument()

    goToSlide('Week by week')
    const weeks = weeklySummariesForYear(year2026, 2026)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Your year, week by week.' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        `How your moving time and distance added up across all ${weeks.length} weeks of 2026.`,
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', { name: /^Weekly moving time in 2026\. Peak:/ }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', { name: /^Weekly distance in 2026\. Peak:/ }),
    ).toBeInTheDocument()

    goToSlide('Top activities')
    const timeTop = topActivities(year2026, 'duration', 1)[0]
    const distanceTop = topActivities(year2026, 'distance', 1)[0]
    const elevationTop = topActivities(year2026, 'elevation', 1)[0]
    expect(
      screen.getByRole('heading', { level: 1, name: 'Your standout days.' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Your records for time, distance and climbing in 2026.'),
    ).toBeInTheDocument()
    expect(screen.getByText(formatDurationLong(timeTop.movingTimeS ?? 0))).toBeInTheDocument()
    expect(
      screen.getByText(formatDistance(distanceTop.distanceM ?? 0, 'metric')),
    ).toBeInTheDocument()
    expect(
      screen.getByText(formatElevation(elevationTop.elevationGainM ?? 0, 'metric')),
    ).toBeInTheDocument()
  })

  it('filters the biggest month and weekly trend by sport', async () => {
    await openStory()

    goToSlide('Biggest month')
    const monthGroup = screen.getByRole('group', { name: 'Filter by sport' })
    fireEvent.click(within(monthGroup).getByRole('button', { name: 'Run' }))

    const runWinner = mostActiveMonth(filterActivities(year2026, { types: ['Run'] }))
    expect(runWinner).toBeDefined()
    const runMonth = MONTH_FULL_LABELS[runWinner?.month ?? 0]
    expect(
      screen.getByRole('heading', { level: 1, name: `${runMonth} was your month.` }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: new RegExp(
          `^Monthly moving time for Run in 2026\\. ${runMonth} was the most active month with `,
        ),
      }),
    ).toBeInTheDocument()

    goToSlide('Week by week')
    const weekGroup = screen.getByRole('group', { name: 'Filter by sport' })
    fireEvent.click(within(weekGroup).getByRole('button', { name: 'Run' }))

    expect(
      screen.getByText(
        'How your moving time and distance for Run added up across all 53 weeks of 2026.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', { name: /^Weekly moving time for Run in 2026\. Peak:/ }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', { name: /^Weekly distance for Run in 2026\. Peak:/ }),
    ).toBeInTheDocument()
  })

  it('navigates with the keyboard and exits with Escape', async () => {
    await openStory()

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(screen.getByRole('heading', { level: 1, name: /you showed up on/i })).toBeInTheDocument()

    fireEvent.keyDown(window, { key: ' ' })
    expect(
      screen.getByRole('heading', { level: 1, name: "You're a runner at heart." }),
    ).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(
      screen.getByRole('heading', { level: 1, name: /This is how you spent your/ }),
    ).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(screen.getByRole('heading', { level: 1, name: /was your month\./ })).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(
      screen.getByRole('heading', { level: 1, name: 'Your year, week by week.' }),
    ).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(
      screen.getByRole('heading', { level: 1, name: 'Your standout days.' }),
    ).toBeInTheDocument()
    expect(screen.getByText('7 / 8')).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'That was your 2026, see you in 2027.',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('8 / 8')).toBeInTheDocument()

    // Right/Space at the end stay on the last slide.
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(screen.getByText('8 / 8')).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(
      screen.getByRole('heading', { level: 1, name: 'Your standout days.' }),
    ).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'Home' })
    expect(
      screen.getByRole('heading', { level: 1, name: /you recorded your first activity/i }),
    ).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'End' })
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'That was your 2026, see you in 2027.',
      }),
    ).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.getByRole('button', { name: /replay story/i })).toBeInTheDocument()
  })

  it('ends on a goodbye slide with a recap of the year', async () => {
    await openStory()
    goToSlide('See you next year')

    expect(screen.getByText('Until next year · 2026')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'That was your 2026, see you in 2027.',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        `You logged ${formatNumber(totals2026.count)} activities, covered ${formatDistance(totals2026.distanceM, 'metric')} and spent ${formatDurationLong(totals2026.movingTimeS)} in motion. Not a bad year at all.`,
      ),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /continue to dashboard/i })).toHaveLength(2)
    expect(screen.queryByRole('button', { name: /back to dashboard/i })).not.toBeInTheDocument()
    expect(screen.getByText('8 / 8')).toBeInTheDocument()
  })

  it('returns to the dashboard from the big continue button on the goodbye slide', async () => {
    await openStory()
    goToSlide('See you next year')

    const [contentButton] = screen.getAllByRole('button', { name: /continue to dashboard/i })
    fireEvent.click(contentButton)

    expect(screen.getByRole('heading', { level: 1, name: '2026 in motion' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /replay story/i })).toBeInTheDocument()
  })

  it('finishes via "Continue to dashboard" and can switch years inside the story', async () => {
    await openStory()

    fireEvent.click(screen.getByRole('button', { name: '2025' }))
    expect(screen.getByText('First activity · 2025')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: /you recorded your first activity of 2025/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Pool swim' })).toBeInTheDocument()
    expect(screen.getByText('2.1 km')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /go to slide 1: first activity/i })).toHaveAttribute(
      'aria-current',
      'step',
    )

    goToSlide('Most common activity')
    expect(screen.getByText(/Most common activity · 2025/)).toBeInTheDocument()

    goToSlide('See you next year')
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'That was your 2025, see you in 2026.',
      }),
    ).toBeInTheDocument()

    fireEvent.click(
      screen.getAllByRole('button', { name: /continue to dashboard/i }).at(-1) as HTMLElement,
    )
    expect(screen.getByRole('button', { name: /replay story/i })).toBeInTheDocument()
  })

  it('replays the story from the dashboard and can skip straight to the dashboard', async () => {
    await openStory()
    fireEvent.click(screen.getByRole('button', { name: /skip to dashboard/i }))

    expect(screen.getByRole('heading', { level: 1, name: '2026 in motion' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /replay story/i }))
    expect(
      screen.getByRole('heading', { level: 1, name: /you recorded your first activity of 2026/i }),
    ).toBeInTheDocument()
    expect(screen.getByText('1 / 8')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /skip to dashboard/i }))
    expect(screen.getByRole('button', { name: /replay story/i })).toBeInTheDocument()
  })

  it('auto-advances with per-slide durations and stops at the goodbye slide', async () => {
    await openStory()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    try {
      // Remount the deck so its auto-play timer uses the fake clock.
      fireEvent.click(screen.getByRole('button', { name: /skip to dashboard/i }))
      fireEvent.click(screen.getByRole('button', { name: /replay story/i }))

      const durations = [10_000, 15_000, 10_000, 15_000, 15_000, 15_000, 10_000]
      expect(screen.getByText('1 / 8')).toBeInTheDocument()

      durations.forEach((duration, index) => {
        act(() => vi.advanceTimersByTime(duration - 1))
        expect(screen.getByText(`${index + 1} / 8`)).toBeInTheDocument()
        act(() => vi.advanceTimersByTime(1))
        expect(screen.getByText(`${index + 2} / 8`)).toBeInTheDocument()
      })

      act(() => vi.advanceTimersByTime(60_000))
      expect(screen.getByText('8 / 8')).toBeInTheDocument()
      expect(
        screen.getByRole('heading', {
          level: 1,
          name: 'That was your 2026, see you in 2027.',
        }),
      ).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('adds 5 seconds per interactive click and ignores non-interactive clicks', async () => {
    await openStory()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    try {
      fireEvent.click(screen.getByRole('button', { name: /skip to dashboard/i }))
      fireEvent.click(screen.getByRole('button', { name: /replay story/i }))

      expect(screen.getByText('1 / 8')).toBeInTheDocument()
      fireEvent.click(
        screen.getByRole('heading', {
          level: 1,
          name: /you recorded your first activity of 2026/i,
        }),
      )
      act(() => vi.advanceTimersByTime(9_999))
      expect(screen.getByText('1 / 8')).toBeInTheDocument()
      act(() => vi.advanceTimersByTime(1))
      expect(screen.getByText('2 / 8')).toBeInTheDocument()

      // Slide 2 is 15s; one interactive click during it extends the timer to 20s.
      fireEvent.click(screen.getByRole('button', { name: /^imperial$/i }))
      act(() => vi.advanceTimersByTime(19_999))
      expect(screen.getByText('2 / 8')).toBeInTheDocument()
      act(() => vi.advanceTimersByTime(1))
      expect(screen.getByText('3 / 8')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps auto-play running when navigating with the keyboard', async () => {
    await openStory()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    try {
      fireEvent.click(screen.getByRole('button', { name: /skip to dashboard/i }))
      fireEvent.click(screen.getByRole('button', { name: /replay story/i }))

      fireEvent.keyDown(window, { key: 'ArrowRight' })
      expect(screen.getByText('2 / 8')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Pause auto-play' })).toBeInTheDocument()
      act(() => vi.advanceTimersByTime(14_999))
      expect(screen.getByText('2 / 8')).toBeInTheDocument()
      act(() => vi.advanceTimersByTime(1))
      expect(screen.getByText('3 / 8')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('shows a progress-ring auto-play button that can pause and restart the timer', async () => {
    await openStory()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    try {
      fireEvent.click(screen.getByRole('button', { name: /skip to dashboard/i }))
      fireEvent.click(screen.getByRole('button', { name: /replay story/i }))

      const pause = screen.getByRole('button', { name: 'Pause auto-play' })
      expect(pause).toHaveAttribute('aria-pressed', 'true')
      expect(pause.querySelector('.autoplay-ring')).not.toBeNull()

      fireEvent.pointerDown(pause)
      expect(screen.getByRole('button', { name: 'Pause auto-play' })).toBeInTheDocument()

      fireEvent.click(pause)
      const play = screen.getByRole('button', { name: 'Play auto-play' })
      expect(play).toHaveAttribute('aria-pressed', 'false')
      expect(play.querySelector('.autoplay-ring')).toBeNull()

      act(() => vi.advanceTimersByTime(30_000))
      expect(screen.getByText('1 / 8')).toBeInTheDocument()

      fireEvent.click(play)
      expect(
        screen.getByRole('button', { name: 'Pause auto-play' }).querySelector('.autoplay-ring'),
      ).not.toBeNull()
      act(() => vi.advanceTimersByTime(9_999))
      expect(screen.getByText('1 / 8')).toBeInTheDocument()
      act(() => vi.advanceTimersByTime(1))
      expect(screen.getByText('2 / 8')).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'Pause auto-play' }).querySelector('.autoplay-ring'),
      ).not.toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })
})
