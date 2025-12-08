export class SubjectManager {
  constructor() {
    this.subjects = [];
    this.currentBlock = 0;
    this.newBlocks = [];
    this.currentSectionBtn = null;
  }

  addSubject(name, code) {
    if (name.trim() === "" || code.trim() === "") {
      throw new Error("Subject name and code are required");
    }

    const exists = this.subjects.some(sub => sub.code === code);
    if (exists) {
      throw new Error("A subject with that code already exists");
    }

    const newSubject = {
      name: name,
      code: code,
      sections: []
    };

    this.subjects.push(newSubject);
    return newSubject;
  }

  deleteSubject(code) {
    this.subjects = this.subjects.filter(sub => sub.code !== code);
  }

  addSection(subjectCode, professorName, blocks) {
    const subject = this.subjects.find(sub => sub.code === subjectCode);
    if (!subject) {
      throw new Error("Subject not found");
    }

    const section = {
      professor: professorName,
      blocks: blocks,
    };

    subject.sections.push(section);
    return section;
  }

  addBlock(day, startTime, endTime) {
    if (startTime > endTime) {
      throw new Error("Start time must be before end time");
    }

    const block = {
      id: this.currentBlock++,
      day: day,
      begin: startTime,
      end: endTime
    };

    this.newBlocks.push(block);
    return block;
  }

  deleteBlock(blockId) {
    this.newBlocks = this.newBlocks.filter(block => block.id !== blockId);
  }

  getSubjects() {
    return this.subjects;
  }

  clearNewBlocks() {
    this.newBlocks = [];
  }
}