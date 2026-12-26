
const USERS_KEY = "sb_users";
const BOOKINGS_KEY = "sb_bookings";
const CURRENT_KEY = "sb_currentUser";

let authMode = "register";
let currentSearchSkill = "";
let currentSearchLocation = "";

function getUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getBookings() {
  return JSON.parse(localStorage.getItem(BOOKINGS_KEY) || "[]");
}

function saveBookings(bookings) {
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings));
}

function getCurrentUser() {
  return JSON.parse(localStorage.getItem(CURRENT_KEY) || "null");
}

function setCurrentUser(user) {
  localStorage.setItem(CURRENT_KEY, JSON.stringify(user));
}

function showSection(sectionId) {
  ["homePage", "resultsPage", "dashboardPage"].forEach(id => {
    document.getElementById(id).classList.add("hidden");
  });
  document.getElementById(sectionId).classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showHome() {
  showSection("homePage");
  closeAuth();
}

function toggleMenu() {
  document.querySelector(".nav-links").classList.toggle("show");
}

function updateNavbar() {
  const user = getCurrentUser();
  const nav = document.getElementById("navActions");

  if (!user) {
    nav.innerHTML = `
      <button class="btn btn-outline" onclick="openAuth('login')">Log in</button>
      <button class="btn btn-primary" onclick="openAuth('register')">Join SkillBridge <span>↗</span></button>
    `;
    return;
  }

  nav.innerHTML = `
    <button class="btn btn-outline" onclick="openDashboard()">My dashboard</button>
    <button class="btn btn-primary" onclick="logout()">Log out</button>
  `;
}

function openAuth(mode) {
  authMode = mode;
  const modal = document.getElementById("authModal");
  const registerFields = document.getElementById("registerFields");
  const title = document.getElementById("authTitle");
  const subtitle = document.getElementById("authSubtitle");
  const submit = document.getElementById("authSubmit");
  const switchText = document.getElementById("switchAuth");

  document.getElementById("authError").textContent = "";
  document.getElementById("authForm").reset();

  if (mode === "register") {
    title.textContent = "Create your account";
    subtitle.textContent = "Join our local community.";
    submit.textContent = "Create account →";
    registerFields.classList.remove("hidden");
    switchText.innerHTML = `Already have an account? <button type="button" onclick="openAuth('login')">Log in</button>`;
  } else {
    title.textContent = "Welcome back";
    subtitle.textContent = "Log in to your SkillBridge account.";
    submit.textContent = "Log in →";
    registerFields.classList.add("hidden");
    switchText.innerHTML = `New to SkillBridge? <button type="button" onclick="openAuth('register')">Create account</button>`;
  }

  modal.classList.remove("hidden");
}

function closeAuth() {
  document.getElementById("authModal").classList.add("hidden");
}

document.getElementById("authRole").addEventListener("change", function () {
  document.getElementById("workerExtra").classList.toggle("hidden", this.value !== "worker");
});

document.getElementById("authForm").addEventListener("submit", function (event) {
  event.preventDefault();

  const email = document.getElementById("authEmail").value.trim().toLowerCase();
  const password = document.getElementById("authPassword").value;
  const error = document.getElementById("authError");
  const users = getUsers();

  if (authMode === "register") {
    const name = document.getElementById("authName").value.trim();
    const role = document.getElementById("authRole").value;
    const skill = document.getElementById("authSkill").value.trim();
    const location = document.getElementById("authLocation").value.trim();
    const about = document.getElementById("authAbout").value.trim();

    if (!name) {
      error.textContent = "Please enter your name.";
      return;
    }

    if (users.some(user => user.email === email)) {
      error.textContent = "This email is already registered. Please log in.";
      return;
    }

    if (role === "worker" && (!skill || !location)) {
      error.textContent = "Please enter your skill and location.";
      return;
    }

    const newUser = {
      id: Date.now().toString(),
      name,
      email,
      password,
      role,
      skill: role === "worker" ? skill : "",
      location: role === "worker" ? location : "",
      about: role === "worker" ? about : ""
    };

    users.push(newUser);
    saveUsers(users);
    setCurrentUser(newUser);
    closeAuth();
    updateNavbar();
    openDashboard();
  } else {
    const user = users.find(item => item.email === email && item.password === password);

    if (!user) {
      error.textContent = "Incorrect email or password.";
      return;
    }

    setCurrentUser(user);
    closeAuth();
    updateNavbar();
    openDashboard();
  }
});

function searchWorkers() {
  currentSearchSkill = document.getElementById("searchSkill").value.trim().toLowerCase();
  currentSearchLocation = document.getElementById("searchLocation").value.trim().toLowerCase();
  displayWorkerResults();
}

function chooseService(skill) {
  document.getElementById("searchSkill").value = skill;
  currentSearchSkill = skill.toLowerCase();
  currentSearchLocation = "";
  displayWorkerResults();
}

function displayWorkerResults() {
  const workers = getUsers().filter(user => {
    if (user.role !== "worker") return false;

    const skillMatch = !currentSearchSkill ||
      user.skill.toLowerCase().includes(currentSearchSkill);

    const locationMatch = !currentSearchLocation ||
      user.location.toLowerCase().includes(currentSearchLocation);

    return skillMatch && locationMatch;
  });

  const container = document.getElementById("workerResults");

  if (!workers.length) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <h3>No professionals found</h3>
        <p style="margin-top:10px">Try another skill or location. You can also register as a worker to add your profile.</p>
        <button class="btn btn-primary" style="margin-top:18px" onclick="openAuth('register')">Join as a worker</button>
      </div>
    `;
  } else {
    container.innerHTML = workers.map(worker => `
      <div class="worker-card">
        <div class="worker-avatar">${escapeHTML(worker.name.charAt(0).toUpperCase())}</div>
        <h3>${escapeHTML(worker.name)}</h3>
        <p class="worker-skill">${escapeHTML(worker.skill)}</p>
        <p>⌖ ${escapeHTML(worker.location)}</p>
        <p>${escapeHTML(worker.about || "Skilled local professional ready to help.")}</p>
        <button class="btn btn-primary" onclick="bookWorker('${worker.id}')">Request booking →</button>
      </div>
    `).join("");
  }

  showSection("resultsPage");
}

function bookWorker(workerId) {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    openAuth("login");
    return;
  }

  if (currentUser.role !== "customer") {
    alert("Only customer accounts can book a professional.");
    return;
  }

  const worker = getUsers().find(user => user.id === workerId);
  if (!worker) {
    alert("This worker profile could not be found.");
    return;
  }

  const description = prompt("Briefly describe the work you need:");
  if (description === null) return;

  if (!description.trim()) {
    alert("Please describe the work before booking.");
    return;
  }

  const bookings = getBookings();
  bookings.push({
    id: Date.now().toString(),
    customerId: currentUser.id,
    customerName: currentUser.name,
    workerId: worker.id,
    workerName: worker.name,
    skill: worker.skill,
    description: description.trim(),
    status: "Pending",
    date: new Date().toLocaleDateString()
  });

  saveBookings(bookings);
  alert("Booking request sent successfully!");
  openDashboard();
}

function openDashboard() {
  const user = getCurrentUser();

  if (!user) {
    openAuth("login");
    return;
  }

  updateNavbar();
  showSection("dashboardPage");

  document.getElementById("dashboardTitle").textContent = `Hello, ${user.name}`;
  document.getElementById("dashboardSubtitle").textContent =
    user.role === "worker"
      ? "Manage your service requests and jobs."
      : "Track your service bookings.";

  if (user.role === "worker") {
    renderWorkerDashboard(user);
  } else {
    renderCustomerDashboard(user);
  }
}

function renderWorkerDashboard(user) {
  const bookings = getBookings().filter(item => item.workerId === user.id);
  const container = document.getElementById("dashboardContent");

  if (!bookings.length) {
    container.innerHTML = `<div class="empty-state">You don't have any booking requests yet. New requests will appear here.</div>`;
    return;
  }

  container.innerHTML = `<div class="dashboard-content-grid">${
    bookings.map(booking => `
      <div class="booking-card">
        <span class="status-pill">${escapeHTML(booking.status)}</span>
        <h3 style="margin-top:13px">${escapeHTML(booking.skill)} request</h3>
        <p><strong>Customer:</strong> ${escapeHTML(booking.customerName)}</p>
        <p><strong>Work:</strong> ${escapeHTML(booking.description)}</p>
        <p><strong>Date:</strong> ${escapeHTML(booking.date)}</p>
        <div class="booking-actions">${workerBookingButtons(booking)}</div>
      </div>
    `).join("")
  }</div>`;
}

function workerBookingButtons(booking) {
  if (booking.status === "Pending") {
    return `
      <button class="btn btn-primary" onclick="updateBooking('${booking.id}','Accepted')">Accept</button>
      <button class="btn btn-outline" onclick="updateBooking('${booking.id}','Rejected')">Reject</button>
    `;
  }

  if (booking.status === "Accepted") {
    return `<button class="btn btn-primary" onclick="updateBooking('${booking.id}','In Progress')">Start work</button>`;
  }

  if (booking.status === "In Progress") {
    return `<button class="btn btn-primary" onclick="updateBooking('${booking.id}','Completed')">Mark completed</button>`;
  }

  return "";
}

function renderCustomerDashboard(user) {
  const bookings = getBookings().filter(item => item.customerId === user.id);
  const container = document.getElementById("dashboardContent");

  if (!bookings.length) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>No bookings yet</h3>
        <p style="margin:10px 0 17px">Find a professional and send your first booking request.</p>
        <button class="btn btn-primary" onclick="showHome()">Find a professional →</button>
      </div>`;
    return;
  }

  container.innerHTML = `<div class="dashboard-content-grid">${
    bookings.map(booking => `
      <div class="booking-card">
        <span class="status-pill">${escapeHTML(booking.status)}</span>
        <h3 style="margin-top:13px">${escapeHTML(booking.skill)} booking</h3>
        <p><strong>Professional:</strong> ${escapeHTML(booking.workerName)}</p>
        <p><strong>Work:</strong> ${escapeHTML(booking.description)}</p>
        <p><strong>Date:</strong> ${escapeHTML(booking.date)}</p>
        <div class="booking-actions">
          ${booking.status === "Pending" ? `<button class="btn btn-outline" onclick="updateBooking('${booking.id}','Cancelled')">Cancel request</button>` : ""}
          ${booking.status === "Completed" ? `<button class="btn btn-primary" onclick="updateBooking('${booking.id}','Confirmed')">Confirm completion</button>` : ""}
        </div>
      </div>
    `).join("")
  }</div>`;
}

function updateBooking(bookingId, newStatus) {
  const bookings = getBookings();
  const index = bookings.findIndex(item => item.id === bookingId);

  if (index === -1) return;

  bookings[index].status = newStatus;
  saveBookings(bookings);
  openDashboard();
}

function logout() {
  localStorage.removeItem(CURRENT_KEY);
  updateNavbar();
  showHome();
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

// Close the login/register popup when the dark background is clicked.
document.getElementById("authModal").addEventListener("click", function (event) {
  if (event.target === this) closeAuth();
});

// Keep the login session and navbar after refreshing the page.
updateNavbar();
