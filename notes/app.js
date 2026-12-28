import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';
import { auth, db } from '../shared/firebase-config.js';
import { mountAppShell } from '../shared/app-shell.js';

mountAppShell('notes');

const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;
const VALID_DEMANDS = new Set([
  'Dirección',
  'Producción',
  'Logística',
  'Calidad',
  'Financiero',
  'Compras',
  'Comercial'
]);
const VALID_SUBDEMANDS = new Set([
  'Ceao1',
  'Ceao2',
  'Leyma',
  'Mantenimiento',
  'Proyectos',
  'Inversiones'
]);
const VALID_QUADRANTS = new Set(['Hacer', 'Planificar', 'Delegar', 'Eliminar']);

const els = {
  btnNewNote: document.getElementById('btnNewNote'),
  searchInput: document.getElementById('searchInput'),
  btnToggleFilters: document.getElementById('btnToggleFilters'),
  filtersPanel: document.getElementById('filtersPanel'),
  filterStatus: document.getElementById('filterStatus'),
  sortBy: document.getElementById('sortBy'),
  filterDemand: document.getElementById('filterDemand'),
  filterSubdemandWrap: document.getElementById('filterSubdemandWrap'),
  filterSubdemand: document.getElementById('filterSubdemand'),
  filterQuadrant: document.getElementById('filterQuadrant'),
  filterPriority: document.getElementById('filterPriority'),
  filterTask: document.getElementById('filterTask'),
  filterDueDate: document.getElementById('filterDueDate'),
  filterExtraField: document.getElementById('filterExtraField'),
  btnResetFilters: document.getElementById('btnResetFilters'),
  notesCount: document.getElementById('notesCount'),
  notesList: document.getElementById('notesList'),

  tabsBar: document.getElementById('tabsBar'),
  emptyViewer: document.getElementById('emptyViewer'),
  noteReader: document.getElementById('noteReader'),
  readerMeta: document.getElementById('readerMeta'),
  readerTitle: document.getElementById('readerTitle'),
  readerCompleted: document.getElementById('readerCompleted'),
  readerFields: document.getElementById('readerFields'),
  readerExtraSection: document.getElementById('readerExtraSection'),
  readerExtraList: document.getElementById('readerExtraList'),
  readerBodySection: document.getElementById('readerBodySection'),
  readerBody: document.getElementById('readerBody'),
  btnEditNote: document.getElementById('btnEditNote'),
  btnDeleteNote: document.getElementById('btnDeleteNote'),

  noteModalBackdrop: document.getElementById('noteModalBackdrop'),
  noteForm: document.getElementById('noteForm'),
  modalEyebrow: document.getElementById('modalEyebrow'),
  modalTitle: document.getElementById('modalTitle'),
  btnCloseModal: document.getElementById('btnCloseModal'),
  btnCancelModal: document.getElementById('btnCancelModal'),
  btnSaveNote: document.getElementById('btnSaveNote'),
  modalSaveState: document.getElementById('modalSaveState'),

  formTitle: document.getElementById('formTitle'),
  formDemand: document.getElementById('formDemand'),
  formSubdemandWrap: document.getElementById('formSubdemandWrap'),
  formSubdemand: document.getElementById('formSubdemand'),
  formQuadrant: document.getElementById('formQuadrant'),
  formPriority: document.getElementById('formPriority'),
  priorityScale: document.getElementById('priorityScale'),
  formDueDate: document.getElementById('formDueDate'),
  formDueDateError: document.getElementById('formDueDateError'),
  formTask: document.getElementById('formTask'),
  formBody: document.getElementById('formBody'),
  btnAddExtraField: document.getElementById('btnAddExtraField'),
  extraFieldsList: document.getElementById('extraFieldsList')
};

const customSelectControllers = new Map();

function closeAllCustomSelects(exceptSelect = null) {
  customSelectControllers.forEach((ctrl, selectEl) => {
    if (selectEl !== exceptSelect) ctrl.close();
  });
}

function enhanceCustomSelects() {
  const selects = Array.from(document.querySelectorAll('select'));

  selects.forEach((selectEl) => {
    selectEl.classList.add('native-select-hidden');

    const wrapper = document.createElement('div');
    wrapper.className = 'cselect';

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'cselect-trigger';
    trigger.setAttribute('aria-expanded', 'false');

    const labelSpan = document.createElement('span');
    labelSpan.className = 'cselect-label';

    const caret = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    caret.setAttribute('viewBox', '0 0 24 24');
    caret.setAttribute('fill', 'none');
    caret.setAttribute('stroke', 'currentColor');
    caret.setAttribute('stroke-width', '2');
    caret.setAttribute('stroke-linecap', 'round');
    caret.setAttribute('stroke-linejoin', 'round');
    caret.classList.add('cselect-caret');
    caret.innerHTML = '<path d="M6 9l6 6 6-6"></path>';

    trigger.append(labelSpan, caret);

    const menu = document.createElement('div');
    menu.className = 'cselect-menu';
    menu.setAttribute('role', 'listbox');
    menu.hidden = true;

    const rebuildOptions = () => {
      menu.replaceChildren();
      const options = Array.from(selectEl.options);
      const selectedOpt = options.find((o) => o.value === selectEl.value) || options[0];
      labelSpan.textContent = selectedOpt ? selectedOpt.textContent : '';

      options.forEach((opt) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'cselect-option';
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', String(opt.value === selectEl.value));
        item.textContent = opt.textContent;
        item.addEventListener('click', (e) => {
          e.stopPropagation();
          selectEl.value = opt.value;
          selectEl.dispatchEvent(new Event('change', { bubbles: true }));
          rebuildOptions();
          close();
        });
        menu.appendChild(item);
      });
    };

    const open = () => {
      if (selectEl.disabled) return;
      closeAllCustomSelects(selectEl);
      rebuildOptions();
      menu.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
    };

    const close = () => {
      menu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
    };

    const syncDisabled = () => {
      trigger.disabled = selectEl.disabled;
      if (selectEl.disabled) close();
    };

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      if (menu.hidden) open();
      else close();
    });

    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        open();
      }
    });

    selectEl.parentNode.insertBefore(wrapper, selectEl);
    wrapper.append(selectEl, trigger, menu);

    rebuildOptions();
    syncDisabled();

    customSelectControllers.set(selectEl, {
      refresh: () => {
        rebuildOptions();
        syncDisabled();
      },
      close
    });
  });

  document.addEventListener('click', () => closeAllCustomSelects());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllCustomSelects();
  });
}

function refreshCustomSelect(selectEl) {
  customSelectControllers.get(selectEl)?.refresh();
}

enhanceCustomSelects();

/* --- Utilidades de fecha y validación --- */
function formatDateInput(rawValue) {
  const digits = String(rawValue || '').replace(/\D/g, '').slice(0, 8);
  if (!digits) return '';
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function parseSpanishDate(dateStr) {
  const trimmed = String(dateStr || '').trim();
  if (!trimmed) return { valid: true, empty: true, timestamp: null, normalized: '' };

  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (!match) {
    return { valid: false, empty: false, reason: 'Usa el formato dd/mm/aaaa.' };
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  if (year < 1900 || year > 2100) {
    return { valid: false, empty: false, reason: 'El año debe estar entre 1900 y 2100.' };
  }
  if (month < 1 || month > 12) {
    return { valid: false, empty: false, reason: 'El mes debe estar entre 01 y 12.' };
  }

  const checkDate = new Date(year, month - 1, day);
  if (
    checkDate.getFullYear() !== year ||
    checkDate.getMonth() !== month - 1 ||
    checkDate.getDate() !== day
  ) {
    return { valid: false, empty: false, reason: 'Esa fecha no existe en el calendario.' };
  }

  return {
    valid: true,
    empty: false,
    timestamp: checkDate.getTime(),
    normalized: `${match[1]}/${match[2]}/${match[3]}`
  };
}

function setDueDateError(message = '') {
  if (!message) {
    els.formDueDate.classList.remove('is-invalid');
    els.formDueDateError.hidden = true;
    els.formDueDateError.textContent = '';
    return;
  }
  els.formDueDate.classList.add('is-invalid');
  els.formDueDateError.hidden = false;
  els.formDueDateError.textContent = message;
}

function validateNoteForm() {
  const title = els.formTitle.value.trim();
  els.formTitle.classList.toggle('is-invalid', !title);
  if (!title) {
    setModalSaveState('El título es obligatorio', 'error');
    els.formTitle.focus();
    return false;
  }

  const dateResult = parseSpanishDate(els.formDueDate.value);
  if (!dateResult.valid) {
    setDueDateError(dateResult.reason);
    setModalSaveState('Revisa la fecha estimada', 'error');
    els.formDueDate.focus();
    return false;
  }

  setDueDateError('');
  return true;
}

let currentUid = null;
let unsubscribeNotes = null;
let notesCache = [];
let openTabIds = [];
let activeNoteId = null;

let modalMode = 'create';
let editingNoteId = null;
let modalExtraFields = [];
let autosaveTimer = null;
let isSubmitting = false;

function setModalSaveState(text, variant = '') {
  els.modalSaveState.textContent = text;
  els.modalSaveState.className = `save-indicator ${variant}`.trim();
}

function getNotesCollectionRef(uid) {
  return collection(db, 'users', uid, 'notes');
}

function toMillis(ts) {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  return 0;
}

async function pruneExpiredNotes(notes) {
  if (!currentUid) return notes;
  const now = Date.now();
  const valid = [];

  for (const note of notes) {
    if (note.completed && note.expiresAtMs && note.expiresAtMs <= now) {
      await deleteDoc(doc(db, 'users', currentUid, 'notes', note.id)).catch(() => {});
    } else {
      valid.push(note);
    }
  }
  return valid;
}

async function toggleNoteCompleted(note, completed) {
  if (!currentUid || !note) return;
  const nowMs = Date.now();
  try {
    await updateDoc(doc(db, 'users', currentUid, 'notes', note.id), {
      completed,
      completedAtMs: completed ? (note.completedAtMs || nowMs) : null,
      expiresAtMs: completed ? (note.expiresAtMs || nowMs + ONE_YEAR_MS) : null,
      updatedAt: serverTimestamp()
    });
  } catch {
    renderNotesList();
    renderReader();
  }
}

function setPriorityValue(value) {
  const clamped = Math.min(5, Math.max(1, Number(value) || 3));
  const normalized = String(clamped);
  els.formPriority.value = normalized;
  els.priorityScale.querySelectorAll('.priority-node').forEach((btn) => {
    const active = btn.dataset.value === normalized;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-checked', String(active));
  });
}

els.priorityScale.querySelectorAll('.priority-node').forEach((btn) => {
  btn.addEventListener('click', () => {
    setPriorityValue(btn.dataset.value);
    scheduleModalAutosave();
  });
});

function syncFormSubdemand() {
  const isProd = els.formDemand.value === 'Producción';
  els.formSubdemandWrap.hidden = !isProd;
  els.formSubdemand.disabled = !isProd;
  if (!isProd) els.formSubdemand.value = '';
  refreshCustomSelect(els.formSubdemand);
}

function syncFilterSubdemand() {
  const isProd = els.filterDemand.value === 'Producción';
  els.filterSubdemandWrap.hidden = !isProd;
  els.filterSubdemand.disabled = !isProd;
  if (!isProd) els.filterSubdemand.value = '';
  refreshCustomSelect(els.filterSubdemand);
}

function renderModalExtraFields() {
  els.extraFieldsList.replaceChildren();

  modalExtraFields.forEach((field, index) => {
    const row = document.createElement('div');
    row.className = 'extra-row';

    const labelInput = document.createElement('input');
    labelInput.type = 'text';
    labelInput.placeholder = 'Nombre del campo';
    labelInput.maxLength = 80;
    labelInput.value = field.label || '';

    const valueArea = document.createElement('textarea');
    valueArea.rows = 2;
    valueArea.placeholder = 'Contenido del campo';
    valueArea.value = field.value || '';

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn-danger';
    removeBtn.textContent = 'Quitar';

    labelInput.addEventListener('input', () => {
      modalExtraFields[index].label = labelInput.value;
      scheduleModalAutosave();
    });
    valueArea.addEventListener('input', () => {
      modalExtraFields[index].value = valueArea.value;
      scheduleModalAutosave();
    });
    removeBtn.addEventListener('click', () => {
      modalExtraFields.splice(index, 1);
      renderModalExtraFields();
      scheduleModalAutosave();
    });

    row.append(labelInput, valueArea, removeBtn);
    els.extraFieldsList.appendChild(row);
  });
}

function openNoteModal(mode, note = null) {
  clearTimeout(autosaveTimer);
  closeAllCustomSelects();
  setDueDateError('');
  els.formTitle.classList.remove('is-invalid');

  modalMode = mode;
  editingNoteId = mode === 'edit' && note ? note.id : null;

  els.modalEyebrow.textContent = mode === 'edit' ? 'Editar nota' : 'Nueva nota';
  els.modalTitle.textContent = mode === 'edit' ? 'Editar nota' : 'Crear nota';
  els.btnSaveNote.textContent = mode === 'edit' ? 'Guardar cambios' : 'Guardar nota';

  els.formTitle.value = note?.title || '';
  els.formDemand.value = VALID_DEMANDS.has(note?.demand) ? note.demand : '';
  syncFormSubdemand();
  els.formSubdemand.value = VALID_SUBDEMANDS.has(note?.subdemand) ? note.subdemand : '';
  els.formQuadrant.value = VALID_QUADRANTS.has(note?.quadrant) ? note.quadrant : 'Planificar';
  setPriorityValue(note?.priority || 3);
  els.formDueDate.value = note?.dueDate || '';
  els.formTask.value = note?.task || '';
  els.formBody.value = note?.body || '';

  [els.formDemand, els.formSubdemand, els.formQuadrant].forEach(refreshCustomSelect);

  modalExtraFields = (note?.extraFields || []).map((f, i) => ({
    id: f.id || `ef_${i}`,
    label: f.label || '',
    value: f.value || ''
  }));
  renderModalExtraFields();

  setModalSaveState(mode === 'edit' ? 'Autoguardado activo' : 'Listo para guardar');
  els.noteModalBackdrop.hidden = false;
  els.formTitle.focus();
}

function closeNoteModal() {
  clearTimeout(autosaveTimer);
  closeAllCustomSelects();
  setDueDateError('');
  els.formTitle.classList.remove('is-invalid');
  els.noteModalBackdrop.hidden = true;
  editingNoteId = null;
}

function buildPayloadFromForm(existingNote = null) {
  const demand = VALID_DEMANDS.has(els.formDemand.value) ? els.formDemand.value : '';
  const subdemand =
    demand === 'Producción' && VALID_SUBDEMANDS.has(els.formSubdemand.value)
      ? els.formSubdemand.value
      : '';
  const quadrant = VALID_QUADRANTS.has(els.formQuadrant.value)
    ? els.formQuadrant.value
    : 'Planificar';
  const priority = Math.min(5, Math.max(1, Number(els.formPriority.value) || 3));
  const dateResult = parseSpanishDate(els.formDueDate.value);

  return {
    title: els.formTitle.value.trim(),
    demand,
    subdemand,
    quadrant,
    priority,
    dueDate: dateResult.valid ? dateResult.normalized : '',
    dueDateMs: dateResult.valid ? dateResult.timestamp : null,
    task: els.formTask.value.trim(),
    body: els.formBody.value,
    completed: Boolean(existingNote?.completed),
    completedAtMs: existingNote?.completedAtMs || null,
    expiresAtMs: existingNote?.expiresAtMs || null,
    extraFields: modalExtraFields
      .filter((f) => (f.label || '').trim() || (f.value || '').trim())
      .map((f, i) => ({
        id: f.id || `ef_${i}`,
        label: (f.label || '').trim() || 'Campo',
        value: (f.value || '').trim()
      })),
    updatedAt: serverTimestamp()
  };
}

function scheduleModalAutosave() {
  if (modalMode !== 'edit' || !editingNoteId || !currentUid) return;
  clearTimeout(autosaveTimer);

  if (!els.formTitle.value.trim()) {
    els.formTitle.classList.add('is-invalid');
    setModalSaveState('El título es obligatorio', 'error');
    return;
  }
  els.formTitle.classList.remove('is-invalid');

  const dateResult = parseSpanishDate(els.formDueDate.value);
  if (!dateResult.valid) {
    setDueDateError(dateResult.reason);
    setModalSaveState('Fecha no válida', 'error');
    return;
  }
  setDueDateError('');

  setModalSaveState('Guardando...', 'saving');
  autosaveTimer = setTimeout(async () => {
    const existingNote = notesCache.find((n) => n.id === editingNoteId);
    const payload = buildPayloadFromForm(existingNote);
    try {
      await updateDoc(doc(db, 'users', currentUid, 'notes', editingNoteId), payload);
      setModalSaveState('Guardado automáticamente');
    } catch {
      setModalSaveState('Error al guardar', 'error');
    }
  }, 650);
}

function getFilteredAndSortedNotes() {
  const query = els.searchInput.value.trim().toLowerCase();
  const status = els.filterStatus.value;
  const demand = els.filterDemand.value;
  const subdemand = els.filterSubdemand.value;
  const quadrant = els.filterQuadrant.value;
  const priority = els.filterPriority.value;
  const taskQ = els.filterTask.value.trim().toLowerCase();
  const dueQ = els.filterDueDate.value.trim();
  const extraQ = els.filterExtraField.value.trim().toLowerCase();

  const filtered = notesCache.filter((n) => {
    if (status === 'active' && n.completed) return false;
    if (status === 'completed' && !n.completed) return false;

    if (query && !(n.title || '').toLowerCase().includes(query)) return false;
    if (demand && n.demand !== demand) return false;
    if (demand === 'Producción' && subdemand && n.subdemand !== subdemand) return false;
    if (quadrant && n.quadrant !== quadrant) return false;
    if (priority && String(n.priority) !== priority) return false;
    if (taskQ && !(n.task || '').toLowerCase().includes(taskQ)) return false;
    if (dueQ && !(n.dueDate || '').includes(dueQ)) return false;

    if (extraQ) {
      const matchExtra = (n.extraFields || []).some(
        (f) =>
          (f.label || '').toLowerCase().includes(extraQ) ||
          (f.value || '').toLowerCase().includes(extraQ)
      );
      if (!matchExtra) return false;
    }
    return true;
  });

  const sortVal = els.sortBy.value;
  filtered.sort((a, b) => {
    switch (sortVal) {
      case 'updatedAt_asc':
        return a.updatedAtMs - b.updatedAtMs;
      case 'priority_desc':
        return (b.priority || 0) - (a.priority || 0);
      case 'priority_asc':
        return (a.priority || 0) - (b.priority || 0);
      case 'dueDate_asc': {
        const aDue = a.dueDateMs ?? parseSpanishDate(a.dueDate).timestamp ?? Number.MAX_SAFE_INTEGER;
        const bDue = b.dueDateMs ?? parseSpanishDate(b.dueDate).timestamp ?? Number.MAX_SAFE_INTEGER;
        return aDue - bDue;
      }
      case 'updatedAt_desc':
      default:
        return b.updatedAtMs - a.updatedAtMs;
    }
  });

  return filtered;
}

function renderNotesList() {
  const list = getFilteredAndSortedNotes();
  const statusLabel =
    els.filterStatus.value === 'completed'
      ? 'finalizadas (1 año)'
      : els.filterStatus.value === 'all'
        ? 'totales'
        : 'activas';

  els.notesCount.textContent = `${list.length} ${statusLabel}`;
  els.notesList.replaceChildren();

  for (const note of list) {
    const li = document.createElement('li');
    li.className = `note-item ${note.id === activeNoteId ? 'active' : ''} ${note.completed ? 'is-completed' : ''}`;

    const top = document.createElement('div');
    top.className = 'note-item-top';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'note-check';
    checkbox.checked = Boolean(note.completed);
    checkbox.setAttribute('aria-label', `Marcar ${note.title || 'nota'} como realizada`);
    checkbox.addEventListener('click', (e) => e.stopPropagation());
    checkbox.addEventListener('change', () => toggleNoteCompleted(note, checkbox.checked));

    const title = document.createElement('span');
    title.className = 'note-item-title';
    title.textContent = note.title || 'Sin título';

    top.append(checkbox, title);

    const tags = document.createElement('div');
    tags.className = 'note-item-tags';
    const tagItems = [
      note.quadrant ? `Clasificación: ${note.quadrant}` : '',
      note.priority ? `P${note.priority}` : '',
      note.demand || '',
      note.dueDate || ''
    ].filter(Boolean);

    tags.innerHTML = tagItems.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('');

    li.append(top, tags);
    li.addEventListener('click', () => openNoteInTab(note.id));
    els.notesList.appendChild(li);
  }
}

function renderTabs() {
  els.tabsBar.replaceChildren();

  for (const noteId of openTabIds) {
    const note = notesCache.find((n) => n.id === noteId);
    if (!note) continue;

    const pill = document.createElement('div');
    pill.className = `tab-pill ${note.id === activeNoteId ? 'active' : ''}`;
    pill.setAttribute('role', 'tab');

    const titleBtn = document.createElement('button');
    titleBtn.type = 'button';
    titleBtn.style.cssText = 'border:0;background:transparent;color:inherit;font:inherit;cursor:pointer;';
    titleBtn.textContent = note.title || 'Sin título';
    titleBtn.addEventListener('click', () => {
      activeNoteId = note.id;
      renderReader();
      renderTabs();
      renderNotesList();
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'tab-close';
    closeBtn.setAttribute('aria-label', 'Cerrar pestaña');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeTab(note.id);
    });

    pill.append(titleBtn, closeBtn);
    els.tabsBar.appendChild(pill);
  }
}

function openNoteInTab(noteId) {
  if (!openTabIds.includes(noteId)) openTabIds.push(noteId);
  activeNoteId = noteId;
  renderReader();
  renderTabs();
  renderNotesList();
}

function closeTab(noteId) {
  openTabIds = openTabIds.filter((id) => id !== noteId);
  if (activeNoteId === noteId) {
    activeNoteId = openTabIds[openTabIds.length - 1] || null;
  }
  renderReader();
  renderTabs();
  renderNotesList();
}

function renderReader() {
  const note = notesCache.find((n) => n.id === activeNoteId);
  if (!note) {
    els.emptyViewer.hidden = false;
    els.noteReader.hidden = true;
    return;
  }

  els.emptyViewer.hidden = true;
  els.noteReader.hidden = false;

  const demandLabel = note.demand
    ? note.subdemand
      ? `${note.demand} · ${note.subdemand}`
      : note.demand
    : '';

  els.readerMeta.hidden = !demandLabel;
  els.readerMeta.textContent = demandLabel;
  els.readerTitle.textContent = note.title || 'Sin título';
  els.readerCompleted.checked = Boolean(note.completed);

  const fieldCards = [];
  if (demandLabel) fieldCards.push(['Demanda', demandLabel]);
  if (note.quadrant) fieldCards.push(['Clasificación', note.quadrant]);
  if (note.priority) fieldCards.push(['Prioridad', `${note.priority} / 5`]);
  if (note.task?.trim()) fieldCards.push(['Tarea', note.task.trim()]);
  if (note.dueDate?.trim()) fieldCards.push(['Fecha estimada', note.dueDate.trim()]);
  if (note.completed) fieldCards.push(['Estado', 'Finalizada (1 año)']);

  if (fieldCards.length > 0) {
    els.readerFields.hidden = false;
    els.readerFields.innerHTML = fieldCards
      .map(
        ([label, value]) => `
          <div class="meta-box">
            <dt>${escapeHtml(label)}</dt>
            <dd>${escapeHtml(value)}</dd>
          </div>
        `
      )
      .join('');
  } else {
    els.readerFields.hidden = true;
    els.readerFields.replaceChildren();
  }

  const extra = (note.extraFields || []).filter((f) => (f.label || '').trim() || (f.value || '').trim());
  if (extra.length > 0) {
    els.readerExtraSection.hidden = false;
    els.readerExtraList.innerHTML = extra
      .map(
        (f) => `
          <div class="reader-extra-card">
            <strong>${escapeHtml((f.label || '').trim() || 'Campo')}</strong>
            <p>${escapeHtml(f.value || '')}</p>
          </div>
        `
      )
      .join('');
  } else {
    els.readerExtraSection.hidden = true;
    els.readerExtraList.replaceChildren();
  }

  const bodyText = (note.body || '').trim();
  if (bodyText) {
    els.readerBodySection.hidden = false;
    els.readerBody.textContent = bodyText;
  } else {
    els.readerBodySection.hidden = true;
    els.readerBody.textContent = '';
  }
}

// Auto-formateo de fecha en modal y filtros
els.formDueDate.addEventListener('input', () => {
  els.formDueDate.value = formatDateInput(els.formDueDate.value);
  const dateResult = parseSpanishDate(els.formDueDate.value);
  if (els.formDueDate.value.length === 10 && !dateResult.valid) {
    setDueDateError(dateResult.reason);
  } else {
    setDueDateError('');
  }
  scheduleModalAutosave();
});

els.filterDueDate.addEventListener('input', () => {
  els.filterDueDate.value = formatDateInput(els.filterDueDate.value);
  renderNotesList();
});

// Checkbox de realizada en el visor
els.readerCompleted.addEventListener('change', () => {
  const note = notesCache.find((n) => n.id === activeNoteId);
  if (!note) return;
  toggleNoteCompleted(note, els.readerCompleted.checked);
});

// Eventos del modal
els.btnNewNote.addEventListener('click', () => openNoteModal('create'));

els.btnEditNote.addEventListener('click', () => {
  const note = notesCache.find((n) => n.id === activeNoteId);
  if (!note) return;
  openNoteModal('edit', note);
});

els.btnCloseModal.addEventListener('click', closeNoteModal);
els.btnCancelModal.addEventListener('click', closeNoteModal);

els.noteModalBackdrop.addEventListener('click', (e) => {
  if (e.target === els.noteModalBackdrop) closeNoteModal();
});

els.formDemand.addEventListener('change', () => {
  syncFormSubdemand();
  scheduleModalAutosave();
});

els.btnAddExtraField.addEventListener('click', () => {
  modalExtraFields.push({ id: `ef_${Date.now()}`, label: '', value: '' });
  renderModalExtraFields();
  scheduleModalAutosave();
});

[
  els.formTitle,
  els.formSubdemand,
  els.formQuadrant,
  els.formTask,
  els.formBody
].forEach((input) => {
  input.addEventListener('input', scheduleModalAutosave);
  input.addEventListener('change', scheduleModalAutosave);
});

els.noteForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!currentUid || isSubmitting) return;
  if (!validateNoteForm()) return;

  isSubmitting = true;
  clearTimeout(autosaveTimer);
  els.btnSaveNote.disabled = true;
  setModalSaveState('Guardando...', 'saving');

  try {
    if (modalMode === 'edit' && editingNoteId) {
      const existingNote = notesCache.find((n) => n.id === editingNoteId);
      const payload = buildPayloadFromForm(existingNote);
      await updateDoc(doc(db, 'users', currentUid, 'notes', editingNoteId), payload);
      openNoteInTab(editingNoteId);
    } else {
      const newDocRef = doc(getNotesCollectionRef(currentUid));
      const payload = buildPayloadFromForm(null);
      await setDoc(newDocRef, {
        ...payload,
        createdAt: serverTimestamp()
      });
      openNoteInTab(newDocRef.id);
    }
    closeNoteModal();
  } catch {
    setModalSaveState('Error al guardar', 'error');
  } finally {
    isSubmitting = false;
    els.btnSaveNote.disabled = false;
  }
});

els.btnDeleteNote.addEventListener('click', async () => {
  if (!currentUid || !activeNoteId) return;
  const idToDelete = activeNoteId;
  closeTab(idToDelete);
  await deleteDoc(doc(db, 'users', currentUid, 'notes', idToDelete));
});

// Desplegable de filtros
els.btnToggleFilters.addEventListener('click', () => {
  const expanded = els.btnToggleFilters.getAttribute('aria-expanded') === 'true';
  els.btnToggleFilters.setAttribute('aria-expanded', String(!expanded));
  els.filtersPanel.hidden = expanded;
});

els.filterDemand.addEventListener('change', () => {
  syncFilterSubdemand();
  renderNotesList();
});

[
  els.searchInput,
  els.filterStatus,
  els.sortBy,
  els.filterSubdemand,
  els.filterQuadrant,
  els.filterPriority,
  els.filterTask,
  els.filterExtraField
].forEach((el) => {
  el.addEventListener('input', renderNotesList);
  el.addEventListener('change', renderNotesList);
});

els.btnResetFilters.addEventListener('click', () => {
  els.searchInput.value = '';
  els.filterStatus.value = 'active';
  els.sortBy.value = 'updatedAt_desc';
  els.filterDemand.value = '';
  syncFilterSubdemand();
  els.filterQuadrant.value = '';
  els.filterPriority.value = '';
  els.filterTask.value = '';
  els.filterDueDate.value = '';
  els.filterExtraField.value = '';
  [
    els.filterStatus,
    els.sortBy,
    els.filterDemand,
    els.filterSubdemand,
    els.filterQuadrant,
    els.filterPriority
  ].forEach(refreshCustomSelect);
  renderNotesList();
});

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

onAuthStateChanged(auth, (user) => {
  if (unsubscribeNotes) {
    unsubscribeNotes();
    unsubscribeNotes = null;
  }

  if (!user) {
    window.location.href = '../login/index.html';
    return;
  }

  currentUid = user.uid;
  const colRef = getNotesCollectionRef(currentUid);

  unsubscribeNotes = onSnapshot(colRef, async (snapshot) => {
    const rawNotes = snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ...data,
        updatedAtMs: toMillis(data.updatedAt) || data.updatedAtMs || 0
      };
    });

    notesCache = await pruneExpiredNotes(rawNotes);
    openTabIds = openTabIds.filter((id) => notesCache.some((n) => n.id === id));
    if (activeNoteId && !openTabIds.includes(activeNoteId)) {
      activeNoteId = openTabIds[0] || null;
    }

    renderNotesList();
    renderTabs();
    renderReader();
  });
});