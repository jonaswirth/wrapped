import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { makeActivity } from '../../test/factories'
import { availableSlides, STORY_SLIDES } from './slides'
import { FirstActivitySlide } from './slides/FirstActivitySlide'
import { MostCommonSlide } from './slides/MostCommonSlide'
import { TotalOverviewSlide } from './slides/TotalOverviewSlide'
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

describe('story slide registry', () => {
  it('registers the three PoC slides in order', () => {
    expect(STORY_SLIDES.map((slide) => slide.id)).toEqual([
      'first-activity',
      'total-overview',
      'most-common',
    ])
  })

  it('skips every slide when there are no activities', () => {
    expect(availableSlides({ ...sparseContext, activities: [] })).toEqual([])
  })

  it('keeps all slides when activities exist', () => {
    expect(availableSlides(sparseContext).map((slide) => slide.id)).toEqual([
      'first-activity',
      'total-overview',
      'most-common',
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
