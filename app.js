const state = {
  complaints: [],
  filtered: []
};

const sampleCsvPath = "data/sample_complaints.csv";

const elements = {
  csvInput: document.getElementById("csvInput"),
  searchInput: document.getElementById("searchInput"),
  statusFilter: document.getElementById("statusFilter"),
  stationFilter: document.getElementById("stationFilter"),
  totalCount: document.getElementById("totalCount"),
  pendingCount: document.getElementById("pendingCount"),
  progressCount: document.getElementById("progressCount"),
  resolvedCount: document.getElementById("resolvedCount"),
  recordCount: document.getElementById("recordCount"),
  statusChart: document.getElementById("statusChart"),
  categoryChart: document.getElementById("categoryChart"),
  complaintsBody: document.getElementById("complaintsBody"),
  dataStatus: document.getElementById("dataStatus")
};

function parseCsv(text) {
  const rows = [];
  let current = "";
  let row = [];
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];

    if (char === '"' && inQuotes && next === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      row.push(current.trim());
      current = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") {
        index += 1;
      }
      row.push(current.trim());
      if (row.some(Boolean)) {
        rows.push(row);
      }
      row = [];
      current = "";
    } else {
      current += char;
    }
  }

  if (current || row.length) {
    row.push(current.trim());
    rows.push(row);
  }

  const headers = rows.shift().map(normalizeKey);
  return rows.map((values) => {
    const record = {};
    headers.forEach((header, index) => {
      record[header] = values[index] || "";
    });
    return normalizeComplaint(record);
  });
}

function normalizeKey(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

function normalizeComplaint(record) {
  return {
    complaint_id: record.complaint_id || record.id || "",
    date: record.date || record.received_date || "",
    complainant: record.complainant || record.name || "",
    police_station: record.police_station || record.station || "",
    category: record.category || record.complaint_type || "",
    status: record.status || "Pending",
    assigned_officer: record.assigned_officer || record.officer || "",
    priority: record.priority || "Normal"
  };
}

function setComplaints(complaints) {
  state.complaints = complaints;
  populateFilters();
  applyFilters();
}

function populateFilters() {
  const statuses = uniqueValues(state.complaints.map((item) => item.status));
  const stations = uniqueValues(state.complaints.map((item) => item.police_station));

  fillSelect(elements.statusFilter, "All Status", statuses);
  fillSelect(elements.stationFilter, "All Police Stations", stations);
}

function fillSelect(select, label, values) {
  const selected = select.value;
  select.innerHTML = `<option value="">${label}</option>`;
  values.forEach((value) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.appendChild(option);
  });
  select.value = values.includes(selected) ? selected : "";
}

function uniqueValues(values) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

function applyFilters() {
  const query = elements.searchInput.value.trim().toLowerCase();
  const status = elements.statusFilter.value;
  const station = elements.stationFilter.value;

  state.filtered = state.complaints.filter((item) => {
    const searchable = [
      item.complaint_id,
      item.complainant,
      item.police_station,
      item.category,
      item.assigned_officer,
      item.priority
    ].join(" ").toLowerCase();

    return (!query || searchable.includes(query)) &&
      (!status || item.status === status) &&
      (!station || item.police_station === station);
  });

  render();
}

function render() {
  renderSummary();
  renderChart(elements.statusChart, countBy(state.filtered, "status"));
  renderChart(elements.categoryChart, countBy(state.filtered, "category"));
  renderTable();
}

function renderSummary() {
  elements.totalCount.textContent = state.filtered.length;
  elements.pendingCount.textContent = countMatchingStatus("Pending");
  elements.progressCount.textContent = countMatchingStatus("In Progress");
  elements.resolvedCount.textContent = countMatchingStatus("Resolved");
  elements.recordCount.textContent = `${state.filtered.length} records`;
}

function countMatchingStatus(status) {
  return state.filtered.filter((item) => item.status.toLowerCase() === status.toLowerCase()).length;
}

function countBy(records, key) {
  return records.reduce((totals, item) => {
    const value = item[key] || "Not Specified";
    totals[value] = (totals[value] || 0) + 1;
    return totals;
  }, {});
}

function renderChart(container, totals) {
  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...entries.map((entry) => entry[1]), 1);

  container.innerHTML = entries.length ? "" : "<p>No records found.</p>";
  entries.forEach(([label, count]) => {
    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML = `
      <span>${escapeHtml(label)}</span>
      <div class="bar-track"><div class="bar-fill" style="width: ${(count / max) * 100}%"></div></div>
      <strong>${count}</strong>
    `;
    container.appendChild(row);
  });
}

function renderTable() {
  elements.complaintsBody.innerHTML = "";

  state.filtered.forEach((item) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${escapeHtml(item.complaint_id)}</td>
      <td>${escapeHtml(item.date)}</td>
      <td>${escapeHtml(item.complainant)}</td>
      <td>${escapeHtml(item.police_station)}</td>
      <td>${escapeHtml(item.category)}</td>
      <td><span class="badge ${statusClass(item.status)}">${escapeHtml(item.status)}</span></td>
      <td>${escapeHtml(item.assigned_officer)}</td>
      <td><span class="badge ${priorityClass(item.priority)}">${escapeHtml(item.priority)}</span></td>
    `;
    elements.complaintsBody.appendChild(row);
  });
}

function statusClass(status) {
  return status.toLowerCase().replace(/\s+/g, "-");
}

function priorityClass(priority) {
  return priority.toLowerCase() === "high" ? "high" : "";
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[char]));
}

function loadComplaints() {
  fetch("/api/complaints")
    .then(function (response) {
      if (!response.ok) {
        throw new Error("API unavailable");
      }
      return response.json();
    })
    .then(function (complaints) {
      const payload = Array.isArray(complaints) ? { source: "neon", records: complaints } : complaints;
      setComplaints(payload.records.map(normalizeComplaint));
      elements.dataStatus.textContent = payload.source === "sample"
        ? "Loaded sample API data. Add Neon DATABASE_URL in Vercel for live database data."
        : "Loaded from Neon database API.";
    })
    .catch(loadSampleData);
}

function loadSampleData() {
  fetch(sampleCsvPath)
    .then(function (response) {
      return response.text();
    })
    .then(function (text) {
      setComplaints(parseCsv(text));
      elements.dataStatus.textContent = "Loaded sample CSV data. Connect Neon DATABASE_URL to use live database data.";
    })
    .catch(function () {
      setComplaints([]);
      elements.dataStatus.textContent = "No data source loaded.";
    });
}

elements.csvInput.addEventListener("change", function (event) {
  const file = event.target.files[0];
  if (!file) {
    return;
  }

  const reader = new FileReader();
  reader.onload = function () {
    setComplaints(parseCsv(reader.result));
    elements.dataStatus.textContent = "Loaded uploaded CSV file.";
  };
  reader.readAsText(file);
});

elements.searchInput.addEventListener("input", applyFilters);
elements.statusFilter.addEventListener("change", applyFilters);
elements.stationFilter.addEventListener("change", applyFilters);

loadComplaints();
