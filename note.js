const NOTE_STORAGE_KEY = 'pastel-sky-class-notes-v1';

let classNotes = loadClassNotes();
let selectedNoteId = null;

const noteTitleInput = document.getElementById('noteTitleInput');
const noteDateInput = document.getElementById('noteDateInput');
const noteTagInput = document.getElementById('noteTagInput');
const noteContentInput = document.getElementById('noteContentInput');
const noteSearchInput = document.getElementById('noteSearchInput');
const noteTableBody = document.getElementById('noteTableBody');
const noteMessage = document.getElementById('noteMessage');

document.getElementById('saveNoteBtn').addEventListener('click', saveCurrentNote);
document.getElementById('newNoteBtn').addEventListener('click', clearNoteEditor);
document.getElementById('deleteNoteBtn').addEventListener('click', deleteSelectedNote);
document.getElementById('exportNotesBtn').addEventListener('click', exportNotes);
document.getElementById('importNotesInput').addEventListener('change', importNotes);
noteSearchInput.addEventListener('input', renderNotesTable);

function loadClassNotes() {
  try {
    return JSON.parse(localStorage.getItem(NOTE_STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveClassNotes() {
  localStorage.setItem(NOTE_STORAGE_KEY, JSON.stringify(classNotes));
}

function getTodayKeyForNote() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function saveCurrentNote() {
  const title = noteTitleInput.value.trim();
  const date = noteDateInput.value || getTodayKeyForNote();
  const tags = noteTagInput.value.trim();
  const content = noteContentInput.value.trim();

  if (!title && !content) {
    showNoteMessage('제목 또는 필기 내용을 입력해 주세요.');
    return;
  }

  if (selectedNoteId) {
    const target = classNotes.find(note => note.id === selectedNoteId);
    if (target) {
      target.title = title || '제목 없는 필기';
      target.date = date;
      target.tags = tags;
      target.content = content;
      target.updatedAt = new Date().toISOString();
      showNoteMessage('필기를 수정했습니다.');
    }
  } else {
    selectedNoteId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    classNotes.push({
      id: selectedNoteId,
      title: title || '제목 없는 필기',
      date,
      tags,
      content,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    showNoteMessage('필기를 저장했습니다.');
  }

  saveClassNotes();
  renderNotesTable();
}

function clearNoteEditor() {
  selectedNoteId = null;
  noteTitleInput.value = '';
  noteDateInput.value = getTodayKeyForNote();
  noteTagInput.value = '';
  noteContentInput.value = '';
  renderNotesTable();
}

function deleteSelectedNote() {
  if (!selectedNoteId) {
    showNoteMessage('삭제할 필기를 먼저 선택해 주세요.');
    return;
  }

  if (!confirm('선택한 필기를 삭제할까요?')) return;

  classNotes = classNotes.filter(note => note.id !== selectedNoteId);
  saveClassNotes();
  clearNoteEditor();
  showNoteMessage('선택한 필기를 삭제했습니다.');
}

function selectNote(noteId) {
  const note = classNotes.find(item => item.id === noteId);
  if (!note) return;

  selectedNoteId = note.id;
  noteTitleInput.value = note.title || '';
  noteDateInput.value = note.date || getTodayKeyForNote();
  noteTagInput.value = note.tags || '';
  noteContentInput.value = note.content || '';
  renderNotesTable();
}

function renderNotesTable() {
  const keyword = noteSearchInput.value.trim().toLowerCase();
  noteTableBody.innerHTML = '';

  const filtered = classNotes
    .filter(note => {
      const haystack = `${note.title} ${note.date} ${note.tags} ${note.content}`.toLowerCase();
      return !keyword || haystack.includes(keyword);
    })
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.updatedAt).localeCompare(String(a.updatedAt)));

  if (!filtered.length) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td colspan="4" class="empty">저장된 필기가 없습니다.</td>';
    noteTableBody.appendChild(tr);
    return;
  }

  filtered.forEach(note => {
    const tr = document.createElement('tr');
    tr.style.cursor = 'pointer';

    if (note.id === selectedNoteId) {
      tr.style.outline = '2px solid var(--blue)';
      tr.style.outlineOffset = '-2px';
    }

    tr.addEventListener('click', () => selectNote(note.id));

    tr.innerHTML = `
      <td>${escapeNoteHtml(note.date || '')}</td>
      <td><strong>${escapeNoteHtml(note.title || '제목 없는 필기')}</strong></td>
      <td>${escapeNoteHtml(note.tags || '-')}</td>
      <td>${escapeNoteHtml(makeNotePreview(note.content || ''))}</td>
    `;
    noteTableBody.appendChild(tr);
  });
}

function makeNotePreview(text) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  return clean.length > 70 ? `${clean.slice(0, 70)}...` : clean || '-';
}

function exportNotes() {
  const blob = new Blob([JSON.stringify(classNotes, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `class_notes_${getTodayKeyForNote()}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showNoteMessage('필기 백업 파일을 다운로드했습니다.');
}

function importNotes(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);
      if (!Array.isArray(imported)) throw new Error('Invalid notes JSON');

      classNotes = imported
        .filter(note => note && (note.title || note.content))
        .map((note, index) => ({
          id: note.id || `${Date.now()}-${index}-${Math.random().toString(16).slice(2)}`,
          title: note.title || '제목 없는 필기',
          date: note.date || getTodayKeyForNote(),
          tags: note.tags || '',
          content: note.content || '',
          createdAt: note.createdAt || new Date().toISOString(),
          updatedAt: note.updatedAt || new Date().toISOString()
        }));

      saveClassNotes();
      clearNoteEditor();
      showNoteMessage(`${classNotes.length}개의 필기를 가져왔습니다.`);
    } catch (error) {
      console.error(error);
      showNoteMessage('JSON 파일을 읽을 수 없습니다. 백업 파일 형식을 확인해 주세요.');
    } finally {
      event.target.value = '';
    }
  };

  reader.readAsText(file, 'utf-8');
}

function escapeNoteHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function showNoteMessage(text) {
  noteMessage.textContent = text;
  window.clearTimeout(showNoteMessage.timer);
  showNoteMessage.timer = window.setTimeout(() => noteMessage.textContent = '', 4500);
}

noteDateInput.value = getTodayKeyForNote();
renderNotesTable();