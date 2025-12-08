import { baseDates } from '../constants/dates.js';
import { cssColors } from '../constants/colors.js';

export function transformDataCalendar(result) {
  let schedules = [];
  let colors_index = 0;
  result.forEach(schedule => {
    let events = [];
    schedule.sections_list.forEach(section => {
      const subjectCode = section.subject_code;
      section.meeting_blocks.forEach(block => {
        const dayIndex = block.day;
        const date = baseDates[dayIndex];
        const start = `${date}T${block.begin.substring(0,8)}`;
        const end = `${date}T${block.end.substring(0,8)}`;
        events.push({ 
          title: `${subjectCode}`, 
          start: `${start}`, 
          end: `${end}`, 
          backgroundColor: cssColors[colors_index]
        });
      });
      colors_index++;
    });
    colors_index = 0;
    schedules.push(events);
  });
  return schedules;
}

export function mapSubjectsForAPI(subjects) {
  return subjects.map(subject => {
    return {
      name: subject.name,
      code: subject.code,
      sections: subject.sections.map((section, index) => {
        return {
          subject_code: subject.code,
          number: index,
          meeting_blocks: section.blocks.map(block => {
            const daysMap = {
              "Monday": 0,
              "Tuesday": 1,
              "Wednesday": 2,
              "Thursday": 3,
              "Friday": 4,
              "Saturday": 5,
              "Sunday": 6
            };

            return {
              begin: block.begin + ":00",
              end: block.end + ":00",
              day: daysMap[block.day] ?? 0
            };
          })
        };
      })
    };
  });
}