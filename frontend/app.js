

let subjects = []; 

const subjectForm = document.getElementById("subject-form");
const subjectNameInput = document.getElementById("subject-name");
const subjectCodeInput = document.getElementById("subject-code");
const subjectsList = document.getElementById("subjects-list"); // Este contenedor ya existe
const addSectionModal = document.getElementById('add-section-modal');
const addBlockBtn = document.getElementById('add-block-btn');


const closeModalBtn = document.getElementById('close-modal');
const cancelBtn = document.getElementById('cancel-btn');
const addSectionForm = document.getElementById('add-section-form')
const professorNameInput = document.getElementById('professor-name')
const dropDownButton = document.getElementById('')

var currentSectionBtn;


const dropDownCard =document.getElementById('dropdown-card')


function closeModal() {
  addSectionModal.classList.remove('flex');
  addSectionModal.classList.add('hidden');
}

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
  header.textContent = `Section ${sectionNumber} - Professor: ${professorName}`;
  sectionCard.appendChild(header)

  Array.from(blockCards).forEach(blockCard => {
    const blockText = blockCard.querySelector('div').textContent;
    blockDiv = document.createElement('div');
    blockDiv.className = 'mt-2 flex justify-between items-center bg-gray-50 p-3 rounded-lg dark:bg-gray-600';
    blockDiv.innerHTML = `<div class="text-sm font-medium text-gray-900 dark:text-white"><p>${blockText}</p></div>`;
    sectionCard.appendChild(blockDiv);

  });

  
  subjectCard = currentSectionBtn.closest('.subject-card');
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
          Agregar Sección
        </button>
        <button class="delete-btn bg-red-600 text-white font-semibold py-2 px-2 rounded-lg hover:bg-red-700 transition">
          Eliminar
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
  console.log(subjectsList.children.length);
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
    console.log("Click en el boton dropdown")
    const isHidden = dropDownCard.classList.contains('hidden');
    console.log("oprimi el btono")
    if (isHidden) {
      dropDownCard.classList.add('flex')
      dropDownCard.classList.remove('hidden');
      // Opcional: gira la flecha hacia arriba cuando está abierto
      
    } else {
      dropDownCard.classList.add('hidden')
      dropDownCard.classList.remove('flex');
      // Flecha hacia abajo cuando está cerrado
      
    }

  }

});





addBlockBtn.addEventListener('click', function(event) {

  event.preventDefault(); 
  
  const day = document.getElementById('day-select').value
  const startTime = document.getElementById('start-time').value
  const endTime = document.getElementById('end-time').value

  //revisar que begin sea menor a end.
  console.log(`start-time: ${startTime}`)
  console.log(`end-time: ${endTime}`)

  if (startTime > endTime){
    alert("start time has to be less than end time")
    return;
  }
  

  if (day && startTime && endTime) {
    const blocksContainer = document.getElementById('blocks-container')
    const blockCard = document.createElement('div');
    blockCard.className = "flex justify-between items-center bg-gray-50 p-3 rounded-lg dark:bg-gray-600"
    blockCard.innerHTML = `
    <div class="text-sm font-medium text-gray-900 dark:text-white">
        ${day}: ${startTime} to ${endTime}
      </div>
  
      <button type="button" class="text-gray-400 hover:text-red-500 transition-colors duration-200">
          Delete
      </button>`
   
      
    blocksContainer.appendChild(blockCard)
    console.log('Se hizo clic en el botón Add Block del modal!');

    document.getElementById('day-select').value = '';
    document.getElementById('start-time').value = '';
    document.getElementById('end-time').value = '';

  } 
});

document.addEventListener('DOMContentLoaded', function() {
  var calendarEl = document.getElementById('calendar');
  var calendar = new FullCalendar.Calendar(calendarEl, {
    initialView: 'timeGridWeek',
    dayHeaderFormat: { weekday: 'long' },
    slotMinTime: "07:00:00",
    slotMaxTime: "22:00:00",
    allDaySlot: false,
    events: [
      // Puedes poner eventos de prueba aquí
      { title: 'Clase de Matemáticas', start: '2025-08-12T10:00:00', end: '2025-08-12T12:00:00' },
      { title: 'Clase de Física', start: '2025-08-13T13:00:00', end: '2025-08-13T14:30:00' }
    ]
  });

  calendar.render();
});
