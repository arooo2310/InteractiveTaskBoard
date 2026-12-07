'use strict';
let COLUMN_ORDER = ['todo', 'in-progress', 'done'];
let PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 };
let PRIORITY_LABEL = { low: 'Low', medium: 'Medium', high: 'High' };
let board = document.getElementById('board');
let taskCounterEl = document.getElementById('task-counter');
let titleInput = document.getElementById('task-title-input');
let prioritySelect = document.getElementById('task-priority-select');
let addTaskBtn = document.getElementById('add-task-btn');
let searchInput = document.getElementById('search-input');
let priorityFilterSelect = document.getElementById('priority-filter-select');
let darkModeToggle = document.getElementById('dark-mode-toggle');
let clearDoneBtn = document.getElementById('clear-done-btn');
let taskSequence = 0;
let draggedCard = null;
function formatAddedTime(date = new Date()) {
  let formatted = date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  return 'Added at ' + formatted;
}
function getColumnKey(element) {
  let column = element.closest('.column');
  if (column) {
    return column.dataset.column;
  }
  return null;
}
function getTaskList(columnKey) {
  let selector = `.task-list[data-list-for="${columnKey}"]`;
  return board.querySelector(selector);
}
function createTaskCard(title, priority, columnKey = 'todo', timeLabel = formatAddedTime()) {
  taskSequence += 1;
  let card = document.createElement('article');
  card.className = 'task-card';
  card.draggable = true;
  card.dataset.priority = priority;
  card.dataset.createdOrder = taskSequence;
  let topRow = document.createElement('div');
  topRow.className = 'task-card-top';
  let priorityBadge = document.createElement('span');
  priorityBadge.className = 'priority-badge priority-' + priority;
  priorityBadge.textContent = PRIORITY_LABEL[priority] || 'Medium';
  let timeText = document.createElement('span');
  timeText.className = 'task-time';
  timeText.textContent = timeLabel;
  topRow.appendChild(priorityBadge);
  topRow.appendChild(timeText);
  let titleElement = document.createElement('h3');
  titleElement.className = 'task-title';
  titleElement.textContent = title;
  titleElement.title = 'Double-click to edit';
  let actions = document.createElement('div');
  actions.className = 'task-actions';
  let moveButtons = document.createElement('div');
  moveButtons.className = 'action-group';
  let moveLeftButton = document.createElement('button');
  moveLeftButton.type = 'button';
  moveLeftButton.className = 'action-btn move-left-btn';
  moveLeftButton.dataset.action = 'move-left';
  moveLeftButton.textContent = '←';
  moveLeftButton.title = 'Move Left';
  moveLeftButton.setAttribute('aria-label', 'Move Left');
  let moveRightButton = document.createElement('button');
  moveRightButton.type = 'button';
  moveRightButton.className = 'action-btn move-right-btn';
  moveRightButton.dataset.action = 'move-right';
  moveRightButton.textContent = '→';
  moveRightButton.title = 'Move Right';
  moveRightButton.setAttribute('aria-label', 'Move Right');
  moveButtons.appendChild(moveLeftButton);
  moveButtons.appendChild(moveRightButton);
  let otherButtons = document.createElement('div');
  otherButtons.className = 'action-group';
  let editButton = document.createElement('button');
  editButton.type = 'button';
  editButton.className = 'action-btn edit-btn';
  editButton.dataset.action = 'edit';
  editButton.textContent = 'Edit';
  let saveButton = document.createElement('button');
  saveButton.type = 'button';
  saveButton.className = 'action-btn save-btn hidden';
  saveButton.dataset.action = 'save';
  saveButton.textContent = 'Save';
  let cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.className = 'action-btn cancel-btn hidden';
  cancelButton.dataset.action = 'cancel';
  cancelButton.textContent = 'Cancel';
  let deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'action-btn delete-btn';
  deleteButton.dataset.action = 'delete';
  deleteButton.textContent = 'Delete';
  otherButtons.appendChild(editButton);
  otherButtons.appendChild(saveButton);
  otherButtons.appendChild(cancelButton);
  otherButtons.appendChild(deleteButton);
  actions.appendChild(moveButtons);
  actions.appendChild(otherButtons);
  card.appendChild(topRow);
  card.appendChild(titleElement);
  card.appendChild(actions);
  syncCardMoveButtons(card, columnKey);
  return card;
}
function syncCardMoveButtons(card, explicitColumnKey) {
  let columnKey = explicitColumnKey || getColumnKey(card);
  let colIndex = COLUMN_ORDER.indexOf(columnKey);
  let moveLeftBtn = card.querySelector('.move-left-btn');
  let moveRightBtn = card.querySelector('.move-right-btn');
  if (moveLeftBtn) {
    moveLeftBtn.disabled = colIndex <= 0;
  }
  if (moveRightBtn) {
    moveRightBtn.disabled = colIndex === -1 || colIndex >= COLUMN_ORDER.length - 1;
  }
}
function addTask(rawTitle, priority = 'medium', columnKey = 'todo') {
  let title = rawTitle.trim();
  if (!title) {
    return null;
  }
  let card = createTaskCard(title, priority, columnKey);
  let list = getTaskList(columnKey);
  list.appendChild(card);
  updateBoardState();
  return card;
}
function moveCardByOffset(card, offset) {
  let currentKey = getColumnKey(card);
  let currentIndex = COLUMN_ORDER.indexOf(currentKey);
  let nextIndex = currentIndex + offset;
  if (nextIndex < 0 || nextIndex >= COLUMN_ORDER.length) {
    return;
  }
  let targetKey = COLUMN_ORDER[nextIndex];
  moveCardToColumn(card, targetKey);
}
function moveCardToColumn(card, targetKey, beforeNode = null) {
  let targetList = getTaskList(targetKey);
  if (!targetList) {
    return;
  }
  if (beforeNode && beforeNode.parentElement === targetList) {
    targetList.insertBefore(card, beforeNode);
  } else {
    targetList.appendChild(card);
  }
  syncCardMoveButtons(card, targetKey);
  updateBoardState();
}
function enterEditMode(card) {
  if (!card || card.classList.contains('is-editing') || card.classList.contains('fade-out')) {
    return;
  }
  let titleEl = card.querySelector('.task-title');
  if (!titleEl) {
    return;
  }
  let originalTitle = titleEl.textContent;
  card.dataset.originalTitle = originalTitle;
  card.classList.add('is-editing');
  card.draggable = false;
  let editInput = document.createElement('input');
  editInput.type = 'text';
  editInput.className = 'task-edit-input';
  editInput.value = originalTitle;
  editInput.maxLength = 120;
  editInput.setAttribute('aria-label', 'Edit task title');
  titleEl.replaceWith(editInput);
  toggleEditActionButtons(card, true);
  editInput.focus();
  editInput.select();
}
function exitEditMode(card, shouldSave) {
  if (!card || !card.classList.contains('is-editing')) {
    return;
  }
  let editInput = card.querySelector('.task-edit-input');
  let originalTitle = card.dataset.originalTitle || '';
  let nextTitle = originalTitle;
  if (shouldSave && editInput) {
    let trimmed = editInput.value.trim();
    if (trimmed) {
      nextTitle = trimmed;
    }
  }
  let titleEl = document.createElement('h3');
  titleEl.className = 'task-title';
  titleEl.textContent = nextTitle;
  titleEl.title = 'Double-click to edit';
  if (editInput) {
    editInput.replaceWith(titleEl);
  }
  card.classList.remove('is-editing');
  card.draggable = true;
  delete card.dataset.originalTitle;
  toggleEditActionButtons(card, false);
  applyFilters();
}
function toggleEditActionButtons(card, isEditing) {
  let editBtn = card.querySelector('.edit-btn');
  let saveBtn = card.querySelector('.save-btn');
  let cancelBtn = card.querySelector('.cancel-btn');
  setVisible(editBtn, !isEditing);
  setVisible(saveBtn, isEditing);
  setVisible(cancelBtn, isEditing);
}
function setVisible(element, shouldShow) {
  if (!element) {
    return;
  }
  element.classList.toggle('hidden', !shouldShow);
}
function removeCardWithFade(card) {
  if (!card || card.classList.contains('fade-out')) {
    return;
  }
  card.classList.add('fade-out');
  let removed = false;
  function finalizeRemoval() {
    if (removed) {
      return;
    }
    removed = true;
    card.remove();
    updateBoardState();
  }
  function handleFadeTransition(event) {
    if (event.propertyName === 'opacity') {
      finalizeRemoval();
    }
  }
  card.addEventListener('transitionend', handleFadeTransition, { once: true });
  window.setTimeout(finalizeRemoval, 300);
}
function compareTasksByPriority(firstCard, secondCard) {
  let firstWeight = PRIORITY_WEIGHT[firstCard.dataset.priority] || 0;
  let secondWeight = PRIORITY_WEIGHT[secondCard.dataset.priority] || 0;
  if (firstWeight !== secondWeight) {
    return secondWeight - firstWeight;
  }
  return Number(firstCard.dataset.createdOrder) - Number(secondCard.dataset.createdOrder);
}
function sortColumnByPriority(columnKey) {
  let list = getTaskList(columnKey);
  if (!list) {
    return;
  }
  let cardNodes = list.querySelectorAll('.task-card');
  let cards = [];
  for (let card of cardNodes) {
    cards.push(card);
  }
  if (cards.length < 2) {
    return;
  }
  cards.sort(compareTasksByPriority);
  for (let card of cards) {
    list.appendChild(card);
  }
}
function applyFilters() {
  let query = searchInput.value.trim().toLowerCase();
  let selectedPriority = priorityFilterSelect.value;
  for (let columnKey of COLUMN_ORDER) {
    let list = getTaskList(columnKey);
    let cards = list.querySelectorAll('.task-card:not(.fade-out)');
    let visibleCount = 0;
    for (let card of cards) {
      let titleEl = card.querySelector('.task-title');
      let editInput = card.querySelector('.task-edit-input');
      let titleText = '';
      if (titleEl) {
        titleText = titleEl.textContent;
      } else if (editInput) {
        titleText = editInput.value;
      }
      titleText = titleText.toLowerCase();
      let cardPriority = card.dataset.priority;
      let matchesQuery = !query || titleText.includes(query);
      let matchesPriority = selectedPriority === 'all' || cardPriority === selectedPriority;
      let isVisible = matchesQuery && matchesPriority;
      setVisible(card, isVisible);
      if (isVisible) {
        visibleCount += 1;
      }
    }
    let filterEmptyEl = list.querySelector('.filter-empty-state');
    if (filterEmptyEl) {
      let shouldShowFilterMessage = cards.length > 0 && visibleCount === 0;
      setVisible(filterEmptyEl, shouldShowFilterMessage);
    }
  }
}
function updateBoardState() {
  let totalTasks = 0;
  let doneTasks = 0;
  for (let columnKey of COLUMN_ORDER) {
    let list = getTaskList(columnKey);
    let cards = list.querySelectorAll('.task-card:not(.fade-out)');
    let count = cards.length;
    totalTasks += count;
    if (columnKey === 'done') {
      doneTasks = count;
    }
    let badgeSelector = '.count-badge[data-count-for="' + columnKey + '"]';
    let badge = board.querySelector(badgeSelector);
    if (badge) {
      badge.textContent = count;
    }
    let emptyState = list.querySelector('.empty-state');
    if (emptyState) {
      setVisible(emptyState, count === 0);
    }
  }
  taskCounterEl.textContent = 'Total: ' + totalTasks + ' | Done: ' + doneTasks;
  clearDoneBtn.disabled = doneTasks === 0;
  applyFilters();
}
function getDragAfterCard(taskList, clientY) {
  let cards = taskList.querySelectorAll('.task-card:not(.dragging):not(.hidden)');
  let closest = { offset: Number.NEGATIVE_INFINITY, element: null };
  for (let card of cards) {
    let rect = card.getBoundingClientRect();
    let offset = clientY - rect.top - rect.height / 2;
    if (offset < 0 && offset > closest.offset) {
      closest = { offset, element: card };
    }
  }
  return closest.element;
}
addTaskBtn.addEventListener('click', () => {
  let added = addTask(titleInput.value, prioritySelect.value, 'todo');
  if (added) {
    titleInput.value = '';
    titleInput.focus();
  }
});
titleInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    let added = addTask(titleInput.value, prioritySelect.value, 'todo');
    if (added) {
      titleInput.value = '';
    }
  }
});
searchInput.addEventListener('input', applyFilters);
priorityFilterSelect.addEventListener('change', applyFilters);
darkModeToggle.addEventListener('click', () => {
  let isDark = document.body.classList.contains('dark-mode');
  if (isDark) {
    document.body.classList.remove('dark-mode');
    darkModeToggle.textContent = 'Dark Mode';
  } else {
    document.body.classList.add('dark-mode');
    darkModeToggle.textContent = 'Light Mode';
  }
  darkModeToggle.setAttribute('aria-pressed', !isDark);
});
clearDoneBtn.addEventListener('click', () => {
  let doneList = getTaskList('done');
  let doneCards = doneList.querySelectorAll('.task-card:not(.fade-out)');
  if (doneCards.length === 0) {
    return;
  }
  let taskWord = 'tasks';
  if (doneCards.length === 1) {
    taskWord = 'task';
  }
  let confirmed = window.confirm(
    'Clear all ' + doneCards.length + ' completed ' + taskWord + '?'
  );
  if (!confirmed) {
    return;
  }
  for (let card of doneCards) {
    removeCardWithFade(card);
  }
});
board.addEventListener('click', (event) => {
  let actionBtn = event.target.closest('[data-action]');
  if (!actionBtn) {
    return;
  }
  let action = actionBtn.dataset.action;
  if (action === 'sort') {
    sortColumnByPriority(actionBtn.dataset.column);
    return;
  }
  let card = actionBtn.closest('.task-card');
  if (!card) {
    return;
  }
  if (action === 'move-left') {
    moveCardByOffset(card, -1);
  } else if (action === 'move-right') {
    moveCardByOffset(card, 1);
  } else if (action === 'edit') {
    enterEditMode(card);
  } else if (action === 'save') {
    exitEditMode(card, true);
  } else if (action === 'cancel') {
    exitEditMode(card, false);
  } else if (action === 'delete') {
    removeCardWithFade(card);
  }
});
board.addEventListener('dblclick', (event) => {
  let titleEl = event.target.closest('.task-title');
  if (!titleEl) {
    return;
  }
  let card = titleEl.closest('.task-card');
  enterEditMode(card);
});
board.addEventListener('keydown', (event) => {
  if (!event.target.classList.contains('task-edit-input')) {
    return;
  }
  let card = event.target.closest('.task-card');
  if (event.key === 'Escape') {
    event.preventDefault();
    exitEditMode(card, false);
  } else if (event.key === 'Enter') {
    event.preventDefault();
    exitEditMode(card, true);
  }
});
board.addEventListener('mouseover', (event) => {
  let card = event.target.closest('.task-card');
  if (card && !card.classList.contains('actions-visible')) {
    card.classList.add('actions-visible');
  }
  let column = event.target.closest('.column');
  if (column && !column.classList.contains('column-active')) {
    column.classList.add('column-active');
  }
});
board.addEventListener('mouseout', (event) => {
  let card = event.target.closest('.task-card');
  if (card && !card.contains(event.relatedTarget)) {
    card.classList.remove('actions-visible');
  }
  let column = event.target.closest('.column');
  if (column && !column.contains(event.relatedTarget)) {
    column.classList.remove('column-active');
  }
});
board.addEventListener('dragstart', (event) => {
  let card = event.target.closest('.task-card');
  if (!card || card.classList.contains('is-editing') || card.classList.contains('fade-out')) {
    event.preventDefault();
    return;
  }
  draggedCard = card;
  card.classList.add('dragging');
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', card.dataset.createdOrder || 'task');
  }
});
board.addEventListener('dragover', (event) => {
  if (!draggedCard) {
    return;
  }
  let column = event.target.closest('.column');
  if (!column) {
    return;
  }
  event.preventDefault();
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move';
  }
  let activeColumns = board.querySelectorAll('.column.drag-over');
  for (let activeColumn of activeColumns) {
    if (activeColumn !== column) {
      activeColumn.classList.remove('drag-over');
    }
  }
  column.classList.add('drag-over');
});
board.addEventListener('dragleave', (event) => {
  let column = event.target.closest('.column');
  if (column && !column.contains(event.relatedTarget)) {
    column.classList.remove('drag-over');
  }
});
board.addEventListener('drop', (event) => {
  if (!draggedCard) {
    return;
  }
  let column = event.target.closest('.column');
  if (!column) {
    return;
  }
  event.preventDefault();
  column.classList.remove('drag-over');
  let targetKey = column.dataset.column;
  let targetList = getTaskList(targetKey);
  let afterCard = getDragAfterCard(targetList, event.clientY);
  moveCardToColumn(draggedCard, targetKey, afterCard);
});
board.addEventListener('dragend', () => {
  if (draggedCard) {
    draggedCard.classList.remove('dragging');
    draggedCard = null;
  }
  let activeColumns = board.querySelectorAll('.column.drag-over');
  for (let activeColumn of activeColumns) {
    activeColumn.classList.remove('drag-over');
  }
});
updateBoardState();
