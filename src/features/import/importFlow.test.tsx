import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '../../App'
import { GARMIN_HEADERS } from '../../lib/adapters'

const garminHeader = GARMIN_HEADERS.join(',')

function garminRow(values: Record<string, string>): string {
  return GARMIN_HEADERS.map((header) => values[header] ?? '').join(',')
}

const miniGarmin = [
  garminHeader,
  garminRow({
    'Activity Type': 'Running',
    Date: '2026-03-01 08:00:00',
    Title: 'Morning run',
    Distance: '10',
    Calories: '620',
    Time: '00:50:00',
    'Moving Time': '00:49:00',
    'Elapsed Time': '00:50:00',
    'Avg Speed': '12',
  }),
  garminRow({
    'Activity Type': 'Cycling',
    Date: '2026-03-02 17:30:00',
    Title: 'Evening ride',
    Distance: '40',
    Calories: '1200',
    Time: '01:40:00',
    'Moving Time': '01:36:00',
    'Elapsed Time': '01:40:00',
    'Avg Speed': '24',
  }),
].join('\n')

async function openSample() {
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: /try sample data/i }))
  await screen.findByRole('heading', { name: /garmin connect export detected/i })
  // Pin the units so assertions do not depend on the test environment's locale.
  fireEvent.click(screen.getByLabelText(/^metric/i))
}

async function importMiniGarmin(csv: string, fileName = 'activities.csv') {
  fireEvent.change(screen.getByLabelText(/choose csv file/i), {
    target: { files: [new File([csv], fileName, { type: 'text/csv' })] },
  })
  await screen.findByRole('heading', { name: /garmin connect export detected/i })
  fireEvent.click(screen.getByLabelText(/^metric/i))
}

describe('import flow', () => {
  it('previews the Garmin sample, then jumps straight into the story', async () => {
    await openSample()

    expect(screen.getByText(/308 activities ready to import/i)).toBeInTheDocument()
    const preview = screen.getByRole('table')
    expect(within(preview).getByText('Pool swim')).toBeInTheDocument()
    expect(within(preview).getByText('2.1 km')).toBeInTheDocument()
    expect(screen.getByText(/agrees with Garmin's Avg Speed on/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /import 308 activities/i }))

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /you recorded your first activity/i,
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('1 / 8')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /skip to dashboard/i }))

    expect(screen.getByRole('heading', { level: 1, name: /in motion/i })).toBeInTheDocument()
    expect(screen.getByText(/of 308 activities shown/i)).toBeInTheDocument()
    expect(screen.getByText('Garmin Connect')).toBeInTheDocument()
    expect(screen.getByText('Sample data')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: /key numbers/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /replay story/i })).toBeInTheDocument()
  })

  it('imports the Strava sample and can go back to the start', async () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /strava sample export/i }))
    await screen.findByRole('heading', { name: /strava bulk export detected/i })
    expect(screen.getByText('demo-strava.csv')).toBeInTheDocument()

    // Choosing imperial for the metric Strava file only changes how values are displayed.
    fireEvent.click(screen.getByLabelText(/imperial/i))
    fireEvent.click(screen.getByRole('button', { name: /import 308 activities/i }))
    await screen.findByRole('heading', { level: 1, name: /you recorded your first activity/i })
    fireEvent.click(screen.getByRole('button', { name: /skip to dashboard/i }))

    expect(screen.getByText('Strava')).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: /key numbers/i })).getByText(/ mi$/),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /new import/i }))
    expect(screen.getByRole('button', { name: /try sample data/i })).toBeInTheDocument()
  })

  it('switches preview units in the confirmation step', async () => {
    await openSample()
    const preview = screen.getByRole('table')
    expect(within(preview).getByText('2.1 km')).toBeInTheDocument()

    // Garmin values are unitless, so switching to imperial reinterprets them as miles.
    fireEvent.click(screen.getByLabelText(/imperial/i))
    expect(within(preview).getByText('2.1 mi')).toBeInTheDocument()
    expect(within(preview).queryByText('2.1 km')).not.toBeInTheDocument()

    // Strava values are always metric; switching only changes how they are displayed.
    fireEvent.click(screen.getByRole('button', { name: /back/i }))
    fireEvent.click(screen.getByRole('button', { name: /strava sample export/i }))
    await screen.findByRole('heading', { name: /strava bulk export detected/i })
    fireEvent.click(screen.getByLabelText(/^metric/i))
    const stravaPreview = screen.getByRole('table')
    expect(within(stravaPreview).getByText('2.1 km')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText(/imperial/i))
    expect(within(stravaPreview).getByText('1.3 mi')).toBeInTheDocument()
  })

  it('loads a chosen CSV file and reports unrecognized files', async () => {
    render(<App />)
    const input = screen.getByLabelText(/choose csv file/i)

    fireEvent.change(input, {
      target: { files: [new File(['foo,bar\n1,2\n'], 'unknown.csv', { type: 'text/csv' })] },
    })
    expect(await screen.findByRole('alert')).toHaveTextContent(/unrecognized csv headers/i)

    fireEvent.change(input, {
      target: {
        files: [new File([miniGarmin], 'activities.csv', { type: 'text/csv' })],
      },
    })
    await screen.findByRole('heading', { name: /garmin connect export detected/i })
    expect(screen.getByText('activities.csv')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText(/^metric/i))
    fireEvent.click(screen.getByRole('button', { name: /import 2 activities/i }))
    await screen.findByRole('heading', { level: 1, name: /you recorded your first activity/i })
    fireEvent.click(screen.getByRole('button', { name: /skip to dashboard/i }))

    fireEvent.click(screen.getByRole('button', { name: /all time/i }))
    expect(screen.getByText(/2 of 2 activities shown/i)).toBeInTheDocument()
    expect(screen.getByText('50.0 km')).toBeInTheDocument()

    // Display units can be toggled after import without reinterpreting the file.
    fireEvent.click(screen.getByRole('button', { name: /imperial/i }))
    expect(screen.getByText('31.1 mi')).toBeInTheDocument()
  })

  it('filters the dashboard by year and sport, and recovers from an empty result', async () => {
    const multiYear = [
      garminHeader,
      garminRow({
        'Activity Type': 'Swimming',
        Date: '2025-12-30 18:00:00',
        Title: 'Pool swim',
        Distance: '1.5',
        Time: '00:40:00',
        'Moving Time': '00:38:00',
        'Avg Speed': '2.4',
      }),
      garminRow({
        'Activity Type': 'Running',
        Date: '2025-12-31 08:00:00',
        Title: 'Old year run',
        Distance: '8',
        Time: '00:45:00',
        'Moving Time': '00:44:00',
        'Avg Speed': '10.9',
      }),
      garminRow({
        'Activity Type': 'Running',
        Date: '2026-01-02 08:00:00',
        Title: 'New year run',
        Distance: '10',
        Time: '00:55:00',
        'Moving Time': '00:54:00',
        'Avg Speed': '11.1',
      }),
      garminRow({
        'Activity Type': 'Cycling',
        Date: '2026-01-03 10:00:00',
        Title: 'Winter ride',
        Distance: '30',
        Time: '01:20:00',
        'Moving Time': '01:15:00',
        'Avg Speed': '24',
      }),
    ].join('\n')

    render(<App />)
    await importMiniGarmin(multiYear, 'multi-year.csv')
    fireEvent.click(screen.getByRole('button', { name: /import 4 activities/i }))
    await screen.findByRole('heading', { level: 1, name: /you recorded your first activity/i })
    fireEvent.click(screen.getByRole('button', { name: /skip to dashboard/i }))

    // The latest year with data is selected by default.
    expect(screen.getByText(/2 of 4 activities shown/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^Swim$/i }))
    expect(screen.getByText(/no activities match these filters/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /clear filters/i }))
    expect(screen.getByText(/4 of 4 activities shown/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^Run$/i }))
    expect(screen.getByText(/2 of 4 activities shown/i)).toBeInTheDocument()
  })
})
