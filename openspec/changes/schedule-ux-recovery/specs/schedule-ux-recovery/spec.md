# Schedule UX Recovery Specification

## Purpose

Define browser recovery behavior for API reachability, actionable failures, readable schedule controls, guided schedule creation, and verification readiness.

## Requirements

### Requirement: Browser API Reachability

The system MUST make frontend-to-backend API reachability explicit for local, preview, and production browser origins, including matching backend CORS allowance and frontend API base URL configuration.

#### Scenario: Browser origin reaches API

- GIVEN the frontend is served from an allowed origin with a configured API base URL
- WHEN the browser requests a backend schedule endpoint
- THEN the request MUST complete without CORS rejection or ambiguous `Failed to fetch`
- AND the UI MAY continue to schedule preview or generation behavior.

#### Scenario: API origin mismatch

- GIVEN the frontend origin or API base URL is missing, stale, or not allowed by CORS
- WHEN the browser attempts an API request
- THEN the system MUST expose an actionable reachability failure instead of silent failure.

### Requirement: Actionable UI Error State

The UI MUST distinguish API-unreachable or misconfigured-environment failures from validation failures and provide corrective guidance suitable for local and deployed environments.

#### Scenario: API unavailable

- GIVEN valid preview data exists
- WHEN schedule generation cannot reach the API
- THEN the UI MUST show a persistent error state naming API reachability as the problem
- AND it MUST suggest checking API URL, deployment status, and allowed origins.

#### Scenario: User retries after failure

- GIVEN an API reachability error is visible
- WHEN the user retries after configuration or service recovery
- THEN the UI MUST clear stale success data only when appropriate
- AND it MUST show the current request outcome.

### Requirement: Readable Time and Day Controls

The system MUST present editable course day/time controls with clear labels, readable formatting, and validation hints before generation.

#### Scenario: User reviews parsed meetings

- GIVEN pasted course data has been parsed into preview rows
- WHEN the preview is displayed
- THEN each meeting control MUST clearly identify day, start time, and end time
- AND values MUST be readable without inspecting raw parser output.

#### Scenario: Invalid meeting values

- GIVEN a preview row has missing days, invalid time format, or an end time not after the start time
- WHEN the user attempts to generate
- THEN generation MUST remain gated
- AND the UI MUST identify the affected row and field.

### Requirement: Guided Paste Preview Correct Generate Workflow

The UI MUST guide users through paste, preview, correction, and generation as a visible workflow, with generation available only after valid preview data exists.

#### Scenario: Valid guided flow

- GIVEN the user has course options in text form
- WHEN they paste, preview, correct invalid rows, and request generation
- THEN the UI MUST preserve their course edits
- AND generation MUST use the validated preview data.

#### Scenario: Generation before valid preview

- GIVEN no preview exists or preview validation has blocking errors
- WHEN the user views the generate action
- THEN the action MUST be disabled or blocked with guidance to complete the required previous step.

### Requirement: Recovery Verification

The change MUST be verifiable without relying on source inspection alone; build/runtime, API reachability, CORS, error state, time-control validation, and guided workflow behavior SHALL have explicit verification evidence.

#### Scenario: Verification evidence captured

- GIVEN the change is ready for verification
- WHEN verification is performed
- THEN evidence MUST include frontend build/runtime result, browser API/CORS smoke result, UI error-state check, time-control validation check, and guided-flow check.

#### Scenario: Verification fails

- GIVEN any required recovery behavior cannot be verified
- WHEN the verification report is produced
- THEN the report MUST identify the failed behavior and environment
- AND the change MUST NOT be treated as accepted.
