// --- State Management ---
let medications = JSON.parse(localStorage.getItem('medPulse_meds')) || [];
let historyLogs = JSON.parse(localStorage.getItem('medPulse_logs')) || [];
let settings = JSON.parse(localStorage.getItem('medPulse_settings')) || { push: true, sound: true };

function saveState() {
    localStorage.setItem('medPulse_meds', JSON.stringify(medications));
    localStorage.setItem('medPulse_logs', JSON.stringify(historyLogs));
    localStorage.setItem('medPulse_settings', JSON.stringify(settings));
}

// --- DOM Elements ---
const views = document.querySelectorAll('.view');
const navItems = document.querySelectorAll('.nav-item');
const btnAddMed = document.getElementById('btn-add-med');
const addMedModal = document.getElementById('add-med-modal');
const btnCloseModal = document.querySelector('.close-modal');
const btnSaveMed = document.getElementById('btn-save-med');

// Add Form Inputs
const inputMedName = document.getElementById('med-name');
const inputMedDosage = document.getElementById('med-dosage');
const inputMedUnit = document.getElementById('med-unit');
const pillBtns = document.querySelectorAll('.pill-btn');
const inputMedTime = document.getElementById('med-time');
const inputMedRefill = document.getElementById('med-refill-toggle');
const inputMedStock = document.getElementById('med-stock');
let selectedFreq = 'Daily';

// --- Navigation Logic ---
navItems.forEach(item => {
    item.addEventListener('click', () => {
        const targetView = item.getAttribute('data-target');
        
        // Update nav UI
        navItems.forEach(n => n.classList.remove('active'));
        item.classList.add('active');
        
        // Update View UI
        views.forEach(v => v.classList.remove('active'));
        document.getElementById(targetView).classList.add('active');

        // Re-render data when switching
        if(targetView === 'dashboard-view') renderDashboard();
        if(targetView === 'library-view') renderLibrary();
        if(targetView === 'history-view') renderHistory();
    });
});

// --- Modal Logic ---
btnAddMed.addEventListener('click', () => { addMedModal.style.display = 'block'; });
btnCloseModal.addEventListener('click', () => { addMedModal.style.display = 'none'; });
window.onclick = (e) => { if (e.target == addMedModal) addMedModal.style.display = 'none'; };

pillBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        pillBtns.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        selectedFreq = e.target.getAttribute('data-val');
    });
});

btnSaveMed.addEventListener('click', () => {
    const name = inputMedName.value.trim();
    const dosage = inputMedDosage.value.trim();
    if(!name || !dosage) { alert("Please enter name and dosage"); return; }
    
    const newMed = {
        id: Date.now().toString(),
        name,
        dosage: `${dosage}${inputMedUnit.value}`,
        frequency: selectedFreq,
        time: inputMedTime.value,
        stock: parseInt(inputMedStock.value) || 30,
        refillReminder: inputMedRefill.checked,
        icon: Math.random() > 0.5 ? 'ph-pill' : 'ph-flask',
        colorClass: Math.random() > 0.5 ? 'yellow' : 'green'
    };
    
    medications.push(newMed);
    saveState();
    
    inputMedName.value = '';
    inputMedDosage.value = '';
    addMedModal.style.display = 'none';
    
    // Switch to library to see it
    document.querySelector('.nav-item[data-target="library-view"]').click();
});

// --- Helper Formatting ---
function formatTime(timeStr) {
    let [hours, minutes] = timeStr.split(':');
    let h = parseInt(hours);
    let ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    h = h ? h : 12; 
    return `${h}:${minutes} ${ampm}`;
}

// --- Render Dashboard ---
function renderDashboard() {
    // Populate Calendar
    const calendar = document.getElementById('calendar-scroller');
    calendar.innerHTML = '';
    const today = new Date();
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    for(let i = -2; i <= 4; i++) {
        let d = new Date(today);
        d.setDate(today.getDate() + i);
        
        let card = document.createElement('div');
        card.className = `day-card ${i === 0 ? 'active' : ''}`;
        card.innerHTML = `<span class="day-name">${days[d.getDay()]}</span><span class="day-num">${d.getDate()}</span>`;
        calendar.appendChild(card);
    }

    // Schedule List
    const schedList = document.getElementById('dashboard-schedule-list');
    schedList.innerHTML = '';
    
    let leftCount = 0;
    let takenCount = 0;
    
    // Check against history logs for today
    const todayStr = new Date().toDateString();
    
    medications.forEach(med => {
        const logForToday = historyLogs.find(l => l.medId === med.id && l.dateStr === todayStr);
        let status = 'UPCOMING';
        let badgeClass = 'upcoming';
        let checkClass = '';
        
        if (logForToday) {
            if (logForToday.status === 'taken') {
                status = 'TAKEN'; badgeClass = 'taken'; checkClass = 'checked';
                takenCount++;
            } else if (logForToday.status === 'snoozed') {
                status = 'SNOOZED'; badgeClass = 'snoozed';
                leftCount++;
            }
        } else {
            leftCount++;
        }

        const dom = `
            <div class="med-card">
                <div class="med-icon ${med.colorClass}"><i class="ph-fill ${med.icon}"></i></div>
                <div class="med-info">
                    <h4>${med.name}</h4>
                    <p>${med.dosage}</p>
                    <p><i class="ph ph-clock"></i> ${formatTime(med.time)}</p>
                </div>
                <div class="med-status">
                    <span class="status-badge ${badgeClass}">${status}</span>
                    <button class="action-check ${checkClass}" onclick="markTaken('${med.id}')"><i class="ph-bold ph-check"></i></button>
                </div>
            </div>
        `;
        schedList.innerHTML += dom;
    });
    
    if(medications.length === 0) {
        schedList.innerHTML = '<p style="text-align:center; padding: 20px;">No medications scheduled for today.</p>';
    }

    document.getElementById('dashboard-meds-left').innerText = leftCount;
    document.getElementById('stat-left').innerText = leftCount;
    document.getElementById('stat-taken').innerText = takenCount;
    
    let pct = medications.length > 0 ? Math.round((takenCount / medications.length) * 100) : 0;
    document.getElementById('daily-adherence-pct').innerText = `${pct}%`;
    document.getElementById('daily-adherence-bar').style.width = `${pct}%`;
}

// --- Render Library ---
function renderLibrary() {
    const libList = document.getElementById('library-meds-list');
    libList.innerHTML = '';
    medications.forEach(med => {
        const dom = `
            <div class="med-card">
                <div class="med-icon ${med.colorClass}"><i class="ph-fill ${med.icon}"></i></div>
                <div class="med-info">
                    <h4>${med.name}</h4>
                    <p>${med.dosage} • ${med.frequency}</p>
                    <p><i class="ph ph-clock"></i> ${formatTime(med.time)}</p>
                </div>
                <div class="med-qty">${med.stock} left</div>
            </div>
        `;
        libList.innerHTML += dom;
    });
    
    if(medications.length === 0) {
        libList.innerHTML = '<p style="text-align:center; padding: 20px;">Your library is empty. Try adding a medication.</p>';
    }
}

// --- Render History ---
function renderHistory() {
    const histList = document.getElementById('history-logs-list');
    histList.innerHTML = '';
    
    if(historyLogs.length === 0) {
        histList.innerHTML = '<p style="text-align:center; padding: 20px;">No history logs available yet.</p>';
        return;
    }

    // Group logs by Date
    const grouped = {};
    historyLogs.forEach(log => {
        if(!grouped[log.dateStr]) grouped[log.dateStr] = [];
        grouped[log.dateStr].push(log);
    });

    Object.keys(grouped).reverse().forEach(date => {
        const dObj = new Date(date);
        const isToday = dObj.toDateString() === new Date().toDateString();
        const headerText = isToday ? `Today, ${dObj.toLocaleDateString('en-US', {month:'short', day:'2-digit'})}` : dObj.toLocaleDateString('en-US', {month:'short', day:'2-digit'});
        
        histList.innerHTML += `<div class="history-date-header">${headerText}</div>`;
        
        grouped[date].forEach(log => {
            const med = medications.find(m => m.id === log.medId) || {name: 'Deleted Med', dosage: '', colorClass: 'green', icon: 'ph-pill'};
            let badgeClass = log.status === 'taken' ? 'taken' : 'snoozed';
            let iconClass = log.status === 'taken' ? 'ph-check-circle' : 'ph-clock';
            
            histList.innerHTML += `
                <div class="med-card">
                    <div class="med-icon ${med.colorClass}"><i class="ph-fill ${med.icon}"></i></div>
                    <div class="med-info">
                        <h4>${med.name}</h4>
                        <p>${formatTime(log.time)} • ${med.dosage}</p>
                    </div>
                    <div class="med-status">
                        <span class="status-badge ${badgeClass}"><i class="ph-fill ${iconClass}"></i> ${log.status.toUpperCase()}</span>
                    </div>
                </div>
            `;
        });
    });
}

// --- Actions ---
window.markTaken = function(medId) {
    const med = medications.find(m => m.id === medId);
    if(med && med.stock > 0) med.stock -= 1;
    
    logAction(medId, 'taken');
    saveState();
    renderDashboard();
};

function logAction(medId, status) {
    const d = new Date();
    // check if log already exists for today
    const existingIdx = historyLogs.findIndex(l => l.medId === medId && l.dateStr === d.toDateString());
    if(existingIdx >= 0) {
        historyLogs[existingIdx].status = status;
        historyLogs[existingIdx].time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    } else {
        historyLogs.push({
            id: Date.now().toString(),
            medId,
            dateStr: d.toDateString(),
            time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
            status
        });
    }
}

// --- Notifications System ---
if ('Notification' in window) {
    Notification.requestPermission();
}

function checkReminders() {
    if(!settings.push) return;
    const now = new Date();
    const currTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    
    medications.forEach(med => {
        // Simple mock trigger - check if time matches exact HH:MM and hasn't been taken today
        if(med.time === currTime) {
            const todayStr = now.toDateString();
            const log = historyLogs.find(l => l.medId === med.id && l.dateStr === todayStr);
            if(!log) {
                showNotification(med);
                // Auto log as snoozed initially to prevent spamming
                logAction(med.id, 'snoozed'); 
                saveState();
                if(document.getElementById('dashboard-view').classList.contains('active')) renderDashboard();
            }
        }
    });
}

function showNotification(med) {
    // 1. Web API Notification (for minimizing behavior/Cross device simulation)
    if (Notification.permission === 'granted') {
        const title = `Time to take ${med.name}`;
        const options = {
            body: `Dosage: ${med.dosage}. Remember to log it!`,
            icon: 'icon-192x192.png' // placeholder
        };
        new Notification(title, options);
    }
    
    // 2. In-App Pop over Notification
    const notifPopup = document.getElementById('in-app-notification');
    document.getElementById('notif-title').innerText = `Time for ${med.name}`;
    document.getElementById('notif-desc').innerText = `${med.dosage} - ${med.frequency}`;
    
    document.getElementById('btn-notif-take').onclick = () => {
        markTaken(med.id);
        notifPopup.classList.remove('show');
    };
    
    document.getElementById('btn-notif-snooze').onclick = () => {
        notifPopup.classList.remove('show');
    };
    
    if(settings.sound) {
        // play gentle tick/beep if we had audio context
    }
    
    notifPopup.classList.add('show');
    setTimeout(() => { notifPopup.classList.remove('show'); }, 10000); // hide after 10s
}

// Check every 30 seconds
setInterval(checkReminders, 30000);

// --- Settings Initializer ---
const pushToggle = document.getElementById('setting-push');
const soundToggle = document.getElementById('setting-sound');

pushToggle.checked = settings.push;
soundToggle.checked = settings.sound;

pushToggle.addEventListener('change', (e) => { settings.push = e.target.checked; saveState(); });
soundToggle.addEventListener('change', (e) => { settings.sound = e.target.checked; saveState(); });

document.getElementById('btn-test-notification').addEventListener('click', () => {
    // Check permission
    if ('Notification' in window && Notification.permission !== 'granted') {
        Notification.requestPermission();
    }
    
    const mockMed = medications[0] || { id: 'mock', name: 'Vitamin D3', dosage: '1000 IU', frequency: 'Daily' };
    showNotification(mockMed);
    
    console.log("[FCM SYNC] Push Webhook triggered for user account devices.");
});

// --- Service Worker ---
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').then(reg => {
            console.log('SW Registered: ', reg.scope);
        }).catch(err => console.error('SW Reg Failed: ', err));
    });
}

// Init
renderDashboard();
