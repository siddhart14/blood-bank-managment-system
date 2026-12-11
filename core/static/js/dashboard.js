console.log("JS running");
/* ========================================
   BLOOD BANK ADMIN DASHBOARD - JAVASCRIPT
   ======================================== */

// ==================== DOM ELEMENTS ====================
const sidebar = document.getElementById('sidebar');
const menuToggle = document.getElementById('menuToggle');
const navItems = document.querySelectorAll('.nav-item');
const sections = document.querySelectorAll('.section');
const selectAllCheckbox = document.querySelector('.select-all');
const rowCheckboxes = document.querySelectorAll('.row-checkbox');

// ==================== SIDEBAR TOGGLE ====================
if(menuToggle){

menuToggle.addEventListener('click', () => {
    sidebar.classList.toggle('collapsed');
    // Save state to localStorage
    localStorage.setItem('sidebarCollapsed', sidebar.classList.contains('collapsed'));
});
}

// Load sidebar state
if (localStorage.getItem('sidebarCollapsed') === 'true') {
    sidebar.classList.add('collapsed');
}

// ==================== NAVIGATION ====================
navItems.forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        const sectionId = item.getAttribute('data-section');
        
        if (sectionId === 'logout') {
            showLogoutConfirmation();
            return;
        }
        
        // Update active nav item
        navItems.forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');
        
        // Show corresponding section
        sections.forEach(section => {
            section.classList.remove('active');
            if (section.id === sectionId) {
                section.classList.add('active');
            }
        });
        
        // Close sidebar on mobile
        if (window.innerWidth < 992) {
            sidebar.classList.remove('expanded');
        }
    });
});

// ==================== NOTIFICATION SYSTEM ====================
let lastCount = 0;

function loadNotifications() {
    fetch('/get-notifications/')
    .then(res => res.json())
    .then(data => {

        const count = document.getElementById("notifCount");
        const list = document.getElementById("notifList");

        if (data.notifications.length === 0) {
            list.innerHTML = `<div style="padding: 20px; text-align: center; color: #999;">No new notifications</div>`;
            count.innerText = "0";
            count.style.display = "none";
            return;
        }

        count.style.display = "block";
        count.innerText = data.notifications.length;
        list.innerHTML = "";

        if (data.notifications.length > lastCount) {
            let latest = data.notifications[0];
            showToast("info", latest.message);
        }

        lastCount = data.notifications.length;

        data.notifications.forEach(n => {

            let div = document.createElement("div");
            div.className = "notif-item";
            div.innerHTML = `
                <div style="display: flex; gap: 10px; align-items: start;">
                    <div style="background: #ffe5e7; color: #e63946; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                        <i class="fas fa-bell" style="font-size: 12px;"></i>
                    </div>
                    <div>
                        <p style="margin: 0; font-size: 13px; color: #333;">${n.message}</p>
                        <small style="color: #999; font-size: 11px;">${n.time}</small>
                    </div>
                </div>
            `;
            div.style.padding = "12px 15px";
            div.style.cursor = "pointer";
            div.style.borderBottom = "1px solid #f0f0f0";
            div.style.transition = "background 0.2s";

            div.addEventListener("mouseenter", () => div.style.background = "#f8f9fa");
            div.addEventListener("mouseleave", () => div.style.background = "transparent");

            div.addEventListener("click", function () {
                fetch('/mark-notification-read/', {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "X-CSRFToken": document.querySelector('[name=csrfmiddlewaretoken]')?.value
                    },
                    body: JSON.stringify({ id: n.id })
                }).then(() => loadNotifications());
            });

            list.appendChild(div);
        });

    });
}

function markAllRead() {
    fetch('/mark-all-notifications-read/', {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": document.querySelector('[name=csrfmiddlewaretoken]')?.value
        }
    }).then(() => loadNotifications());
}

function showToast(message) {
    const toast = document.createElement("div");

    toast.innerText = "🔔 " + message;

    toast.style.position = "fixed";
    toast.style.bottom = "20px";
    toast.style.right = "20px";
    toast.style.background = "#25D366";
    toast.style.color = "#fff";
    toast.style.padding = "10px 15px";
    toast.style.borderRadius = "8px";
    toast.style.boxShadow = "0 4px 10px rgba(0,0,0,0.2)";
    toast.style.zIndex = "9999";

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// ✅ IMPORTANT
loadNotifications();
setInterval(loadNotifications, 5000);

// ==================== NOTIFICATION TOGGLE ====================
const notifBtn = document.getElementById('notifBtn');
const notifDropdown = document.getElementById('notifDropdown');

if (notifBtn && notifDropdown) {
    notifBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isVisible = notifDropdown.style.display === 'block';
        notifDropdown.style.display = isVisible ? 'none' : 'block';
    });

    window.addEventListener('click', (e) => {
        if (!notifBtn.contains(e.target) && !notifDropdown.contains(e.target)) {
            notifDropdown.style.display = 'none';
        }
    });
}
// ==================== MODAL FUNCTIONS ====================
function openModal(modalType, data = null) {
    let modalContent = '';
    
    switch(modalType) {
        case 'addBloodGroup':
            modalContent = getAddBloodGroupModal();
            break;
        case 'editBloodGroup':
            modalContent = getEditBloodGroupModal(data);
            break;
        case 'addDonor':
            modalContent = getAddDonorModal();
            break;
        case 'editDonor':
            modalContent = getEditDonorModal(data);
            break;
        case 'viewDonor':
            modalContent = getViewDonorModal(data);
            break;
        case 'viewQuery':
            modalContent = getViewQueryModal(data);
            break;
        case 'viewRequest':
            modalContent = getViewRequestModal(data);
            break;
        case 'generateReport':
            modalContent = getReportModal();
            break;
        case 'editProfile':
            modalContent = getEditProfileModal();
            break;
        case 'changePassword':
            modalContent = getChangePasswordModal();
            break;
        case 'recoverPassword':
            modalContent = getRecoverPasswordModal();
            break;
        default:
            modalContent = '<p>Modal not found</p>';
    }
    
    Swal.fire({
        html: modalContent,
        showCloseButton: true,
        showConfirmButton: false,
        width: '600px',
        didOpen: () => {
            initializeFormListeners();
        }
    });
}

// ==================== MODAL TEMPLATES ====================
function getAddBloodGroupModal() {
    return `
        <div class="custom-modal">
            <div class="modal-header-custom">
                <h3><i class="fas fa-plus-circle" style="color: #e63946;"></i> Add New Blood Group</h3>
            </div>
            <form id="addBloodGroupForm" class="modal-form">
                <div class="form-row">
                    <div class="form-group">
                        <label>Blood Group Name</label>
                        <select name="bloodGroup" required>
                            <option value="">Select Blood Group</option>
                            <option value="A+">A+</option>
                            <option value="A-">A-</option>
                            <option value="B+">B+</option>
                            <option value="B-">B-</option>
                            <option value="AB+">AB+</option>
                            <option value="AB-">AB-</option>
                            <option value="O+">O+</option>
                            <option value="O-">O-</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Initial Stock (Units)</label>
                        <input type="number" name="stock" min="0" placeholder="0" required>
                    </div>
                </div>
                <div class="form-group">
                    <label>Description</label>
                    <textarea name="description" rows="3" placeholder="Enter description..."></textarea>
                </div>
                <div class="form-group">
                    <label>Status</label>
                    <select name="status">
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                    </select>
                </div>
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" onclick="Swal.close()">Cancel</button>
                    <button type="submit" class="btn btn-primary"><i class="fas fa-save"></i> Save Blood Group</button>
                </div>
            </form>
        </div>
    `;
}

function getEditBloodGroupModal(bloodGroup) {
    return `
        <div class="custom-modal">
            <div class="modal-header-custom">
                <h3><i class="fas fa-edit" style="color: #457b9d;"></i> Edit Blood Group: ${bloodGroup}</h3>
            </div>
            <form id="editBloodGroupForm" class="modal-form">
                <input type="hidden" name="bloodGroup" value="${bloodGroup}">
                <div class="form-row">
                    <div class="form-group">
                        <label>Blood Group</label>
                        <input type="text" value="${bloodGroup}" disabled>
                    </div>
                    <div class="form-group">
                        <label>Current Stock (Units)</label>
                        <input type="number" name="stock" min="0" value="15" required>
                    </div>
                </div>
                <div class="form-group">
                    <label>Add/Remove Stock</label>
                    <div class="stock-adjust">
                        <button type="button" class="stock-btn minus" onclick="adjustStock(-1)">-</button>
                        <input type="number" id="stockAdjust" value="0" min="-100" max="100">
                        <button type="button" class="stock-btn plus" onclick="adjustStock(1)">+</button>
                    </div>
                </div>
                <div class="form-group">
                    <label>Status</label>
                    <select name="status">
                        <option value="active" selected>Active</option>
                        <option value="inactive">Inactive</option>
                    </select>
                </div>
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" onclick="Swal.close()">Cancel</button>
                    <button type="submit" class="btn btn-primary"><i class="fas fa-save"></i> Update</button>
                </div>
            </form>
        </div>
    `;
}

function getAddDonorModal() {
    return `
        <div class="custom-modal">
            <div class="modal-header-custom">
                <h3><i class="fas fa-user-plus" style="color: #2a9d8f;"></i> Add New Donor</h3>
            </div>
            <form id="addDonorForm" class="modal-form">
                <div class="form-row">
                    <div class="form-group">
                        <label>Full Name</label>
                        <input type="text" name="fullName" placeholder="Enter full name" required>
                    </div>
                    <div class="form-group">
                        <label>Email</label>
                        <input type="email" name="email" placeholder="Enter email" required>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Phone Number</label>
                        <input type="tel" name="phone" placeholder="Enter phone number" required>
                    </div>
                    <div class="form-group">
                        <label>Blood Group</label>
                        <select name="bloodGroup" required>
                            <option value="">Select</option>
                            <option value="A+">A+</option>
                            <option value="A-">A-</option>
                            <option value="B+">B+</option>
                            <option value="B-">B-</option>
                            <option value="AB+">AB+</option>
                            <option value="AB-">AB-</option>
                            <option value="O+">O+</option>
                            <option value="O-">O-</option>
                        </select>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Date of Birth</label>
                        <input type="date" name="dob" required>
                    </div>
                    <div class="form-group">
                        <label>Gender</label>
                        <select name="gender" required>
                            <option value="">Select</option>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="other">Other</option>
                        </select>
                    </div>
                </div>
                <div class="form-group">
                    <label>Address</label>
                    <textarea name="address" rows="2" placeholder="Enter address"></textarea>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>City</label>
                        <input type="text" name="city" placeholder="City">
                    </div>
                    <div class="form-group">
                        <label>State</label>
                        <input type="text" name="state" placeholder="State">
                    </div>
                </div>
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" onclick="Swal.close()">Cancel</button>
                    <button type="submit" class="btn btn-primary"><i class="fas fa-save"></i> Add Donor</button>
                </div>
            </form>
        </div>
    `;
}

function getEditDonorModal(donorName) {
    return `
        <div class="custom-modal">
            <div class="modal-header-custom">
                <h3><i class="fas fa-user-edit" style="color: #fb8500;"></i> Edit Donor: ${donorName}</h3>
            </div>
            <form id="editDonorForm" class="modal-form">
                <div class="form-row">
                    <div class="form-group">
                        <label>Full Name</label>
                        <input type="text" name="fullName" value="${donorName}" required>
                    </div>
                    <div class="form-group">
                        <label>Email</label>
                        <input type="email" name="email" value="donor@example.com" required>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Phone Number</label>
                        <input type="tel" name="phone" value="+91 98765 43210">
                    </div>
                    <div class="form-group">
                        <label>Blood Group</label>
                        <select name="bloodGroup">
                            <option value="A+">A+</option>
                            <option value="O+" selected>O+</option>
                            <option value="B+">B+</option>
                            <option value="AB+">AB+</option>
                        </select>
                    </div>
                </div>
                <div class="form-group">
                    <label>Status</label>
                    <select name="status">
                        <option value="active">Active</option>
                        <option value="hidden">Hidden</option>
                        <option value="inactive">Inactive</option>
                    </select>
                </div>
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" onclick="Swal.close()">Cancel</button>
                    <button type="submit" class="btn btn-primary"><i class="fas fa-save"></i> Update Donor</button>
                </div>
            </form>
        </div>
    `;
}

function getViewDonorModal(donorName) {
    return `
        <div class="custom-modal">
            <div class="modal-header-custom">
                <h3><i class="fas fa-user" style="color: #457b9d;"></i> Donor Details: ${donorName}</h3>
            </div>
            <div class="donor-details">
                <div class="donor-profile">
                    <img src="https://ui-avatars.com/api/?name=${donorName}&background=e63946&color=fff&size=100" alt="Donor">
                    <span class="blood-badge a-plus">A+</span>
                </div>
                <div class="detail-grid">
                    <div class="detail-item">
                        <label>Full Name</label>
                        <p>${donorName}</p>
                    </div>
                    <div class="detail-item">
                        <label>Email</label>
                        <p>donor@example.com</p>
                    </div>
                    <div class="detail-item">
                        <label>Phone</label>
                        <p>+91 98765 43210</p>
                    </div>
                    <div class="detail-item">
                        <label>Date of Birth</label>
                        <p>1990-05-15</p>
                    </div>
                    <div class="detail-item">
                        <label>Gender</label>
                        <p>Male</p>
                    </div>
                    <div class="detail-item">
                        <label>Blood Group</label>
                        <p><span class="blood-badge a-plus">A+</span></p>
                    </div>
                    <div class="detail-item">
                        <label>Address</label>
                        <p>123 Main Street, Mumbai, Maharashtra</p>
                    </div>
                    <div class="detail-item">
                        <label>Last Donation</label>
                        <p>2024-01-01</p>
                    </div>
                    <div class="detail-item">
                        <label>Total Donations</label>
                        <p>5</p>
                    </div>
                    <div class="detail-item">
                        <label>Status</label>
                        <p><span class="status-badge active">Active</span></p>
                    </div>
                </div>
            </div>
            <div class="modal-actions">
                <button type="button" class="btn btn-secondary" onclick="Swal.close()">Close</button>
                <button type="button" class="btn btn-primary" onclick="Swal.close(); openModal('editDonor', '${donorName}')">
                    <i class="fas fa-edit"></i> Edit
                </button>
            </div>
        </div>
    `;
}

function getViewQueryModal(queryId) {
    return `
        <div class="custom-modal">
            <div class="modal-header-custom">
                <h3><i class="fas fa-envelope-open" style="color: #2a9d8f;"></i> Query Details #${queryId}</h3>
            </div>
            <div class="query-details">
                <div class="detail-grid">
                    <div class="detail-item">
                        <label>Name</label>
                        <p>John Smith</p>
                    </div>
                    <div class="detail-item">
                        <label>Email</label>
                        <p>john.smith@email.com</p>
                    </div>
                    <div class="detail-item">
                        <label>Phone</label>
                        <p>+91 98765 43210</p>
                    </div>
                    <div class="detail-item">
                        <label>Subject</label>
                        <p>Donation Eligibility Query</p>
                    </div>
                    <div class="detail-item full-width">
                        <label>Message</label>
                        <p>I want to know if I am eligible to donate blood. I had a minor surgery 3 months ago. Can I donate now?</p>
                    </div>
                    <div class="detail-item">
                        <label>Received Date</label>
                        <p>2024-01-15</p>
                    </div>
                    <div class="detail-item">
                        <label>Status</label>
                        <p><span class="status-badge pending">Pending</span></p>
                    </div>
                </div>
                <div class="form-group">
                    <label>Reply Message</label>
                    <textarea id="queryReply" rows="4" placeholder="Type your reply..."></textarea>
                </div>
            </div>
            <div class="modal-actions">
                <button type="button" class="btn btn-secondary" onclick="Swal.close()">Close</button>
                <button type="button" class="btn btn-danger" onclick="markQueryResolved(${queryId})">
                    <i class="fas fa-check"></i> Mark Resolved
                </button>
                <button type="button" class="btn btn-primary" onclick="replyToQuery(${queryId})">
                    <i class="fas fa-reply"></i> Send Reply
                </button>
            </div>
        </div>
    `;
}

function getViewRequestModal(requestId) {
    return `
        <div class="custom-modal">
            <div class="modal-header-custom">
                <h3><i class="fas fa-file-medical-alt" style="color: #8338ec;"></i> Blood Request #${requestId}</h3>
            </div>
            <div class="request-details">
                <div class="detail-grid">
                    <div class="detail-item">
                        <label>Patient Name</label>
                        <p>Rahul Sharma</p>
                    </div>
                    <div class="detail-item">
                        <label>Hospital</label>
                        <p>City Hospital</p>
                    </div>
                    <div class="detail-item">
                        <label>Required Blood Group</label>
                        <p><span class="blood-badge a-plus">A+</span></p>
                    </div>
                    <div class="detail-item">
                        <label>Units Required</label>
                        <p>3 Units</p>
                    </div>
                    <div class="detail-item">
                        <label>Request Date</label>
                        <p>2024-01-15</p>
                    </div>
                    <div class="detail-item">
                        <label>Required Date</label>
                        <p>2024-01-16</p>
                    </div>
                    <div class="detail-item">
                        <label>Contact Person</label>
                        <p>Dr. Amit Kumar</p>
                    </div>
                    <div class="detail-item">
                        <label>Contact Number</label>
                        <p>+91 98765 43210</p>
                    </div>
                    <div class="detail-item full-width">
                        <label>Purpose</label>
                        <p>Emergency surgery - Patient requires blood transfusion during operation.</p>
                    </div>
                    <div class="detail-item">
                        <label>Status</label>
                        <p><span class="status-badge urgent">Urgent</span></p>
                    </div>
                    <div class="detail-item">
                        <label>Assigned Donors</label>
                        <p>2/3 Donors Found</p>
                    </div>
                </div>
            </div>
            <div class="modal-actions">
                <button type="button" class="btn btn-secondary" onclick="Swal.close()">Close</button>
                <button type="button" class="btn btn-danger" onclick="rejectRequest(${requestId})">
                    <i class="fas fa-times"></i> Reject
                </button>
                <button type="button" class="btn btn-success" onclick="completeRequest(${requestId})">
                    <i class="fas fa-check"></i> Mark Complete
                </button>
            </div>
        </div>
    `;
}

function getReportModal() {
    return `
        <div class="custom-modal">
            <div class="modal-header-custom">
                <h3><i class="fas fa-chart-bar" style="color: #e63946;"></i> Generate Blood Request Report</h3>
            </div>
            <form id="reportForm" class="modal-form">
                <div class="form-row">
                    <div class="form-group">
                        <label>Start Date</label>
                        <input type="date" name="startDate" required>
                    </div>
                    <div class="form-group">
                        <label>End Date</label>
                        <input type="date" name="endDate" required>
                    </div>
                </div>
                <div class="form-group">
                    <label>Report Type</label>
                    <select name="reportType">
                        <option value="all">All Requests</option>
                        <option value="completed">Completed</option>
                        <option value="pending">Pending</option>
                        <option value="rejected">Rejected</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Blood Group Filter</label>
                    <select name="bloodGroupFilter">
                        <option value="">All Blood Groups</option>
                        <option value="A+">A+</option>
                        <option value="A-">A-</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="AB+">AB+</option>
                        <option value="AB-">AB-</option>
                        <option value="O+">O+</option>
                        <option value="O-">O-</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Export Format</label>
                    <div class="export-options">
                        <label class="export-option">
                            <input type="radio" name="format" value="pdf" checked>
                            <span><i class="fas fa-file-pdf"></i> PDF</span>
                        </label>
                        <label class="export-option">
                            <input type="radio" name="format" value="excel">
                            <span><i class="fas fa-file-excel"></i> Excel</span>
                        </label>
                        <label class="export-option">
                            <input type="radio" name="format" value="print">
                            <span><i class="fas fa-print"></i> Print</span>
                        </label>
                    </div>
                </div>
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" onclick="Swal.close()">Cancel</button>
                    <button type="button" class="btn btn-secondary" onclick="previewReport()">
                        <i class="fas fa-eye"></i> Preview
                    </button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-download"></i> Generate Report
                    </button>
                </div>
            </form>
        </div>
    `;
}

function getEditProfileModal() {
    return `
        <div class="custom-modal">
            <div class="modal-header-custom">
                <h3><i class="fas fa-user-edit" style="color: #457b9d;"></i> Edit Profile</h3>
            </div>
            <form id="editProfileForm" class="modal-form">
                <div class="profile-upload">
                    <img src="https://ui-avatars.com/api/?name=Admin&background=e63946&color=fff&size=100" alt="Profile" id="profilePreview">
                    <button type="button" class="upload-btn">
                        <i class="fas fa-camera"></i>
                    </button>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Full Name</label>
                        <input type="text" name="fullName" value="Admin User" required>
                    </div>
                    <div class="form-group">
                        <label>Email</label>
                        <input type="email" name="email" value="admin@bloodbank.com" required>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label>Phone</label>
                        <input type="tel" name="phone" value="+91 98765 43210">
                    </div>
                    <div class="form-group">
                        <label>Designation</label>
                        <input type="text" name="designation" value="Administrator" disabled>
                    </div>
                </div>
                <div class="form-group">
                    <label>Address</label>
                    <textarea name="address" rows="2">Blood Bank Office, Mumbai</textarea>
                </div>
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" onclick="Swal.close()">Cancel</button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i> Save Changes
                    </button>
                </div>
            </form>
        </div>
    `;
}

function getChangePasswordModal() {
    return `
        <div class="custom-modal">
            <div class="modal-header-custom">
                <h3><i class="fas fa-lock" style="color: #fb8500;"></i> Change Password</h3>
            </div>
            <form id="changePasswordForm" class="modal-form">
                <div class="form-group">
                    <label>Current Password</label>
                    <div class="password-input">
                        <input type="password" name="currentPassword" id="currentPassword" placeholder="Enter current password" required>
                        <button type="button" class="toggle-password" onclick="togglePassword('currentPassword')">
                            <i class="fas fa-eye"></i>
                        </button>
                    </div>
                </div>
                <div class="form-group">
                    <label>New Password</label>
                    <div class="password-input">
                        <input type="password" name="newPassword" id="newPassword" placeholder="Enter new password" required>
                        <button type="button" class="toggle-password" onclick="togglePassword('newPassword')">
                            <i class="fas fa-eye"></i>
                        </button>
                    </div>
                    <div class="password-strength">
                        <div class="strength-bar" id="strengthBar"></div>
                    </div>
                    <small class="password-hint">Use 8+ characters with letters and numbers</small>
                </div>
                <div class="form-group">
                    <label>Confirm New Password</label>
                    <div class="password-input">
                        <input type="password" name="confirmPassword" id="confirmPassword" placeholder="Confirm new password" required>
                        <button type="button" class="toggle-password" onclick="togglePassword('confirmPassword')">
                            <i class="fas fa-eye"></i>
                        </button>
                    </div>
                </div>
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" onclick="Swal.close()">Cancel</button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-key"></i> Update Password
                    </button>
                </div>
            </form>
        </div>
    `;
}

function getRecoverPasswordModal() {
    return `
        <div class="custom-modal">
            <div class="modal-header-custom">
                <h3><i class="fas fa-key" style="color: #2a9d8f;"></i> Recover Password</h3>
            </div>
            <form id="recoverPasswordForm" class="modal-form">
                <div class="recovery-steps">
                    <div class="step active" data-step="1">
                        <div class="step-number">1</div>
                        <div class="step-content">
                            <h4>Enter Email</h4>
                            <p>We'll send a verification code</p>
                        </div>
                    </div>
                    <div class="step" data-step="2">
                        <div class="step-number">2</div>
                        <div class="step-content">
                            <h4>Verify Code</h4>
                            <p>Enter the code sent to your email</p>
                        </div>
                    </div>
                    <div class="step" data-step="3">
                        <div class="step-number">3</div>
                        <div class="step-content">
                            <h4>New Password</h4>
                            <p>Set your new password</p>
                        </div>
                    </div>
                </div>
                <div class="form-group">
                    <label>Email Address</label>
                    <input type="email" name="recoveryEmail" placeholder="Enter your registered email" required>
                </div>
                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" onclick="Swal.close()">Cancel</button>
                    <button type="button" class="btn btn-primary" onclick="sendRecoveryCode()">
                        <i class="fas fa-paper-plane"></i> Send Code
                    </button>
                </div>
            </form>
        </div>
    `;
}

// ==================== FORM LISTENERS ====================
function initializeFormListeners() {
    // Add Blood Group Form
    const addBloodGroupForm = document.getElementById('addBloodGroupForm');
    if (addBloodGroupForm) {
        addBloodGroupForm.addEventListener('submit', (e) => {
            e.preventDefault();
            saveBloodGroup(new FormData(addBloodGroupForm));
        });
    }
    
    // Edit Blood Group Form
    const editBloodGroupForm = document.getElementById('editBloodGroupForm');
    if (editBloodGroupForm) {
        editBloodGroupForm.addEventListener('submit', (e) => {
            e.preventDefault();
            updateBloodGroup(new FormData(editBloodGroupForm));
        });
    }
    
    // Add Donor Form
    const addDonorForm = document.getElementById('addDonorForm');
    if (addDonorForm) {
        addDonorForm.addEventListener('submit', (e) => {
            e.preventDefault();
            saveDonor(new FormData(addDonorForm));
        });
    }
    
    // Edit Donor Form
 
    
    // Report Form
    const reportForm = document.getElementById('reportForm');
    if (reportForm) {
        reportForm.addEventListener('submit', (e) => {
            e.preventDefault();
            generateReport(new FormData(reportForm));
        });
    }
    
    // Edit Profile Form
    const editProfileForm = document.getElementById('editProfileForm');
    if (editProfileForm) {
        editProfileForm.addEventListener('submit', (e) => {
            e.preventDefault();
            saveProfile(new FormData(editProfileForm));
        });
    }
    
    // Change Password Form
    const changePasswordForm = document.getElementById('changePasswordForm');
    if (changePasswordForm) {
        changePasswordForm.addEventListener('submit', (e) => {
            e.preventDefault();
            changePassword(new FormData(changePasswordForm));
        });
        
        // Password strength checker
        const newPassword = document.getElementById('newPassword');
        if (newPassword) {
            newPassword.addEventListener('input', checkPasswordStrength);
        }
    }
    
    // Recover Password Form
    const recoverPasswordForm = document.getElementById('recoverPasswordForm');
    if (recoverPasswordForm) {
        recoverPasswordForm.addEventListener('submit', (e) => {
            e.preventDefault();
            recoverPassword(new FormData(recoverPasswordForm));
        });
    }
}

// ==================== CRUD OPERATIONS ====================

// Blood Group Operations
function saveBloodGroup(formData) {
    const bloodGroup = formData.get('bloodGroup');
    const stock = formData.get('stock');
    const status = formData.get('status');
    
    // Simulate API call
    showToast('success', `Blood Group ${bloodGroup} added successfully with ${stock} units!`);
    setTimeout(() => {
        window.location.reload();
    }, 1500);
}

function updateBloodGroup(formData) {
    const bloodGroup = formData.get('bloodGroup');
    const stock = formData.get('stock');
    
    showToast('success', `Blood Group ${bloodGroup} updated to ${stock} units!`);
    setTimeout(() => {
        Swal.close();
    }, 1500);
}

function deleteConfirm(bloodGroup) {
    Swal.fire({
        title: '<i class="fas fa-exclamation-triangle" style="color: #dc3545;"></i> Confirm Delete',
        text: `Are you sure you want to delete blood group ${bloodGroup}? This action cannot be undone.`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#dc3545',
        cancelButtonColor: '#6c757d',
        confirmButtonText: '<i class="fas fa-trash"></i> Delete',
        cancelButtonText: 'Cancel'
    }).then((result) => {
        if (result.isConfirmed) {
            deleteBloodGroup(bloodGroup);
        }
    });
}

function deleteBloodGroup(bloodGroup) {
    showToast('success', `Blood Group ${bloodGroup} deleted successfully!`);
    setTimeout(() => {
        window.location.reload();
    }, 1500);
}

function adjustStock(value) {
    const input = document.getElementById('stockAdjust');
    let currentValue = parseInt(input.value) || 0;
    input.value = currentValue + value;
}

// Donor Operations
function deleteDonor(id){

Swal.fire({
title: "Delete donor?",
text: "This action cannot be undone",
icon: "warning",
showCancelButton: true,
confirmButtonColor: "#e63946",
confirmButtonText: "Yes delete"
}).then((result)=>{

if(result.isConfirmed){

fetch(`/delete-donor/${id}/`)
.then(res=>res.json())
.then(data=>{
location.reload()
})

}

})

}

function hideDonor(donorName) {
    Swal.fire({
        title: 'Hide Donor',
        text: `Are you sure you want to hide ${donorName} from the donor list?`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#fb8500',
        cancelButtonColor: '#6c757d',
        confirmButtonText: '<i class="fas fa-eye-slash"></i> Hide',
        cancelButtonText: 'Cancel'
    }).then((result) => {
        if (result.isConfirmed) {
            showToast('success', `Donor ${donorName} hidden successfully!`);
        }
    });
}

function saveDonor(formData) {
    const fullName = formData.get('fullName');
    showToast('success', `Donor ${fullName} added successfully!`);
    setTimeout(() => {
        Swal.close();
    }, 1500);
}

function updateDonor(formData) {

    fetch("/edit-donor/", {
        method: "POST",
        headers: {
            "X-CSRFToken": document.querySelector('[name=csrfmiddlewaretoken]').value
        },
        body: formData
    })
    .then(res => {
        if (res.ok) {
            showToast('success', "Donor updated successfully!");
            setTimeout(() => {
                location.reload();
            }, 1000);
        } else {
            showToast('error', "Update failed!");
        }
    });

}

document.getElementById("donorSearch").addEventListener("keyup", function(){

let value = this.value.toLowerCase()

document.querySelectorAll(".donor-card").forEach(function(card){

let text = card.innerText.toLowerCase()

card.style.display = text.includes(value) ? "block" : "none"

})

})


document.getElementById("bloodGroupDonor").addEventListener("change", function(){

let value = this.value

document.querySelectorAll(".donor-card").forEach(function(card){

let group = card.querySelector(".blood-badge").innerText

if(value === "" || group === value){
card.style.display = "block"
}else{
card.style.display = "none"
}

})

})

// Query Operations
function replyToQuery(queryId) {
    const reply = document.getElementById('queryReply').value;
    if (!reply) {
        showToast('warning', 'Please enter a reply message');
        return;
    }
    showToast('success', `Reply sent for query #${queryId}`);
    setTimeout(() => {
        Swal.close();
    }, 1500);
}

function markQueryResolved(queryId) {
    showToast('success', `Query #${queryId} marked as resolved!`);
    setTimeout(() => {
        Swal.close();
    }, 1500);
}

// Request Operations
function rejectRequest(requestId) {
    Swal.fire({
        title: 'Reject Request',
        text: 'Please provide a reason for rejection:',
        input: 'textarea',
        inputPlaceholder: 'Enter rejection reason...',
        showCancelButton: true,
        confirmButtonColor: '#dc3545',
        cancelButtonColor: '#6c757d',
        confirmButtonText: '<i class="fas fa-times"></i> Reject',
        cancelButtonText: 'Cancel'
    }).then((result) => {
        if (result.isConfirmed) {
            showToast('success', `Request #${requestId} rejected!`);
            setTimeout(() => {
                Swal.close();
            }, 1500);
        }
    });
}

function completeRequest(requestId) {
    showToast('success', `Request #${requestId} marked as completed!`);
    setTimeout(() => {
        Swal.close();
    }, 1500);
}

// Report Operations
function generateReport(formData) {
    const startDate = formData.get('startDate');
    const endDate = formData.get('endDate');
    const format = formData.get('format');
    
    showToast('success', `Report generated from ${startDate} to ${endDate} in ${format.toUpperCase()} format`);
    setTimeout(() => {
        Swal.close();
    }, 1500);
}

function previewReport() {
    showToast('info', 'Opening report preview...');
}

// Profile Operations
function saveProfile(formData) {
    showToast('success', 'Profile updated successfully!');
    setTimeout(() => {
        Swal.close();
    }, 1500);
}

// Password Operations
function changePassword(formData) {
    const currentPassword = formData.get('currentPassword');
    const newPassword = formData.get('newPassword');
    const confirmPassword = formData.get('confirmPassword');
    
    if (newPassword !== confirmPassword) {
        showToast('error', 'New passwords do not match!');
        return;
    }
    
    if (newPassword.length < 8) {
        showToast('error', 'Password must be at least 8 characters!');
        return;
    }
    
    showToast('success', 'Password changed successfully!');
    setTimeout(() => {
        Swal.close();
    }, 1500);
}

function sendRecoveryCode() {
    showToast('success', 'Verification code sent to your email!');
}

function recoverPassword(formData) {
    showToast('success', 'Password recovered successfully!');
    setTimeout(() => {
        Swal.close();
    }, 1500);
}

// ==================== UTILITY FUNCTIONS ====================

// Toggle Password Visibility
function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    const icon = input.nextElementSibling.querySelector('i');
    
    if (input.type === 'password') {
        input.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        input.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

// Check Password Strength
function checkPasswordStrength() {
    const password = document.getElementById('newPassword').value;
    const strengthBar = document.getElementById('strengthBar');
    let strength = 0;
    
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    
    const colors = ['#dc3545', '#fb8500', '#ffc107', '#2a9d8f'];
    const widths = ['25%', '50%', '75%', '100%'];
    
    strengthBar.style.width = widths[strength - 1] || '0%';
    strengthBar.style.background = colors[strength - 1] || '#dc3545';
}

// Logout Confirmation
function showLogoutConfirmation() {
    Swal.fire({
        title: '<i class="fas fa-sign-out-alt" style="color: #e63946;"></i> Logout',
        text: 'Are you sure you want to logout?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#e63946',
        cancelButtonColor: '#6c757d',
        confirmButtonText: '<i class="fas fa-sign-out-alt"></i> Logout',
        cancelButtonText: 'Cancel'
    }).then((result) => {
        if (result.isConfirmed) {
            showToast('success', 'Logged out successfully!');
            setTimeout(() => {
                window.location.href = '/login';
            }, 1500);
        }
    });
}

// Toast Notification
function showToast(type, message) {

    const validTypes = ["success", "error", "warning", "info"];
    if (!validTypes.includes(type)) {
        type = "info";
    }

    const colors = {
        success: '#2a9d8f',
        error: '#dc3545',
        warning: '#fb8500',
        info: '#457b9d'
    };

    Swal.fire({
        toast: true,
        position: 'top-end',
        icon: type,
        iconColor: colors[type],
        title: message,
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        didOpen: (toast) => {
            toast.addEventListener('mouseenter', Swal.stopTimer);
            toast.addEventListener('mouseleave', Swal.resumeTimer);
        }
    });
}

// ==================== CHECKBOX OPERATIONS ====================

// Select All Checkbox
if (selectAllCheckbox) {
    selectAllCheckbox.addEventListener('change', () => {
        rowCheckboxes.forEach(checkbox => {
            checkbox.checked = selectAllCheckbox.checked;
        });
    });
}

// Individual Checkbox
rowCheckboxes.forEach(checkbox => {
    checkbox.addEventListener('change', () => {
        const allChecked = Array.from(rowCheckboxes).every(cb => cb.checked);
        const someChecked = Array.from(rowCheckboxes).some(cb => cb.checked);
        
        selectAllCheckbox.checked = allChecked;
        selectAllCheckbox.indeterminate = someChecked && !allChecked;
    });
});

// Bulk Delete
const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
if (bulkDeleteBtn) {
    bulkDeleteBtn.addEventListener('click', () => {
        const selected = Array.from(rowCheckboxes)
            .filter(cb => cb.checked)
            .length;
        
        if (selected === 0) {
            showToast('warning', 'Please select items to delete');
            return;
        }
        
        Swal.fire({
            title: 'Bulk Delete',
            text: `Are you sure you want to delete ${selected} selected item(s)?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#dc3545',
            cancelButtonColor: '#6c757d',
            confirmButtonText: `<i class="fas fa-trash"></i> Delete ${selected} Items`,
            cancelButtonText: 'Cancel'
        }).then((result) => {
            if (result.isConfirmed) {
                showToast('success', `${selected} item(s) deleted successfully!`);
            }
        });
    });
}

// ==================== SEARCH & FILTER ====================

// Donor Search
const donorSearch = document.getElementById('donorSearch');
if (donorSearch) {
    donorSearch.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        const donorCards = document.querySelectorAll('.donor-card');
        
        donorCards.forEach(card => {
            const name = card.querySelector('h4').textContent.toLowerCase();
            const phone = card.querySelector('.donor-info p:nth-child(2)').textContent.toLowerCase();
            
            if (name.includes(searchTerm) || phone.includes(searchTerm)) {
                card.style.display = 'block';
            } else {
                card.style.display = 'none';
            }
        });
    });
}

// Blood Group Filter
const bloodGroupFilter = document.getElementById('bloodGroupFilter');
if (bloodGroupFilter) {
    bloodGroupFilter.addEventListener('change', (e) => {
        const filter = e.target.value;
        const rows = document.querySelectorAll('.data-table tbody tr');
        
        rows.forEach(row => {
            const bloodGroup = row.querySelector('.blood-badge')?.textContent || '';
            
            if (!filter || bloodGroup === filter) {
                row.style.display = 'table-row';
            } else {
                row.style.display = 'none';
            }
        });
    });
}

// ==================== DATA TABLE OPERATIONS ====================

// Sort Table
function sortTable(column) {
    const table = document.querySelector('.data-table');
    const tbody = table.querySelector('tbody');
    const rows = Array.from(tbody.querySelectorAll('tr'));
    
    rows.sort((a, b) => {
        const aValue = a.querySelector(`td:nth-child(${column})`)?.textContent || '';
        const bValue = b.querySelector(`td:nth-child(${column})`)?.textContent || '';
        return aValue.localeCompare(bValue);
    });
    
    tbody.append(...rows);
}

// Export Table Data
function exportTable(format) {
    showToast('info', `Exporting data as ${format.toUpperCase()}...`);
}

// ==================== INITIALIZATION ====================

document.addEventListener('DOMContentLoaded', () => {
    // Initialize tooltips
    initializeTooltips();
    
    // Initialize data tables
    initializeDataTables();
    
    // Set default dates
    setDefaultDates();
    
    // Animate stats on load
    animateStats();
});

function initializeTooltips() {
    const tooltipElements = document.querySelectorAll('[title]');
    tooltipElements.forEach(el => {
        el.removeAttribute('title');
    });
}

function initializeDataTables() {
    // Add sorting headers if needed
    const tableHeaders = document.querySelectorAll('.data-table th');
    tableHeaders.forEach((header, index) => {
        if (index > 0) {
            header.style.cursor = 'pointer';
            header.addEventListener('click', () => sortTable(index + 1));
        }
    });
}

function setDefaultDates() {
    const startDateInput = document.querySelector('input[name="startDate"]');
    const endDateInput = document.querySelector('input[name="endDate"]');
    
    if (startDateInput && endDateInput) {
        const today = new Date();
        const thirtyDaysAgo = new Date(today);
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        startDateInput.value = thirtyDaysAgo.toISOString().split('T')[0];
        endDateInput.value = today.toISOString().split('T')[0];
    }
}

function animateStats() {
    const statNumbers = document.querySelectorAll('.stat-info h3, .mini-stat h4');
    
    statNumbers.forEach(stat => {
        const finalValue = stat.textContent;
        if (!isNaN(finalValue)) {
            animateValue(stat, 0, parseInt(finalValue), 1500);
        }
    });
}

function animateValue(element, start, end, duration) {
    const startTimestamp = performance.now();
    
    function step(timestamp) {
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const current = Math.floor(progress * (end - start) + start);
        element.textContent = current;
        
        if (progress < 1) {
            requestAnimationFrame(step);
        }
    }
    
    requestAnimationFrame(step);
}

// ==================== KEYBOARD SHORTCUTS ====================
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + K for search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        document.querySelector('.header-search input')?.focus();
    }
    
    // Escape to close modals
    if (e.key === 'Escape') {
        Swal.close();
    }
});

// ==================== AJAX HELPERS ====================
async function apiCall(url, method = 'GET', data = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
        }
    };
    
    if (data) {
        options.body = JSON.stringify(data);
    }
    
    try {
        const response = await fetch(url, options);
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        showToast('error', 'An error occurred. Please try again.');
        return null;
    }
}

// ==================== EXPORT FUNCTIONS ====================
function exportToCSV(data, filename) {
    const csv = convertToCSV(data);
    downloadFile(csv, filename, 'text/csv');
}

function exportToJSON(data, filename) {
    const json = JSON.stringify(data, null, 2);
    downloadFile(json, filename, 'application/json');
}

function convertToCSV(data) {
    const headers = Object.keys(data[0]);
    const rows = data.map(row => headers.map(h => row[h]).join(','));
    return [headers.join(','), ...rows].join('\n');
}

function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}
  
                    //---------add blood---//
function openModal(id){
document.getElementById(id).style.display = "block";
}

function deleteBlood(id){

Swal.fire({
title: "Are you sure?",
text: "This blood group will be deleted!",
icon: "warning",
showCancelButton: true,
confirmButtonColor: "#d33",
cancelButtonColor: "#3085d6",
confirmButtonText: "Yes, delete it!"
}).then((result) => {

if (result.isConfirmed) {

window.location.href = "/delete-blood/" + id + "/";

}

});

}


const editForm = document.getElementById("editForm");

editForm.addEventListener("submit",function(e){

e.preventDefault();

let id = document.getElementById("edit_id").value;
let units = document.getElementById("edit_units").value;

fetch("/edit-blood/",{

method:"POST",

headers:{
"Content-Type":"application/json",
"X-CSRFToken":document.querySelector('[name=csrfmiddlewaretoken]').value
},

body:JSON.stringify({
id:id,
units:units
})

})
.then(res=>res.json())

.then(data=>{

// UPDATE TABLE WITHOUT RELOAD

let row = document.querySelector(`tr[data-id='${id}']`);

row.querySelector(".units").innerText = units;
row.querySelector(".stock-fill").style.width = units+"%";

closeModal("editBloodGroup");

Swal.fire({
icon:"success",
title:"Stock Updated",
timer:1500,
showConfirmButton:false
})

})


});

// ================= EDIT DONOR MODAL =================

function openEditModal(id,name,phone,city,blood){



document.getElementById("editModal").style.display="flex";
  console.log("ID RECEIVED:", id); // 👈 DEBUG

document.getElementById("donor_edit_id").value = id; 
document.getElementById("edit_name").value=name;
document.getElementById("edit_phone").value=phone;
document.getElementById("edit_city").value=city;
document.getElementById("edit_blood").value=blood;

}

function closeModal(){
document.getElementById("editModal").style.display="none";
}

document.querySelector("#editModal form").addEventListener("submit", function(){

setTimeout(function(){

location.reload();

}, 300);

});


document.addEventListener("DOMContentLoaded", function(){

const modal = document.getElementById("responseModal");

document.querySelectorAll(".respond-btn").forEach(function(btn){

btn.addEventListener("click", function(){

document.getElementById("messageId").value = this.dataset.id;
document.getElementById("emailField").value = this.dataset.email;

modal.style.display = "block";

});

});

const closeBtn = document.querySelector(".close");

if(closeBtn){
closeBtn.addEventListener("click", function(){
modal.style.display = "none";
});
}

window.addEventListener("click", function(event){
if(event.target === modal){
modal.style.display = "none";
}
});

});

document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("reportFilterForm");

    if (!form) {
        console.log("Form not found");
        return;
    }

    const inputs = form.querySelectorAll("input, select");

    inputs.forEach(input => {
        input.addEventListener("change", function () {
            form.submit();
        });
    });

});


const searchInput = document.getElementById("searchInput");

searchInput.addEventListener("keyup", function () {
    const query = this.value.trim().toLowerCase();

    // 🔹 Reset old highlights
    removeHighlights(document.body);

    // 🔹 ALL searchable elements (YOUR dashboard specific)
    const elements = document.querySelectorAll(`
        .nav-item,
        .stat-card,
        .card,
        .blood-item,
        .activity-item,
        .mini-stat,
        .donor-card,
        table tbody tr
    `);

    if (query === "") {
        elements.forEach(el => el.style.display = "");
        return;
    }

    elements.forEach(el => {
        const text = el.innerText.toLowerCase();

        if (text.includes(query)) {
            el.style.display = "";
            highlightSafe(el, query);
        } else {
            el.style.display = "none";
        }
    });
});


// ✅ SAFE TEXT HIGHLIGHT (NO HTML BREAK)
function highlightSafe(element, query) {
    const walker = document.createTreeWalker(
        element,
        NodeFilter.SHOW_TEXT,
        null,
        false
    );

    let node;
    while ((node = walker.nextNode())) {
        if (!node.parentElement) continue;

        // ❌ skip unwanted tags
        const tag = node.parentElement.tagName;
        if (["SCRIPT", "STYLE", "INPUT", "TEXTAREA", "BUTTON"].includes(tag)) continue;

        const text = node.nodeValue;
        const lower = text.toLowerCase();

        if (lower.includes(query)) {
            const span = document.createElement("span");

            span.innerHTML = text.replace(
                new RegExp(`(${query})`, "gi"),
                `<span class="highlight">$1</span>`
            );

            node.parentNode.replaceChild(span, node);
        }
    }
}


// ✅ REMOVE OLD HIGHLIGHTS
function removeHighlights(root) {
    const highlights = root.querySelectorAll(".highlight");

    highlights.forEach(span => {
        const parent = span.parentNode;
        parent.replaceChild(document.createTextNode(span.textContent), span);
        parent.normalize();
    });
}


// ==================== END OF JAVASCRIPT ====================