# Schedule Generation Specification

## Purpose

Generate anonymous, conflict-free schedules and rank them using student-controlled preferences with an understandable score.

## Requirements

### Requirement: Anonymous schedule generation

The system MUST allow schedule generation without authentication.

#### Scenario: Anonymous student generates schedules
- GIVEN confirmed course-section data exists
- AND the student is not signed in
- WHEN the student requests schedule generation
- THEN ranked conflict-free schedule options are shown

#### Scenario: No confirmed data
- GIVEN no confirmed course-section data exists
- WHEN the student requests schedule generation
- THEN the system asks for course data first

### Requirement: Conflict-free combinations

The system MUST include only schedules whose selected sections do not overlap in meeting time.

#### Scenario: Overlapping sections are excluded
- GIVEN two required sections meet at overlapping times
- WHEN schedules are generated
- THEN no returned schedule contains both overlapping sections

#### Scenario: No valid schedules exist
- GIVEN every possible combination has a time conflict
- WHEN schedules are generated
- THEN the system reports that no conflict-free schedules were found

### Requirement: User-controlled ranking weights

The system MUST let students control ranking weights for supported preferences before or after generation.

#### Scenario: Weights change ordering
- GIVEN multiple conflict-free schedules exist
- WHEN the student increases a supported preference weight
- THEN the displayed ordering reflects the new weighting
- AND the schedule set remains conflict-free

#### Scenario: Invalid weights are rejected
- GIVEN a weight is outside the allowed range or not numeric
- WHEN the student applies preferences
- THEN the system rejects the value with validation feedback

### Requirement: Explainable score

Each ranked schedule MUST show a score explanation that describes the contributing preferences and their effect on the rank.

#### Scenario: Score explanation is visible
- GIVEN ranked schedules are displayed
- WHEN the student views a schedule score
- THEN the system explains the score using the active weights and schedule attributes

#### Scenario: Tie scores are stable
- GIVEN two schedules have the same score
- WHEN results are displayed repeatedly for unchanged inputs
- THEN their relative ordering remains consistent
