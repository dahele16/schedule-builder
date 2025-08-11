// ... (código anterior)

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





function closeModal() {
  addSectionModal.classList.remove('flex');
  addSectionModal.classList.add('hidden');
}

closeModalBtn.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);


addSectionForm.addEventListener('submit', function(event) {
  event.preventDefault();

  closeModal()
  const professorName = professorNameInput.value.trim();

  const sectionCard = document.createElement('div')
  sectionCard.className = 'block-card flex bg-white p-3 rounded-lg shadow-sm text-gray-700';
  sectionCard.innerHTML =`<p><span class="font-semibold">Día:</span>
                          <p><span class="font-semibold">Hora:</span> </p>
                          <p><span class="font-semibold">Profesor:</span></p>`
  subjectCard = currentSectionBtn.closest('.subject-card');
  subjectCard.appendChild(sectionCard)
   
});



subjectForm.addEventListener('submit', function(event) {
  event.preventDefault();

  const subjectName = subjectNameInput.value.trim();
  const subjectCode = subjectCodeInput.value.trim();

  if (subjectName === "" || subjectCode === "") {
    alert("Por favor, completa ambos campos.");
    return;
  }

  const subjectCard = document.createElement('div');
  subjectCard.className = 'subject-card flex justify-between items-center bg-white p-4 rounded-lg shadow-md mb-4';

  subjectCard.innerHTML = `
      <div class="flex items-center gap-4">
        <h3 class="text-xl font-bold text-gray-800">${subjectName}</h3>
        <span class="text-gray-500 font-medium">(${subjectCode})</span>
      </div>
      <div class="flex items-center gap-2">
        <button id=delete-btn-${subjectCode} class="add-section bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-blue-700 transition">
          Agregar Sección
        </button>
        <button class="delete-btn bg-red-600 text-white font-semibold py-2 px-2 rounded-lg hover:bg-red-700 transition">
          Eliminar
        </button>
        <button id="dropdown-${subjectCode}" class="text-gray-500 hover:bg-gray-200 p-2 rounded-full transition">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
          </svg>
        </button>
      </div>
  `;
  subjectsList.appendChild(subjectCard);
  console.log(subjectsList.children.length);
  subjectForm.reset();
});



subjectsList.addEventListener('click', function(event) {
  // `event.target` es el elemento en el que se hizo clic
  const clickedElement = event.target;
  currentSectionBtn = clickedElement  

  // Verificamos si el elemento clicado es el botón de eliminar
  if (clickedElement.classList.contains('delete-btn')) {
    const subjectCard = clickedElement.closest('.subject-card');
    if (subjectCard) {
      subjectCard.remove();
    }
  }

  if(clickedElement.classList.contains('add-section')) {
    addSectionModal.classList.add('flex')   
    addSectionModal.classList.remove('hidden')
  }

  ///if(clickedElement === )
});






addBlockBtn.addEventListener('click', function(event) {

    event.preventDefault(); 
    
    const day = document.getElementById('day-select').value
    const begin = document.getElementById('start-time').value
    const end = document.getElementById('end-time').value
    if (day && begin && end) {
        // 2. Aquí iría la lógica para crear el elemento HTML
      console.log(`Bloque agregado: Día: ${day}, Inicio: ${begin}, Fin: ${end}`);
      const blocksContainer = document.getElementById('blocks-container')
      const blockCard = document.createElement('div');
      blockCard.className = "flex justify-between items-center bg-gray-50 p-3 rounded-lg dark:bg-gray-600"
      blockCard.innerHTML = `
      <div class="text-sm font-medium text-gray-900 dark:text-white">
          ${day}: ${begin} to ${end}
      </div>
    
        <button type="button" class="text-gray-400 hover:text-red-500 transition-colors duration-200">
            <svg class="w-4 h-4" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 20">
              <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18V6m0 0a2 2 0 1 0 0-4m0 4h-.5a2.5 2.5 0 0 1-2.5-2.5V4m3 2h5.5m-5.5 0v10m5.5-10v10m0-10a2 2 0 1 0 0-4m0 4h-.5a2.5 2.5 0 0 1-2.5-2.5V4m3 2H9m5.5-2H9m-.5 0h.5m-2.5 0a2 2 0 1 0 0-4m0 4h-.5a2.5 2.5 0 0 1-2.5-2.5V4m3 2H6m-2 0h-1a2.5 2.5 0 0 1-2.5-2.5V4m-2 0h-.5a2.5 2.5 0 0 1-2.5-2.5V4m3 2H2.5m-2 0h-.5a2.5 2.5 0 0 1-2.5-2.5V4"/>
            </svg>
        </button>`

       blocksContainer.appendChild(blockCard)
    // 3. Añadirlo al contenedor de bloques (`blocks-container`)
    // 4. Limpiar los inputs
    console.log('Se hizo clic en el botón Add Block del modal!');
        // 3. Limpiar los inputs
        document.getElementById('day-select').value = '';
        document.getElementById('start-time').value = '';
        document.getElementById('end-time').value = '';
    } else {
        alert('Por favor, completa todos los campos del bloque.');
    }
});

