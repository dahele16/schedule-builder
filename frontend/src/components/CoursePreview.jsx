import React, { useEffect, useState } from 'react';

const dayOptions = ['M', 'T', 'W', 'R', 'F', 'S', 'U'];
const dayNames = {
  M: 'Monday',
  T: 'Tuesday',
  W: 'Wednesday',
  R: 'Thursday',
  F: 'Friday',
  S: 'Saturday',
  U: 'Sunday',
};

export function CoursePreview({ courses, errors, onChangeMeeting, onRemoveSection }) {
  const [openCourseIndex, setOpenCourseIndex] = useState(0);
  const [openSectionKey, setOpenSectionKey] = useState('');

  useEffect(() => {
    setOpenCourseIndex(courses.length > 0 ? 0 : -1);
    setOpenSectionKey(courses[0]?.sections[0]?.id ?? '');
  }, [courses]);

  return (
    <section className="rounded-3xl border border-slate-800 bg-white p-6 shadow-xl sm:p-7">
      <div className="mb-5 max-w-2xl space-y-3">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-700">Step 2 · Review</p>
        <h2 className="text-3xl font-semibold tracking-tight text-slate-950">Here’s what we found. Anything look off?</h2>
        <p className="text-sm leading-6 text-slate-600">Only one course and one section stay open at a time, so the edits stay readable.</p>
      </div>

      {errors.length > 0 && (
        <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p className="font-semibold text-red-950">Fix these fields before generating:</p>
          <ul className="mt-2 list-disc pl-5">
            {errors.map((error) => (
              <li key={`${error.row}-${error.field}-${error.message}`}>
                Row {error.row}: {error.field} — {error.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {courses.length === 0 ? (
        <p className="rounded-2xl bg-slate-100 p-4 text-sm leading-6 text-slate-600">No confirmed preview yet.</p>
      ) : (
        <div className="space-y-4">
          {courses.map((course, courseIndex) => (
            <article key={course.code} className="rounded-2xl border border-slate-200 p-4 sm:p-5">
              <button type="button" onClick={() => setOpenCourseIndex(openCourseIndex === courseIndex ? -1 : courseIndex)} className="flex w-full items-center justify-between gap-3 text-left">
                <div>
                  <h3 className="font-mono text-lg font-semibold tracking-tight text-slate-950">{course.code}</h3>
                  <p className="text-sm text-slate-500">{course.sections.length} section{course.sections.length === 1 ? '' : 's'}</p>
                </div>
                <span className="text-slate-400">{openCourseIndex === courseIndex ? '−' : '+'}</span>
              </button>
              {openCourseIndex === courseIndex && (
              <div className="mt-4 space-y-3">
                {course.sections.map((section, sectionIndex) => (
                  <div key={section.id} className="rounded-xl bg-slate-50 p-3 sm:p-4">
                    <div className="flex items-center justify-between gap-3">
                      <button type="button" onClick={() => setOpenSectionKey(openSectionKey === section.id ? '' : section.id)} className="font-mono font-semibold text-slate-800">
                        Section {section.label}
                      </button>
                      <button type="button" onClick={() => onRemoveSection(courseIndex, sectionIndex)} className="text-sm font-semibold text-red-700 hover:text-red-900">
                        Remove
                      </button>
                    </div>
                    {openSectionKey === section.id && (
                      <div className="mt-4 space-y-3">
                        {section.meetings.map((meeting, meetingIndex) => (
                          <div key={`${section.id}-${meetingIndex}`} className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Meeting {meetingIndex + 1}</p>
                            <div className="mt-3 space-y-3">
                              <label className="block text-sm font-semibold text-slate-700">
                                Day
                                <select aria-label={`${section.label} meeting ${meetingIndex + 1} day`} value={meeting.day} onChange={(event) => onChangeMeeting(courseIndex, sectionIndex, meetingIndex, 'day', event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-950">
                                  {dayOptions.map((day) => (<option key={day} value={day}>{day} — {dayNames[day]}</option>))}
                                </select>
                              </label>
                              <label className="block text-sm font-semibold text-slate-700">
                                Start time
                                <input aria-label={`${section.label} meeting ${meetingIndex + 1} start time`} type="time" value={meeting.start} onChange={(event) => onChangeMeeting(courseIndex, sectionIndex, meetingIndex, 'start', event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-slate-950" />
                              </label>
                              <label className="block text-sm font-semibold text-slate-700">
                                End time
                                <input aria-label={`${section.label} meeting ${meetingIndex + 1} end time`} type="time" value={meeting.end} onChange={(event) => onChangeMeeting(courseIndex, sectionIndex, meetingIndex, 'end', event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-slate-950" />
                              </label>
                            </div>
                            <p className="mt-3 text-xs leading-5 text-slate-500">Use 24-hour time. End time must be after start time.</p>
                            <InlineHints errors={errors} courseIndex={courseIndex} section={section} meetingIndex={meetingIndex} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function InlineHints({ errors, courseIndex, section, meetingIndex }) {
  const rowErrors = errors.filter((error) => {
    const sameCourse = error.row === courseIndex + 1 || error.row === 0;
    const sameSection = String(error.field).includes(section.label) || String(error.field).includes('preview');
    const sameMeeting = String(error.field).includes(`meeting ${meetingIndex + 1}`) || String(error.field).includes('day') || String(error.field).includes('preview');
    return sameCourse && sameSection && sameMeeting;
  });

  if (rowErrors.length === 0) return null;

  return (
    <ul className="mt-3 space-y-1 text-xs font-semibold text-red-700">
      {rowErrors.map((error) => (
        <li key={`${error.row}-${error.field}-${error.message}`}>{error.message}</li>
      ))}
    </ul>
  );
}
