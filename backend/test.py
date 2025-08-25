from backend.models import *
from backend.logic import generate_schedules

def test_conflict_schedule():
	# Materia 1: lunes y miércoles 8-10am
	blocks1 = [
		Block(begin=time(8,0), end=time(10,0), day=0),  # lunes
		Block(begin=time(8,0), end=time(10,0), day=2)   # miércoles
	]
	section1 = Section(subject_code="MAT1", number=0, meeting_blocks=blocks1)
	subject1 = Subject(name="Materia 1", code="MAT1", sections=[section1])

	# Materia 2: lunes y miércoles 9-10am (conflicto)
	blocks2 = [
		Block(begin=time(9,0), end=time(10,0), day=0),  # lunes
		Block(begin=time(9,0), end=time(10,0), day=2)   # miércoles
	]
	section2 = Section(subject_code="MAT2", number=0, meeting_blocks=blocks2)
	subject2 = Subject(name="Materia 2", code="MAT2", sections=[section2])

	# Generar horarios
	schedules = generate_schedules([subject1, subject2])
	assert schedules == [], "No debe devolver horarios si hay conflicto entre materias"

if __name__ == "__main__":
	test_conflict_schedule()
	print("Test passed: No schedules returned when there is a conflict.")


