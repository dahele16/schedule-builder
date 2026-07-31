from __future__ import annotations

from sqlmodel import SQLModel, Field, Relationship
from sqlalchemy import Column, JSON
from sqlalchemy.orm import relationship
from datetime import datetime, time, timezone
from typing import Optional


class Block(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    begin: time
    end: time
    day: int
    
    section_id: int | None = Field(foreign_key="section.id")
    section: Optional["Section"] = Relationship(sa_relationship=relationship("Section", back_populates="meeting_blocks"))


    def __str__(self):
        return f"Day {self.day} | {self.begin.strftime('%H:%M')} - {self.end.strftime('%H:%M')}"

    def __repr__(self):
        return self.__str__()
    
    
class Section(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)    
    subject_code: str
    number: int 
    meeting_blocks: list[Block] = Relationship(sa_relationship=relationship("Block", back_populates="section"))

    subject_id: int | None = Field(foreign_key="subject.id")
    subject: Optional["Subject"] = Relationship(sa_relationship=relationship("Subject", back_populates="sections"))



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



class Subject(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key= True)
    name: str | None
    code: str

    owner_id: int = Field(foreign_key="user.id")

    owner: Optional["User"] = Relationship(sa_relationship=relationship("User", back_populates="subjects"))
    sections: list[Section] = Relationship(sa_relationship=relationship("Section", back_populates="subject"))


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
    



class User(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    username: str = Field(index=True, unique=True)
    hashed_password: str
    google_sub: str | None = Field(default=None, index=True, unique=True)
    email: str | None = Field(default=None, index=True)
    display_name: str | None = None
    subjects: list[Subject] = Relationship(sa_relationship=relationship("Subject", back_populates="owner"))
    saved_schedules: list["SavedSchedule"] = Relationship(sa_relationship=relationship("SavedSchedule", back_populates="owner"))


class SavedSchedule(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    name: str
    payload: dict = Field(sa_column=Column(JSON, nullable=False))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    owner_id: int = Field(foreign_key="user.id", index=True)

    owner: Optional[User] = Relationship(sa_relationship=relationship("User", back_populates="saved_schedules"))


class Token(SQLModel):
    access_token: str
    token_type: str


class TokenData(SQLModel):
    username: str | None = None


class UserRead(SQLModel):
    id: int
    username: str
    subjects: list[Subject] = [] 


class UserCreate(SQLModel):
    username: str
    password: str
