import React, { useEffect, useMemo, useState } from 'react';
import { WeeklyCalendar } from './WeeklyCalendar.jsx';

export function ScheduleResults({ schedules, message, requestOutcome, authStatus, savedSchedules, saveMessage, savingScheduleId, onSignIn, onSave }) {
  const isSignedIn = authStatus === 'signed-in';
  const isReachabilityFailure = requestOutcome?.kind === 'reachability';
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [schedules]);

  const activeSchedule = useMemo(() => schedules[activeIndex] ?? schedules[0] ?? null, [activeIndex, schedules]);
  const hasSchedules = schedules.length > 0;
  const canGoPrevious = activeIndex > 0;
  const canGoNext = activeIndex < schedules.length - 1;

  function goPrevious() {
    if (canGoPrevious) setActiveIndex((current) => current - 1);
  }

  function goNext() {
    if (canGoNext) setActiveIndex((current) => current + 1);
  }

  return (
    <section className="rounded-3xl border border-slate-800 bg-white p-5 shadow-xl sm:p-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-700">Step 3 · Results</p>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">Your ranked weekly schedule</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Move through one conflict-free option at a time. The calendar stays focused on the active schedule, and saving always targets that option.</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Save status</p>
          {authStatus === 'checking' && <p>Checking your sign-in state...</p>}
          {authStatus === 'signed-in' && <p>Signed in. You can save schedules.</p>}
          {authStatus === 'signed-out' && <p>Sign in with Google only when you want to save.</p>}
          {authStatus === 'unknown' && <p>Sign-in state is unavailable right now.</p>}
          {!isSignedIn && (
            <button
              type="button"
              onClick={onSignIn}
              className="mt-3 rounded-full bg-cyan-600 px-4 py-2 font-semibold text-white transition hover:bg-cyan-700"
            >
              Sign in with Google
            </button>
          )}
        </div>
      </div>

      {isReachabilityFailure ? (
        <div className="mt-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950" role="alert">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-700">Schedule API</p>
          <p className="mt-1 font-semibold">The backend is not reachable yet.</p>
          <p className="mt-1 text-sm">{message}</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
            <li>Confirm the backend is deployed and running.</li>
            <li>Confirm <code className="rounded bg-amber-100 px-1">VITE_API_BASE_URL</code> points to the schedule API.</li>
            <li>Confirm backend CORS allows this frontend origin exactly.</li>
          </ul>
          {requestOutcome.apiBaseUrl && (
            <p className="mt-3 text-sm">
              Current API target: <code className="rounded bg-amber-100 px-1">{requestOutcome.apiBaseUrl}</code>
            </p>
          )}
        </div>
      ) : (
        message && <p className="mt-3 rounded-2xl bg-amber-50 p-4 text-amber-900">{message}</p>
      )}

      {saveMessage && <p className="mt-3 rounded-2xl bg-cyan-50 p-4 text-cyan-950">{saveMessage}</p>}
      {requestOutcome?.kind !== 'reachability' && requestOutcome?.kind !== 'http' && !message && !hasSchedules && <p className="mt-3 text-slate-600">Generate schedules to see ranked options.</p>}

      {activeSchedule ? (
        <article className="mt-5 space-y-5 rounded-3xl border border-slate-200 bg-slate-50 p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous option"
                onClick={goPrevious}
                disabled={!canGoPrevious}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-lg font-semibold text-slate-700 transition enabled:hover:border-cyan-300 enabled:hover:text-cyan-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                &lt;
              </button>
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.22em] text-cyan-700">Option {activeIndex + 1} of {schedules.length}</p>
                <h3 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Conflict-free schedule</h3>
              </div>
              <button
                type="button"
                aria-label="Next option"
                onClick={goNext}
                disabled={!canGoNext}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-lg font-semibold text-slate-700 transition enabled:hover:border-cyan-300 enabled:hover:text-cyan-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                &gt;
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-cyan-100 px-3 py-1 text-sm font-semibold text-cyan-900">Score {activeSchedule.score}</span>
              <button
                type="button"
                onClick={() => onSave(activeSchedule, activeIndex)}
                disabled={savingScheduleId === activeSchedule.id}
                className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition enabled:hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {savingScheduleId === activeSchedule.id ? 'Saving...' : 'Save this option'}
              </button>
            </div>
          </div>

          <WeeklyCalendar schedule={activeSchedule} />

          <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-start">
            <div className="rounded-2xl bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Why this ranks here</p>
              <div className="mt-3 space-y-2 text-sm text-slate-700">
                {activeSchedule.explanation.map((item) => (
                  <p key={item.factor} className="leading-6"><span className="font-semibold text-slate-950">{item.factor}</span> · weight {item.weight}, impact {item.impact}</p>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Course set</p>
              <ul className="mt-3 space-y-2">
                {activeSchedule.sections.map((section) => (
                  <li key={section.id} className="rounded-xl bg-slate-50 px-3 py-2">
                    <p className="font-mono text-sm font-semibold text-slate-950">{section.courseCode} {section.label}</p>
                    <p className="mt-1 font-mono text-xs tabular-nums text-slate-600">{section.meetings.map((meeting) => `${meeting.day} ${meeting.start}-${meeting.end}`).join(', ')}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </article>
      ) : null}

      {savedSchedules.length > 0 && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Your saved schedules</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            {savedSchedules.map((schedule) => (
              <li key={schedule.id} className="rounded-xl bg-white px-3 py-2">{schedule.name}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
