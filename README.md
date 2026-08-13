# SuiteCRM Playwright sample

End-to-end Playwright tests for the SuiteCRM **Contacts** module. Tests use the [Page Object Model](https://playwright.dev/docs/pom), log in once per run, and inject uniquely-tokened contacts for mutation cases so they can assert against known data and clean up afterward.

The default target is the public SuiteCRM demo (`https://demo.suiteondemand.com`). Point `BASE_URL` at any compatible instance.

## Purpose

This project is a brief demo for me to learn how to build a Playwright test automation project against a CRM web application using AI assistance (Cursor, mostly Claude Opus 4.8). I considered only the list contacts page to be in scope for this project and only used UI-based tests. I set the project up myself following the Playwright documentation, and once I had the general approach, folder structure, and configs set up, as well as skeleton test files, I let AI take the wheel under heavy supervision. I may or may not expand on this project in the future.

## Prerequisites

- Node.js 18+
- npm

## Setup

```bash
npm install
npx playwright install
cp .env.example .env
```

Edit `.env` with credentials for the instance you want to test:

```env
SUITECRM_USERNAME=
SUITECRM_PASSWORD=
BASE_URL=https://demo.suiteondemand.com
```

Do not commit `.env`. Session cookies are written to `state.json` at runtime; that file is also gitignored.

## How a run works

1. **Global setup** (`global-setup.ts`) launches Chromium, logs in via `SuiteCrmLoginPage`, and saves cookies to `state.json`.
2. Each test reuses that storage state, so login is not repeated per test.
3. Page objects under `pages/` wrap list, edit, and detail views.
4. `fixtures/contacts-fixtures.ts` exposes `testContact` (one record) and `testContacts` (a pair that share a last-name token). Fixtures create records through the UI and delete them by record id in teardown.

## Running tests

Chromium is the primary, stable project. Firefox and WebKit are configured but not yet hardened.

```bash
# All browsers (as defined in playwright.config.ts)
npx playwright test

# Chromium only (recommended)
npx playwright test --project=chromium

# One spec file
npx playwright test tests/contacts.spec.ts --project=chromium

# Headed
npx playwright test --project=chromium --headed

# Last HTML report
npx playwright show-report
```

## What’s covered

| Spec | Scope |
| --- | --- |
| `tests/contacts.spec.ts` | List rendering, Quick Filter, sort, pagination, row navigation |
| `tests/contacts-injected.spec.ts` | Create, list values, edit, additional-details popup |
| `tests/contacts-columns.spec.ts` | Column chooser remove/restore (`Date Created`) |
| `tests/contacts-bulk.spec.ts` | Mass update, bulk email recipients, bulk delete (two injected contacts) |

Auth UI tests are out of scope; login is only used as a setup step.

## Layout

```
pages/          Page objects (login, contacts list, edit, detail)
fixtures/       testContact / testContacts fixtures
tests/          Specs
global-setup.ts Login once and write state.json
playwright.config.ts
.env.example    Public env template
```

## Notes on the shared demo

- Contacts, filters, and the column layout are **shared** with other demo users. Tests clear the persisted list filter on navigation and restore the column layout after the chooser case.
- Mutation tests use unique last-name tokens (`QA…`) and delete by record id. A killed run can still leave residue.
- List order can change between requests; pagination/sort assertions are written with that in mind.

## License

ISC
