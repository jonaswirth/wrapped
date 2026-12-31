import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '../../App'
import { GARMIN_HEADERS } from '../../lib/adapters'

const garminHeader = GARMIN_HEADERS.join(',')

function garminRow(values: Record<string, string>): string {
  return GARMIN_HEADERS.map((header) => values[header] ?? '').join(',')
}

const multiYearGarmin = [
  garminHeader,
  garminRow({
    'Activity Type': 'Swimming',
    Date: '2025-12-30 18:00:00',
    Title: 'Pool swim',
    Distance: '1.5',
    Time: '00:40:00',
    'Moving Time': '00:38:00',
    'Elapsed Time': '00:40:00',
    'Avg Speed': '2.4',
  }),
  garminRow({
    'Activity Type': 'Running',
    Date: '2025-12-31 08:00:00',
    Title: 'Old year run',
    Distance: '8',
    Time: '00:45:00',
    'Moving Time': '00:44:00',
    'Elapsed Time': '00:45:00',
    'Avg Speed': '10.9',
  }),
  garminRow({
    'Activity Type': 'Running',
    Date: '2026-01-12 08:00:00',
    Title: 'New year run',
    Distance: '10',
    Time: '00:55:00',
    'Moving Time': '00:54:00',
    'Elapsed Time': '00:55:00',
    'Total Ascent': '120',
    'Avg Speed': '11.1',
  }),
  garminRow({
    'Activity Type': 'Cycling',
    Date: '2026-01-13 10:00:00',
    Title: 'Winter ride',
    Distance: '30',
    Time: '01:20:00',
    'Moving Time': '01:15:00',
    'Elapsed Time': '01:20:00',
    'Total Ascent': '400',
    'Avg Speed': '24',
  }),
  garminRow({
    'Activity Type': 'Strength Training',
    Date: '2026-02-02 18:00:00',
    Title: 'Strength session',
    Time: '00:30:00',
    'Moving Time': '00:30:00',
    'Elapsed Time': '00:30:00',
  }),
].join('\n')

async function openDashboard(csv: string = multiYearGarmin) {
  render(<App />)
  fireEvent.change(screen.getByLabelText(/choose csv file/i), {
    target: { files: [new File([csv], 'activities.csv', { type: 'text/csv' })] },
  })
  await screen.findByRole('heading', { name: /garmin connect export detected/i })
  fireEvent.click(screen.getByLabelText(/^metric/i))
  fireEvent.click(screen.getByRole('button', { name: /import \d+ activities/i }))
  await screen.findByRole('heading', { level: 1, name: /you recorded your first activity/i })
  fireEvent.click(screen.getByRole('button', { name: /skip to dashboard/i }))
  await screen.findByRole('heading', { level: 1, name: /in motion/i })
}

describe('dashboard', () => {
  it('shows the activity calendar, weekly distance chart and activity list for the latest year', async () => {
    await openDashboard()

    expect(screen.getByText(/3 of 5 activities shown/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2026' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '2025' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'All time' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    const keyNumbers = screen.getByRole('region', { name: /key numbers/i })
    expect(within(keyNumbers).getByText('40.0 km')).toBeInTheDocument()

    expect(
      screen.getByRole('figure', {
        name: 'Activity calendar for 2026: 3 active days out of 365. Hover a day for details.',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Weekly distance in 2026. Peak: 40.0 km in the week of Jan 12.',
      }),
    ).toBeInTheDocument()

    const table = screen.getByRole('table')
    const rows = within(table).getAllByRole('row')
    expect(rows).toHaveLength(4)
    expect(rows[1]).toHaveTextContent('Strength session')
    expect(rows[2]).toHaveTextContent('Winter ride')
    expect(rows[3]).toHaveTextContent('New year run')
    expect(within(table).getByText('120 m')).toBeInTheDocument()
  })

  it('shows one calendar per year and a continuous weekly distance chart for all time', async () => {
    await openDashboard()
    fireEvent.click(screen.getByRole('button', { name: 'All time' }))

    expect(screen.getByText(/5 of 5 activities shown/i)).toBeInTheDocument()
    const calendars = screen.getAllByRole('figure', { name: /^Activity calendar for/ })
    expect(calendars.map((figure) => figure.getAttribute('aria-label'))).toEqual([
      'Activity calendar for 2026: 3 active days out of 365. Hover a day for details.',
      'Activity calendar for 2025: 2 active days out of 365. Hover a day for details.',
    ])
    expect(screen.getByRole('heading', { level: 3, name: '2026' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: '2025' })).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Weekly distance across all years. Peak: 40.0 km in the week of Jan 12, 2026.',
      }),
    ).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(6)
  })

  it('recomputes the calendar, weekly distance and table when filtering by sport', async () => {
    await openDashboard()
    fireEvent.click(screen.getByRole('button', { name: 'Run' }))

    expect(screen.getByText(/1 of 5 activities shown/i)).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Activity calendar for 2026: 1 active day out of 365. Hover a day for details.',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Weekly distance for Run in 2026. Peak: 10.0 km in the week of Jan 12.',
      }),
    ).toBeInTheDocument()
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('row')).toHaveLength(2)
    expect(within(table).getByText('New year run')).toBeInTheDocument()
    expect(within(table).queryByText('Winter ride')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'All time' }))

    expect(screen.getByText(/2 of 5 activities shown/i)).toBeInTheDocument()
    expect(
      screen
        .getAllByRole('figure', { name: /^Activity calendar for/ })
        .map((figure) => figure.getAttribute('aria-label')),
    ).toEqual([
      'Activity calendar for 2026: 1 active day out of 365. Hover a day for details.',
      'Activity calendar for 2025: 1 active day out of 365. Hover a day for details.',
    ])
    expect(
      screen.getByRole('figure', {
        name: 'Weekly distance for Run across all years. Peak: 10.0 km in the week of Jan 12, 2026.',
      }),
    ).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(3)
  })

  it('explains when the filtered activities have no distance', async () => {
    await openDashboard()
    fireEvent.click(screen.getByRole('button', { name: 'Strength' }))

    expect(screen.getByText(/1 of 5 activities shown/i)).toBeInTheDocument()
    expect(screen.getByText('No distance recorded for these activities.')).toBeInTheDocument()
    expect(screen.queryByRole('figure', { name: /^Weekly distance/ })).not.toBeInTheDocument()
    expect(
      screen.getByRole('figure', {
        name: 'Activity calendar for 2026: 1 active day out of 365. Hover a day for details.',
      }),
    ).toBeInTheDocument()
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('row')).toHaveLength(2)
    expect(within(table).getByText('Strength session')).toBeInTheDocument()
  })
})
