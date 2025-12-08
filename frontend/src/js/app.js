import { Calendar } from './components/Calendar.js';
import { SubjectManager } from './components/SubjectManager.js';
import { fetchSchedules, handleLogin } from './services/api.js';
import { transformDataCalendar, mapSubjectsForAPI } from './utils/dataTransformers.js';

// Initialize main components
const subjectManager = new SubjectManager();
const calendar = new Calendar('calendar');

// Initialize UI elements
const genScheduleBtn = document.getElementById('gen-schedule-btn');
const subjectForm = document.getElementById("subject-form");
const subjectNameInput = document.getElementById("subject-name");
const subjectCodeInput = document.getElementById("subject-code");
const subjectsList = document.getElementById("subjects-list");
const addSectionModal = document.getElementById('add-section-modal');
const addBlockBtn = document.getElementById('add-block-btn');
const blocksContainer = document.getElementById('blocks-container');
const closeModalBtn = document.getElementById('close-modal');
const cancelBtn = document.getElementById('cancel-btn');
const addSectionForm = document.getElementById('add-section-form');
const professorNameInput = document.getElementById('professor-name');
const loginForm = document.getElementById("login-form")
const usernameInput = document.getElementById("username")
const passwordInput = document.getElementById("password")

// Initialize calendar
document.addEventListener('DOMContentLoaded', () => {
  calendar.initialize();
});


loginForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const username = usernameInput.value;
  const password = usernameInput.value; 
  const result = handleLogin(username, password);
  console.log(result);
});

// Event Listeners
genScheduleBtn.addEventListener('click', async () => {
  try {
    const payload = mapSubjectsForAPI(subjectManager.getSubjects());
    const result = await fetchSchedules(payload);
    const schedules = transformDataCalendar(result);
    calendar.setSchedules(schedules);
  } catch (error) {
    console.error("Error generating schedules:", error);
  }
});

document.getElementById('prev-schedule').addEventListener('click', () => {
  calendar.previousSchedule();
});

document.getElementById('next-schedule').addEventListener('click', () => {
  calendar.nextSchedule();
});

function closeModal() {
  addSectionModal.classList.remove('flex');
  addSectionModal.classList.add('hidden');
}

closeModalBtn.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);

// Subject form handling
subjectForm.addEventListener('submit', (event) => {
  event.preventDefault();
  try {
    const subject = subjectManager.addSubject(
      subjectNameInput.value,
      subjectCodeInput.value
    );
    renderSubject(subject);
    subjectForm.reset();
  } catch (error) {
    alert(error.message);
  }
});

// Section handling
addSectionForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const professorName = professorNameInput.value.trim();
  
  if (subjectManager.newBlocks.length === 0) {
    alert("You have to add at least one block");
    return;
  }

  try {
    const subjectCard = subjectManager.currentSectionBtn.closest('.subject-card');
    const code = subjectCard.querySelector('span').textContent.replace(/[()]/g, '');
    
    const section = subjectManager.addSection(
      code,
      professorName,
      [...subjectManager.newBlocks]
    );

    renderSection(subjectCard, section);
    professorNameInput.value = '';
    blocksContainer.innerHTML = '';
    subjectManager.clearNewBlocks();
    closeModal();
  } catch (error) {
    alert(error.message);
  }
});

// Block handling
addBlockBtn.addEventListener('click', (event) => {
  event.preventDefault();
  
  const blockDay = document.getElementById('day-select').value;
  const startTime = document.getElementById('start-time').value;
  const endTime = document.getElementById('end-time').value;

  try {
    const block = subjectManager.addBlock(blockDay, startTime, endTime);
    renderBlock(block);
    
    // Clear inputs
    document.getElementById('day-select').value = '';
    document.getElementById('start-time').value = '';
    document.getElementById('end-time').value = '';
  } catch (error) {
    alert(error.message);
  }
});

// Render functions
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
        <button class="add-section bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-blue-700 transition">
          Add Section
        </button>
        <button class="delete-btn bg-red-600 text-white font-semibold py-2 px-2 rounded-lg hover:bg-red-700 transition">
          Delete
        </button>
      </div>
    </div>
  `;
  subjectsList.appendChild(subjectCard);
}

function renderBlock(block) {
  const blockCard = document.createElement('div');
  blockCard.id = block.id;
  blockCard.className = "block-card flex justify-between items-center bg-gray-50 p-3 rounded-lg dark:bg-gray-600";
  blockCard.innerHTML = `
    <div class="text-sm font-medium text-gray-900 dark:text-white">
      ${block.day}: ${block.begin} to ${block.end}
    </div>
    <button type="button" class="delete-block-btn text-gray-400 hover:text-red-500 transition-colors duration-200">
      Delete
    </button>
  `;
  blocksContainer.appendChild(blockCard);
}

function renderSection(subjectCard, section) {
  const sectionCard = document.createElement('div');
  sectionCard.className = 'section-card flex mt-4 flex-col rounded-lg bg-blue-100 p-3';
  
  const header = document.createElement('p');
  header.className = "font-bold text-lg mb-1";
  header.textContent = `Section - Professor: ${section.professor}`;
  sectionCard.appendChild(header);

  section.blocks.forEach(block => {
    const blockDiv = document.createElement('div');
    blockDiv.className = 'mt-2 flex justify-between items-center bg-gray-50 p-3 rounded-lg dark:bg-gray-600';
    blockDiv.innerHTML = `
      <div class="text-sm font-medium text-gray-900 dark:text-white">
        <p>${block.day}: ${block.begin} to ${block.end}</p>
      </div>
    `;
    sectionCard.appendChild(blockDiv);
  });

  subjectCard.appendChild(sectionCard);
}

// Event delegation for subject list
subjectsList.addEventListener('click', (event) => {
  const clickedElement = event.target;
  
  if (clickedElement.classList.contains('delete-btn')) {
    const subjectCard = clickedElement.closest('.subject-card');
    if (subjectCard) {
      const code = subjectCard.querySelector('span').textContent.replace(/[()]/g, '');
      subjectManager.deleteSubject(code);
      subjectCard.remove();
    }
  }

  if (clickedElement.classList.contains('add-section')) {
    subjectManager.currentSectionBtn = clickedElement;
    addSectionModal.classList.add('flex');
    addSectionModal.classList.remove('hidden');
  }
});

// Event delegation for blocks container
blocksContainer.addEventListener('click', (event) => {
  const clickedElement = event.target;
  if (clickedElement.classList.contains('delete-block-btn')) {
    const blockCard = clickedElement.closest('.block-card');
    if (blockCard) {
      subjectManager.deleteBlock(parseInt(blockCard.id));
      blockCard.remove();
    }
  }
});