
/* =========================================
   1. LOADER
   ========================================= */
window.addEventListener('load', () => {
    const loader = document.getElementById('loader');
    loader.style.opacity = '0';
    setTimeout(() => {
        loader.style.display = 'none';
    }, 500);
});

/* =========================================
   2. DARK MODE TOGGLE
   ========================================= */
const themeToggle = document.getElementById('theme-toggle');
const htmlElement = document.documentElement;

// Check local storage for saved theme
const savedTheme = localStorage.getItem('theme');
if (savedTheme) {
    htmlElement.setAttribute('data-theme', savedTheme);
    updateIcon(savedTheme);
}

themeToggle.addEventListener('click', () => {
    const currentTheme = htmlElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    htmlElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateIcon(newTheme);
});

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
   5. NAVBAR SCROLL EFFECT
   ========================================= */
const navbar = document.getElementById('navbar');

window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
});

/* =========================================
   6. MOBILE MENU TOGGLE
   ========================================= */
const hamburger = document.querySelector('.hamburger');
const navLinks = document.querySelector('.nav-links');

if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
        navLinks.classList.toggle('active');
        hamburger.querySelector('i').classList.toggle('fa-bars');
        hamburger.querySelector('i').classList.toggle('fa-xmark');
    });

    // Close menu when clicking a link
    document.querySelectorAll('.nav-links a').forEach(link => {
        link.addEventListener('click', () => {
            navLinks.classList.remove('active');
            hamburger.querySelector('i').classList.add('fa-bars');
            hamburger.querySelector('i').classList.remove('fa-xmark');
        });
    });
}

/* =========================================
   7. DONOR LIST & FILTERING
   ========================================= */
function loadDonors(){

fetch("/get-donors/")
.then(response => response.json())
.then(data => {

const donorGrid = document.getElementById("donorGrid");
donorGrid.innerHTML = "";

data.donors.forEach(donor => {

donorGrid.innerHTML += `

<div class="donor-card">

<div class="donor-avatar">
<img src="https://ui-avatars.com/api/?name=${donor.name}">
<span class="blood-badge">${donor.blood_group}</span>
</div>

<div class="donor-info">
<h4>${donor.name}</h4>
<p><i class="fa-solid fa-phone"></i> ${donor.phone}</p>
<p><i class="fa-solid fa-location-dot"></i> ${donor.city}</p>
</div>

</div>

`;

});

});

}

loadDonors();
setInterval(loadDonors,5000)
/* =========================================
   8. SEARCH DONOR FUNCTIONALITY
   ========================================= */
const searchBtn = document.getElementById("search-btn");

if (searchBtn) {
    searchBtn.addEventListener("click", async () => {

        const city = document.getElementById("search-city").value;
        const blood = document.getElementById("search-blood").value;
        const resultsDiv = document.getElementById("search-results");

        resultsDiv.innerHTML = "Searching...";

        const res = await fetch(`/search-donors/?city=${encodeURIComponent(city)}&blood_group=${encodeURIComponent(blood)}`);
        const data = await res.json();

        resultsDiv.innerHTML = "";

        if (data.length === 0) {
            resultsDiv.innerHTML = "No donors found";
            return;
        }

        data.forEach(donor => {
            resultsDiv.innerHTML += `
                <div class="donor-card">
                    <div class="donor-avatar">
                        <img src="https://ui-avatars.com/api/?name=${donor.name}">
                        <span class="blood-badge">${donor.blood_group}</span>
                    </div>
                    <div class="donor-info">
                        <h4>${donor.name}</h4>
                        <p><i class="fa-solid fa-phone"></i> ${donor.phone}</p>
                        <p><i class="fa-solid fa-location-dot"></i> ${donor.city}</p>
                    </div>
                </div>
            `;
        });
    });
}

/* =========================================
   9. CONTACT FORM VALIDATION
   ========================================= */


/* =========================================
   10. BACK TO TOP BUTTON
   ========================================= */
const backToTop = document.querySelector('.back-to-top');

window.addEventListener('scroll', () => {
    if (window.scrollY > 300) {
        backToTop.style.opacity = '1';
        backToTop.style.transform = 'translateY(0)';
    } else {
        backToTop.style.opacity = '0';
        backToTop.style.transform = 'translateY(20px)';
    }
});

backToTop.addEventListener('click', () => {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
});




document.getElementById("year").innerHTML = new Date().getFullYear();

const cursor = document.querySelector(".blood-cursor");

document.addEventListener("mousemove",(e)=>{

cursor.style.left = e.clientX + "px";
cursor.style.top = e.clientY + "px";

});

function openRegisterModal() {
    document.getElementById("registerModal").style.display = "block";
}

function closeRegisterModal() {
    document.getElementById("registerModal").style.display = "none";
}

window.onclick = function(event) {
    let modal = document.getElementById("registerModal");
    if (event.target == modal) {
        modal.style.display = "none";
    }
}

function openLoginModal() {
    document.getElementById("loginModal").style.display = "block";
}

function closeLoginModal() {
    document.getElementById("loginModal").style.display = "none";
}

// close on outside click
window.onclick = function(event) {
    let loginModal = document.getElementById("loginModal");
    let registerModal = document.getElementById("registerModal");

    if (event.target == loginModal) {
        loginModal.style.display = "none";
    }

    if (event.target == registerModal) {
        registerModal.style.display = "none";
    }
}

const finalContactForm = document.getElementById("contactForm");
if (finalContactForm) {
    finalContactForm.addEventListener("submit", function(e) {
        e.preventDefault();  // 🔥 page reload rok diya

        let form = this;
        let formData = new FormData(form);

        fetch(form.action, {
            method: "POST",
            body: formData,
            headers: {
                "X-CSRFToken": document.querySelector('[name=csrfmiddlewaretoken]').value
            }
        })
        .then(res => res.json())
        .then(data => {
            alert(data.message);  // message show
            form.reset();         // form clear
        })
        .catch(err => console.log(err));
    });
}