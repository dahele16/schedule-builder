# Guided Course Entry Specification

## Purpose

Allow students to paste course-section information, review parsed results, and correct issues before generating schedules.

## Requirements

### Requirement: Pasted course intake

The system MUST accept pasted plain-text course data and produce a reviewable list of courses, sections, meeting times, and identifiers when the data matches the supported format.

#### Scenario: Supported paste is parsed
- GIVEN pasted course data in the documented supported format
- WHEN the student submits the paste
- THEN the system shows parsed courses and sections for review
- AND no schedule is generated until the student confirms the reviewed data

#### Scenario: Empty paste is rejected
- GIVEN the paste input is empty or whitespace only
- WHEN the student submits the paste
- THEN the system shows a validation message
- AND no course data is accepted

### Requirement: Safe malformed data handling

The system MUST reject malformed, ambiguous, or unsupported pasted data safely without creating partial hidden data or crashing.

#### Scenario: Malformed paste is rejected safely
- GIVEN pasted text missing required course, section, day, or time information
- WHEN the student submits the paste
- THEN the system identifies the rejected rows or fields
- AND previously confirmed course data remains unchanged

#### Scenario: Unsupported automation source is rejected
- GIVEN pasted content that depends on OCR output, portal automation, scripts, or browser automation
- WHEN the student submits the content
- THEN the system treats it as unsupported manual paste data
- AND it does not attempt OCR, scraping, login, or portal automation

### Requirement: Editable preview

The system MUST allow students to edit, remove, and confirm parsed entries before generation.

#### Scenario: Student corrects parsed data
- GIVEN parsed entries are visible in preview
- WHEN the student edits a meeting time and confirms
- THEN the corrected value is used for generation

#### Scenario: Invalid edit is blocked
- GIVEN a preview entry has an invalid time range or missing required field
- WHEN the student confirms the preview
- THEN confirmation is blocked with field-level feedback
