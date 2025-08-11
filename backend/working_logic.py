from sqlmodel import SQLModel, Field
from pprint import pprint
from datetime import time
from random import choice, randint
import random 


class Block(SQLModel):
    begin: time
    end: time
    day: int

    def __str__(self):
        return f"Day {self.day} | {self.begin.strftime('%H:%M')} - {self.end.strftime('%H:%M')}"

    def __repr__(self):
        return self.__str__()

    
class Section(SQLModel):
    subject_code: str
    number: int 
    meeting_blocks: list[Block]

    def has_conflict(self, new_blocks: list[Block]):
        for new_block in new_blocks:
            for existing_block in self.meeting_blocks:
                if new_block.day == existing_block.day: 
                    if ((new_block.begin > existing_block.begin and new_block.begin < existing_block.end) or
                         (new_block.end > existing_block.begin and new_block.end < existing_block.end)):
                        #print(f"Conflict in the day")
                        return True
        return False

    def __str__(self):
        blocks_str = "\n    ".join(str(block) for block in self.meeting_blocks)
        return f"Section {self.subject_code} {self.number}:\n    {blocks_str}"

    def __repr__(self):
        return self.__str__()



class Subject(SQLModel):
    name: str | None
    code: str
    sections: list[Section] 

    def __str__(self):
        sections_str = "\n  ".join(str(section) for section in self.sections)
        return f"{self.code} - {self.name or 'No Name'}\n  {sections_str}"

    def __repr__(self):
        return self.__str__()

class Schedule(SQLModel):
    sections_list: list[Section]

    def has_conflict(self, new_section: Section) -> bool:
        for existing_section in self.sections_list:
            if existing_section.has_conflict(new_section.meeting_blocks): 
                return True
        return False    
    
    def __str__(self):
        return "\n".join(str(section) for section in self.sections_list)

    def __repr__(self):
        return self.__str__()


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
            

def main():
    subject_codes = ["MAC2312", "ENC1101"]
    subjects = generate_subjects(subject_codes)

    print("Subjects:")
    for subject in subjects:
        print(subject)
        print()
   
    schedules = generate_schedules(subjects)
    
    print("Schedules:")
    for schedule in schedules:
        print(schedule)
        print("-" * 40)


main()





"""
Generar un script para generar datos donde: 



genero n subjects

def create_subjects(n):
 ... create_sections(random)
        create_blocks(random)

"""