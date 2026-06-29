const STORAGE_KEY = 'pastel-sky-todos-v2';
    const weekdayNames = ['일', '월', '화', '수', '목', '금', '토'];

    let todos = loadTodos();
    let currentDate = new Date();
    let selectedDate = toDateKey(new Date());
    let mode = 'week';
    let displayMode = 'calendar';

    const calendar = document.getElementById('calendar');
    const todoList = document.getElementById('todoList');
    const todoForm = document.getElementById('todoForm');
    const todoInput = document.getElementById('todoInput');
    const periodLabel = document.getElementById('periodLabel');
    const selectedDateLabel = document.getElementById('selectedDateLabel');
    const weekBtn = document.getElementById('weekBtn');
    const monthBtn = document.getElementById('monthBtn');
    const calendarDisplayBtn = document.getElementById('calendarDisplayBtn');
    const tableDisplayBtn = document.getElementById('tableDisplayBtn');
    const calendarView = document.getElementById('calendarView');
    const listView = document.getElementById('listView');
    const periodTableBody = document.getElementById('periodTableBody');
    const message = document.getElementById('message');
    const exportStart = document.getElementById('exportStart');
    const exportEnd = document.getElementById('exportEnd');

    document.getElementById('prevBtn').addEventListener('click', () => movePeriod(-1));
    document.getElementById('nextBtn').addEventListener('click', () => movePeriod(1));
    document.getElementById('todayBtn').addEventListener('click', () => {
      currentDate = new Date();
      selectedDate = toDateKey(new Date());
      render();
    });

    weekBtn.addEventListener('click', () => setMode('week'));
    monthBtn.addEventListener('click', () => setMode('month'));
    calendarDisplayBtn.addEventListener('click', () => setDisplayMode('calendar'));
    tableDisplayBtn.addEventListener('click', () => setDisplayMode('table'));

    todoForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const text = todoInput.value.trim();
      if (!text) return;
      if (!todos[selectedDate]) todos[selectedDate] = [];
      todos[selectedDate].push({ id: Date.now().toString(), text, done: false });
      todoInput.value = '';
      saveTodos();
      render();
    });

    document.getElementById('downloadExcelBtn').addEventListener('click', downloadExcelForRange);
    document.getElementById('downloadTemplateBtn').addEventListener('click', downloadTemplate);
    document.getElementById('excelUpload').addEventListener('change', uploadExcel);
    document.getElementById('clearBtn').addEventListener('click', () => {
      if (!confirm('모든 Todo를 삭제할까요?')) return;
      todos = {};
      saveTodos();
      render();
      showMessage('전체 Todo를 삭제했습니다.');
    });

    function loadTodos() {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
      catch { return {}; }
    }

    function saveTodos() { localStorage.setItem(STORAGE_KEY, JSON.stringify(todos)); }

    function toDateKey(date) {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }

    function parseDateKey(key) {
      const [year, month, day] = key.split('-').map(Number);
      return new Date(year, month - 1, day);
    }

    function formatKoreanDate(key) {
      const date = parseDateKey(key);
      return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 (${weekdayNames[date.getDay()]})`;
    }

    function startOfWeek(date) {
      const copy = new Date(date);
      copy.setDate(copy.getDate() - copy.getDay());
      copy.setHours(0, 0, 0, 0);
      return copy;
    }

    function getVisibleDates() {
      const dates = [];
      if (mode === 'week') {
        const start = startOfWeek(currentDate);
        for (let i = 0; i < 7; i++) {
          const d = new Date(start);
          d.setDate(start.getDate() + i);
          dates.push(d);
        }
      } else {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const first = new Date(year, month, 1);
        const gridStart = startOfWeek(first);
        for (let i = 0; i < 42; i++) {
          const d = new Date(gridStart);
          d.setDate(gridStart.getDate() + i);
          dates.push(d);
        }
      }
      return dates;
    }

    function setMode(nextMode) {
      mode = nextMode;
      weekBtn.classList.toggle('active', mode === 'week');
      monthBtn.classList.toggle('active', mode === 'month');
      render();
    }

    function setDisplayMode(nextDisplayMode) {
      displayMode = nextDisplayMode;
      calendarDisplayBtn.classList.toggle('active', displayMode === 'calendar');
      tableDisplayBtn.classList.toggle('active', displayMode === 'table');
      render();
    }

    function movePeriod(direction) {
      const next = new Date(currentDate);
      if (mode === 'week') next.setDate(next.getDate() + direction * 7);
      else next.setMonth(next.getMonth() + direction);
      currentDate = next;
      render();
    }

    function render() {
      renderPeriodLabel();
      renderCalendar();
      renderTodoList();
      renderPeriodTable();
      calendarView.classList.toggle('hidden', displayMode !== 'calendar');
      listView.classList.toggle('active', displayMode === 'table');
      syncExportRangeDefaults();
    }

    function renderPeriodLabel() {
      const dates = getVisibleDates();
      const first = dates[0];
      const last = dates[dates.length - 1];
      if (mode === 'week') {
        periodLabel.textContent = `${toDateKey(first)} ~ ${toDateKey(last)}`;
      } else {
        periodLabel.textContent = `${currentDate.getFullYear()}년 ${currentDate.getMonth() + 1}월`;
      }
    }

    function renderCalendar() {
      calendar.innerHTML = '';
      weekdayNames.forEach(day => {
        const weekday = document.createElement('div');
        weekday.className = 'weekday';
        weekday.textContent = day;
        calendar.appendChild(weekday);
      });

      const todayKey = toDateKey(new Date());
      getVisibleDates().forEach(date => {
        const key = toDateKey(date);
        const day = document.createElement('div');
        day.className = 'day';
        if (key === selectedDate) day.classList.add('selected');
        if (key === todayKey) day.classList.add('today');
        if (mode === 'month' && date.getMonth() !== currentDate.getMonth()) day.classList.add('outside');

        day.addEventListener('click', () => {
          selectedDate = key;
          currentDate = new Date(date);
          render();
        });

        const number = document.createElement('div');
        number.className = 'day-number';
        number.textContent = date.getDate();
        day.appendChild(number);

        const dayTodos = todos[key] || [];
        dayTodos.slice(0, 3).forEach(todo => {
          const item = document.createElement('span');
          item.className = `mini-todo ${todo.done ? 'done' : ''}`;
          item.textContent = todo.text;
          day.appendChild(item);
        });
        if (dayTodos.length > 3) {
          const more = document.createElement('div');
          more.className = 'more';
          more.textContent = `+${dayTodos.length - 3}개 더`;
          day.appendChild(more);
        }

        calendar.appendChild(day);
      });
    }

    function renderTodoList() {
      selectedDateLabel.textContent = formatKoreanDate(selectedDate);
      todoList.innerHTML = '';
      const dayTodos = todos[selectedDate] || [];
      if (!dayTodos.length) {
        const empty = document.createElement('div');
        empty.className = 'empty';
        empty.textContent = '이 날짜에는 아직 Todo가 없습니다.';
        todoList.appendChild(empty);
        return;
      }

      dayTodos.forEach(todo => {
        const li = document.createElement('li');
        li.className = `todo-item ${todo.done ? 'done' : ''}`;

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = todo.done;
        checkbox.addEventListener('change', () => {
          todo.done = checkbox.checked;
          saveTodos();
          render();
        });

        const text = document.createElement('span');
        text.textContent = todo.text;

        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'danger small';
        del.textContent = '삭제';
        del.addEventListener('click', () => {
          todos[selectedDate] = (todos[selectedDate] || []).filter(item => item.id !== todo.id);
          if (!todos[selectedDate].length) delete todos[selectedDate];
          saveTodos();
          render();
        });

        li.append(checkbox, text, del);
        todoList.appendChild(li);
      });
    }

    function renderPeriodTable() {
      periodTableBody.innerHTML = '';
      const rows = [];
      getVisibleDates().forEach(date => {
        const key = toDateKey(date);
        const dayTodos = todos[key] || [];
        if (!dayTodos.length) {
          rows.push({ date: key, weekday: weekdayNames[date.getDay()], text: '-', done: null });
        } else {
          dayTodos.forEach(todo => rows.push({ date: key, weekday: weekdayNames[date.getDay()], text: todo.text, done: todo.done }));
        }
      });

      rows.forEach(row => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${row.date}</td>
          <td>${row.weekday}</td>
          <td class="${row.done ? 'done-text' : ''}">${escapeHtml(row.text)}</td>
          <td>${row.done === null ? '-' : `<span class="status-pill ${row.done ? '' : 'todo'}">${row.done ? '완료' : '미완료'}</span>`}</td>
        `;
        periodTableBody.appendChild(tr);
      });
    }

    function getPeriodRange() {
      const dates = getVisibleDates();
      if (mode === 'week') return [toDateKey(dates[0]), toDateKey(dates[6])];
      const start = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const end = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
      return [toDateKey(start), toDateKey(end)];
    }

    function syncExportRangeDefaults() {
      if (exportStart.value && exportEnd.value) return;
      const [start, end] = getPeriodRange();
      exportStart.value = start;
      exportEnd.value = end;
    }

    function getDateKeysBetween(startKey, endKey) {
      const start = parseDateKey(startKey);
      const end = parseDateKey(endKey);
      const keys = [];
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        keys.push(toDateKey(d));
      }
      return keys;
    }

    function buildExcelRows(startKey, endKey, includeEmptyDays = true) {
      const rows = [];
      getDateKeysBetween(startKey, endKey).forEach(key => {
        const date = parseDateKey(key);
        const dayTodos = todos[key] || [];
        if (!dayTodos.length && includeEmptyDays) {
          rows.push({ 날짜: key, 요일: weekdayNames[date.getDay()], Todo: '', 완료: false, 상태: '미완료' });
        } else {
          dayTodos.forEach(todo => rows.push({ 날짜: key, 요일: weekdayNames[date.getDay()], Todo: todo.text, 완료: !!todo.done, 상태: todo.done ? '완료' : '미완료' }));
        }
      });
      return rows;
    }

    function downloadExcelForRange() {
      if (!window.XLSX) {
        showMessage('엑셀 기능 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.');
        return;
      }
      const start = exportStart.value;
      const end = exportEnd.value;
      if (!start || !end || start > end) {
        showMessage('올바른 기간을 선택해 주세요.');
        return;
      }
      const rows = buildExcelRows(start, end, true);
      const sheet = XLSX.utils.json_to_sheet(rows);
      sheet['!cols'] = [{ wch: 14 }, { wch: 8 }, { wch: 40 }, { wch: 10 }, { wch: 10 }];
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, sheet, 'Todo');
      XLSX.writeFile(workbook, `todo_${start}_to_${end}.xlsx`);
      showMessage('엑셀 파일을 다운로드했습니다.');
    }

    function downloadTemplate() {
      if (!window.XLSX) {
        showMessage('엑셀 기능 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.');
        return;
      }
      const rows = [
        { 날짜: toDateKey(new Date()), Todo: '예시 Todo', 완료: false },
        { 날짜: toDateKey(new Date()), Todo: '완료된 예시 Todo', 완료: true }
      ];
      const sheet = XLSX.utils.json_to_sheet(rows);
      sheet['!cols'] = [{ wch: 14 }, { wch: 40 }, { wch: 10 }];
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, sheet, 'Todo');
      XLSX.writeFile(workbook, 'todo_upload_template.xlsx');
      showMessage('업로드 양식을 다운로드했습니다.');
    }

    function uploadExcel(event) {
      const file = event.target.files[0];
      if (!file) return;
      if (!window.XLSX) {
        showMessage('엑셀 기능 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
          const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });
          const imported = {};

          rows.forEach((row, index) => {
            const dateValue = row['날짜'] || row['date'] || row['Date'];
            const textValue = row['Todo'] || row['todo'] || row['할일'] || row['내용'];
            const doneValue = row['완료'] ?? row['done'] ?? row['Done'] ?? row['상태'];
            const dateKey = normalizeDateValue(dateValue);
            const text = String(textValue || '').trim();
            if (!dateKey || !text) return;
            if (!imported[dateKey]) imported[dateKey] = [];
            imported[dateKey].push({
              id: `${Date.now()}-${index}-${Math.random().toString(16).slice(2)}`,
              text,
              done: normalizeDoneValue(doneValue)
            });
          });

          todos = imported;
          saveTodos();
          const firstDate = Object.keys(todos).sort()[0];
          if (firstDate) {
            selectedDate = firstDate;
            currentDate = parseDateKey(firstDate);
          }
          render();
          showMessage(`${Object.values(todos).flat().length}개의 Todo로 갱신했습니다.`);
        } catch (error) {
          console.error(error);
          showMessage('엑셀을 읽는 중 문제가 발생했습니다. 컬럼명을 확인해 주세요.');
        } finally {
          event.target.value = '';
        }
      };
      reader.readAsArrayBuffer(file);
    }

    function normalizeDateValue(value) {
      if (value instanceof Date) return toDateKey(value);
      if (typeof value === 'number') {
        const parsed = XLSX.SSF.parse_date_code(value);
        if (!parsed) return '';
        return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
      }
      const text = String(value || '').trim();
      if (!text) return '';
      const normalized = text.replace(/[./]/g, '-');
      const match = normalized.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (!match) return '';
      return `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`;
    }

    function normalizeDoneValue(value) {
      const text = String(value).trim().toLowerCase();
      return ['true', '1', 'y', 'yes', 'o', '완료', 'done', 'v', '체크'].includes(text);
    }

    function escapeHtml(text) {
      return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    function showMessage(text) {
      message.textContent = text;
      window.clearTimeout(showMessage.timer);
      showMessage.timer = window.setTimeout(() => message.textContent = '', 4500);
    }

    render();