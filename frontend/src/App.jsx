import React, { useEffect, useMemo, useState } from 'react';
import { CoursePreview } from './components/CoursePreview.jsx';
import { PasteInput } from './components/PasteInput.jsx';
import { PreferencesPanel } from './components/PreferencesPanel.jsx';
import { ScheduleResults } from './components/ScheduleResults.jsx';
import { ApiError, generateSchedules, getGoogleOAuthStartUrl, listSavedSchedules, saveSchedule } from './services/api.js';

const unsupportedTerms = ['ocr', 'scrape', 'scraping', 'script', 'browser automation', 'portal automation'];
const dayPattern = /^[MTWRFSU]+$/;
const timePattern = /^\d{2}:\d{2}$/;

export default function App() {
  const [view, setView] = useState('paste');
  const [pasteText, setPasteText] = useState('COP3530 | 001 | MW | 09:00-10:15\nCOP3530 | 002 | TR | 13:00-14:15\nENC1101 | A01 | F | 10:00-11:50');
  const [previewSource, setPreviewSource] = useState('');
  const [courses, setCourses] = useState([]);
  const [parseErrors, setParseErrors] = useState([]);
  const [preferences, setPreferences] = useState({ compactness: 5, morning: 5, dayBalance: 5 });
  const [schedules, setSchedules] = useState([]);
  const [requestOutcome, setRequestOutcome] = useState(null);
  const [authStatus, setAuthStatus] = useState('checking');
  const [savedSchedules, setSavedSchedules] = useState([]);
  const [saveMessage, setSaveMessage] = useState('');
  const [savingScheduleId, setSavingScheduleId] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [signInPromptOpen, setSignInPromptOpen] = useState(false);

  const editErrors = useMemo(() => validateCourses(courses), [courses]);
  const hasPreview = courses.length > 0;
  const isPreviewCurrent = hasPreview && previewSource === pasteText;
  const validationErrors = useMemo(() => {
    if (parseErrors.length > 0) return parseErrors;
    if (hasPreview && !isPreviewCurrent) {
      return [{ row: 0, field: 'preview', message: 'Preview your latest pasted rows before generating.' }];
    }
    return editErrors;
  }, [editErrors, hasPreview, isPreviewCurrent, parseErrors]);
  const canGenerate = view === 'review' && hasPreview && validationErrors.length === 0 && !isGenerating;
  const resultMessage = isGenerating ? 'Generating schedules...' : requestOutcome?.message ?? '';

  useEffect(() => {
    refreshSavedSchedules();
  }, []);

  async function refreshSavedSchedules() {
    setAuthStatus('checking');
    try {
      const saved = await listSavedSchedules();
      setSavedSchedules(saved);
      setAuthStatus('signed-in');
    } catch (error) {
      setSavedSchedules([]);
      if (error instanceof ApiError && error.status === 401) {
        setAuthStatus('signed-out');
      } else {
        setAuthStatus('unknown');
      }
    }
  }

  function startGoogleSignIn() {
    window.location.assign(getGoogleOAuthStartUrl());
  }

  function previewPaste() {
    const parsed = parsePaste(pasteText);
    setParseErrors(parsed.errors);
    setPreviewSource(pasteText);
    setSchedules([]);
    setRequestOutcome(null);
    setView('review');
    setCourses(parsed.errors.length === 0 ? parsed.courses : []);
  }

  function updateMeeting(courseIndex, sectionIndex, meetingIndex, field, value) {
    setParseErrors([]);
    setSchedules([]);
    setRequestOutcome(null);
    setCourses((currentCourses) => currentCourses.map((course, cIndex) => {
      if (cIndex !== courseIndex) return course;
      return {
        ...course,
        sections: course.sections.map((section, sIndex) => {
          if (sIndex !== sectionIndex) return section;
          return {
            ...section,
            meetings: section.meetings.map((meeting, mIndex) => (mIndex === meetingIndex ? { ...meeting, [field]: value } : meeting)),
          };
        }),
      };
    }));
  }

  function removeSection(courseIndex, sectionIndex) {
    setParseErrors([]);
    setSchedules([]);
    setRequestOutcome(null);
    setCourses((currentCourses) => currentCourses
      .map((course, cIndex) => (cIndex === courseIndex ? { ...course, sections: course.sections.filter((_, sIndex) => sIndex !== sectionIndex) } : course))
      .filter((course) => course.sections.length > 0));
  }

  async function handleGenerate() {
    if (!canGenerate) {
      setRequestOutcome({
        status: 'blocked',
        kind: 'validation',
        message: 'Review and fix the preview before generating schedules.',
      });
      setView('review');
      return;
    }
    setIsGenerating(true);
    setRequestOutcome({ status: 'pending', kind: 'request', message: 'Generating schedules...' });
    try {
      const data = await generateSchedules({ courses, preferences });
      setSchedules(data.schedules ?? []);
      setSaveMessage('');
      setView('results');
      if ((data.schedules ?? []).length === 0) {
        setRequestOutcome({ status: 'empty', kind: 'http', message: 'No conflict-free schedules were found for the confirmed courses.' });
      } else {
        setRequestOutcome(null);
      }
    } catch (error) {
      setSchedules([]);
      if (error instanceof ApiError) {
        setRequestOutcome({
          status: 'failed',
          kind: error.kind,
          message: error.kind === 'reachability'
            ? `${error.message} Retry after the API URL, deployment, or CORS settings are fixed.`
            : error.message,
          apiBaseUrl: error.apiBaseUrl,
        });
      } else {
        setRequestOutcome({ status: 'failed', kind: 'http', message: error.message });
      }
      setView('results');
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleSaveSchedule(schedule, index) {
    setSaveMessage('');
    if (authStatus !== 'signed-in') {
      setSignInPromptOpen(true);
      return;
    }

    const defaultName = `Option ${index + 1}`;
    const name = window.prompt('Name this saved schedule:', defaultName)?.trim();
    if (!name) {
      setSaveMessage('Choose a name before saving this schedule.');
      return;
    }

    setSavingScheduleId(schedule.id);
    try {
      const saved = await saveSchedule({ name, schedule });
      setSavedSchedules((currentSchedules) => [saved, ...currentSchedules]);
      setSaveMessage(`Saved “${saved.name}”.`);
      setAuthStatus('signed-in');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setAuthStatus('signed-out');
        setSignInPromptOpen(true);
        return;
      }
      setSaveMessage(error.message);
    } finally {
      setSavingScheduleId(null);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-7 text-center text-white">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-300">Anonymous schedule planning</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Build a conflict-free semester</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-slate-300">Paste supported course rows, review and tune the parsed sections, then generate ranked schedules in one clean flow.</p>
        </header>

        <nav className="mx-auto mb-6 flex max-w-3xl gap-2 rounded-full border border-slate-800 bg-slate-900/80 p-2 text-sm text-slate-300 shadow-lg shadow-black/20">
          {['paste', 'review', 'results'].map((step, index) => (
            <button key={step} type="button" onClick={() => setView(step)} className={`flex-1 rounded-full px-4 py-2 font-semibold capitalize transition ${view === step ? 'bg-cyan-400 text-slate-950' : 'hover:bg-slate-800'}`}>
              {index + 1}. {step}
            </button>
          ))}
        </nav>

        {view === 'paste' && (
          <section className="mx-auto max-w-5xl">
            <PasteInput value={pasteText} onChange={setPasteText} onPreview={previewPaste} />
          </section>
        )}

        {view === 'review' && (
          <section className="mx-auto max-w-5xl space-y-6">
            <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
              <CoursePreview courses={courses} errors={validationErrors} onChangeMeeting={updateMeeting} onRemoveSection={removeSection} />
              <PreferencesPanel preferences={preferences} onChange={(key, value) => setPreferences({ ...preferences, [key]: value })} onGenerate={handleGenerate} canGenerate={canGenerate} />
            </div>
            <button type="button" onClick={() => setView('paste')} className="text-sm font-semibold text-cyan-300 hover:text-cyan-200">Back to paste</button>
          </section>
        )}

        {view === 'results' && (
          <section className="mx-auto max-w-5xl space-y-4">
            <ScheduleResults schedules={schedules} message={resultMessage} requestOutcome={requestOutcome} authStatus={authStatus} savedSchedules={savedSchedules} saveMessage={saveMessage} savingScheduleId={savingScheduleId} onSignIn={() => setSignInPromptOpen(true)} onSave={handleSaveSchedule} />
            <button type="button" onClick={() => setView('review')} className="text-sm font-semibold text-cyan-300 hover:text-cyan-200">Back to review</button>
          </section>
        )}
      </div>

      {signInPromptOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900 p-6 text-white shadow-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-cyan-300">Save moment</p>
            <h2 className="mt-3 text-2xl font-bold">Sign in with Google to save schedules</h2>
            <p className="mt-2 text-sm text-slate-300">You can keep exploring anonymously. We only ask when you are ready to save.</p>
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={startGoogleSignIn} className="flex-1 rounded-full bg-cyan-400 px-4 py-2.5 font-semibold text-slate-950">Continue with Google</button>
              <button type="button" onClick={() => setSignInPromptOpen(false)} className="rounded-full border border-slate-700 px-4 py-2.5 font-semibold text-white">Not now</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function parsePaste(text) {
  if (!text.trim()) {
    return { courses: [], errors: [{ row: 0, field: 'text', message: 'Paste input is required.' }] };
  }
  if (unsupportedTerms.some((term) => text.toLowerCase().includes(term))) {
    return { courses: [], errors: [{ row: 0, field: 'text', message: 'Unsupported automation source. Paste course rows manually.' }] };
  }

  const rows = text.split('\n').map((row, index) => ({ text: row.trim(), number: index + 1 })).filter((row) => row.text);
  const errors = [];
  const grouped = new Map();

  rows.forEach((row) => {
    const parts = row.text.split('|').map((part) => part.trim());
    if (parts.length !== 4) {
      errors.push({ row: row.number, field: 'format', message: 'Expected course | section | days | start-end.' });
      return;
    }
    const [rawCourse, section, rawDays, rawTimeRange] = parts;
    const courseCode = rawCourse.toUpperCase();
    if (!courseCode) errors.push({ row: row.number, field: 'course', message: 'Course code is required.' });
    if (!section) errors.push({ row: row.number, field: 'section', message: 'Section label is required.' });
    const days = rawDays.toUpperCase().replaceAll(' ', '');
    if (!dayPattern.test(days)) errors.push({ row: row.number, field: 'days', message: 'Use supported day codes: M T W R F S U.' });
    const [start, end] = rawTimeRange.split('-').map((part) => part?.trim());
    if (!isValidTime(start) || !isValidTime(end) || end <= start) {
      errors.push({ row: row.number, field: 'time', message: 'Use a valid time range like 09:00-10:15.' });
    }
    if (errors.some((error) => error.row === row.number)) return;

    const sectionRecord = {
      id: `${courseCode}-${section}`,
      label: section,
      meetings: days.split('').map((day) => ({ day, start, end })),
    };
    grouped.set(courseCode, [...(grouped.get(courseCode) ?? []), sectionRecord]);
  });

  if (errors.length > 0) return { courses: [], errors };
  return {
    errors: [],
    courses: Array.from(grouped.entries()).map(([code, sections]) => ({ code, name: null, sections })),
  };
}

function validateCourses(courses) {
  const errors = [];
  courses.forEach((course, courseIndex) => {
    course.sections.forEach((section, sectionIndex) => {
      section.meetings.forEach((meeting, meetingIndex) => {
        if (!meeting.day || !dayPattern.test(meeting.day)) {
          errors.push({ row: courseIndex + 1, field: `${section.label} day`, message: 'Choose a supported day.' });
        }
        if (!isValidTime(meeting.start) || !isValidTime(meeting.end) || meeting.end <= meeting.start) {
          errors.push({ row: courseIndex + 1, field: `${section.label} meeting ${meetingIndex + 1}`, message: 'End time must be after start time.' });
        }
      });
      if (sectionIndex < 0) return;
    });
  });
  return errors;
}

function isValidTime(value) {
  if (!timePattern.test(value ?? '')) return false;
  const [hours, minutes] = value.split(':').map(Number);
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}
