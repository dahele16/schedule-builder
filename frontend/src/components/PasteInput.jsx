import React from 'react';

export function PasteInput({ value, onChange, onPreview }) {
  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl sm:p-7">
      <div className="mb-5 max-w-2xl space-y-3">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">Step 1 · Paste</p>
        <h2 className="text-3xl font-semibold tracking-tight text-white">Paste your courses. We’ll build the rest.</h2>
        <p className="text-sm leading-6 text-slate-300">
          Copy one section per line from your catalog, then choose <span className="font-semibold text-cyan-200">Parse courses</span> to move into review.
        </p>
        <p className="text-sm text-slate-400">
          Format: <code className="rounded bg-slate-800 px-1 text-slate-200">course | section | days | start-end</code>
        </p>
      </div>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={10}
        className="w-full rounded-2xl border border-slate-700 bg-slate-950 p-4 font-mono text-[15px] leading-6 text-slate-100 outline-none ring-cyan-400 transition focus:ring-2"
        placeholder={'COP3530 | 001 | MW | 09:00-10:15\nCOP3530 | 002 | TR | 13:00-14:15\nENC1101 | A01 | F | 10:00-11:50'}
      />
      <button
        type="button"
        onClick={onPreview}
        className="mt-5 rounded-full bg-cyan-400 px-5 py-2.5 font-semibold text-slate-950 transition hover:bg-cyan-300"
      >
        Parse courses
      </button>
      <p className="mt-3 text-sm leading-6 text-slate-400">Review keeps you in control: edit day and time fields before we call the schedule API.</p>
    </section>
  );
}
