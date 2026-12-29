import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders the landing headline', () => {
    render(<App />)

    expect(screen.getByRole('heading', { level: 1, name: /wrapped/i })).toBeInTheDocument()
  })

  it('names both supported export sources', () => {
    render(<App />)

    expect(screen.getByText('Strava')).toBeInTheDocument()
    expect(screen.getByText('Garmin Connect')).toBeInTheDocument()
  })
})
