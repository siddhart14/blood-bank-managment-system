// patient_dashboard.js

// Global helpers 
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

class PatientDashboard {
    constructor() {
        this.apiUrl = '/patient-data/';
        this.refreshInterval = 5000; // 5 seconds
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadData();
        this.startAutoRefresh();
        this.showLoading(false);
        this.loadNotifications();
        setInterval(() => this.loadNotifications(), 10000); 
    }

    async loadProfile() {
        try {
            const response = await fetch('/patient/profile-data/');
            const data = await response.json();
            
            document.getElementById("profileName").textContent = data.name || "";
            document.getElementById("profileEmail").textContent = data.email || "";
            document.getElementById("profileBlood").textContent = data.blood_group || "";
            document.getElementById("profileCity").textContent = data.city || "";
            document.getElementById("profilePhone").textContent = data.phone || "";
        } catch (error) {
            console.error("Profile load error:", error);
        }
    }

    bindEvents() {
        // Menu toggle
        document.getElementById('menuToggle').addEventListener('click', () => this.toggleSidebar());

        // Form submission
        document.getElementById('bloodRequestForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.submitBloodRequest(e.target);
        });

        // Navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                this.handleNavigation(item);
            });
        });

        // Modal/Forms
        const profileForm = document.getElementById("profileEditForm");
        if (profileForm) {
            profileForm.addEventListener("submit", (e) => {
                e.preventDefault();
                this.updateProfile();
            });
        }

        const passwordForm = document.getElementById("changePasswordForm");
        if (passwordForm) {
            passwordForm.addEventListener("submit", (e) => {
                e.preventDefault();
                this.changePassword();
            });
        }

        // Notification toggle
        const notifBtn = document.getElementById('notifBtn');
        if(notifBtn) {
            notifBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const dropdown = document.getElementById('notifDropdown');
                dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
            });
        }

        document.addEventListener('click', () => {
            const dropdown = document.getElementById('notifDropdown');
            if(dropdown) dropdown.style.display = 'none';
        });
    }

    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        const mainContent = document.querySelector('.main-content');
        if (window.innerWidth <= 1024) {
            sidebar.classList.toggle('mobile-open');
        } else {
            sidebar.classList.toggle('collapsed');
            mainContent.classList.toggle('sidebar-collapsed');
        }
    }

    handleNavigation(item) {
        document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');
        
        const page = item.dataset.page;
        switch(page) {
            case 'dashboard': this.showDashboard(); break;
            case 'requests': this.showRequestsPage(); break;
            case 'profile': this.showProfile(); break;
            case 'password': this.showChangePassword(); break;
            case 'logout':
                if (confirm("Are you sure you want to logout?")) {
                    window.location.href = "/patient/logout/";
                }
                break;
        }
    }

    async loadData() {
        try {
            const response = await fetch(this.apiUrl);
            const data = await response.json();
            this.updateStats(data);
            this.updateRequestsList(data.requests);
            this.updateBloodStock(data.blood);
        } catch (error) {
            console.error('Error loading data:', error);
        }
    }

    updateStats(data) {
        document.getElementById('totalRequests').textContent = data.total_requests || 0;
        document.getElementById('pendingRequests').textContent = data.pending_requests || 0;
        document.getElementById('acceptedRequests').textContent = data.accepted_requests || 0;
        document.getElementById('rewardPoints').textContent = data.reward_points || 0;
        document.getElementById('nextEligible').textContent = data.next_eligible || '-';
    }

    updateRequestsList(requests) {
        const container = document.getElementById('requestsList');
        if (!requests || requests.length === 0) {
            container.innerHTML = '<div class="loading">No requests found</div>';
            return;
        }

        container.innerHTML = requests.map(request => `
            <div class="request-item">
                <div class="request-info">
                    <div class="blood-group">${request.blood_group}</div>
                    <div class="city">${request.city}</div>
                </div>
                <span class="status-badge status-${request.status.toLowerCase()}">
                    ${request.status}
                </span>
            </div>
        `).join('');
    }

    updateBloodStock(blood) {
        const container = document.getElementById('bloodStocks');
        if (!blood || blood.length === 0) {
            container.innerHTML = '<div class="loading">No stock data available</div>';
            return;
        }

        container.innerHTML = blood.map(stock => {
            const levelClass = stock.units <= 10 ? 'low' : (stock.units <= 30 ? 'medium' : 'high');
            return `
                <div class="stock-item">
                    <div class="stock-header">
                        <div class="stock-group">${stock.blood_group}</div>
                        <div class="stock-level">${stock.units} units</div>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill progress-${levelClass}" 
                             style="width: ${Math.min((stock.units / 50) * 100, 100)}%"></div>
                    </div>
                </div>
            `;
        }).join('');
    }

    async submitBloodRequest(form) {
        const formData = new FormData(form);
        const data = Object.fromEntries(formData);
        
        try {
            this.showLoading(true);
            const response = await fetch('/submit-request/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'X-CSRFToken': getCookie('csrftoken')
                },
                body: new URLSearchParams(formData)
            });

            this.showToast('Blood request submitted successfully!', 'success');
            form.reset();
            this.hideRequestForm();
            this.loadData();
        } catch (error) {
            this.showToast('Failed to submit request.', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    loadNotifications() {
        fetch('/get-notifications/')
        .then(res => res.json())
        .then(data => {
            const countElem = document.getElementById("notifCount");
            const listElem = document.getElementById("notifList");
            
            if (data.notifications.length === 0) {
                listElem.innerHTML = `<div style="padding: 20px; text-align: center; color: rgba(255,255,255,0.5); font-size: 13px;">No new notifications</div>`;
                countElem.style.display = "none";
                return;
            }

            countElem.style.display = "block";
            countElem.innerText = data.notifications.length;
            
            listElem.innerHTML = data.notifications.map(n => `
                <div class="notif-item" style="padding: 12px; border-bottom: 1px solid rgba(255,255,255,0.05); display: flex; gap: 10px; align-items: start;">
                    <div style="background: rgba(255, 71, 87, 0.1); color: #ff4757; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-size: 10px;">
                        <i class="fas fa-bell"></i>
                    </div>
                    <div style="flex: 1;">
                        <p style="margin: 0; font-size: 12px; color: rgba(255,255,255,0.9); line-height: 1.4;">${n.message}</p>
                        <small style="color: rgba(255,255,255,0.4); font-size: 10px;">${n.time}</small>
                    </div>
                    <button onclick="window.dashboard.markRead(${n.id}, event)" style="background:none; border:none; color:rgba(255,255,255,0.2); cursor:pointer;">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `).join('');
        });
    }

    markRead(id, e) {
        if(e) e.stopPropagation();
        fetch('/mark-notification-read/', {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-CSRFToken": getCookie('csrftoken')
            },
            body: JSON.stringify({ id: id })
        }).then(() => this.loadNotifications());
    }

    markAllRead(e) {
        if(e) e.stopPropagation();
        fetch('/mark-all-notifications-read/', {
            method: "POST",
            headers: { "X-CSRFToken": getCookie('csrftoken') }
        }).then(() => this.loadNotifications());
    }

    showLoading(show = true) {
        const overlay = document.getElementById('loadingOverlay');
        if(overlay) overlay.classList.toggle('show', show);
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        const toastMessage = document.getElementById('toastMessage');
        if(toast) {
            toastMessage.textContent = message;
            toast.className = `toast show ${type}`;
            setTimeout(() => toast.classList.remove('show'), 4000);
        }
    }

    hideAllSections() {
        ["requestForm", "bloodAvailability", "myRequestsSection", "statsGrid", "requestsList", "profileSection", "password"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = "none";
        });
    }

    showDashboard() { this.hideAllSections(); document.getElementById("statsGrid").style.display = "grid"; document.getElementById("requestsList").style.display = "block"; }
    showRequestsPage() { this.hideAllSections(); const section = document.getElementById("myRequestsSection"); if (section) section.style.display = "block"; }
    showProfile() { this.hideAllSections(); const section = document.getElementById("profileSection"); if (section) { section.style.display = "block"; this.loadProfile(); } }
    showChangePassword() { this.hideAllSections(); const section = document.getElementById("password"); if (section) section.style.display = "block"; }

    showRequestForm() { document.getElementById('requestForm').style.display = 'block'; document.getElementById('requestForm').scrollIntoView({ behavior: 'smooth' }); }
    hideRequestForm() { document.getElementById('requestForm').style.display = 'none'; }
    showBloodAvailability() { document.getElementById('bloodAvailability').style.display = 'block'; document.getElementById('bloodAvailability').scrollIntoView({ behavior: 'smooth' }); }

    async updateProfile() {
        const data = {
            name: document.getElementById("editName").value,
            email: document.getElementById("editEmail").value,
            blood_group: document.getElementById("editBlood").value,
            city: document.getElementById("editCity").value,
            phone: document.getElementById("editPhone").value,
        };
        const response = await fetch('/patient/update-profile/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
            body: JSON.stringify(data)
        });
        if (response.ok) { this.showToast("Profile updated!", "success"); toggleEditProfile(); this.loadProfile(); }
    }

    async changePassword() {
        const current_password = document.getElementById("current_password").value;
        const new_password = document.getElementById("new_password").value;
        const confirm_password = document.getElementById("confirm_password").value;
        const msg = document.getElementById("passwordMessage");

        if (new_password !== confirm_password) {
            msg.innerText = "Passwords do not match!";
            msg.className = "cp-message error";
            return;
        }

        const response = await fetch('/patient/change-password/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
            body: JSON.stringify({ current_password, new_password })
        });
        const result = await response.json();
        msg.innerText = result.message;
        if (result.success) {
            msg.className = "cp-message success";
            this.showToast("Password updated!", "success");
            document.getElementById("changePasswordForm").reset();
        } else {
            msg.className = "cp-message error";
        }
    }

    startAutoRefresh() { setInterval(() => this.loadData(), this.refreshInterval); }
}

// Global functions for onclick
function toggleEditProfile() {
    const view = document.getElementById("profileView");
    const form = document.getElementById("profileEditForm");
    if (form.style.display === "none") {
        document.getElementById("editName").value = document.getElementById("profileName").textContent;
        document.getElementById("editEmail").value = document.getElementById("profileEmail").textContent;
        document.getElementById("editBlood").value = document.getElementById("profileBlood").textContent;
        document.getElementById("editCity").value = document.getElementById("profileCity").textContent;
        document.getElementById("editPhone").value = document.getElementById("profilePhone").textContent;
        view.style.display = "none"; form.style.display = "block";
    } else {
        view.style.display = "block"; form.style.display = "none";
    }
}

function showRequestForm() { window.dashboard.showRequestForm(); }
function hideRequestForm() { window.dashboard.hideRequestForm(); }
function showBloodAvailability() { window.dashboard.showBloodAvailability(); }
function markAllRead(e) { window.dashboard.markAllRead(e); }

function togglePassword(fieldId, icon) {
    const input = document.getElementById(fieldId);
    if (input.type === "password") {
        input.type = "text";
        icon.classList.remove("fa-eye"); icon.classList.add("fa-eye-slash");
    } else {
        input.type = "password";
        icon.classList.remove("fa-eye-slash"); icon.classList.add("fa-eye");
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new PatientDashboard();
});
