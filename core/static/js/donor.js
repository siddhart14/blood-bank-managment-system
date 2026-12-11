/* =========================================
   1. DARK MODE TOGGLE
   ========================================= */
const themeToggle = document.getElementById('theme-toggle');
const htmlElement = document.documentElement;

// Check local storage for saved theme
const savedTheme = localStorage.getItem('theme');
if (savedTheme) {
    htmlElement.setAttribute('data-theme', savedTheme);
    updateIcon(savedTheme);
}

if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        const currentTheme = htmlElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        
        htmlElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateIcon(newTheme);
    });
}

function updateIcon(theme) {
    const icon = themeToggle.querySelector('i');
    if (theme === 'dark') {
        icon.classList.remove('fa-moon');
        icon.classList.add('fa-sun');
    } else {
        icon.classList.remove('fa-sun');
        icon.classList.add('fa-moon');
    }
}

/* =========================================
   2. SIDEBAR TOGGLE (MOBILE)
   ========================================= */
const sidebarToggle = document.getElementById('sidebarToggle');
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('overlay');

if (sidebarToggle) {
    sidebarToggle.addEventListener('click', () => {
        sidebar.classList.toggle('active');
        overlay.classList.toggle('active');
    });
}

if (overlay) {
    overlay.addEventListener('click', () => {
        sidebar.classList.remove('active');
        overlay.classList.remove('active');
    });
}

/* =========================================
   3. SCROLL REVEAL ANIMATION
   ========================================= */
const revealElements = document.querySelectorAll('.reveal');

const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
            observer.unobserve(entry.target);
        }
    });
}, {
    root: null,
    threshold: 0.15,
    rootMargin: "0px 0px -50px 0px"
});

revealElements.forEach(el => revealObserver.observe(el));

/* =========================================
   4. ANIMATED COUNTERS
   ========================================= */
const counters = document.querySelectorAll('.counter');
let hasCounted = false;

const countObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting && !hasCounted) {
            counters.forEach(counter => {
                const target = +counter.getAttribute('data-target');
                const speed = 200; // The lower the slower
                
                const updateCount = () => {
                    const count = +counter.innerText;
                    const inc = target / speed;
                    
                    if (count < target) {
                        counter.innerText = Math.ceil(count + inc);
                        setTimeout(updateCount, 20);
                    } else {
                        counter.innerText = target;
                    }
                };
                updateCount();
            });
            hasCounted = true;
        }
    });
}, { threshold: 0.5 });

const statsSection = document.querySelector('.stats-container');
if (statsSection) countObserver.observe(statsSection);

/* =========================================
   5. PASSWORD VISIBILITY TOGGLE
   ========================================= */
const togglePasswordBtns = document.querySelectorAll('.toggle-password');

togglePasswordBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target');
        const input = document.getElementById(targetId);
        
        if (input.type === 'password') {
            input.type = 'text';
            btn.classList.remove('fa-eye');
            btn.classList.add('fa-eye-slash');
        } else {
            input.type = 'password';
            btn.classList.remove('fa-eye-slash');
            btn.classList.add('fa-eye');
        }
    });
});

/* =========================================
   6. REQUEST FILTERING
   ========================================= */
const filterBlood = document.getElementById('filter-blood');
const requestCards = document.querySelectorAll('.request-card');

if (filterBlood) {
    filterBlood.addEventListener('change', () => {
        const filterValue = filterBlood.value;
        
        requestCards.forEach(card => {
            const bloodGroup = card.getAttribute('data-blood');
            
            if (filterValue === 'all' || bloodGroup === filterValue) {
                card.style.display = 'block';
                card.classList.add('reveal');
            } else {
                card.style.display = 'none';
                card.classList.remove('reveal');
            }
        });
    });
}

/* =========================================
   7. CONFIRMATION POPUP
   ========================================= */
function confirmAccept() {
    return confirm('Are you sure you want to accept this request?');
}

/* =========================================
   8. SUCCESS MESSAGE POPUP
   ========================================= */
function showSuccessMessage(message) {
    const popup = document.createElement('div');
    popup.className = 'success-popup';
    popup.innerHTML = `
        <div class="popup-content">
            <i class="fa-solid fa-check-circle"></i>
            <h3>Success!</h3>
            <p>${message}</p>
            <button class="btn btn-primary" onclick="this.parentElement.parentElement.remove()">Close</button>
        </div>
    `;
    
    document.body.appendChild(popup);
    
    setTimeout(() => {
        popup.style.opacity = '1';
        popup.style.transform = 'translateY(0)';
    }, 100);
    
    setTimeout(() => {
        popup.style.opacity = '0';
        popup.style.transform = 'translateY(20px)';
        setTimeout(() => popup.remove(), 300);
    }, 3000);
}

/* =========================================
   9. FORM VALIDATION
   ========================================= */
const forms = document.querySelectorAll('form');

forms.forEach(form => {
    form.addEventListener('submit', (e) => {
        const inputs = form.querySelectorAll('input[required], textarea[required]');
        let isValid = true;
        
        inputs.forEach(input => {
            if (!input.value.trim()) {
                isValid = false;
                input.style.borderColor = '#e63946';
            } else {
                input.style.borderColor = '#e9ecef';
            }
        });
        
        if (!isValid) {
            e.preventDefault();
            showSuccessMessage('Please fill in all required fields.');
        }
    });
});

/* =========================================
   10. BACK TO TOP BUTTON
   ========================================= */
const backToTop = document.querySelector('.back-to-top');

if (backToTop) {
    window.addEventListener('scroll', () => {
        if (window.scrollY > 300) {
            backToTop.style.opacity = '1';
            backToTop.style.transform = 'translateY(0)';
        } else {
            backToTop.style.opacity = '0';
            backToTop.style.transform = 'translateY(20px)';
        }
    });

    backToTop.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
}

/* =========================================
   11. RESPONSIVE SIDEBAR
   ========================================= */
function handleResize() {
    const sidebarToggle = document.querySelector('.sidebar-toggle');
    
    if (window.innerWidth <= 768) {
        sidebarToggle.style.display = 'block';
        sidebar.style.transform = 'translateX(-100%)';
    } else {
        sidebarToggle.style.display = 'none';
        sidebar.style.transform = 'translateX(0)';
    }
}

window.addEventListener('resize', handleResize);
handleResize(); // Initial check

/* =========================================
   12. SMOOTH SCROLL FOR ANCHOR LINKS
   ========================================= */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

/* =========================================
   13. CARD HOVER EFFECTS
   ========================================= */
const cards = document.querySelectorAll('.stat-card, .request-card, .feature-card');

cards.forEach(card => {
    card.addEventListener('mouseenter', () => {
        card.style.transform = 'translateY(-5px)';
    });
    
    card.addEventListener('mouseleave', () => {
        card.style.transform = 'translateY(0)';
    });
});

/* =========================================
   14. LOADER (If needed)
   ========================================= */
window.addEventListener('load', () => {
    const loader = document.getElementById('loader');
    if (loader) {
        loader.style.opacity = '0';
        setTimeout(() => {
            loader.style.display = 'none';
        }, 500);
    }
});


function loadDashboardData() {
    fetch('/donor-data/')
    .then(res => res.json())
    .then(data => {
        document.getElementById("totalRequests").innerText = data.total_requests;
        document.getElementById("acceptedRequests").innerText = data.accepted_requests;
        document.getElementById("myBloodGroup").innerText = data.blood_group;
        document.getElementById("lastDonation").innerText = data.last_donation;
    });
}

document.addEventListener("DOMContentLoaded", function () {
    loadDashboardData();
    setInterval(loadDashboardData, 5000); // every 5 sec
});