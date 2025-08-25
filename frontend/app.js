const baseDates = [
  "2025-08-25", // Lunes
  "2025-08-26", // Martes
  "2025-08-27", // Miércoles
  "2025-08-28", // Jueves
  "2025-08-29", // Viernes
  "2025-08-30", // Sábado
  "2025-08-24"  // Domingo
];

const cssColors = [
  "red",
  "blue",
  "green",
  "yellow",
  "orange",
  "purple",
  "pink",
  "brown",
  "black",
  "white",
  "gray",
  "cyan",
  "magenta",
  "lime",
  "teal",
  "indigo",
  "violet",
  "gold",
  "silver",
  "beige",
  "coral",
  "crimson",
  "chocolate",
  "darkblue",
  "darkgreen",
  "darkred",
  "darkorange",
  "darkviolet",
  "lightblue",
  "lightgreen",
  "lightpink",
  "lightsalmon",
  "lightseagreen",
  "lightcoral",
  "navy",
  "olive",
  "maroon",
  "orchid",
  "plum",
  "salmon",
  "skyblue",
  "tomato",
  "turquoise",
  "wheat"
];



let currentBlock = 0
let subjects = []; 
let newBlocks = [];
let currentSectionBtn;


const genScheduleBtn = document.getElementById('gen-schedule-btn')
const subjectForm = document.getElementById("subject-form");
const subjectNameInput = document.getElementById("subject-name");
const subjectCodeInput = document.getElementById("subject-code");
const subjectsList = document.getElementById("subjects-list"); 
const addSectionModal = document.getElementById('add-section-modal');
const addBlockBtn = document.getElementById('add-block-btn');
const blocksContainer = document.getElementById('blocks-container')

const closeModalBtn = document.getElementById('close-modal');
const cancelBtn = document.getElementById('cancel-btn');
const addSectionForm = document.getElementById('add-section-form')
const professorNameInput = document.getElementById('professor-name')
const dropDownButton = document.getElementById('')


function mapSubjectsForAPI(subjects) {
  return subjects.map(subject => {
    return {
      name: subject.name,
      code: subject.code,
      sections: subject.sections.map((section, index) => {
        return {
          subject_code: subject.code,   // igual que el código de la materia
          number: index,                // número de sección
          meeting_blocks: section.blocks.map(block => {
            
            // convertir day a número (puedes hacer un map: Monday=0, Tuesday=1...)
            const daysMap = {
              "Monday": 0,
              "Tuesday": 1,
              "Wednesday": 2,
              "Thursday": 3,
              "Friday": 4,
              "Saturday": 5,
              "Sunday": 6
            }

            return {
              begin: block.begin + ":00",
              end: block.end + ":00",
              day: daysMap[block.day] ?? 0
            };
          })
        }
      })
    }
  });
}


function transformDataCalendar(result) {
  let schedules = [];
  let colors_index = 0;
  result.forEach(schedule => {
    let events = [];
    schedule.sections_list.forEach(section => {
      const subjectCode = section.subject_code;
      section.meeting_blocks.forEach(block => {
        const dayIndex = block.day; // 0 = lunes, 1 = martes, etc.
        const date = baseDates[dayIndex];
        const start = `${date}T${block.begin.substring(0,8)}`; // "YYYY-MM-DDTHH:mm:ss"
        const end = `${date}T${block.end.substring(0,8)}`;
        events.push({ title: `${subjectCode}`, start: `${start}`, end: `${end}`, backgroundColor: cssColors[colors_index]});
        console.log("Se agrego un bloque")
      });
      colors_index++;
    });
    colors_index = 0;
    schedules.push(events);
  });
  return schedules
}

let allSchedules = [];
let currentScheduleIndex = 0;

function showCurrentSchedule() {
  const events = allSchedules[currentScheduleIndex];
  calendar.getEvents().forEach(event => event.remove());
  events.forEach(event => calendar.addEvent(event));
}



document.getElementById('prev-schedule').addEventListener('click', function() {
  if (currentScheduleIndex > 0) {
    currentScheduleIndex--;
    showCurrentSchedule();
  }
});

document.getElementById('next-schedule').addEventListener('click', function() {
  if (currentScheduleIndex < allSchedules.length - 1) {
    currentScheduleIndex++;
    showCurrentSchedule();
  }
});

genScheduleBtn.addEventListener('click', function() {
  const payload = mapSubjectsForAPI(subjects);

  fetch('http://127.0.0.1:8000/schedules', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(payload)
  })
  .then(response => {
    console.log(response)
    return response.json();
  })
  .then(result => {
    console.log(result)
    allSchedules = transformDataCalendar(result)
    currentScheduleIndex = 0;
    showCurrentSchedule();
  })
  .catch(error => console.error("Error", error));
});




const dropDownCard = document.getElementById('dropdown-card')


function closeModal() {
  addSectionModal.classList.remove('flex');
  addSectionModal.classList.add('hidden');
}


blocksContainer.addEventListener('click', function(event){
  const clickedElement = event.target;
  if (clickedElement.classList.contains('delete-block-btn')) {
    const blockCard = clickedElement.closest('.block-card')
    if(blockCard){
      const blockCardId = blockCard.id;
      newBlocks = newBlocks.filter(block => block.id !== parseInt(blockCardId));
      blockCard.remove();
    }
  } 
});


closeModalBtn.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);


addSectionForm.addEventListener('submit', function(event) {
  event.preventDefault();

  const professorName = professorNameInput.value.trim();

  const blocksContainer = document.getElementById('blocks-container');
  const blockCards = blocksContainer.children;

  if(blockCards.length ===0){
    alert("you have to add at least one block")
    return;
  }

  
  const sectionCard = document.createElement('div')
  sectionCard.className = 'section-card flex mt-4  flex-col rounded-lg bg-blue-100 p-3';
  const header = document.createElement('p')
  header.className = "font-bold text-lg mb-1";
  header.textContent = `Section  - Professor: ${professorName}`;
  sectionCard.appendChild(header)

  
  let subjectCard = currentSectionBtn.closest('.subject-card');
  const code = subjectCard.querySelector('span').textContent.replace(/[()]/g, '');
  const subject = subjects.find(sub => sub.code === code)
  
  if(!subject){
    alert("No se encontro la materia")
    return;
  }


   const section = {
    professor: professorName,
    blocks: [...newBlocks],
  } 
  
  subject.sections.push(section);
  

  newBlocks = [];
  Array.from(blockCards).forEach(blockCard => {
    const blockText = blockCard.querySelector('div').textContent;
    let blockDiv = document.createElement('div');
    blockDiv.className = 'mt-2 flex justify-between items-center bg-gray-50 p-3 rounded-lg dark:bg-gray-600';
    blockDiv.innerHTML = `<div class="text-sm font-medium text-gray-900 dark:text-white"><p>${blockText}</p></div>`;
    sectionCard.appendChild(blockDiv);

  });

  
  subjectCard.appendChild(sectionCard)

  professorNameInput.value = '';
  blocksContainer.innerHTML = '';

  // Cierra el modal
  closeModal();
   
});


//crear tarjetas dinamicamente
subjectForm.addEventListener('submit', function(event) {
  event.preventDefault();

  const subjectName = subjectNameInput.value.trim();
  const subjectCode = subjectCodeInput.value.trim();

  if (subjectName === "" || subjectCode === "") {
    alert("Por favor, completa ambos campos.");
    return;
  }


  let newSubject = {
    name: subjectName,
    code: subjectCode,
    sections: []
  };

  const exists = subjects.some(sub => sub.code === subjectCode);

  if (exists){
    alert("a subject with that code already exists")
  }else{
    subjects.push(newSubject);

    renderSubject(newSubject);
  }
  
});


function renderSubject(subject) {
    const subjectCard = document.createElement('div');
  subjectCard.className = 'subject-card bg-white p-4 rounded-lg shadow-md mb-4';

  subjectCard.innerHTML = `
    <div class="flex justify-between items-center">
      <div class="flex items-center gap-4">
        <h3 class="text-xl font-bold text-gray-800">${subject.name}</h3>
        <span class="text-gray-500 font-medium">(${subject.code})</span>
      </div>
      <div class="flex items-center gap-2">
        <button id=delete-btn-${subject.code} class="add-section bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-blue-700 transition">
          Add Section
        </button>
        <button class="delete-btn bg-red-600 text-white font-semibold py-2 px-2 rounded-lg hover:bg-red-700 transition">
          Delete
        </button>
        <button id="dropdown-${subject.code}" class="text-gray-500 hover:bg-gray-200 p-2 rounded-full transition">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
          </svg>
        </button>
      </div>
    </div>
  `;
  subjectsList.appendChild(subjectCard);
  subjectForm.reset();
 }


subjectsList.addEventListener('click', function(event) {
  // `event.target` es el elemento en el que se hizo clic
  const clickedElement = event.target;
  currentSectionBtn = clickedElement  

  // Verificamos si el elemento clicado es el botón de eliminar
  if (clickedElement.classList.contains('delete-btn')) {
    const subjectCard = clickedElement.closest('.subject-card');
    if (subjectCard) {
      const code = subjectCard.querySelector('span').textContent.replace(/[()]/g, '');
    // Eliminar del array
      subjects = subjects.filter(sub => sub.code !== code);
      subjectCard.remove();
    }
  }

  if(clickedElement.classList.contains('add-section')) {
    addSectionModal.classList.add('flex')   
    addSectionModal.classList.remove('hidden')
  }

  if (clickedElement.classList.contains('dropdown-btn')) {
    
    const isHidden = dropDownCard.classList.contains('hidden');
    if (isHidden) {
      dropDownCard.classList.add('flex')
      dropDownCard.classList.remove('hidden');
      // Opcional: gira la flecha hacia arriba cuando está abierto
      
    } else {
      dropDownCard.classList.add('hidden');
      dropDownCard.classList.remove('flex');
      // Flecha hacia abajo cuando está cerrado
      
    }

  }

  

});



//logica de agregar bloque

addBlockBtn.addEventListener('click', function(event) {

  
  event.preventDefault(); 
  
  const blockDay = document.getElementById('day-select').value
  const startTime = document.getElementById('start-time').value
  const endTime = document.getElementById('end-time').value

  if (startTime > endTime){
    alert("start time has to be less than end time")
    return;
  }
  

  if (blockDay && startTime && endTime) {
    const blocksContainer = document.getElementById('blocks-container')
    const blockCard = document.createElement('div');
    blockCard.id = `${currentBlock}`
    blockCard.className = "block-card flex justify-between items-center bg-gray-50 p-3 rounded-lg dark:bg-gray-600"
    blockCard.innerHTML = `
      <div class="text-sm font-medium text-gray-900 dark:text-white">
          ${blockDay}: ${startTime} to ${endTime}
      </div>
    
      <button type="button" class="delete-block-btn text-gray-400 hover:text-red-500 transition-colors duration-200">
            Delete  
      </button>`
   
    //agregar el bloque 

    newBlocks.push({
      id: currentBlock,
      day: blockDay,
      begin: startTime,
      end: endTime 
    })

    currentBlock = currentBlock + 1
    blocksContainer.appendChild(blockCard)
   

    document.getElementById('day-select').value = '';
    document.getElementById('start-time').value = '';
    document.getElementById('end-time').value = '';

  } 
});

let calendar;
document.addEventListener('DOMContentLoaded', function() {
  var calendarEl = document.getElementById('calendar');
  calendar = new FullCalendar.Calendar(calendarEl, {
    initialView: 'timeGridWeek',
    dayHeaderFormat: { weekday: 'long' },
    slotMinTime: "07:00:00",
    slotMaxTime: "22:00:00",
    allDaySlot: false,
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'timeGridWeek,timeGridDay'
    },
    events: [
      // Puedes poner eventos de prueba aquí
      { title: 'Clase de Matemáticas', start: '2025-08-24T10:00:00', end: '2025-08-12T12:00:00' },
      { title: 'Clase de Física', start: '2025-08-13T13:00:00', end: '2025-08-13T15:00:00' }
    ]
  });

  calendar.render();
});

function changeSchedule(schedule){  
    calendar.removeAllEvents();
    calendar.addEventSource(schedule);
}

