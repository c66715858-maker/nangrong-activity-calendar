document.addEventListener('DOMContentLoaded', () => {
  const STORAGE_KEY = 'nrtc_activity_events_v1';

  const THAI_MONTHS = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];

  const CATEGORY_LABELS = {
    academic: 'วิชาการ',
    college: 'กิจกรรมวิทยาลัย',
    meeting: 'ประชุม',
    holiday: 'วันหยุด'
  };

  const AUDIENCE_LABELS = {
    all: 'ทั้งหมด (ครูและนักศึกษา)',
    teacher: 'ครูและบุคลากร',
    student: 'นักศึกษา (ปวช.-ปวส.)'
  };

  // สถานะของแอปพลิเคชัน
  let state = {
    currentDate: new Date(),
    events: loadEvents(),
    isAdmin: false,
    viewMode: window.innerWidth <= 680 ? 'list' : 'grid',
    searchQuery: '',
    filterAudience: 'all',
    filterCategory: 'all',
    selectedEventId: null
  };

  // อ้างอิง DOM Elements
  const calendarDaysEl = document.getElementById('calendarDays');
  const eventListContainerEl = document.getElementById('eventListContainer');
  const currentMonthYearEl = document.getElementById('currentMonthYear');
  const calendarGridSection = document.getElementById('calendarGridSection');
  const calendarListSection = document.getElementById('calendarListSection');

  const btnModePublic = document.getElementById('btnModePublic');
  const btnModeAdmin = document.getElementById('btnModeAdmin');
  const btnAddEvent = document.getElementById('btnAddEvent');
  const btnViewGrid = document.getElementById('btnViewGrid');
  const btnViewList = document.getElementById('btnViewList');

  const searchInput = document.getElementById('searchInput');
  const filterAudience = document.getElementById('filterAudience');
  const filterCategory = document.getElementById('filterCategory');

  const detailModal = document.getElementById('detailModal');
  const formModal = document.getElementById('formModal');
  const eventForm = document.getElementById('eventForm');

  // โหลดข้อมูลจาก LocalStorage (หากไม่มีให้ใช้ข้อมูลเริ่มต้นจาก data.js)
  function loadEvents() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing events from localStorage:', e);
      }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(window.INITIAL_EVENTS));
    return [...window.INITIAL_EVENTS];
  }

  function saveEvents() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.events));
  }

  // กรองกิจกรรมตามคำค้นหา กลุ่มเป้าหมาย และประเภท
  function getFilteredEvents() {
    return state.events.filter((ev) => {
      const matchSearch =
        ev.title.toLowerCase().includes(state.searchQuery) ||
        ev.location.toLowerCase().includes(state.searchQuery) ||
        ev.organizer.toLowerCase().includes(state.searchQuery);

      const matchAudience =
        state.filterAudience === 'all' ||
        ev.audience === 'all' ||
        ev.audience === state.filterAudience;

      const matchCategory =
        state.filterCategory === 'all' || ev.category === state.filterCategory;

      return matchSearch && matchAudience && matchCategory;
    });
  }

  // แปลงวันที่ YYYY-MM-DD เป็นรูปแบบภาษาไทย
  function formatThaiDate(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return `${d} ${THAI_MONTHS[m - 1]} ${y + 543}`;
  }

  function toISODateString(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // แสดงผลปฏิทินหลัก
  function render() {
    const year = state.currentDate.getFullYear();
    const month = state.currentDate.getMonth();
    currentMonthYearEl.textContent = `${THAI_MONTHS[month]} ${year + 543}`;

    // อัปเดตปุ่มสลับมุมมองตาราง / รายการ
    if (state.viewMode === 'grid') {
      calendarGridSection.classList.remove('hidden');
      calendarListSection.classList.add('hidden');
      btnViewGrid.classList.add('active');
      btnViewList.classList.remove('active');
    } else {
      calendarGridSection.classList.add('hidden');
      calendarListSection.classList.remove('hidden');
      btnViewGrid.classList.remove('active');
      btnViewList.classList.add('active');
    }

    const filteredEvents = getFilteredEvents();
    renderCalendarGrid(year, month, filteredEvents);
    renderEventList(year, month, filteredEvents);
  }

  // สร้างตารางปฏิทิน 7 วัน
  function renderCalendarGrid(year, month, events) {
    calendarDaysEl.innerHTML = '';

    const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 = อาทิตย์
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    const todayStr = toISODateString(new Date());

    // ช่องวันที่ของเดือนก่อนหน้า
    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
      const dayNum = daysInPrevMonth - i;
      const cell = createDayCell(dayNum, null, true, false, []);
      calendarDaysEl.appendChild(cell);
    }

    // ช่องวันที่ของเดือนปัจจุบัน
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const isToday = dateStr === todayStr;
      const dayEvents = events.filter((ev) => ev.date === dateStr);
      const cell = createDayCell(day, dateStr, false, isToday, dayEvents);
      calendarDaysEl.appendChild(cell);
    }

    // ช่องวันที่ของเดือนถัดไปให้ครบแถว 7 คอลัมน์
    const totalCells = firstDayOfMonth + daysInMonth;
    const remainingCells = (7 - (totalCells % 7)) % 7;
    for (let i = 1; i <= remainingCells; i++) {
      const cell = createDayCell(i, null, true, false, []);
      calendarDaysEl.appendChild(cell);
    }
  }

  function createDayCell(dayNumber, dateStr, isOtherMonth, isToday, dayEvents) {
    const cell = document.createElement('div');
    cell.className = 'day-cell';
    if (isOtherMonth) cell.classList.add('other-month');
    if (isToday) cell.classList.add('today');

    const header = document.createElement('div');
    header.className = 'day-header';

    const numSpan = document.createElement('span');
    numSpan.className = 'day-number';
    numSpan.textContent = dayNumber;
    header.appendChild(numSpan);

    // ถ้าอยู่ในโหมดครู ให้มีปุ่ม + เพิ่มกิจกรรมด่วนในช่องวันที่
    if (!isOtherMonth && state.isAdmin) {
      const addBtn = document.createElement('button');
      addBtn.className = 'quick-add-btn';
      addBtn.type = 'button';
      addBtn.title = 'เพิ่มกิจกรรมในวันนี้';
      addBtn.textContent = '+';
      addBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openFormModal(null, dateStr);
      });
      header.appendChild(addBtn);
    }

    cell.appendChild(header);

    // สร้างป้ายกำกับกิจกรรม (Event Badges)
    dayEvents.forEach((ev) => {
      const badge = document.createElement('div');
      badge.className = `event-badge ${ev.category}`;
      badge.textContent = ev.title;
      badge.title = `${ev.title} (${ev.time})`;
      badge.addEventListener('click', (e) => {
        e.stopPropagation();
        openDetailModal(ev);
      });
      cell.appendChild(badge);
    });

    return cell;
  }

  // สร้างมุมมองรายการ (List View) สำหรับเดือนที่เลือก
  function renderEventList(year, month, events) {
    eventListContainerEl.innerHTML = '';
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;

    const monthEvents = events
      .filter((ev) => ev.date.startsWith(prefix))
      .sort((a, b) => a.date.localeCompare(b.date));

    if (monthEvents.length === 0) {
      eventListContainerEl.innerHTML = `
        <div class="empty-state">
          <p>ไม่พบกิจกรรมในเดือน ${THAI_MONTHS[month]} ${year + 543} ตามเงื่อนไขที่เลือก</p>
        </div>
      `;
      return;
    }

    monthEvents.forEach((ev) => {
      const dayNum = Number(ev.date.split('-')[2]);
      const card = document.createElement('div');
      card.className = 'list-card';
      card.innerHTML = `
        <div class="list-card-left">
          <div class="list-date-box">
            <div class="d-num">${dayNum}</div>
            <div class="d-month">${THAI_MONTHS[month].slice(0, 6)}.</div>
          </div>
          <div class="list-info">
            <h4>${ev.title}</h4>
            <div class="list-meta">เวลา ${ev.time} | สถานที่: ${ev.location}</div>
          </div>
        </div>
        <span class="badge ${ev.category}">${CATEGORY_LABELS[ev.category]}</span>
      `;
      card.addEventListener('click', () => openDetailModal(ev));
      eventListContainerEl.appendChild(card);
    });
  }

  // เปิด Modal แสดงรายละเอียดกิจกรรม
  function openDetailModal(ev) {
    state.selectedEventId = ev.id;
    const badgeEl = document.getElementById('detailBadge');
    badgeEl.className = `badge ${ev.category}`;
    badgeEl.textContent = CATEGORY_LABELS[ev.category];

    document.getElementById('detailTitle').textContent = ev.title;
    document.getElementById('detailDate').textContent = formatThaiDate(ev.date);
    document.getElementById('detailTime').textContent = ev.time;
    document.getElementById('detailLocation').textContent = ev.location;
    document.getElementById('detailAudience').textContent = AUDIENCE_LABELS[ev.audience];
    document.getElementById('detailOrganizer').textContent = ev.organizer;
    document.getElementById('detailDescription').textContent = ev.description || 'ไม่มีรายละเอียดเพิ่มเติม';

    const adminActions = document.getElementById('adminDetailActions');
    if (state.isAdmin) {
      adminActions.classList.remove('hidden');
    } else {
      adminActions.classList.add('hidden');
    }

    detailModal.classList.remove('hidden');
  }

  // เปิด Modal ฟอร์มเพิ่ม / แก้ไขกิจกรรม
  function openFormModal(eventToEdit = null, presetDate = '') {
    eventForm.reset();
    if (eventToEdit) {
      document.getElementById('formModalTitle').textContent = 'แก้ไขข้อมูลกิจกรรม';
      document.getElementById('eventId').value = eventToEdit.id;
      document.getElementById('inputTitle').value = eventToEdit.title;
      document.getElementById('inputDate').value = eventToEdit.date;
      document.getElementById('inputTime').value = eventToEdit.time;
      document.getElementById('inputCategory').value = eventToEdit.category;
      document.getElementById('inputAudience').value = eventToEdit.audience;
      document.getElementById('inputLocation').value = eventToEdit.location;
      document.getElementById('inputOrganizer').value = eventToEdit.organizer;
      document.getElementById('inputDescription').value = eventToEdit.description;
    } else {
      document.getElementById('formModalTitle').textContent = 'เพิ่มกิจกรรมใหม่';
      document.getElementById('eventId').value = '';
      document.getElementById('inputDate').value = presetDate || toISODateString(new Date());
    }
    formModal.classList.remove('hidden');
  }

  // Event Listeners: สลับโหมดผู้ใช้
  btnModePublic.addEventListener('click', () => {
    state.isAdmin = false;
    btnModePublic.classList.add('active');
    btnModeAdmin.classList.remove('active');
    btnAddEvent.classList.add('hidden');
    render();
  });

  btnModeAdmin.addEventListener('click', () => {
    state.isAdmin = true;
    btnModeAdmin.classList.add('active');
    btnModePublic.classList.remove('active');
    btnAddEvent.classList.remove('hidden');
    render();
  });

  // Event Listeners: เลื่อนเดือน
  document.getElementById('btnPrevMonth').addEventListener('click', () => {
    state.currentDate = new Date(state.currentDate.getFullYear(), state.currentDate.getMonth() - 1, 1);
    render();
  });

  document.getElementById('btnNextMonth').addEventListener('click', () => {
    state.currentDate = new Date(state.currentDate.getFullYear(), state.currentDate.getMonth() + 1, 1);
    render();
  });

  document.getElementById('btnToday').addEventListener('click', () => {
    state.currentDate = new Date();
    render();
  });

  // Event Listeners: สลับมุมมองตาราง / รายการ
  btnViewGrid.addEventListener('click', () => {
    state.viewMode = 'grid';
    render();
  });

  btnViewList.addEventListener('click', () => {
    state.viewMode = 'list';
    render();
  });

  // Event Listeners: ค้นหาและตัวกรอง
  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value.trim().toLowerCase();
    render();
  });

  filterAudience.addEventListener('change', (e) => {
    state.filterAudience = e.target.value;
    render();
  });

  filterCategory.addEventListener('change', (e) => {
    state.filterCategory = e.target.value;
    render();
  });

  // Event Listeners: เพิ่ม / แก้ไข / ลบกิจกรรม
  btnAddEvent.addEventListener('click', () => openFormModal());

  document.getElementById('btnEditEvent').addEventListener('click', () => {
    const target = state.events.find((ev) => ev.id === state.selectedEventId);
    if (target) {
      detailModal.classList.add('hidden');
      openFormModal(target);
    }
  });

  document.getElementById('btnDeleteEvent').addEventListener('click', () => {
    if (confirm('ยืนยันการลบกิจกรรมนี้ใช่หรือไม่?')) {
      state.events = state.events.filter((ev) => ev.id !== state.selectedEventId);
      saveEvents();
      detailModal.classList.add('hidden');
      render();
    }
  });

  eventForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('eventId').value;
    const eventData = {
      id: id || `evt-${Date.now()}`,
      title: document.getElementById('inputTitle').value.trim(),
      date: document.getElementById('inputDate').value,
      time: document.getElementById('inputTime').value.trim(),
      category: document.getElementById('inputCategory').value,
      audience: document.getElementById('inputAudience').value,
      location: document.getElementById('inputLocation').value.trim(),
      organizer: document.getElementById('inputOrganizer').value.trim(),
      description: document.getElementById('inputDescription').value.trim()
    };

    if (id) {
      const index = state.events.findIndex((ev) => ev.id === id);
      if (index !== -1) state.events[index] = eventData;
    } else {
      state.events.push(eventData);
    }

    saveEvents();
    formModal.classList.add('hidden');
    // เลื่อนปฏิทินไปยังเดือนของกิจกรรมที่บันทึก
    const [y, m] = eventData.date.split('-').map(Number);
    state.currentDate = new Date(y, m - 1, 1);
    render();
  });

  // ปิด Modal เมื่อคลิกปุ่มปิดหรือพื้นหลัง
  document.querySelectorAll('[data-close]').forEach((el) => {
    el.addEventListener('click', () => {
      const modalId = el.getAttribute('data-close');
      document.getElementById(modalId).classList.add('hidden');
    });
  });

  // เริ่มต้นแสดงผล
  render();
});