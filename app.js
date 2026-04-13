// Global state to store session data
const state = {
    patientName: '',
    vitals: {
        temperature: 37.0,
        heartRate: 75
    },
    records: [
        { date: new Date(Date.now() - 86400000).toLocaleString(), temp: 37.1, hr: 80, isEmergency: false },
        { date: new Date(Date.now() - 172800000).toLocaleString(), temp: 36.8, hr: 72, isEmergency: false }
    ],
    consultationActive: false,
    isRegistered: false
};

// Navigation logic (Simple SPA router with history)
let navHistory = [];

function navigateTo(screenId, isBack = false) {
    if (!isBack && state.isRegistered) {
        const currentActive = document.querySelector('.screen.active');
        if (currentActive && currentActive.id !== 'screen-register' && currentActive.id !== 'screen-family') {
            navHistory.push(currentActive.id.replace('screen-', ''));
        }
    }

    // Hide all screens
    const screens = document.querySelectorAll('.screen');
    screens.forEach(screen => {
        screen.classList.remove('active');
    });

    // Show selected screen
    const targetScreen = document.getElementById(`screen-${screenId}`);
    if (targetScreen) {
        targetScreen.classList.remove('active');
        void targetScreen.offsetWidth; 
        targetScreen.classList.add('active');
    }

    // specific screen handlers
    if (screenId === 'records') {
        renderRecords();
    }

    // Update bottom tab active states
    if (state.isRegistered) {
        document.querySelectorAll('.tab-item').forEach(tab => tab.classList.remove('active'));
        
        // map specific subpages to their active main tab if needed
        let activeTabId = screenId;
        if(screenId === 'emergency' || screenId === 'records' || screenId === 'status') activeTabId = 'dashboard';
        
        const targetTab = document.getElementById(`tab-${activeTabId}`);
        if(targetTab) {
            targetTab.classList.add('active');
        }
    }
}

function goBack() {
    if (navHistory.length > 0) {
        const prevScreen = navHistory.pop();
        navigateTo(prevScreen, true);
    } else {
        if(state.isRegistered) {
            navigateTo('dashboard', true);
        }
    }
}

// 1. Setup Registration
function goToFamilyDetails() {
    const nameInput = document.getElementById('patient-name').value;
    if (nameInput.trim() === '') {
        showToast('Please enter a user name', 'warning');
        return;
    }
    state.patientName = nameInput;
    document.getElementById('dashboard-greeting').innerHTML = `<i class="fa-solid fa-user-check"></i> Hi, ${state.patientName}!`;
    navigateTo('family');
}

function finishRegistration() {
    const familyName = document.getElementById('family-name').value;
    if (familyName.trim() === '') {
        showToast('Please enter a family member name', 'warning');
        return;
    }
    
    // Set dispatch details on the Emergency Screen
    document.getElementById('disp-fam-name').textContent = familyName;
    document.getElementById('disp-fam-rel').textContent = document.getElementById('family-relation').value || 'Family';
    document.getElementById('disp-fam-contact').textContent = document.getElementById('family-contact').value || 'Not provided';
    
    state.isRegistered = true;
    navHistory = []; 
    
    // Unhide the navbars
    document.getElementById('main-navbar').style.display = 'flex';
    document.getElementById('bottom-navbar').style.display = 'flex';
    
    showToast('Setup Complete', 'success');
    navigateTo('dashboard');
}

// 2. Monitoring interactions
function updateValues() {
    const tempVal = parseFloat(document.getElementById('temp-slider').value);
    const hrVal = parseInt(document.getElementById('hr-slider').value);

    state.vitals.temperature = tempVal;
    state.vitals.heartRate = hrVal;

    document.getElementById('temp-display').textContent = `${tempVal.toFixed(1)}°C`;
    document.getElementById('hr-display').textContent = `${hrVal} bpm`;

    const tempFill = document.getElementById('temp-meter');
    if (tempFill) {
        const tempPct = ((tempVal - 35) / 7) * 100;
        tempFill.style.width = `${Math.max(0, Math.min(100, tempPct))}%`;
        tempFill.style.background = tempVal > 38.5 ? 'var(--danger)' : 'var(--accent)';
    }

    const hrFill = document.getElementById('hr-meter');
    if (hrFill) {
        const hrPct = ((hrVal - 50) / 100) * 100;
        hrFill.style.width = `${Math.max(0, Math.min(100, hrPct))}%`;
        hrFill.style.background = hrVal > 115 ? 'var(--danger)' : 'var(--accent)';
    }
}

// 3. Status Evaluation
function checkHealthStatus() {
    const { temperature, heartRate } = state.vitals;
    
    const isEmergency = (temperature > 38.5) || (heartRate > 115);
    
    state.records.unshift({
        date: new Date().toLocaleString(),
        temp: temperature,
        hr: heartRate,
        isEmergency: isEmergency
    });

    const card = document.getElementById('status-card');
    const icon = document.getElementById('status-icon');
    const title = document.getElementById('status-title');
    const msg = document.getElementById('status-message');
    const vals = document.getElementById('status-values');
    const consultBtn = document.getElementById('btn-consult');

    vals.innerHTML = `
        <div class="val-item">
            <span class="val-lbl">Body Temp</span>
            <span class="val-num ${isEmergency ? 'txt-red' : ''}">${temperature.toFixed(1)}°C</span>
        </div>
        <div class="val-item">
            <span class="val-lbl">Heart Rate</span>
            <span class="val-num ${isEmergency ? 'txt-red' : ''}">${heartRate} bpm</span>
        </div>
    `;

    if (isEmergency) {
        card.className = "card status-card status-emergency";
        icon.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i>';
        title.textContent = "ATTENTION REQUIRED";
        msg.innerHTML = "Parameters exceed normal bounds. Alert activated.";
        consultBtn.innerHTML = '<i class="fa-solid fa-user-doctor"></i> Connect Urgent Care';
        showToast("Threshold crossed", "danger");
    } else {
        card.className = "card status-card status-normal";
        icon.innerHTML = '<i class="fa-solid fa-check"></i>';
        title.textContent = "VITALS STABLE";
        msg.innerHTML = "All parameters are within healthy thresholds.";
        consultBtn.innerHTML = '<i class="fa-solid fa-user-doctor"></i> Setup Routine Visit';
    }

    navigateTo('status');
}

// 4. Consultation feature
function startConsultation() {
    if (state.consultationActive) return;
    state.consultationActive = true;
    
    const msgBox = document.getElementById('consultation-status-msg');
    msgBox.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Establishing secure network...';
    
    setTimeout(() => {
        msgBox.innerHTML = '<i class="fa-solid fa-link txt-green" style="margin-right:0.5rem;"></i> Relay Connected';
        document.querySelector('.doctor-avatar').style.color = 'var(--accent)';
        
        const actionsDiv = document.getElementById('consultation-actions');
        actionsDiv.innerHTML = `
            <button class="btn btn-large btn-primary ripple" style="background: var(--danger);" onclick="endConsultation()">
                <i class="fa-solid fa-phone-slash"></i> Terminate Call
            </button>
        `;
        initRipples(); // re-init on new button
    }, 2000);
}

function endConsultation() {
    state.consultationActive = false;
    const msgBox = document.getElementById('consultation-status-msg');
    msgBox.innerHTML = 'Ready to connect...';
    document.querySelector('.doctor-avatar').style.color = 'var(--surface2)';
    
    const actionsDiv = document.getElementById('consultation-actions');
    actionsDiv.innerHTML = `
        <button class="btn btn-primary btn-large ripple" onclick="startConsultation()" style="background: linear-gradient(135deg, var(--accent3), #0d9488);">
            <i class="fa-solid fa-video"></i> Initulate Call Server
        </button>
    `;
    showToast("Call ended", "success");
    initRipples();
    navigateTo('dashboard');
}

// 5. Records Screen feature
function renderRecords() {
    const list = document.getElementById('records-list');
    list.innerHTML = '';

    if (state.records.length === 0) {
        list.innerHTML = '<p style="text-align:center;color:var(--text3)">No history found.</p>';
        return;
    }

    state.records.forEach(record => {
        const statusBadge = record.isEmergency 
            ? '<span class="record-status status-badge-emergency">Review Required</span>'
            : '<span class="record-status status-badge-normal">Stable</span>';

        // Keep a neat list display
        const itemHTML = `
            <div class="record-item">
                <div>
                    <div class="record-date"><i class="fa-regular fa-calendar"></i> ${record.date}</div>
                    <div class="record-stats">T: ${record.temp.toFixed(1)}°C <span style="margin: 0 4px; color:var(--border2)">|</span> HR: ${record.hr}</div>
                </div>
                <div>
                    ${statusBadge}
                </div>
            </div>
        `;
        list.innerHTML += itemHTML;
    });
}

// Utility: Toast notifications
function showToast(message, type = 'primary') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    
    let icon = '<i class="fa-solid fa-circle-info"></i>';
    if (type === 'danger') icon = '<i class="fa-solid fa-triangle-exclamation"></i>';
    if (type === 'success') icon = '<i class="fa-solid fa-check"></i>';
    if (type === 'warning') icon = '<i class="fa-solid fa-bell"></i>';

    toast.className = `toast t-${type}`;
    let titleHtml = "";
    if(type === 'danger') titleHtml = '<div class="toast-title">System Alert</div>';
    if(type === 'warning') titleHtml = '<div class="toast-title">Notice</div>';
    if(type === 'success') titleHtml = '<div class="toast-title">Success</div>';
    if(type === 'primary') titleHtml = '<div class="toast-title">Notification</div>';

    toast.innerHTML = `
        <div class="toast-ico">${icon}</div>
        <div class="toast-body">
            ${titleHtml}
            <div class="toast-msg">${message}</div>
        </div>
    `;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('fadeOut');
        setTimeout(() => toast.remove(), 400);
    }, 3000);
}

// Ripple Effect System
function createRipple(event) {
    const button = event.currentTarget;
    const circle = document.createElement("span");
    const diameter = Math.max(button.clientWidth, button.clientHeight);
    const radius = diameter / 2;

    const rect = button.getBoundingClientRect();
    
    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${event.clientX - rect.left - radius}px`;
    circle.style.top = `${event.clientY - rect.top - radius}px`;
    circle.classList.add("ripple-span");

    // Remove old ripples
    const ripple = button.getElementsByClassName("ripple-span")[0];
    if (ripple) {
        ripple.remove();
    }

    button.appendChild(circle);
}

function initRipples() {
    const buttons = document.querySelectorAll('.ripple, .ripple-nav');
    buttons.forEach(btn => {
        btn.removeEventListener('click', createRipple); // avoid dups
        btn.addEventListener('click', createRipple);
    });
}

// Theme Toggle logic
function toggleTheme() {
    const html = document.documentElement;
    const moon = document.getElementById('theme-moon');
    const sun = document.getElementById('theme-sun');
    
    if (html.getAttribute('data-theme') === 'light') {
        html.setAttribute('data-theme', 'dark');
        moon.style.display = 'block';
        sun.style.display = 'none';
        showToast("Dark mode enabled", "success");
    } else {
        html.setAttribute('data-theme', 'light');
        moon.style.display = 'none';
        sun.style.display = 'block';
        showToast("Light mode enabled", "success");
    }
}

// Init
document.addEventListener('DOMContentLoaded', () => {
    updateValues(); // initialize the slider defaults
    initRipples();
});
