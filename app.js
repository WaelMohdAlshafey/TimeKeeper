// ==========================================
// 1. DATABASE (LOCAL STORAGE)
// ==========================================
const DB = {
    getEvents: () => JSON.parse(localStorage.getItem('timekeeper_events')) || [],
    saveEvents: (events) => localStorage.setItem('timekeeper_events', JSON.stringify(events)),
    addEvent: (event) => {
        const events = DB.getEvents();
        event.id = Date.now().toString();
        events.push(event);
        DB.saveEvents(events);
    },
    updateEvent: (updatedEvent) => {
        let events = DB.getEvents();
        events = events.map(e => e.id === updatedEvent.id ? updatedEvent : e);
        DB.saveEvents(events);
    },
    deleteEvent: (id) => {
        let events = DB.getEvents().filter(e => e.id !== id);
        DB.saveEvents(events);
    }
};

// ==========================================
// 2. STATE & TRANSLATIONS
// ==========================================
let currentDate = new Date();
let selectedDate = new Date();
let currentLang = localStorage.getItem('lang') || 'en';

const translations = {
    en: {
        appTitle: "TimeKeeper",
        addAppointment: "Add Appointment",
        editAppointment: "Edit Appointment",
        titleEn: "Title (English)",
        titleAr: "Title (Arabic)",
        date: "Date",
        time: "Time",
        priority: "Priority",
        notes: "Notes",
        save: "Save",
        cancel: "Cancel",
        delete: "Delete",
        empty: "No appointments for this day.",
        priorities: ["Low", "Medium", "High", "Dangerous"]
    },
    ar: {
        appTitle: "مدير الوقت",
        addAppointment: "إضافة موعد",
        editAppointment: "تعديل موعد",
        titleEn: "العنوان (انجليزي)",
        titleAr: "العنوان (عربي)",
        date: "التاريخ",
        time: "الوقت",
        priority: "الأهمية",
        notes: "ملاحظات",
        save: "حفظ",
        cancel: "إلغاء",
        delete: "حذف",
        empty: "لا توجد مواعيد في هذا اليوم.",
        priorities: ["منخفض", "متوسط", "عالي", "خطير"]
    }
};

// ==========================================
// 3. UI ELEMENTS
// ==========================================
const el = {
    monthLabel: document.getElementById('monthLabel'),
    daysContainer: document.getElementById('days'),
    weekdays: document.getElementById('weekdays'),
    dayTitle: document.getElementById('dayTitle'),
    eventList: document.getElementById('eventList'),
    emptyMsg: document.getElementById('emptyMsg'),
    modal: document.getElementById('modal'),
    form: document.getElementById('form'),
    fab: document.getElementById('fab'),
    langBtn: document.getElementById('langBtn'),
    prioritySelect: document.getElementById('fPriority'),
    deleteBtn: document.getElementById('deleteBtn'),
    toast: document.getElementById('toast')
};

// ==========================================
// 4. CALENDAR LOGIC
// ==========================================
function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const monthNames = currentLang === 'ar' 
        ? ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
        : ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    el.monthLabel.textContent = `${monthNames[month]} ${year}`;

    const weekdays = currentLang === 'ar' 
        ? ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"]
        : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    el.weekdays.innerHTML = weekdays.map(d => `<div>${d}</div>`).join('');

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    let html = '';
    for (let i = 0; i < firstDay; i++) html += `<div class="day empty"></div>`;
    
    const events = DB.getEvents();
    for (let i = 1; i <= daysInMonth; i++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        const hasEvent = events.some(e => e.date === dateStr);
        const isSelected = selectedDate.getDate() === i && selectedDate.getMonth() === month && selectedDate.getFullYear() === year;
        
        html += `<div class="day ${isSelected ? 'selected' : ''} ${hasEvent ? 'has-event' : ''}" 
                      onclick="selectDay(${year}, ${month}, ${i})">${i}</div>`;
    }
    el.daysContainer.innerHTML = html;
}

function selectDay(year, month, day) {
    selectedDate = new Date(year, month, day);
    renderCalendar();
    renderEvents();
}

// ==========================================
// 5. EVENT LIST LOGIC
// ==========================================
function renderEvents() {
    const dateStr = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`;
    el.dayTitle.textContent = selectedDate.toLocaleDateString(currentLang === 'ar' ? 'ar-EG' : 'en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    
    const events = DB.getEvents().filter(e => e.date === dateStr).sort((a, b) => a.time.localeCompare(b.time));
    
    if (events.length === 0) {
        el.eventList.innerHTML = '';
        el.emptyMsg.hidden = false;
        el.emptyMsg.textContent = translations[currentLang].empty;
    } else {
        el.emptyMsg.hidden = true;
        el.eventList.innerHTML = events.map(ev => {
            const title = currentLang === 'ar' && ev.titleAr ? ev.titleAr : ev.titleEn;
            const priority = translations[currentLang].priorities[ev.priority];
            return `
                <div class="event-card priority-${ev.priority}" onclick="editEvent('${ev.id}')">
                    <div class="ev-time">${ev.time}</div>
                    <div class="ev-details">
                        <strong>${title}</strong>
                        <span class="ev-priority">${priority}</span>
                    </div>
                </div>
            `;
        }).join('');
    }
}

// ==========================================
// 6. FORM & MODAL LOGIC
// ==========================================
el.fab.onclick = () => {
    el.form.reset();
    el.formTitle.textContent = translations[currentLang].addAppointment;
    document.getElementById('fDate').value = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`;
    document.getElementById('fTime').value = "12:00";
    el.deleteBtn.hidden = true;
    el.modal.hidden = false;
    el.form.dataset.editId = '';
};

document.querySelector('[data-close]').onclick = () => el.modal.hidden = true;
document.getElementById('cancelBtn').onclick = () => el.modal.hidden = true;

el.form.onsubmit = (e) => {
    e.preventDefault();
    const editId = el.form.dataset.editId;
    
    const eventData = {
        id: editId || Date.now().toString(),
        titleEn: document.getElementById('fTitleEn').value,
        titleAr: document.getElementById('fTitleAr').value,
        date: document.getElementById('fDate').value,
        time: document.getElementById('fTime').value,
        priority: parseInt(el.prioritySelect.value),
        notes: document.getElementById('fNotes').value
    };

    if (editId) DB.updateEvent(eventData);
    else DB.addEvent(eventData);

    el.modal.hidden = true;
    renderCalendar();
    renderEvents();
};

window.editEvent = (id) => {
    const ev = DB.getEvents().find(e => e.id === id);
    if (!ev) return;

    el.formTitle.textContent = translations[currentLang].editAppointment;
    document.getElementById('fTitleEn').value = ev.titleEn;
    document.getElementById('fTitleAr').value = ev.titleAr;
    document.getElementById('fDate').value = ev.date;
    document.getElementById('fTime').value = ev.time;
    el.prioritySelect.value = ev.priority;
    document.getElementById('fNotes').value = ev.notes || '';
    
    el.form.dataset.editId = ev.id;
    el.deleteBtn.hidden = false;
    el.modal.hidden = false;
};

el.deleteBtn.onclick = () => {
    const editId = el.form.dataset.editId;
    if (editId && confirm(currentLang === 'ar' ? "هل تريد حذف هذا الموعد؟" : "Delete this appointment?")) {
        DB.deleteEvent(editId);
        el.modal.hidden = true;
        renderCalendar();
        renderEvents();
    }
};

// ==========================================
// 7. LANGUAGE SWITCHER
// ==========================================
function applyLanguage() {
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
    el.langBtn.textContent = currentLang === 'ar' ? 'EN' : 'ع';
    document.getElementById('appTitle').textContent = translations[currentLang].appTitle;
    
    document.querySelectorAll('[data-i18n]').forEach(node => {
        const key = node.getAttribute('data-i18n');
        if (translations[currentLang][key]) node.textContent = translations[currentLang][key];
    });

    el.prioritySelect.innerHTML = translations[currentLang].priorities.map((p, i) => `<option value="${i}">${p}</option>`).join('');

    renderCalendar();
    renderEvents();
}

el.langBtn.onclick = () => {
    currentLang = currentLang === 'en' ? 'ar' : 'en';
    localStorage.setItem('lang', currentLang);
    applyLanguage();
};

document.getElementById('prevMonth').onclick = () => { currentDate.setMonth(currentDate.getMonth() - 1); renderCalendar(); };
document.getElementById('nextMonth').onclick = () => { currentDate.setMonth(currentDate.getMonth() + 1); renderCalendar(); };

// ==========================================
// 8. REMINDERS (VOICE, VIBRATION, RINGING, POP-UP)
// ==========================================
let notifiedEvents = new Set();

setInterval(() => {
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const events = DB.getEvents();
    events.forEach(ev => {
        if (ev.date === todayStr && ev.time === currentTime && !notifiedEvents.has(ev.id)) {
            notifiedEvents.add(ev.id);
            triggerReminder(ev);
        }
    });
}, 30000); // Checks every 30 seconds

function triggerReminder(ev) {
    const title = currentLang === 'ar' && ev.titleAr ? ev.titleAr : ev.titleEn;
    const msg = currentLang === 'ar' ? `تذكير: لديك موعد ${title}` : `Reminder: You have an appointment for ${title}`;
    
    // 1. Text Notification (System)
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification("TimeKeeper", { body: msg });
    }

    // 2. On-Screen Toast Alert (in case app is open)
    el.toast.textContent = msg;
    el.toast.hidden = false;
    setTimeout(() => { el.toast.hidden = true; }, 8000); // hide after 8 seconds

    // 3. Vibration (Phone Ringing feel)
    if ('vibrate' in navigator) {
        navigator.vibrate([500, 200, 500, 200, 500]); // Vibrate pattern
    }

    // 4. Ringing Sound (Web Audio API)
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        oscillator.type = 'sine';
        oscillator.frequency.value = 800; // Ringing frequency
        gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1);
        
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 1); // Ring for 1 second
    } catch (e) { console.log("Audio not supported", e); }

    // 5. Voice Reminder
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(msg);
        utterance.lang = currentLang === 'ar' ? 'ar-SA' : 'en-US';
        window.speechSynthesis.speak(utterance);
    }
}

document.getElementById('notifBtn').onclick = () => {
    if ('Notification' in window) {
        Notification.requestPermission().then(perm => {
            if(perm === 'granted') alert("Notifications enabled!");
        });
    }
};

// Test Button Trigger
document.getElementById('testBtn').onclick = () => {
    triggerReminder({ titleEn: "Test Appointment", titleAr: "موعد تجريبي" });
};

// Initialize App
applyLanguage();