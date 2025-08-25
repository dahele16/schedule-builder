from sqlmodel import SQLModel
from datetime import time
from typing import ClassVar, Dict, Any


class Block(SQLModel):
    begin: time
    end: time
    day: int

    def __str__(self):
        return f"Day {self.day} | {self.begin.strftime('%H:%M')} - {self.end.strftime('%H:%M')}"

    def __repr__(self):
        return self.__str__()
    
    #model_config: ClassVar[Dict[str, Any]] = {
    #    "arbitrary_types_allowed": True
    #}

    
class Section(SQLModel):    
    subject_code: str
    number: int 
    meeting_blocks: list[Block]

    def has_conflict(self, new_blocks: list[Block]):
        for new_block in new_blocks:
            for existing_block in self.meeting_blocks:
                if new_block.day == existing_block.day: 
                    if ((new_block.begin >= existing_block.begin and new_block.begin < existing_block.end) or
                         (new_block.end > existing_block.begin and new_block.end <= existing_block.end)):
                        print(f"Conflict in the day")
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
    


