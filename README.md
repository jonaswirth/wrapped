# wrapped

> Your year in motion.

[![CI](https://github.com/jonaswirth/wrapped/actions/workflows/ci.yml/badge.svg)](https://github.com/jonaswirth/wrapped/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

> **Disclaimer:** this repository is 100% AI generated. The purpose of this project was to try out [OpenCode](https://opencode.ai/)

**wrapped** is an open-source, browser-only "year in review" for your Strava and Garmin
activities. Import a CSV export of your activities and turn a year of runs, rides and hikes into a
story worth sharing — totals, streaks, heatmaps and the moments that stood out.

Everything happens in your browser. There is no backend, no account and no analytics: your CSV is
parsed on your device and never uploaded anywhere.

**Try it at:** https://jonaswirth.github.io/wrapped/ (Demo data available)

> **Status:** early development (scaffold complete). CSV import lands in the next milestone.

## What it will do

- **Import** a Strava bulk export or the official Garmin Connect activity CSV export.
- **Story mode** — full-screen, animated slides: biggest week, longest activity, streaks, an
  activity calendar, elevation climbed, and more. Slides that need data you don't have are skipped.
- **Dashboard** — filter by year and activity type, explore charts and the full activity list.

### Story mode
Revisit your year, story mode guides you through the past year in 7 steps:
1. Your very first activity of the year
2. A summary of your active days over the year
3. Highlighting your most common activity type
4. A summary of how you spent your time (by activity type)
5. Highlighting the most active (most time spent) month
6. Summary of weekly time/distance over the whole year
7. Highlighting the top three activities (most time, most distance, most elevation)

### Supported exports

| Source         | File                                          | Notes                                                                        |
| -------------- | --------------------------------------------- | ---------------------------------------------------------------------------- |
| Strava         | `activities.csv` from the bulk export archive | Times in seconds, `Activity Date` as `Mon D, YYYY, h:mm:ss AM/PM`            |
| Garmin Connect | Official activity CSV export                  | 31 columns, `YYYY-MM-DD HH:mm:ss` dates, `hh:mm:ss` durations, plain numbers |

Export files do not carry units, so the import flow asks you to confirm metric or imperial and
shows a parsed preview to verify the choice.

## Tech stack

- **React 19 + TypeScript + Vite** — static single-page app
- **Tailwind CSS v4** — styling via CSS-first theme tokens
- **PapaParse** — CSV parsing
- **d3 submodules + custom SVG** — charts built for the story, not off-the-shelf dashboards
- **Motion** — animations (planned)
- **Vitest + Testing Library** — unit and component tests
- **oxlint + Prettier** — linting and formatting
