const state = {
  complaints: [],
  filtered: [],
  lookups: {
    districts: {},
    offices: {},
    policeStations: {}
  }
};

const sampleCsvPath = "data/sample_complaints.csv";
const lookupPaths = {
  districts: "data/districts.csv",
  offices: "data/offices.csv",
  policeStations: "data/police-stations.csv"
};

const elements = {
  csvInput: document.getElementById("csvInput"),
  searchInput: document.getElementById("searchInput"),
  statusFilter: document.getElementById("statusFilter"),
  districtFilter: document.getElementById("districtFilter"),
  officeFilter: document.getElementById("officeFilter"),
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

  return parseCsvRecordsFromRows(rows).map(normalizeComplaint);
}

function parseCsvRecords(text) {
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

  return parseCsvRecordsFromRows(rows);
}

function parseCsvRecordsFromRows(rows) {
  if (!rows.length) {
    return [];
  }

  const headers = rows.shift().map(normalizeKey);
  return rows.map((values) => {
    const record = {};
    headers.forEach((header, index) => {
      record[header] = values[index] || "";
    });
    return record;
  });
}

function normalizeKey(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

function normalizeComplaint(record) {
  const firstName = record.first_name || "";
  const lastName = record.last_name || "";
  const complainantName = [firstName, lastName].filter(Boolean).join(" ").trim();
  const status = record.status_group || record.status || record.status_raw || record.status_of_complaint || "Pending";
  const statusDetail = record.status_of_complaint || record.status_raw || status;
  const address = [
    record.address_line1,
    record.address_line2,
    record.address_line3,
    record.village,
    record.tehsil
  ].filter(Boolean).join(", ");

  return {
    complaint_id: record.compl_reg_num || record.complaint_id || record.id || "",
    complaint_srno: record.compl_srno || "",
    date: formatDate(record.compl_reg_dt || record.date || record.received_date || ""),
    complainant: record.complainant || record.name || complainantName || "Not Specified",
    mobile: record.mobile || "",
    gender: record.gender || "",
    age: record.age || "",
    address,
    district: record.address_district || record.district_name || "",
    police_station: record.address_ps || record.police_station || record.station || record.submit_ps_cd || "",
    category: record.crime_category || record.incident_type || record.type_of_complaint || record.class_of_incident || record.category || record.complaint_type || "Not Specified",
    description: record.compl_desc || record.description || "",
    incident_place: record.incident_plc || "",
    reception_mode: record.reception_mode || "",
    source: record.complaint_source || record.reception_mode || "",
    status,
    status_detail: statusDetail,
    assigned_officer: record.io_details || record.assigned_officer || record.officer || "EO Not Assigned",
    transfer_district_cd: record.transfer_district_cd || "",
    transfer_office_cd: record.transfer_office_cd || "",
    transfer_ps_cd: record.transfer_ps_cd || "",
    transfer_district: lookupName("districts", record.transfer_district_cd),
    transfer_office: lookupName("offices", record.transfer_office_cd),
    transfer_police_station: lookupName("policeStations", record.transfer_ps_cd),
    respondent_categories: record.respondent_categories || "",
    purpose: record.complaint_purpose || "",
    priority: record.priority || derivePriority(statusDetail, record.compl_desc || "")
  };
}

function lookupName(group, id) {
  const key = String(id || "").trim();
  return key && state.lookups[group][key] ? state.lookups[group][key] : "";
}

function formatDate(value) {
  if (!value) {
    return "";
  }
  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }
  return value;
}

function derivePriority(statusDetail, description) {
  const text = `${statusDetail} ${description}`.toLowerCase();
  if (text.includes("urgent") || text.includes("high priority") || text.includes("immediate")) {
    return "High";
  }
  return "Normal";
}

function setComplaints(complaints) {
  state.complaints = complaints.map(enrichComplaint);
  populateFilters();
  applyFilters();
}

function enrichComplaint(item) {
  const transferDistrict = item.transfer_district || lookupName("districts", item.transfer_district_cd);
  const transferOffice = item.transfer_office || lookupName("offices", item.transfer_office_cd);
  const transferPoliceStation = item.transfer_police_station || lookupName("policeStations", item.transfer_ps_cd);

  return {
    ...item,
    transfer_district: transferDistrict,
    transfer_office: transferOffice,
    transfer_police_station: transferPoliceStation,
    district: transferDistrict || item.district,
    police_station: transferPoliceStation || item.police_station
  };
}

function populateFilters() {
  const statuses = uniqueValues(state.complaints.map((item) => item.status));
  const stations = uniqueValues(state.complaints.map((item) => item.police_station));
  const districts = uniqueValues(state.complaints.map((item) => item.district));
  const offices = uniqueValues(state.complaints.map((item) => item.transfer_office));

  fillSelect(elements.statusFilter, "All Status", statuses);
  fillSelect(elements.districtFilter, "All Districts", districts);
  fillSelect(elements.officeFilter, "All Offices", offices);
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
  const district = elements.districtFilter.value;
  const office = elements.officeFilter.value;
  const station = elements.stationFilter.value;

  state.filtered = state.complaints.filter((item) => {
    const searchable = [
      item.complaint_id,
      item.complaint_srno,
      item.complainant,
      item.mobile,
      item.district,
      item.police_station,
      item.transfer_office,
      item.transfer_district_cd,
      item.transfer_office_cd,
      item.transfer_ps_cd,
      item.category,
      item.description,
      item.status_detail,
      item.source,
      item.assigned_officer,
      item.priority
    ].join(" ").toLowerCase();

    return (!query || searchable.includes(query)) &&
      (!status || item.status === status) &&
      (!district || item.district === district) &&
      (!office || item.transfer_office === office) &&
      (!station || item.police_station === station);
  });

  render();
}

function render() {
  renderSummary();
  renderChart(elements.statusChart, countBy(state.filtered, "status"));
  renderChart(elements.categoryChart, countBy(state.filtered, "source"));
  renderTable();
}

function renderSummary() {
  elements.totalCount.textContent = state.filtered.length;
  elements.pendingCount.textContent = countMatchingStatus("Pending");
  elements.progressCount.textContent = state.filtered.filter((item) => item.source.toLowerCase() === "online").length;
  elements.resolvedCount.textContent = state.filtered.filter((item) => item.assigned_officer && item.assigned_officer !== "EO Not Assigned").length;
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
      <td>${escapeHtml(item.mobile)}</td>
      <td>${escapeHtml(item.police_station)}</td>
      <td>${escapeHtml(item.district)}</td>
      <td>${escapeHtml(item.transfer_office)}</td>
      <td>${escapeHtml(item.category)}</td>
      <td><span class="badge ${statusClass(item.status)}">${escapeHtml(item.status_detail)}</span></td>
      <td>${escapeHtml(item.source)}</td>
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
  loadLookups()
    .catch(function () {
      return null;
    })
    .then(fetchComplaints);
}

function fetchComplaints() {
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

function loadLookups() {
  return Promise.all([
    loadLookupCsv(lookupPaths.districts, "districts"),
    loadLookupCsv(lookupPaths.offices, "offices"),
    loadLookupCsv(lookupPaths.policeStations, "policeStations")
  ]);
}

function loadLookupCsv(path, group) {
  return fetch(path)
    .then(function (response) {
      if (!response.ok) {
        throw new Error("Lookup unavailable");
      }
      return response.text();
    })
    .then(function (text) {
      parseCsvRecords(text).forEach(function (record) {
        if (record.id && record.name) {
          state.lookups[group][String(record.id)] = record.name;
        }
      });
    });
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
elements.districtFilter.addEventListener("change", applyFilters);
elements.officeFilter.addEventListener("change", applyFilters);
elements.stationFilter.addEventListener("change", applyFilters);

loadComplaints();
