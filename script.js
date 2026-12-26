
// ==========================================
// SKILLBRIDGE - SUPABASE CONFIGURATION
// ==========================================

const SUPABASE_URL = "https://etmbdgnzmzmnxemkvepg.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_kAjtk9GXVqSMh0Zt_NfXKA_DZtzkPyi";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

// ==========================================
// GLOBAL VARIABLES
// ==========================================

let authMode = "register";
let currentUser = null;
let currentSearchSkill = "";
let currentSearchLocation = "";

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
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

// ==========================================
// USER PROFILE
// ==========================================

async function loadUserProfile(authUser) {
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("id", authUser.id)
    .single();

  if (error) {
    console.error("Profile error:", error);
    return null;
  }

  return {
    id: data.id,
    name: data.name,
    role: data.role,
    skill: data.skill || "",
    location: data.location || "",
    about: data.about || "",
    email: authUser.email
  };
}

// ==========================================
// NAVBAR
// ==========================================

function updateNavbar() {
  const nav = document.getElementById("navActions");

  if (!currentUser) {
    nav.innerHTML = `
      <button class="btn btn-outline" onclick="openAuth('login')">
        Log in
      </button>

      <button class="btn btn-primary" onclick="openAuth('register')">
        Join SkillBridge <span>↗</span>
      </button>
    `;
    return;
  }

  nav.innerHTML = `
    <button class="btn btn-outline" onclick="openDashboard()">
      My dashboard
    </button>

    <button class="btn btn-primary" onclick="logout()">
      Log out
    </button>
  `;
}

// ==========================================
// LOGIN / REGISTER MODAL
// ==========================================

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

  document.getElementById("workerExtra").classList.add("hidden");

  if (mode === "register") {
    title.textContent = "Create your account";
    subtitle.textContent = "Join our local community.";
    submit.textContent = "Create account →";

    registerFields.classList.remove("hidden");

    switchText.innerHTML = `
      Already have an account?
      <button type="button" onclick="openAuth('login')">
        Log in
      </button>
    `;
  } else {
    title.textContent = "Welcome back";
    subtitle.textContent = "Log in to your SkillBridge account.";
    submit.textContent = "Log in →";

    registerFields.classList.add("hidden");

    switchText.innerHTML = `
      New to SkillBridge?
      <button type="button" onclick="openAuth('register')">
        Create account
      </button>
    `;
  }

  modal.classList.remove("hidden");
}

function closeAuth() {
  document.getElementById("authModal").classList.add("hidden");
}

// ==========================================
// ROLE CHANGE
// ==========================================

document.getElementById("authRole").addEventListener("change", function () {
  document.getElementById("workerExtra").classList.toggle(
    "hidden",
    this.value !== "worker"
  );
});

// ==========================================
// AUTHENTICATION FORM
// ==========================================

document.getElementById("authForm").addEventListener("submit", async function(event) {
  event.preventDefault();

  const email = document.getElementById("authEmail").value.trim().toLowerCase();
  const password = document.getElementById("authPassword").value;
  const errorBox = document.getElementById("authError");
  const submitButton = document.getElementById("authSubmit");

  errorBox.textContent = "";
  submitButton.disabled = true;
  submitButton.textContent = "Please wait...";

  try {

    // ======================================
    // REGISTER
    // ======================================

    if (authMode === "register") {

      const name = document.getElementById("authName").value.trim();
      const role = document.getElementById("authRole").value;
      const skill = document.getElementById("authSkill").value.trim();
      const location = document.getElementById("authLocation").value.trim();
      const about = document.getElementById("authAbout").value.trim();

      if (!name) {
        errorBox.textContent = "Please enter your name.";
        return;
      }

      if (role === "worker" && (!skill || !location)) {
        errorBox.textContent = "Please enter your skill and location.";
        return;
      }

      const { data, error } = await supabaseClient.auth.signUp({
        email: email,
        password: password,

        options: {
          data: {
            name: name,
            role: role,
            skill: role === "worker" ? skill : "",
            location: role === "worker" ? location : "",
            about: role === "worker" ? about : ""
          }
        }
      });

      if (error) throw error;

      // Email confirmation may be required.
      if (!data.session) {
        errorBox.textContent =
          "Account created! Please check your email and confirm your account, then log in.";

        return;
      }

      currentUser = await loadUserProfile(data.user);

      if (!currentUser) {
        throw new Error("Account created, but profile could not be loaded. Please log in again.");
      }

      closeAuth();
      updateNavbar();
      await openDashboard();

    }

    // ======================================
    // LOGIN
    // ======================================

    else {

      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
      });

      if (error) throw error;

      currentUser = await loadUserProfile(data.user);

      if (!currentUser) {
        throw new Error("Your profile could not be loaded. Please contact support.");
      }

      closeAuth();
      updateNavbar();
      await openDashboard();
    }

  } catch (error) {

    console.error("Authentication error:", error);
    errorBox.textContent = error.message || "Something went wrong.";

  } finally {

    submitButton.disabled = false;
    submitButton.textContent =
      authMode === "register" ? "Create account →" : "Log in →";
  }
});

// ==========================================
// SEARCH WORKERS
// ==========================================

async function searchWorkers() {
  currentSearchSkill = document.getElementById("searchSkill")
    .value.trim();

  currentSearchLocation = document.getElementById("searchLocation")
    .value.trim();

  await displayWorkerResults();
}

async function chooseService(skill) {
  document.getElementById("searchSkill").value = skill;

  currentSearchSkill = skill;
  currentSearchLocation = "";

  await displayWorkerResults();
}

// ==========================================
// DISPLAY WORKERS
// ==========================================

async function displayWorkerResults() {
  const container = document.getElementById("workerResults");

  container.innerHTML = `
    <div class="empty-state" style="grid-column:1/-1">
      Loading professionals...
    </div>
  `;

  showSection("resultsPage");

  try {

    let query = supabaseClient
      .from("profiles")
      .select("*")
      .eq("role", "worker");

    if (currentSearchSkill) {
      query = query.ilike("skill", `%${currentSearchSkill}%`);
    }

    if (currentSearchLocation) {
      query = query.ilike("location", `%${currentSearchLocation}%`);
    }

    const { data: workers, error } = await query;

    if (error) throw error;

    if (!workers || workers.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <h3>No professionals found</h3>

          <p style="margin-top:10px">
            Try another skill or location.
          </p>

          <button class="btn btn-primary"
            style="margin-top:18px"
            onclick="openAuth('register')">
            Join as a worker
          </button>
        </div>
      `;

      return;
    }

    container.innerHTML = workers.map(worker => `
      <div class="worker-card">

        <div class="worker-avatar">
          ${escapeHTML(worker.name.charAt(0).toUpperCase())}
        </div>

        <h3>${escapeHTML(worker.name)}</h3>

        <p class="worker-skill">
          ${escapeHTML(worker.skill)}
        </p>

        <p>⌖ ${escapeHTML(worker.location)}</p>

        <p>
          ${escapeHTML(worker.about || "Skilled local professional ready to help.")}
        </p>

        <button class="btn btn-primary"
          onclick="bookWorker('${worker.id}')">
          Request booking →
        </button>

      </div>
    `).join("");

  } catch (error) {

    console.error("Worker search error:", error);

    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <h3>Unable to load professionals</h3>
        <p>${escapeHTML(error.message)}</p>
      </div>
    `;
  }
}

// ==========================================
// BOOK A WORKER
// ==========================================

async function bookWorker(workerId) {

  if (!currentUser) {
    openAuth("login");
    return;
  }

  if (currentUser.role !== "customer") {
    alert("Only customer accounts can book a professional.");
    return;
  }

  try {

    const { data: worker, error: workerError } = await supabaseClient
      .from("profiles")
      .select("*")
      .eq("id", workerId)
      .eq("role", "worker")
      .single();

    if (workerError) throw workerError;

    const description = prompt(
      "Briefly describe the work you need:"
    );

    if (description === null) return;

    if (!description.trim()) {
      alert("Please describe the work before booking.");
      return;
    }

    const { error } = await supabaseClient
      .from("bookings")
      .insert({
        customer_id: currentUser.id,
        customer_name: currentUser.name,
        worker_id: worker.id,
        worker_name: worker.name,
        skill: worker.skill,
        description: description.trim(),
        status: "Pending"
      });

    if (error) throw error;

    alert("Booking request sent successfully!");

    await openDashboard();

  } catch (error) {

    console.error("Booking error:", error);
    alert("Booking failed: " + error.message);
  }
}

// ==========================================
// OPEN DASHBOARD
// ==========================================

async function openDashboard() {

  if (!currentUser) {
    openAuth("login");
    return;
  }

  updateNavbar();
  showSection("dashboardPage");

  document.getElementById("dashboardTitle").textContent =
    `Hello, ${currentUser.name}`;

  document.getElementById("dashboardSubtitle").textContent =
    currentUser.role === "worker"
      ? "Manage your service requests and jobs."
      : "Track your service bookings.";

  document.getElementById("dashboardContent").innerHTML = `
    <div class="empty-state">Loading your bookings...</div>
  `;

  if (currentUser.role === "worker") {
    await renderWorkerDashboard(currentUser);
  } else {
    await renderCustomerDashboard(currentUser);
  }
}

// ==========================================
// GET BOOKINGS
// ==========================================

async function getMyBookings(user) {

  const column = user.role === "worker"
    ? "worker_id"
    : "customer_id";

  const { data, error } = await supabaseClient
    .from("bookings")
    .select("*")
    .eq(column, user.id)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data || [];
}

// ==========================================
// WORKER DASHBOARD
// ==========================================

async function renderWorkerDashboard(user) {

  const container = document.getElementById("dashboardContent");

  try {

    const bookings = await getMyBookings(user);

    if (!bookings.length) {
      container.innerHTML = `
        <div class="empty-state">
          You don't have any booking requests yet.
          New requests will appear here.
        </div>
      `;

      return;
    }

    container.innerHTML = `
      <div class="dashboard-content-grid">

        ${bookings.map(booking => `

          <div class="booking-card">

            <span class="status-pill">
              ${escapeHTML(booking.status)}
            </span>

            <h3 style="margin-top:13px">
              ${escapeHTML(booking.skill)} request
            </h3>

            <p>
              <strong>Customer:</strong>
              ${escapeHTML(booking.customer_name)}
            </p>

            <p>
              <strong>Work:</strong>
              ${escapeHTML(booking.description)}
            </p>

            <p>
              <strong>Date:</strong>
              ${escapeHTML(new Date(booking.created_at).toLocaleDateString())}
            </p>

            <div class="booking-actions">
              ${workerBookingButtons(booking)}
            </div>

          </div>

        `).join("")}

      </div>
    `;

  } catch (error) {

    console.error(error);

    container.innerHTML = `
      <div class="empty-state">
        Unable to load bookings: ${escapeHTML(error.message)}
      </div>
    `;
  }
}

// ==========================================
// WORKER BOOKING BUTTONS
// ==========================================

function workerBookingButtons(booking) {

  if (booking.status === "Pending") {

    return `
      <button class="btn btn-primary"
        onclick="updateBooking('${booking.id}','Accepted')">
        Accept
      </button>

      <button class="btn btn-outline"
        onclick="updateBooking('${booking.id}','Rejected')">
        Reject
      </button>
    `;
  }

  if (booking.status === "Accepted") {

    return `
      <button class="btn btn-primary"
        onclick="updateBooking('${booking.id}','In Progress')">
        Start work
      </button>
    `;
  }

  if (booking.status === "In Progress") {

    return `
      <button class="btn btn-primary"
        onclick="updateBooking('${booking.id}','Completed')">
        Mark completed
      </button>
    `;
  }

  return "";
}

// ==========================================
// CUSTOMER DASHBOARD
// ==========================================

async function renderCustomerDashboard(user) {

  const container = document.getElementById("dashboardContent");

  try {

    const bookings = await getMyBookings(user);

    if (!bookings.length) {

      container.innerHTML = `
        <div class="empty-state">

          <h3>No bookings yet</h3>

          <p style="margin:10px 0 17px">
            Find a professional and send your first booking request.
          </p>

          <button class="btn btn-primary" onclick="showHome()">
            Find a professional →
          </button>

        </div>
      `;

      return;
    }

    container.innerHTML = `
      <div class="dashboard-content-grid">

        ${bookings.map(booking => `

          <div class="booking-card">

            <span class="status-pill">
              ${escapeHTML(booking.status)}
            </span>

            <h3 style="margin-top:13px">
              ${escapeHTML(booking.skill)} booking
            </h3>

            <p>
              <strong>Professional:</strong>
              ${escapeHTML(booking.worker_name)}
            </p>

            <p>
              <strong>Work:</strong>
              ${escapeHTML(booking.description)}
            </p>

            <p>
              <strong>Date:</strong>
              ${escapeHTML(new Date(booking.created_at).toLocaleDateString())}
            </p>

            <div class="booking-actions">

              ${
                booking.status === "Pending"
                ? `
                  <button class="btn btn-outline"
                    onclick="updateBooking('${booking.id}','Cancelled')">
                    Cancel request
                  </button>
                `
                : ""
              }

              ${
                booking.status === "Completed"
                ? `
                  <button class="btn btn-primary"
                    onclick="updateBooking('${booking.id}','Confirmed')">
                    Confirm completion
                  </button>
                `
                : ""
              }

            </div>

          </div>

        `).join("")}

      </div>
    `;

  } catch (error) {

    console.error(error);

    container.innerHTML = `
      <div class="empty-state">
        Unable to load bookings: ${escapeHTML(error.message)}
      </div>
    `;
  }
}

// ==========================================
// UPDATE BOOKING STATUS
// ==========================================

async function updateBooking(bookingId, newStatus) {

  try {

    const { error } = await supabaseClient
      .from("bookings")
      .update({
        status: newStatus
      })
      .eq("id", bookingId);

    if (error) throw error;

    await openDashboard();

  } catch (error) {

    console.error("Update booking error:", error);

    alert("Unable to update booking: " + error.message);
  }
}

// ==========================================
// LOGOUT
// ==========================================

async function logout() {

  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    alert("Logout failed: " + error.message);
    return;
  }

  currentUser = null;

  updateNavbar();
  showHome();
}

// ==========================================
// INITIALIZE APPLICATION
// ==========================================

async function initApp() {

  updateNavbar();

  try {

    const { data, error } = await supabaseClient.auth.getSession();

    if (error) throw error;

    if (data.session) {

      currentUser = await loadUserProfile(data.session.user);

      updateNavbar();

    }

  } catch (error) {

    console.error("Session error:", error);
  }
}

// ==========================================
// AUTH STATE LISTENER
// ==========================================

supabaseClient.auth.onAuthStateChange((event, session) => {

  if (event === "SIGNED_OUT") {
    currentUser = null;
    updateNavbar();
    return;
  }

  if (event === "SIGNED_IN" && session) {

    // Load profile after the auth event finishes.
    setTimeout(async () => {

      currentUser = await loadUserProfile(session.user);

      updateNavbar();

    }, 0);
  }
});

// ==========================================
// CLOSE MODAL ON BACKGROUND CLICK
// ==========================================

document.getElementById("authModal").addEventListener("click", function(event) {

  if (event.target === this) {
    closeAuth();
  }

});

// ==========================================
// START APPLICATION
// ==========================================

initApp();
