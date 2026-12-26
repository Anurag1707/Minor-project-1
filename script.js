const WORKERS_KEY = "kaamsetu_workers_v1";
const REQUESTS_KEY = "kaamsetu_requests_v1";

const DEFAULT_WORKERS = [
  {
    id: "w1",
    name: "Rajesh Verma",
    skill: "Electrician",
    area: "Vijay Nagar",
    experience: 6,
    charge: 200,
    phone: "9826012345",
    availability: "Available Today"
  },
  {
    id: "w2",
    name: "Suresh Yadav",
    skill: "Plumber",
    area: "Civil Lines",
    experience: 8,
    charge: 250,
    phone: "9826054321",
    availability: "Available Today"
  },
  {
    id: "w3",
    name: "Manoj Tiwari",
    skill: "Carpenter",
    area: "Wright Town",
    experience: 5,
    charge: 300,
    phone: "9425112233",
    availability: "Busy"
  },
  {
    id: "w4",
    name: "Deepak Patel",
    skill: "Electrician",
    area: "Adhartal",
    experience: 4,
    charge: 180,
    phone: "9752098765",
    availability: "Available Today"
  },
  {
    id: "w5",
    name: "Ramesh Sahu",
    skill: "AC Technician",
    area: "Napier Town",
    experience: 7,
    charge: 350,
    phone: "9893044556",
    availability: "Available Today"
  },
  {
    id: "w6",
    name: "Anil Vishwakarma",
    skill: "Carpenter",
    area: "Gwarighat",
    experience: 10,
    charge: 280,
    phone: "9425887766",
    availability: "Busy"
  }
];

function getWorkers() {
  const saved = localStorage.getItem(WORKERS_KEY);
  if (!saved) {
    localStorage.setItem(WORKERS_KEY, JSON.stringify(DEFAULT_WORKERS));
    return [...DEFAULT_WORKERS];
  }
  return JSON.parse(saved);
}

function saveWorkers(workers) {
  localStorage.setItem(WORKERS_KEY, JSON.stringify(workers));
}

function getRequests() {
  return JSON.parse(localStorage.getItem(REQUESTS_KEY) || "[]");
}

function saveRequests(reqs) {
  localStorage.setItem(REQUESTS_KEY, JSON.stringify(reqs));
}

let toastTimer;
function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add("hidden"), 2800);
}

// Tab switching
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

// Render Workers with Filtering & Sorting
function renderWorkers() {
  const workers = getWorkers();
  const query = document.getElementById("search-input").value.trim().toLowerCase();
  const skill = document.getElementById("filter-skill").value;
  const area = document.getElementById("filter-area").value;
  const sortBy = document.getElementById("sort-by").value;
  const onlyAvail = document.getElementById("only-available").checked;

  document.getElementById("stat-total").textContent = workers.length;
  document.getElementById("stat-available").textContent = workers.filter(
    (w) => w.availability === "Available Today"
  ).length;

  let filtered = workers.filter((w) => {
    const matchQuery =
      !query ||
      w.name.toLowerCase().includes(query) ||
      w.skill.toLowerCase().includes(query) ||
      w.area.toLowerCase().includes(query);
    const matchSkill = skill === "All" || w.skill === skill;
    const matchArea = area === "All" || w.area === area;
    const matchAvail = !onlyAvail || w.availability === "Available Today";
    return matchQuery && matchSkill && matchArea && matchAvail;
  });

  if (sortBy === "availability") {
    filtered.sort((a, b) => {
      if (a.availability === b.availability) return b.experience - a.experience;
      return a.availability === "Available Today" ? -1 : 1;
    });
  } else if (sortBy === "experience") {
    filtered.sort((a, b) => b.experience - a.experience);
  } else if (sortBy === "charge") {
    filtered.sort((a, b) => a.charge - b.charge);
  }

  const grid = document.getElementById("worker-grid");
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state">No workers found matching your filters. Try another area or skill.</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((w) => {
      const isAvail = w.availability === "Available Today";
      return `
      <div class="worker-card">
        <div class="worker-top">
          <div>
            <div class="worker-name">${w.name}</div>
            <div class="worker-skill">${w.skill}</div>
          </div>
          <span class="status-pill ${isAvail ? "status-available" : "status-busy"}">
            ${w.availability}
          </span>
        </div>
        <div class="worker-meta">
          <div>Area: <strong>${w.area}</strong></div>
          <div>Exp: <strong>${w.experience} yrs</strong></div>
          <div>Charge: <strong>₹${w.charge}/visit</strong></div>
          <div>Phone: <strong>${w.phone}</strong></div>
        </div>
        <div class="worker-actions">
          <button class="btn btn-primary" style="flex:1" onclick="openBooking('${w.id}')">Book / Request</button>
          <a class="btn btn-outline" href="tel:${w.phone}">Call</a>
        </div>
      </div>`;
    })
    .join("");
}

// Filter listeners
["search-input", "filter-skill", "filter-area", "sort-by", "only-available"].forEach((id) => {
  document.getElementById(id).addEventListener("input", renderWorkers);
  document.getElementById(id).addEventListener("change", renderWorkers);
});

// Register Worker Form
document.getElementById("worker-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const workers = getWorkers();
  const newWorker = {
    id: "w" + Date.now(),
    name: document.getElementById("w-name").value.trim(),
    skill: document.getElementById("w-skill").value,
    area: document.getElementById("w-area").value,
    experience: Number(document.getElementById("w-exp").value),
    charge: Number(document.getElementById("w-charge").value),
    phone: document.getElementById("w-phone").value.trim(),
    availability: document.getElementById("w-availability").value
  };
  workers.unshift(newWorker);
  saveWorkers(workers);
  e.target.reset();
  renderWorkers();
  showToast(`${newWorker.name} registered successfully!`);
  document.querySelector('[data-tab="find"]').click();
});

// Booking Modal
const modal = document.getElementById("booking-modal");
window.openBooking = function (workerId) {
  const worker = getWorkers().find((w) => w.id === workerId);
  if (!worker) return;
  document.getElementById("b-worker-id").value = worker.id;
  document.getElementById("modal-worker-info").textContent =
    `Requesting ${worker.name} (${worker.skill} • ${worker.area} • ₹${worker.charge}/visit)`;
  modal.classList.remove("hidden");
};

document.getElementById("close-modal").addEventListener("click", () => {
  modal.classList.add("hidden");
});

document.getElementById("booking-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const workerId = document.getElementById("b-worker-id").value;
  const worker = getWorkers().find((w) => w.id === workerId);
  if (!worker) return;

  const reqs = getRequests();
  reqs.unshift({
    id: "r" + Date.now(),
    workerName: worker.name,
    workerSkill: worker.skill,
    customerName: document.getElementById("b-customer").value.trim(),
    customerPhone: document.getElementById("b-phone").value.trim(),
    address: document.getElementById("b-address").value.trim(),
    issue: document.getElementById("b-issue").value.trim(),
    status: "Pending",
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  });
  saveRequests(reqs);
  e.target.reset();
  modal.classList.add("hidden");
  renderRequests();
  showToast(`Job request sent to ${worker.name}!`);
});

// Render Job Requests
function renderRequests() {
  const reqs = getRequests();
  document.getElementById("req-count").textContent = reqs.length;
  const list = document.getElementById("requests-list");

  if (reqs.length === 0) {
    list.innerHTML = `<div class="empty-state">No job requests yet. Book a worker from the "Find Workers" tab to see requests here.</div>`;
    return;
  }

  list.innerHTML = reqs
    .map((r) => {
      const badgeClass =
        r.status === "Completed" || r.status === "Accepted"
          ? "status-available"
          : "status-busy";
      return `
      <div class="request-card">
        <div class="req-info">
          <h4>${r.customerName} → ${r.workerName} (${r.workerSkill})</h4>
          <p><strong>Issue:</strong> ${r.issue}</p>
          <p><strong>Address:</strong> ${r.address} • <strong>Phone:</strong> ${r.customerPhone} • ${r.time}</p>
        </div>
        <div class="req-actions">
          <span class="status-pill ${badgeClass}">${r.status}</span>
          ${
            r.status === "Pending"
              ? `<button class="btn btn-primary btn-sm" onclick="updateReqStatus('${r.id}', 'Accepted')">Accept</button>`
              : ""
          }
          ${
            r.status === "Accepted"
              ? `<button class="btn btn-success btn-sm" onclick="updateReqStatus('${r.id}', 'Completed')">Mark Done</button>`
              : ""
          }
        </div>
      </div>`;
    })
    .join("");
}

window.updateReqStatus = function (id, newStatus) {
  const reqs = getRequests().map((r) => (r.id === id ? { ...r, status: newStatus } : r));
  saveRequests(reqs);
  renderRequests();
  showToast(`Request marked as ${newStatus}`);
};

document.getElementById("clear-requests").addEventListener("click", () => {
  const remaining = getRequests().filter((r) => r.status !== "Completed");
  saveRequests(remaining);
  renderRequests();
  showToast("Cleared completed requests");
});

// Init
renderWorkers();
renderRequests();
