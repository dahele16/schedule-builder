import React from 'react';

export function PreferencesPanel({ preferences, onChange, onGenerate, canGenerate }) {
  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl sm:p-7">
      <p className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-300">Step 2 · Preferences</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white">Tell us what you want</h2>
      <div className="mt-5 space-y-5">
        {[
          ['morning', 'Morning classes'],
          ['compactness', 'Compact days'],
          ['dayBalance', 'Balanced week'],
        ].map(([key, label]) => (
          <label key={key} className="block text-sm font-medium text-slate-200">
            <span className="flex items-center justify-between gap-4">
              <span>{label}</span>
              <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-100">{preferences[key]}</span>
            </span>
            <input type="range" min="0" max="10" step="1" value={preferences[key]} onChange={(event) => onChange(key, Number(event.target.value))} className="mt-3 w-full accent-cyan-400" />
          </label>
        ))}
      </div>
      <button type="button" onClick={onGenerate} disabled={!canGenerate} className="mt-7 w-full rounded-full border border-cyan-300 bg-cyan-400 px-5 py-2.5 font-semibold text-slate-950 transition enabled:hover:bg-cyan-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400">Generate schedules</button>
      <p className="mt-3 text-sm leading-6 text-slate-300">Generation stays locked until the review step is valid.</p>
    </section>
  );
}
