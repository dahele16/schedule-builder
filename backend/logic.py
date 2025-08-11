from backend.models import *
from random import random, randint

def create_unique_schedule(subject: Subject) -> list[Schedule]:
    schedules: list[Schedule] = []
    for section in subject.sections:
        schedule = Schedule(sections_list=[])
        schedule.sections_list.append(section)
        schedules.append(schedule)
    return schedules



def generate_schedules(subject_list: list[Subject]) -> list[Schedule]: 
    if len(subject_list) == 1:
        schedules = create_unique_schedule(subject_list[0])
        return schedules
    else: 
        return add_subject(subject_list[0], generate_schedules(subject_list[1:]))


def add_subject(subject: Subject, schedules: list[Schedule]) -> list[Schedule]:
    new_schedules = []
    for schedule in schedules:
        for section in subject.sections:
            if not schedule.has_conflict(section):
                combined_sections = schedule.sections_list.copy()
                combined_sections.append(section)
                new_schedule = Schedule(sections_list=combined_sections)
                new_schedules.append(new_schedule)
    return new_schedules
        


def generate_blocks(n_blocks: int) -> list[Block]:
    blocks = []
    pair_days = [[1,3], [2, 4], [3, 5]]
    if n_blocks == 3:
        days = [1, 3, 5]
    if n_blocks == 2:
        days = random.choice(pair_days)
    if n_blocks == 1:
        days = [random.choice([1, 2, 3, 4, 5])]
    begin = time(hour=randint(7, 20), minute=random.choice([0,30]))
    end = time(hour=begin.hour + randint(1, 3), minute=random.choice([0,30]))
    for i in range(n_blocks):
        block = Block(begin=begin, end=end, day=days[i])
        blocks.append(block)
    return blocks
        
def generate_sections(subject_code: str) -> list[Section]:
    sections = []
    for i in range(2):
        section = Section(subject_code=subject_code, number=i, meeting_blocks=generate_blocks(2))
        sections.append(section)
    return sections

        


def generate_subjects(subject_codes: list[str]) -> list[Subject]:
    subjects = []
    for subject_code in subject_codes:
        new_subject = Subject(name=subject_code, code=subject_code, sections=generate_sections(subject_code))
        subjects.append(new_subject)
    return subjects