from backend.models import Schedule, Subject
from fastapi import FastAPI
from backend.logic import generate_schedules

app = FastAPI()

@app.post("/schedules", response_model=list[Schedule])
def get_schedules(subjects: list[Subject]):
    return generate_schedules(subjects)


