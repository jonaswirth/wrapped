import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { makeActivity } from '../../test/factories'
import { availableSlides, STORY_SLIDES } from './slides'
import { ActivityBreakdownSlide } from './slides/ActivityBreakdownSlide'
import { BiggestMonthSlide } from './slides/BiggestMonthSlide'
import { FirstActivitySlide } from './slides/FirstActivitySlide'
import { GoodbyeSlide } from './slides/GoodbyeSlide'
import { MostCommonSlide } from './slides/MostCommonSlide'
import { TopActivitiesSlide } from './slides/TopActivitiesSlide'
import { TotalOverviewSlide } from './slides/TotalOverviewSlide'
import { WeeklyTrendSlide } from './slides/WeeklyTrendSlide'
import type { StoryContext } from './storyContext'

const bare = makeActivity({
  date: new Date(2026, 2, 4, 7, 30),
  type: 'Yoga',
  rawType: 'Yoga',
  source: 'garmin',
})

const sparseContext: StoryContext = {
  activities: [bare],
  allActivities: [bare],
  year: 2026,
  units: 'metric',
}

const rich = makeActivity({
  date: new Date(2026, 0, 5, 8),
  type: 'Run',
  rawType: 'Running',
  movingTimeS: 3600,
  distanceM: 10000,
  elevationGainM: 100,
})

const richContext: StoryContext = {
  activities: [rich],
  allActivities: [rich],
  year: 2026,
  units: 'metric',
}

describe('story slide registry', () => {
  it('registers the eight story slides in order', () => {
    expect(STORY_SLIDES.map((slide) => slide.id)).toEqual([
      'first-activity',
      'active-days',
      'most-common',
      'activity-breakdown',
      'biggest-month',
      'weekly-trend',
      'top-activities',
      'goodbye',
    ])
  })

  it('skips every slide when there are no activities', () => {
    expect(availableSlides({ ...sparseContext, activities: [] })).toEqual([])
  })

  it('keeps only the slides whose data is present for a sparse activity', () => {
    expect(availableSlides(sparseContext).map((slide) => slide.id)).toEqual([
      'first-activity',
      'active-days',
      'most-common',
      'activity-breakdown',
      'goodbye',
    ])
  })

  it('keeps all eight slides when time, distance and elevation exist', () => {
    expect(availableSlides(richContext).map((slide) => slide.id)).toEqual([
      'first-activity',
      'active-days',
      'most-common',
      'activity-breakdown',
      'biggest-month',
      'weekly-trend',
      'top-activities',
      'goodbye',
    ])
  })
})

describe('slides degrade gracefully for sparse activities', () => {
  it('FirstActivitySlide falls back to the raw type and hides missing metrics', () => {
    render(<FirstActivitySlide context={sparseContext} />)
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'You recorded your first activity of 2026 on Wednesday, March 4.',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Yoga' })).toBeInTheDocument()
    expect(screen.getByText('1 activity')).toBeInTheDocument()
    expect(screen.getByText('Wednesday at 07:30')).toBeInTheDocument()
    expect(screen.getByText('2026 · Day 63')).toBeInTheDocument()
    expect(screen.queryByText('Distance')).not.toBeInTheDocument()
    expect(screen.queryByText('Moving time')).not.toBeInTheDocument()
    expect(screen.queryByText('Elevation gain')).not.toBeInTheDocument()
    expect(screen.getByText(/it all started here/i)).toBeInTheDocument()
  })

  it('TotalOverviewSlide still renders zero-safe totals and a heatmap', () => {
    render(<TotalOverviewSlide context={sparseContext} />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'You showed up on 1 of 365 days.' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/1 activity — that's how your 2026 added up/i)).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Activity calendar for 2026: 1 active day out of 365. Hover a day for details.',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Your sport mix' })).toBeInTheDocument()
    expect(screen.getByText('Yoga')).toBeInTheDocument()
    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('MostCommonSlide shows placeholders for untracked time and distance', () => {
    render(<MostCommonSlide context={sparseContext} />)
    expect(
      screen.getByRole('heading', { level: 1, name: "You're a yogi at heart." }),
    ).toBeInTheDocument()
    expect(screen.getByText(/100% of everything you did/)).toBeInTheDocument()
    expect(screen.getByText('not tracked for this sport')).toBeInTheDocument()
    expect(screen.getAllByText('—')).toHaveLength(2)
    expect(screen.queryByText(/That's about the distance of/)).not.toBeInTheDocument()
  })

  it('MostCommonSlide expresses distance with a sport-specific yardstick', () => {
    const ride = makeActivity({
      date: new Date(2026, 4, 10, 9),
      type: 'Ride',
      rawType: 'Road Biking',
      distanceM: 870_000,
      movingTimeS: 10_800,
      elevationGainM: 4200,
    })
    const context: StoryContext = {
      activities: [ride],
      allActivities: [ride],
      year: 2026,
      units: 'metric',
    }
    render(<MostCommonSlide context={context} />)
    expect(
      screen.getByRole('heading', { level: 1, name: "You're a cyclist at heart." }),
    ).toBeInTheDocument()
    expect(screen.getByText('3.0 Milan–Sanremo races')).toBeInTheDocument()
    expect(screen.getByText('(≈ 290 km each)')).toBeInTheDocument()
  })

  it('slides can be used with a single activity carrying only required fields', () => {
    const minimal = makeActivity({
      date: new Date(2025, 11, 31, 23, 59),
      type: 'Other',
      rawType: 'Snowshoeing',
      source: 'garmin',
    })
    const context: StoryContext = {
      activities: [minimal],
      allActivities: [minimal],
      year: 2025,
      units: 'imperial',
    }
    render(<MostCommonSlide context={context} />)
    expect(
      screen.getByRole('heading', { level: 1, name: "You're an all-rounder at heart." }),
    ).toBeInTheDocument()
  })
})

describe('ActivityBreakdownSlide', () => {
  const run = makeActivity({
    date: new Date(2026, 0, 2, 8),
    type: 'Run',
    rawType: 'Running',
    movingTimeS: 3600,
    distanceM: 10000,
  })
  const ride = makeActivity({
    date: new Date(2026, 0, 3, 8),
    type: 'Ride',
    rawType: 'Road Biking',
    movingTimeS: 1800,
    distanceM: 40000,
  })
  const yoga = makeActivity({
    date: new Date(2026, 0, 4, 8),
    type: 'Yoga',
    rawType: 'Yoga',
    movingTimeS: 900,
    distanceM: 0,
  })
  const context: StoryContext = {
    activities: [run, ride, yoga],
    allActivities: [run, ride, yoga],
    year: 2026,
    units: 'metric',
  }

  it('shows a pie chart of moving time by activity and can switch to distance or count', () => {
    render(<ActivityBreakdownSlide context={context} />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'This is how you spent your 1h 45m.' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Moving time by activity in 2026: Run 1h 0m (57%), Ride 30m (29%), Yoga 15m (14%).',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Time' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Distance' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(screen.getByRole('button', { name: 'Activities' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )

    const timeRows = within(screen.getByRole('list', { name: 'Activity breakdown' })).getAllByRole(
      'listitem',
    )
    expect(timeRows).toHaveLength(3)
    expect(timeRows[0]).toHaveTextContent('Run')
    expect(timeRows[0]).toHaveTextContent('1h 0m')
    expect(timeRows[0]).toHaveTextContent('57%')
    expect(timeRows[2]).toHaveTextContent('Yoga')

    fireEvent.click(screen.getByRole('button', { name: 'Distance' }))

    expect(
      screen.getByRole('heading', { level: 1, name: 'This is how you covered your 50.0 km.' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Distance by activity in 2026: Ride 40.0 km (80%), Run 10.0 km (20%).',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Distance' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByText('Yoga')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Activities' }))

    expect(
      screen.getByRole('heading', { level: 1, name: 'This is how your 3 activities break down.' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Activities by sport in 2026: Run 1 (33%), Ride 1 (33%), Yoga 1 (33%).',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Activities' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    const countRows = within(screen.getByRole('list', { name: 'Activity breakdown' })).getAllByRole(
      'listitem',
    )
    expect(countRows).toHaveLength(3)
    expect(countRows[2]).toHaveTextContent('Yoga')
    expect(countRows[2]).toHaveTextContent('33%')
  })

  it('offers only the metrics with data and supports switching to activity count', () => {
    const distanceOnly = makeActivity({
      date: new Date(2026, 0, 4, 8),
      type: 'Ride',
      rawType: 'Road Biking',
      distanceM: 5000,
    })
    render(
      <ActivityBreakdownSlide
        context={{
          activities: [distanceOnly],
          allActivities: [distanceOnly],
          year: 2026,
          units: 'metric',
        }}
      />,
    )
    expect(
      screen.getByRole('heading', { level: 1, name: 'This is how you covered your 5.0 km.' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Distance' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('button', { name: 'Time' })).not.toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Distance by activity in 2026: Ride 5.0 km (100%).',
      }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Activities' }))
    expect(
      screen.getByRole('heading', { level: 1, name: 'This is how your 1 activity breaks down.' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Activities by sport in 2026: Ride 1 (100%).',
      }),
    ).toBeInTheDocument()
  })

  it('defaults to activity count and hides the metric toggle when no time or distance exists', () => {
    render(<ActivityBreakdownSlide context={sparseContext} />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'This is how your 1 activity breaks down.' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Activities by sport in 2026: Yoga 1 (100%).',
      }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Time' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Distance' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Activities' })).not.toBeInTheDocument()
  })
})

describe('BiggestMonthSlide', () => {
  const activities = [
    makeActivity({
      date: new Date(2026, 0, 10, 8),
      type: 'Run',
      rawType: 'Running',
      movingTimeS: 3600,
      distanceM: 10000,
    }),
    makeActivity({
      date: new Date(2026, 1, 5, 8),
      type: 'Ride',
      rawType: 'Road Biking',
      movingTimeS: 5400,
      distanceM: 15000,
    }),
    makeActivity({
      date: new Date(2026, 1, 12, 8),
      type: 'Ride',
      rawType: 'Road Biking',
      movingTimeS: 3600,
      distanceM: 40000,
    }),
    makeActivity({
      date: new Date(2026, 2, 5, 8),
      type: 'Run',
      rawType: 'Running',
      movingTimeS: 6000,
      distanceM: 20000,
    }),
  ]
  const context: StoryContext = {
    activities,
    allActivities: activities,
    year: 2026,
    units: 'metric',
  }

  it('highlights the month with the most moving time', () => {
    render(<BiggestMonthSlide context={context} />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'February was your month.' }),
    ).toBeInTheDocument()
    expect(screen.getByText('2 activities')).toBeInTheDocument()
    expect(screen.getAllByText('2h 30m').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText(/more than any other month in 2026/)).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Monthly moving time in 2026. February was the most active month with 2h 30m across 2 activities.',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Moving time')).toBeInTheDocument()
    expect(screen.getByText('Activities')).toBeInTheDocument()
    expect(screen.getByText('Distance')).toBeInTheDocument()
    expect(screen.getByText('55.0 km')).toBeInTheDocument()
  })

  it('filters the monthly chart by sport and can return to all sports', () => {
    render(<BiggestMonthSlide context={context} />)
    const group = screen.getByRole('group', { name: 'Filter by sport' })
    expect(within(group).getByRole('button', { name: 'All' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    fireEvent.click(within(group).getByRole('button', { name: 'Run' }))

    expect(
      screen.getByRole('heading', { level: 1, name: 'March was your month.' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Monthly moving time for Run in 2026. March was the most active month with 1h 40m across 1 activity.',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('1 activity')).toBeInTheDocument()
    expect(screen.getByText('20.0 km')).toBeInTheDocument()
    expect(within(group).getByRole('button', { name: 'Run' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(within(group).getByRole('button', { name: 'All' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )

    fireEvent.click(within(group).getByRole('button', { name: 'All' }))

    expect(
      screen.getByRole('heading', { level: 1, name: 'February was your month.' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Monthly moving time in 2026. February was the most active month with 2h 30m across 2 activities.',
      }),
    ).toBeInTheDocument()
  })

  it('keeps the sport chips and explains when a filtered sport has no moving time', () => {
    const run = makeActivity({
      date: new Date(2026, 0, 10, 8),
      type: 'Run',
      rawType: 'Running',
      movingTimeS: 3600,
      distanceM: 10000,
    })
    const rideNoTime = makeActivity({
      date: new Date(2026, 1, 5, 8),
      type: 'Ride',
      rawType: 'Road Biking',
      distanceM: 20000,
    })
    render(
      <BiggestMonthSlide
        context={{
          ...sparseContext,
          activities: [run, rideNoTime],
          allActivities: [run, rideNoTime],
        }}
      />,
    )

    expect(
      screen.getByRole('heading', { level: 1, name: 'January was your month.' }),
    ).toBeInTheDocument()

    const group = screen.getByRole('group', { name: 'Filter by sport' })
    fireEvent.click(within(group).getByRole('button', { name: 'Ride' }))

    expect(
      screen.getByRole('heading', { level: 1, name: 'No month stood out.' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('None of your Ride activities in 2026 have moving time recorded.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Pick another sport or All to see your biggest month.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('figure')).not.toBeInTheDocument()

    fireEvent.click(within(group).getByRole('button', { name: 'All' }))
    expect(
      screen.getByRole('heading', { level: 1, name: 'January was your month.' }),
    ).toBeInTheDocument()
  })

  it('renders nothing when no activity has moving time', () => {
    const noTime = makeActivity({ date: new Date(2026, 0, 2, 8), distanceM: 5000 })
    const { container } = render(
      <BiggestMonthSlide
        context={{ ...sparseContext, activities: [noTime], allActivities: [noTime] }}
      />,
    )
    expect(container).toBeEmptyDOMElement()
  })
})

describe('WeeklyTrendSlide', () => {
  const activities = [
    makeActivity({
      date: new Date(2026, 0, 5, 8),
      type: 'Run',
      rawType: 'Running',
      movingTimeS: 3600,
      distanceM: 10000,
    }),
    makeActivity({
      date: new Date(2026, 0, 12, 8),
      type: 'Run',
      rawType: 'Running',
      movingTimeS: 1800,
      distanceM: 5000,
    }),
  ]
  const context: StoryContext = {
    activities,
    allActivities: activities,
    year: 2026,
    units: 'metric',
  }

  it('stacks weekly moving time and distance line charts across the year', () => {
    const { container } = render(<WeeklyTrendSlide context={context} />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Your year, week by week.' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('How your moving time and distance added up across all 53 weeks of 2026.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Weekly moving time in 2026. Peak: 1h 0m in the week of Jan 5.',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Weekly distance in 2026. Peak: 10.0 km in the week of Jan 5.',
      }),
    ).toBeInTheDocument()
    expect(container.querySelectorAll('svg')).toHaveLength(2)
  })

  it('shows only the moving time chart when no activity has distance', () => {
    const onlyTime = makeActivity({ date: new Date(2026, 0, 5, 8), movingTimeS: 3600 })
    render(
      <WeeklyTrendSlide
        context={{ ...sparseContext, activities: [onlyTime], allActivities: [onlyTime] }}
      />,
    )
    expect(
      screen.getByText('How your moving time added up across all 53 weeks of 2026.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Weekly moving time in 2026. Peak: 1h 0m in the week of Jan 5.',
      }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('figure', { name: /weekly distance/i })).not.toBeInTheDocument()
  })

  it('renders nothing when there is neither time nor distance', () => {
    const { container } = render(<WeeklyTrendSlide context={sparseContext} />)
    expect(container).toBeEmptyDOMElement()
  })

  describe('sport filter', () => {
    const run = makeActivity({
      date: new Date(2026, 0, 5, 8),
      type: 'Run',
      rawType: 'Running',
      movingTimeS: 3600,
      distanceM: 10000,
    })
    const ride = makeActivity({
      date: new Date(2026, 0, 12, 8),
      type: 'Ride',
      rawType: 'Road Biking',
      movingTimeS: 1800,
      distanceM: 40000,
    })
    const rideLater = makeActivity({
      date: new Date(2026, 1, 2, 8),
      type: 'Ride',
      rawType: 'Road Biking',
      movingTimeS: 1800,
      distanceM: 30000,
    })
    const yoga = makeActivity({
      date: new Date(2026, 0, 7, 8),
      type: 'Yoga',
      rawType: 'Yoga',
      movingTimeS: 600,
    })
    const strength = makeActivity({
      date: new Date(2026, 1, 3, 8),
      type: 'Strength',
      rawType: 'Strength Training',
    })
    const all = [run, ride, rideLater, yoga, strength]
    const mixedContext: StoryContext = {
      activities: all,
      allActivities: all,
      year: 2026,
      units: 'metric',
    }

    it('recomputes the weekly charts for the selected sports', () => {
      render(<WeeklyTrendSlide context={mixedContext} />)

      expect(
        screen.getByText('How your moving time and distance added up across all 53 weeks of 2026.'),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('figure', {
          name: 'Weekly moving time in 2026. Peak: 1h 10m in the week of Jan 5.',
        }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('figure', {
          name: 'Weekly distance in 2026. Peak: 40.0 km in the week of Jan 12.',
        }),
      ).toBeInTheDocument()

      const group = screen.getByRole('group', { name: 'Filter by sport' })
      fireEvent.click(within(group).getByRole('button', { name: 'Ride' }))

      expect(
        screen.getByText(
          'How your moving time and distance for Ride added up across all 53 weeks of 2026.',
        ),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('figure', {
          name: 'Weekly moving time for Ride in 2026. Peak: 30m in the week of Jan 12.',
        }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('figure', {
          name: 'Weekly distance for Ride in 2026. Peak: 40.0 km in the week of Jan 12.',
        }),
      ).toBeInTheDocument()
      expect(within(group).getByRole('button', { name: 'Ride' })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
    })

    it('drops the distance chart when the selected sport has no distance', () => {
      const { container } = render(<WeeklyTrendSlide context={mixedContext} />)
      const group = screen.getByRole('group', { name: 'Filter by sport' })
      fireEvent.click(within(group).getByRole('button', { name: 'Yoga' }))

      expect(
        screen.getByText('How your moving time for Yoga added up across all 53 weeks of 2026.'),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('figure', {
          name: 'Weekly moving time for Yoga in 2026. Peak: 10m in the week of Jan 5.',
        }),
      ).toBeInTheDocument()
      expect(screen.queryByRole('figure', { name: /weekly distance/i })).not.toBeInTheDocument()
      expect(container.querySelectorAll('svg')).toHaveLength(1)
    })

    it('shows a notice when the selected sport has neither time nor distance', () => {
      const { container } = render(<WeeklyTrendSlide context={mixedContext} />)
      const group = screen.getByRole('group', { name: 'Filter by sport' })
      fireEvent.click(within(group).getByRole('button', { name: 'Strength' }))

      expect(
        screen.getByText(
          'None of your Strength activities in 2026 have moving time or distance recorded.',
        ),
      ).toBeInTheDocument()
      expect(
        screen.getByText('Pick another sport or All to see your weekly trend.'),
      ).toBeInTheDocument()
      expect(screen.queryByRole('figure')).not.toBeInTheDocument()
      expect(container.querySelectorAll('svg')).toHaveLength(0)

      fireEvent.click(within(group).getByRole('button', { name: 'All' }))
      expect(
        screen.getByRole('figure', { name: /^Weekly moving time in 2026\. Peak:/ }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('figure', { name: /^Weekly distance in 2026\. Peak:/ }),
      ).toBeInTheDocument()
    })
  })
})

describe('TopActivitiesSlide', () => {
  const longRun = makeActivity({
    date: new Date(2026, 2, 1, 8),
    name: 'Long run',
    type: 'Run',
    rawType: 'Running',
    movingTimeS: 7200,
    distanceM: 30000,
    elevationGainM: 100,
  })
  const bigRide = makeActivity({
    date: new Date(2026, 4, 10, 8),
    name: 'Big ride',
    type: 'Ride',
    rawType: 'Road Biking',
    movingTimeS: 10800,
    distanceM: 80000,
    elevationGainM: 500,
  })
  const summitDay = makeActivity({
    date: new Date(2026, 6, 20, 8),
    name: 'Summit day',
    type: 'Hike',
    rawType: 'Hiking',
    movingTimeS: 5400,
    distanceM: 15000,
    elevationGainM: 1200,
  })
  const context: StoryContext = {
    activities: [longRun, bigRide, summitDay],
    allActivities: [longRun, bigRide, summitDay],
    year: 2026,
    units: 'metric',
  }

  it('shows the record holder for time, distance and elevation', () => {
    render(<TopActivitiesSlide context={context} />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Your standout days.' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Your records for time, distance and climbing in 2026.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Most time')).toBeInTheDocument()
    expect(screen.getByText('Most distance')).toBeInTheDocument()
    expect(screen.getByText('Most elevation')).toBeInTheDocument()
    expect(screen.getByText('3h 0m')).toBeInTheDocument()
    expect(screen.getByText('80.0 km')).toBeInTheDocument()
    expect(screen.getByText('1,200 m')).toBeInTheDocument()
    // The big ride wins both time and distance, so it appears twice.
    expect(screen.getAllByRole('heading', { level: 2, name: 'Big ride' })).toHaveLength(2)
    expect(screen.getByRole('heading', { level: 2, name: 'Summit day' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 2, name: 'Long run' })).not.toBeInTheDocument()
    expect(screen.getAllByText(/May 10, 2026/)).toHaveLength(2)
    expect(screen.getByText(/Jul 20, 2026/)).toBeInTheDocument()
  })

  it('omits elevation when no activity has elevation gain', () => {
    const simple = makeActivity({
      date: new Date(2026, 0, 2, 8),
      name: 'First',
      movingTimeS: 3600,
      distanceM: 10000,
    })
    render(
      <TopActivitiesSlide
        context={{ ...sparseContext, activities: [simple], allActivities: [simple] }}
      />,
    )
    expect(screen.queryByText('Most elevation')).not.toBeInTheDocument()
    expect(screen.getByText('Most time')).toBeInTheDocument()
    expect(screen.getByText('Most distance')).toBeInTheDocument()
    expect(screen.getByText('Your records for time and distance in 2026.')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 2, name: 'First' })).toHaveLength(2)
  })

  it('renders nothing when no activity has a metric', () => {
    const { container } = render(<TopActivitiesSlide context={sparseContext} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('GoodbyeSlide', () => {
  it('says goodbye to the year and recaps whatever data exists', () => {
    render(<GoodbyeSlide context={richContext} />)

    expect(screen.getByText('Until next year · 2026')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'That was your 2026, see you in 2027.',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'You logged 1 activity, covered 10.0 km and spent 1h 0m in motion. Not a bad year at all.',
      ),
    ).toBeInTheDocument()
  })

  it('still reads naturally when only the activity count is known', () => {
    render(<GoodbyeSlide context={sparseContext} />)

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'That was your 2026, see you in 2027.',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('You logged 1 activity. Not a bad year at all.')).toBeInTheDocument()
  })

  it('offers a big continue button below the recap', () => {
    const onContinue = vi.fn()
    render(<GoodbyeSlide context={richContext} onContinue={onContinue} />)

    const button = screen.getByRole('button', { name: /continue to dashboard/i })
    fireEvent.click(button)
    expect(onContinue).toHaveBeenCalledTimes(1)
  })

  it('rolls over into the next year for imperial and end-of-year dates', () => {
    const minimal = makeActivity({
      date: new Date(2025, 11, 31, 23, 59),
      type: 'Other',
      rawType: 'Snowshoeing',
    })
    render(
      <GoodbyeSlide
        context={{
          activities: [minimal],
          allActivities: [minimal],
          year: 2025,
          units: 'imperial',
        }}
      />,
    )
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'That was your 2025, see you in 2026.',
      }),
    ).toBeInTheDocument()
  })
})
