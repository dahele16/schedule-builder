export class Calendar {
  constructor(elementId) {
    this.calendar = null;
    this.elementId = elementId;
    this.allSchedules = [];
    this.currentScheduleIndex = 0;
  }

  initialize() {
    const calendarEl = document.getElementById(this.elementId);
    this.calendar = new FullCalendar.Calendar(calendarEl, {
      initialView: 'timeGridWeek',
      dayHeaderFormat: { weekday: 'long' },
      slotMinTime: "07:00:00",
      slotMaxTime: "23:00:00",
      allDaySlot: false,
      headerToolbar: {
        left: 'prev,next today',
        center: 'title',
        right: 'timeGridWeek,timeGridDay'
      }
    });
    this.calendar.render();
  }

  setSchedules(schedules) {
    this.allSchedules = schedules;
    this.currentScheduleIndex = 0;
    this.showCurrentSchedule();
  }

  showCurrentSchedule() {
    const events = this.allSchedules[this.currentScheduleIndex];
    this.calendar.getEvents().forEach(event => event.remove());
    events.forEach(event => this.calendar.addEvent(event));
  }

  nextSchedule() {
    if (this.currentScheduleIndex < this.allSchedules.length - 1) {
      this.currentScheduleIndex++;
      this.showCurrentSchedule();
    }
  }

  previousSchedule() {
    if (this.currentScheduleIndex > 0) {
      this.currentScheduleIndex--;
      this.showCurrentSchedule();
    }
  }
}