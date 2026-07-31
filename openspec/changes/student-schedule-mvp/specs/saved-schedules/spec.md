# Saved Schedules Specification

## Purpose

Allow students to save and retrieve schedule options they own while preserving anonymous exploration.

## Requirements

### Requirement: OAuth only required for saving

The system MUST require Google OAuth for saving schedules and MUST NOT require authentication for course entry, preview, preference changes, or generation.

#### Scenario: Anonymous generation remains available
- GIVEN the student is not signed in
- WHEN they enter courses and generate schedules
- THEN the system allows the flow without asking for OAuth

#### Scenario: Saving prompts OAuth
- GIVEN the student is not signed in
- WHEN they choose to save a generated schedule
- THEN the system requires Google OAuth before saving

### Requirement: User-owned saved schedules

The system MUST associate each saved schedule with the authenticated user who saved it.

#### Scenario: Authenticated save succeeds
- GIVEN the student is signed in with Google OAuth
- AND a generated schedule exists
- WHEN they save the schedule with a name
- THEN the schedule appears in their saved schedules

#### Scenario: User cannot see another user's schedules
- GIVEN two authenticated users have saved schedules
- WHEN one user views saved schedules
- THEN only schedules owned by that user are shown

### Requirement: Save validation and recovery

The system MUST reject invalid save requests without losing generated anonymous results.

#### Scenario: Save without schedule is rejected
- GIVEN the student is signed in
- AND no generated schedule is selected
- WHEN they request save
- THEN saving is rejected with feedback

#### Scenario: OAuth is cancelled
- GIVEN the student starts OAuth from the save action
- WHEN they cancel or authentication fails
- THEN no schedule is saved
- AND the generated schedule remains available for continued anonymous use
