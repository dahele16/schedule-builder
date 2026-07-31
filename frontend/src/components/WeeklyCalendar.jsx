import React, { useMemo } from 'react';

const dayOrder = ['M', 'T', 'W', 'R', 'F', 'S', 'U'];
const dayLabels = {
  M: 'Mon',
  T: 'Tue',
  W: 'Wed',
  R: 'Thu',
  F: 'Fri',
  S: 'Sat',
  U: 'Sun',
};
const dayNames = {
  M: 'Monday',
  T: 'Tuesday',
  W: 'Wednesday',
  R: 'Thursday',
  F: 'Friday',
  S: 'Saturday',
  U: 'Sunday',
};

const slotMinutes = 30;
const slotHeight = 52;
const palette = [
  'bg-violet-500/80 border-violet-300/30',
  'bg-cyan-500/80 border-cyan-200/30',
  'bg-emerald-500/80 border-emerald-200/30',
  'bg-fuchsia-500/80 border-fuchsia-200/30',
  'bg-amber-500/80 border-amber-200/30',
];

export function WeeklyCalendar({ schedule }) {
  const calendar = useMemo(() => buildCalendar(schedule), [schedule]);

  if (!calendar) return null;

  return (
    <div className="overflow-x-auto" data-testid="schedule-calendar">
      <div className="min-w-[760px] rounded-3xl border border-slate-200 bg-slate-950/95 text-white shadow-inner shadow-slate-950/40">
        <div className="grid border-b border-white/10" style={{ gridTemplateColumns: `72px repeat(${calendar.days.length}, minmax(128px, 1fr))` }}>
          <div />
          {calendar.days.map((day) => (
            <div key={day} className="px-3 py-3 text-xs font-semibold uppercase tracking-[0.22em] text-slate-300">
              {dayLabels[day]} <span className="normal-case tracking-normal text-slate-500">{dayNames[day]}</span>
            </div>
          ))}
        </div>

        <div className="grid" style={{ gridTemplateColumns: `72px repeat(${calendar.days.length}, minmax(128px, 1fr))` }}>
          <div className="relative border-r border-white/10" style={{ height: calendar.height }}>
            {calendar.timeLabels.map((label) => (
              <div
                key={label.minutes}
                className="absolute right-3 -translate-y-1/2 text-[11px] font-semibold tabular-nums text-slate-400"
                style={{ top: label.top }}
              >
                {label.text}
              </div>
            ))}
          </div>

          {calendar.days.map((day) => (
            <div
              key={day}
              data-testid={`calendar-day-${day}`}
              className="relative border-l border-white/10"
              style={{
                height: calendar.height,
                backgroundImage: `repeating-linear-gradient(to bottom, rgba(148, 163, 184, 0.08) 0, rgba(148, 163, 184, 0.08) 1px, transparent 1px, transparent ${slotHeight}px)`,
              }}
            >
              {calendar.blocksByDay.get(day).map((block) => (
                <article
                  key={block.id}
                  data-testid={`calendar-event-${block.id}`}
                  className={`absolute left-2 right-2 rounded-2xl border px-3 py-2.5 text-white shadow-lg shadow-black/25 ${block.palette}`}
                  style={{ top: block.top, height: block.height }}
                >
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-white/90">
                    {block.courseCode} {block.sectionLabel}
                  </p>
                  <p className="mt-1 truncate text-sm font-semibold leading-tight">{block.title}</p>
                  <p className="mt-1 font-mono text-xs tabular-nums text-white/85">{block.timeRange}</p>
                </article>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function buildCalendar(schedule) {
  const blocks = [];

  schedule.sections.forEach((section, sectionIndex) => {
    section.meetings.forEach((meeting, meetingIndex) => {
      blocks.push({
        id: `${section.id}-${meetingIndex}`,
        day: meeting.day,
        start: meeting.start,
        end: meeting.end,
        startMinutes: timeToMinutes(meeting.start),
        endMinutes: timeToMinutes(meeting.end),
        courseCode: section.courseCode,
        sectionLabel: section.label,
        title: `${section.courseCode} ${section.label}`,
        timeRange: `${meeting.start}-${meeting.end}`,
        palette: palette[sectionIndex % palette.length],
      });
    });
  });

  if (blocks.length === 0) return null;

  const hasWeekend = blocks.some((block) => block.day === 'S' || block.day === 'U');
  const visibleDays = dayOrder.filter((day) => (day === 'S' || day === 'U' ? hasWeekend : blocks.some((block) => block.day === day)));
  const days = visibleDays.length > 0 ? visibleDays : dayOrder.slice(0, 5);

  const earliest = Math.min(...blocks.map((block) => block.startMinutes));
  const latest = Math.max(...blocks.map((block) => block.endMinutes));
  const startMinutes = floorToSlot(Math.max(0, earliest - slotMinutes));
  const endMinutes = ceilToSlot(Math.min(24 * 60, latest + slotMinutes));
  const totalSlots = Math.max(1, Math.ceil((endMinutes - startMinutes) / slotMinutes));
  const height = totalSlots * slotHeight;

  const timeLabels = [];
  for (let minute = startMinutes; minute <= endMinutes; minute += 60) {
    timeLabels.push({
      minutes: minute,
      top: ((minute - startMinutes) / slotMinutes) * slotHeight,
      text: formatClock(minute),
    });
  }

  const blocksByDay = new Map(days.map((day) => [day, []]));
  blocks.forEach((block) => {
    if (!blocksByDay.has(block.day)) return;
    const top = ((block.startMinutes - startMinutes) / slotMinutes) * slotHeight + 4;
    const blockHeight = Math.max(44, ((block.endMinutes - block.startMinutes) / slotMinutes) * slotHeight - 8);
    blocksByDay.get(block.day).push({ ...block, top, height: blockHeight });
  });

  blocksByDay.forEach((dayBlocks) => dayBlocks.sort((left, right) => left.startMinutes - right.startMinutes));

  return { days, blocksByDay, timeLabels, height };
}

function timeToMinutes(value) {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

function floorToSlot(minutes) {
  return Math.floor(minutes / slotMinutes) * slotMinutes;
}

function ceilToSlot(minutes) {
  return Math.ceil(minutes / slotMinutes) * slotMinutes;
}

function formatClock(minutes) {
  const hours24 = Math.floor(minutes / 60);
  const minutesPart = minutes % 60;
  const suffix = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = ((hours24 + 11) % 12) + 1;
  return `${hours12}:${String(minutesPart).padStart(2, '0')} ${suffix}`;
}
