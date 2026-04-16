const state = {
    currentSection: "dashboard",
    selectedEmployeeId: null,
    dashboard: null,
    employees: []
};

const refs = {};
let messageTimer = null;

const currencyFormatter = new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0
});

const numberFormatter = new Intl.NumberFormat("es-MX");

document.addEventListener("DOMContentLoaded", () => {
    cacheElements();
    bindEvents();
    updateDateChip();
    resetIncidentForm();
    window.setInterval(updateDateChip, 60000);
    initializeApp().catch(handleAsyncError);
});

function cacheElements() {
    refs.navItems = [...document.querySelectorAll(".nav-item")];
    refs.sections = [...document.querySelectorAll(".module-section")];
    refs.sectionTitle = document.getElementById("section-title");
    refs.currentDate = document.getElementById("current-date");
    refs.weatherTemperature = document.getElementById("weather-temperature");
    refs.weatherMeta = document.getElementById("weather-meta");
    refs.appMessage = document.getElementById("app-message");

    refs.dashboardHeroContent = document.getElementById("dashboard-hero-content");
    refs.dashboardMetrics = document.getElementById("dashboard-metrics");
    refs.dashboardActions = document.getElementById("dashboard-actions");
    refs.dashboardHires = document.getElementById("dashboard-hires");
    refs.dashboardDepartments = document.getElementById("dashboard-departments");
    refs.dashboardSalaryCompare = document.getElementById("dashboard-salary-compare");
    refs.dashboardGender = document.getElementById("dashboard-gender");
    refs.dashboardIncidents = document.getElementById("dashboard-incidents");

    refs.employeeSearchForm = document.getElementById("employee-search-form");
    refs.employeeSearchInput = document.getElementById("employee-search-input");
    refs.employeesList = document.getElementById("employees-list");
    refs.employeeDetail = document.getElementById("employee-detail");

    refs.departmentSearchForm = document.getElementById("department-search-form");
    refs.departmentSearchInput = document.getElementById("department-search-input");
    refs.departmentsGrid = document.getElementById("departments-grid");

    refs.compensationOverview = document.getElementById("compensation-overview");
    refs.compensationHistoryForm = document.getElementById("compensation-history-form");
    refs.compensationEmployeeInput = document.getElementById("compensation-employee-input");
    refs.compensationHistory = document.getElementById("compensation-history");

    refs.incidentForm = document.getElementById("incident-form");
    refs.incidentId = document.getElementById("incident-id");
    refs.incidentType = document.getElementById("incident-type");
    refs.incidentDate = document.getElementById("incident-date");
    refs.incidentDescription = document.getElementById("incident-description");
    refs.incidentEstatus = document.getElementById("incident-estatus");
    refs.incidentEmployeeId = document.getElementById("incident-employee-id");
    refs.incidentReset = document.getElementById("incident-reset");
    refs.incidentSearchForm = document.getElementById("incident-search-form");
    refs.incidentSearchInput = document.getElementById("incident-search-input");
    refs.incidentsList = document.getElementById("incidents-list");
}

function bindEvents() {
    refs.navItems.forEach((item) => {
        item.addEventListener("click", () => setSection(item.dataset.section));
    });

    refs.employeeSearchForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        await loadEmployees(refs.employeeSearchInput.value.trim());
    });

    refs.departmentSearchForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        await loadDepartments(refs.departmentSearchInput.value.trim());
    });

    refs.compensationHistoryForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const employeeId = refs.compensationEmployeeInput.value.trim();

        if (!employeeId) {
            showMessage("Escribe un numero de empleado para consultar el historial.", "error");
            return;
        }

        await loadCompensationHistory(employeeId);
    });

    refs.incidentForm.addEventListener("submit", saveIncident);
    refs.incidentReset.addEventListener("click", resetIncidentForm);

    refs.incidentSearchForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        await loadIncidents(refs.incidentSearchInput.value.trim());
    });

    document.addEventListener("click", handleDelegatedClick);
}

async function initializeApp() {
    setSkeletons();

    await Promise.all([
        loadDashboard(),
        loadEmployees(),
        loadDepartments(),
        loadCompensationOverview(),
        loadIncidents()
    ]);

    loadWeather();
}

function setSkeletons() {
    refs.dashboardMetrics.innerHTML = skeletonCards(4);
    refs.dashboardActions.innerHTML = skeletonCards(3);
    refs.dashboardHires.innerHTML = skeletonRows(3);
    refs.dashboardDepartments.innerHTML = skeletonRows(3);
    refs.dashboardSalaryCompare.innerHTML = skeletonRows(3);
    refs.dashboardIncidents.innerHTML = skeletonCards(2);
    refs.employeesList.innerHTML = '<div class="empty-state">Cargando empleados...</div>';
    refs.departmentsGrid.innerHTML = skeletonCards(6);
    refs.compensationOverview.innerHTML = '<div class="empty-state">Cargando comparativo de salarios...</div>';
    refs.incidentsList.innerHTML = '<div class="empty-state">Cargando incidencias...</div>';
}

function skeletonCards(total) {
    return Array.from({ length: total }, () => `
        <div class="summary-card">
            <div class="muted">Cargando...</div>
        </div>
    `).join("");
}

function skeletonRows(total) {
    return Array.from({ length: total }, () => `
        <div class="stack-item">
            <span>Cargando...</span>
            <span class="muted">...</span>
        </div>
    `).join("");
}

function setSection(sectionId) {
    state.currentSection = sectionId;

    refs.navItems.forEach((item) => {
        item.classList.toggle("is-active", item.dataset.section === sectionId);
    });

    refs.sections.forEach((section) => {
        section.classList.toggle("is-visible", section.id === sectionId);
    });

    const label = refs.navItems.find((item) => item.dataset.section === sectionId)?.textContent || "Dashboard";
    refs.sectionTitle.textContent = label;
}

function updateDateChip() {
    refs.currentDate.textContent = new Intl.DateTimeFormat("es-MX", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    }).format(new Date());
}

async function api(path, options = {}) {
    const response = await fetch(path, {
        headers: {
            "Content-Type": "application/json"
        },
        ...options
    });

    if (response.status === 204) {
        return null;
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || "La solicitud no se pudo completar");
    }

    return data;
}

async function loadDashboard() {
    const dashboard = await api("/api/dashboard");
    state.dashboard = dashboard;
    renderDashboard(dashboard);
}

function renderDashboard(data) {
    const { metrics, highlights, recentHires, departmentHeadcount, salaryByTitle, genderDistribution, incidentsSnapshot } = data;
    const largestDepartmentLabel = highlights.largestDepartment
        ? `${highlights.largestDepartment.dept_name} concentra ${numberFormatter.format(highlights.largestDepartment.total)} personas activas.`
        : "No hay datos de departamentos disponibles.";
    const highestPaidTitleLabel = highlights.highestPaidTitle
        ? `El titulo mejor remunerado hoy es ${highlights.highestPaidTitle.title}.`
        : "No hay comparativo salarial disponible.";

    refs.dashboardHeroContent.innerHTML = `
        <div>
            <p class="eyebrow">Dashboard</p>
            <h3>Vista central del sistema de gestion de recursos humanos</h3>
            <p>Supervisa personas activas, focos operativos y senales salariales en un solo lugar. El tablero prioriza decisiones rapidas sin perder el detalle de empleados, departamentos e incidencias.</p>
        </div>
        <div class="hero-badges">
            <div class="hero-badge">${largestDepartmentLabel}</div>
            <div class="hero-badge">${highestPaidTitleLabel}</div>
            <div class="hero-badge">Ultima alta visible: ${highlights.newestHire ? escapeHtml(fullName(highlights.newestHire)) : "Sin dato"}.</div>
        </div>
    `;

    refs.dashboardMetrics.innerHTML = [
        metricCard("Total empleados", metrics.totalEmployees, "Base historica completa"),
        metricCard("Activos", metrics.activeEmployees, "Colaboradores con asignacion vigente"),
        metricCard("Departamentos", metrics.departments, "Estructura organizacional actual"),
        metricCard("Salario promedio", currencyFormatter.format(metrics.avgSalary), "Promedio de salarios vigentes")
    ].join("");

    refs.dashboardActions.innerHTML = `
        <div class="action-card">
            <h4>Explorar empleados</h4>
            <p>Busca por nombre o numero y abre el detalle con historial inmediato.</p>
            <button class="jump-button" data-jump-section="employees">Ir a empleados</button>
        </div>
        <div class="action-card">
            <h4>Comparar estructura</h4>
            <p>Revisa rapidamente dotacion, salario promedio y managers activos por area.</p>
            <button class="jump-button" data-jump-section="departments">Ver departamentos</button>
        </div>
        <div class="action-card">
            <h4>Atender incidencias</h4>
            <p>${numberFormatter.format(metrics.openIncidents)} incidencias abiertas requieren seguimiento de RRHH.</p>
            <button class="jump-button" data-jump-section="incidents">Gestionar incidencias</button>
        </div>
    `;

    refs.dashboardHires.innerHTML = recentHires.map((hire) => `
        <div class="stack-item">
            <div>
                <strong>${escapeHtml(fullName(hire))}</strong>
                <span>Empleado #${numberFormatter.format(hire.emp_no)}</span>
            </div>
            <div>
                <strong>${formatDate(hire.hire_date)}</strong>
                <span>Fecha de ingreso</span>
            </div>
        </div>
    `).join("");

    refs.dashboardDepartments.innerHTML = renderBars(departmentHeadcount, "dept_name", "total");
    refs.dashboardSalaryCompare.innerHTML = salaryByTitle.slice(0, 5).map((item) => `
        <div class="stack-item">
            <div>
                <strong>${escapeHtml(item.title)}</strong>
                <span>${numberFormatter.format(item.total_people)} personas</span>
            </div>
            <div>
                <strong>${currencyFormatter.format(item.avg_salary)}</strong>
                <span>Promedio actual</span>
            </div>
        </div>
    `).join("");

    refs.dashboardGender.innerHTML = genderDistribution.map((item) => `
        <div class="pill">${item.gender === "M" ? "Masculino" : "Femenino"}: ${numberFormatter.format(item.total)}</div>
    `).join("");

    refs.dashboardIncidents.innerHTML = incidentsSnapshot.length
        ? incidentsSnapshot.map((incident) => `
            <div class="incident-card">
                <h4>${escapeHtml(incident.tipo)}</h4>
                <p>${escapeHtml(incident.descripcion)}</p>
                <div class="tag-row">
                    <span class="tag">${escapeHtml(incident.estatus)}</span>
                    <span class="tag">${formatDate(incident.fecha)}</span>
                    <span class="tag">Emp. ${incident.emp_no ? numberFormatter.format(incident.emp_no) : "N/A"}</span>
                </div>
            </div>
        `).join("")
        : '<div class="empty-state">No hay incidencias abiertas para mostrar.</div>';
}

function metricCard(label, value, note) {
    return `
        <article class="metric-card">
            <span>${label}</span>
            <strong>${typeof value === "number" ? numberFormatter.format(value) : value}</strong>
            <small>${note}</small>
        </article>
    `;
}

function renderBars(items, labelKey, valueKey) {
    if (!items.length) {
        return '<div class="empty-state">No hay datos para visualizar.</div>';
    }

    const maxValue = Math.max(...items.map((item) => Number(item[valueKey]) || 0), 1);

    return items.map((item) => {
        const value = Number(item[valueKey]) || 0;
        const width = Math.max((value / maxValue) * 100, 6);

        return `
            <div class="bar-line">
                <div class="stack-item">
                    <div>
                        <strong>${escapeHtml(item[labelKey])}</strong>
                        <span>${numberFormatter.format(value)} registros</span>
                    </div>
                    <div>
                        <strong>${numberFormatter.format(value)}</strong>
                        <span>Actual</span>
                    </div>
                </div>
                <div class="bar-track">
                    <div class="bar-fill" style="width:${width}%"></div>
                </div>
            </div>
        `;
    }).join("");
}

async function loadEmployees(search = "") {
    const query = new URLSearchParams();
    query.set("limit", "25");
    if (search) {
        query.set("search", search);
    }

    const employees = await api(`/api/employees?${query.toString()}`);
    state.employees = employees;
    renderEmployeesTable(employees);

    if (employees.length && (!state.selectedEmployeeId || !employees.some((employee) => employee.emp_no === state.selectedEmployeeId))) {
        await loadEmployeeDetail(employees[0].emp_no);
    } else if (!employees.length) {
        refs.employeeDetail.innerHTML = '<div class="empty-state">No se encontraron empleados con ese criterio.</div>';
    }
}

function renderEmployeesTable(employees) {
    if (!employees.length) {
        refs.employeesList.innerHTML = '<div class="empty-state">No hay empleados para mostrar.</div>';
        return;
    }

    refs.employeesList.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>No.</th>
                    <th>Nombre</th>
                    <th>Departamento</th>
                    <th>Titulo</th>
                    <th>Salario</th>
                </tr>
            </thead>
            <tbody>
                ${employees.map((employee) => `
                    <tr data-employee-id="${employee.emp_no}" class="${employee.emp_no === state.selectedEmployeeId ? "is-selected" : ""}">
                        <td>${numberFormatter.format(employee.emp_no)}</td>
                        <td>${escapeHtml(fullName(employee))}</td>
                        <td>${escapeHtml(employee.dept_name || "Sin asignacion")}</td>
                        <td>${escapeHtml(employee.title || "Sin titulo vigente")}</td>
                        <td>${employee.salary ? currencyFormatter.format(employee.salary) : "Sin dato"}</td>
                    </tr>
                `).join("")}
            </tbody>
        </table>
    `;
}

async function loadEmployeeDetail(employeeId) {
    const detail = await api(`/api/employees/${employeeId}`);
    state.selectedEmployeeId = detail.emp_no;
    renderEmployeesTable(state.employees);
    renderEmployeeDetail(detail);
}

function renderEmployeeDetail(detail) {
    refs.employeeDetail.innerHTML = `
        <div class="summary-card">
            <div class="detail-card-head">
                <div>
                    <p class="eyebrow">Detalle</p>
                    <h3>${escapeHtml(detail.first_name)} ${escapeHtml(detail.last_name)}</h3>
                    <p class="muted">Empleado #${numberFormatter.format(detail.emp_no)}</p>
                </div>
                <button class="ghost-button" data-action="open-compensation" data-employee-id="${detail.emp_no}">Ver compensacion</button>
            </div>
            <div class="detail-meta">
                <div class="detail-chip">${detail.gender === "M" ? "Masculino" : "Femenino"}</div>
                <div class="detail-chip">${escapeHtml(detail.dept_name || "Sin asignacion")}</div>
                <div class="detail-chip">${escapeHtml(detail.title || "Sin titulo vigente")}</div>
            </div>
        </div>
        <div class="sub-grid">
            <div class="summary-card">
                <h4>Ingreso</h4>
                <strong>${formatDate(detail.hire_date)}</strong>
                <p>Fecha de alta laboral</p>
            </div>
            <div class="summary-card">
                <h4>Salario actual</h4>
                <strong>${detail.salary ? currencyFormatter.format(detail.salary) : "Sin dato"}</strong>
                <p>Compensacion vigente</p>
            </div>
            <div class="summary-card">
                <h4>Nacimiento</h4>
                <strong>${formatDate(detail.birth_date)}</strong>
                <p>Dato de expediente</p>
            </div>
        </div>
        <div class="history-block">
            <h4>Historial de titulos</h4>
            ${detail.titleHistory.slice(0, 5).map((item) => historyRow(item.title, item.from_date, item.to_date)).join("")}
        </div>
        <div class="history-block">
            <h4>Historial salarial</h4>
            ${detail.salaryHistory.slice(0, 5).map((item) => historyRow(currencyFormatter.format(item.salary), item.from_date, item.to_date)).join("")}
        </div>
    `;
}

async function loadDepartments(search = "") {
    const query = new URLSearchParams();
    if (search) {
        query.set("search", search);
    }

    const departments = await api(`/api/departments?${query.toString()}`);

    refs.departmentsGrid.innerHTML = departments.length
        ? departments.map((department) => `
            <article class="department-card">
                <p class="eyebrow">${escapeHtml(department.dept_no)}</p>
                <h4>${escapeHtml(department.dept_name)}</h4>
                <strong>${numberFormatter.format(department.current_headcount)}</strong>
                <p>Personas activas</p>
                <div class="tag-row">
                    <span class="tag">Managers activos: ${numberFormatter.format(department.active_managers)}</span>
                    <span class="tag">Promedio: ${currencyFormatter.format(department.avg_salary)}</span>
                </div>
            </article>
        `).join("")
        : '<div class="empty-state">No hay departamentos que coincidan con el filtro.</div>';
}

async function loadCompensationOverview() {
    const overview = await api("/api/compensation/overview");

    refs.compensationOverview.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Titulo</th>
                    <th>Personas</th>
                    <th>Promedio</th>
                    <th>Minimo</th>
                    <th>Maximo</th>
                </tr>
            </thead>
            <tbody>
                ${overview.map((item) => `
                    <tr>
                        <td>${escapeHtml(item.title)}</td>
                        <td>${numberFormatter.format(item.total_people)}</td>
                        <td>${currencyFormatter.format(item.avg_salary)}</td>
                        <td>${currencyFormatter.format(item.min_salary)}</td>
                        <td>${currencyFormatter.format(item.max_salary)}</td>
                    </tr>
                `).join("")}
            </tbody>
        </table>
    `;
}

async function loadCompensationHistory(employeeId) {
    const detail = await api(`/api/compensation/history/${employeeId}`);
    refs.compensationEmployeeInput.value = employeeId;

    refs.compensationHistory.innerHTML = `
        <div class="summary-card">
            <p class="eyebrow">Empleado</p>
            <h3>${escapeHtml(fullName(detail.employee))}</h3>
            <p class="muted">#${numberFormatter.format(detail.employee.emp_no)} · ${escapeHtml(detail.employee.dept_name || "Sin asignacion")}</p>
            <div class="tag-row">
                <span class="tag">${escapeHtml(detail.employee.current_title || "Sin titulo vigente")}</span>
                <span class="tag">${detail.employee.current_salary ? currencyFormatter.format(detail.employee.current_salary) : "Sin salario vigente"}</span>
            </div>
        </div>
        <div class="history-block">
            <h4>Titulos historicos</h4>
            ${detail.titleHistory.slice(0, 8).map((item) => historyRow(item.title, item.from_date, item.to_date)).join("")}
        </div>
        <div class="history-block">
            <h4>Salarios historicos</h4>
            ${detail.salaryHistory.slice(0, 8).map((item) => historyRow(currencyFormatter.format(item.salary), item.from_date, item.to_date)).join("")}
        </div>
    `;
}

async function loadIncidents(search = "") {
    const query = new URLSearchParams();
    if (search) {
        query.set("search", search);
    }

    const incidents = await api(`/api/incidents?${query.toString()}`);

    refs.incidentsList.innerHTML = incidents.length
        ? incidents.map((incident) => `
            <div class="incident-row">
                <div>
                    <h4>${escapeHtml(incident.tipo)}</h4>
                    <p class="muted">${formatDate(incident.fecha)}</p>
                    <div class="tag-row">
                        <span class="tag">${escapeHtml(incident.estatus)}</span>
                        <span class="tag">Empleado: ${incident.emp_no ? numberFormatter.format(incident.emp_no) : "N/A"}</span>
                        <span class="tag">ID: ${numberFormatter.format(incident.id_incidencia)}</span>
                    </div>
                    <p>${escapeHtml(incident.descripcion || "Sin descripcion registrada.")}</p>
                </div>
                <div class="incident-row-actions">
                    <button class="mini-button" data-action="edit-incident" data-incident-id="${incident.id_incidencia}">Editar</button>
                    <button class="mini-button" data-action="delete-incident" data-incident-id="${incident.id_incidencia}">Eliminar</button>
                </div>
            </div>
        `).join("")
        : '<div class="empty-state">No hay incidencias para mostrar.</div>';
}

async function saveIncident(event) {
    event.preventDefault();

    const payload = {
        emp_no: refs.incidentEmployeeId.value.trim(),
        tipo: refs.incidentType.value.trim(),
        fecha: refs.incidentDate.value,
        descripcion: refs.incidentDescription.value.trim(),
        estatus: refs.incidentEstatus.value
    };

    const incidentId = refs.incidentId.value.trim();
    const method = incidentId ? "PUT" : "POST";
    const path = incidentId ? `/api/incidents/${incidentId}` : "/api/incidents";

    await api(path, {
        method,
        body: JSON.stringify(payload)
    });

    await Promise.all([loadIncidents(refs.incidentSearchInput.value.trim()), loadDashboard()]);
    resetIncidentForm();
    showMessage(incidentId ? "Incidencia actualizada." : "Incidencia creada.", "success");
}

function resetIncidentForm() {
    if (!refs.incidentForm) {
        return;
    }

    refs.incidentForm.reset();
    refs.incidentId.value = "";
    refs.incidentEstatus.value = "Abierta";
    refs.incidentDate.value = new Date().toISOString().slice(0, 10);
}

async function editIncident(incidentId) {
    const incident = await api(`/api/incidents/${incidentId}`);
    refs.incidentId.value = incident.id_incidencia;
    refs.incidentType.value = incident.tipo || "";
    refs.incidentDate.value = incident.fecha || "";
    refs.incidentDescription.value = incident.descripcion || "";
    refs.incidentEstatus.value = incident.estatus || "Abierta";
    refs.incidentEmployeeId.value = incident.emp_no || "";
    setSection("incidents");
    showMessage(`Editando incidencia #${incident.id_incidencia}.`, "success");
}

async function removeIncident(incidentId) {
    const confirmed = window.confirm("Deseas eliminar esta incidencia?");
    if (!confirmed) {
        return;
    }

    await api(`/api/incidents/${incidentId}`, { method: "DELETE" });
    await Promise.all([loadIncidents(refs.incidentSearchInput.value.trim()), loadDashboard()]);

    if (String(refs.incidentId.value) === String(incidentId)) {
        resetIncidentForm();
    }

    showMessage("Incidencia eliminada.", "success");
}

function handleDelegatedClick(event) {
    const jumpButton = event.target.closest("[data-jump-section]");
    if (jumpButton) {
        setSection(jumpButton.dataset.jumpSection);
        return;
    }

    const employeeRow = event.target.closest("[data-employee-id]");
    if (employeeRow && employeeRow.tagName === "TR") {
        loadEmployeeDetail(employeeRow.dataset.employeeId).catch(handleAsyncError);
        return;
    }

    const actionButton = event.target.closest("[data-action]");
    if (!actionButton) {
        return;
    }

    const { action, employeeId, incidentId } = actionButton.dataset;

    if (action === "open-compensation") {
        setSection("compensation");
        loadCompensationHistory(employeeId).catch(handleAsyncError);
        return;
    }

    if (action === "edit-incident") {
        editIncident(incidentId).catch(handleAsyncError);
        return;
    }

    if (action === "delete-incident") {
        removeIncident(incidentId).catch(handleAsyncError);
    }
}

function loadWeather() {
    refs.weatherTemperature.textContent = "--";
    refs.weatherMeta.textContent = "Solicitando ubicacion";

    if (!("geolocation" in navigator)) {
        refs.weatherMeta.textContent = "Geolocalizacion no disponible";
        return;
    }

    navigator.geolocation.getCurrentPosition(
        async ({ coords }) => {
            try {
                const query = new URLSearchParams({
                    latitude: String(coords.latitude),
                    longitude: String(coords.longitude),
                    current: "temperature_2m,weather_code",
                    timezone: "auto"
                });
                const response = await fetch(`https://api.open-meteo.com/v1/forecast?${query.toString()}`);
                const weather = await response.json();
                const temperature = weather?.current?.temperature_2m;
                const weatherCode = weather?.current?.weather_code;

                if (typeof temperature === "number") {
                    refs.weatherTemperature.textContent = `${Math.round(temperature)}°C`;
                    refs.weatherMeta.textContent = weatherLabel(weatherCode);
                } else {
                    refs.weatherMeta.textContent = "Temperatura no disponible";
                }
            } catch (error) {
                console.error(error);
                refs.weatherMeta.textContent = "No se pudo consultar el clima";
            }
        },
        () => {
            refs.weatherMeta.textContent = "Permiso de ubicacion no concedido";
        },
        {
            enableHighAccuracy: false,
            timeout: 7000
        }
    );
}

function weatherLabel(code) {
    const labels = {
        0: "Cielo despejado",
        1: "Mayormente despejado",
        2: "Parcialmente nublado",
        3: "Nublado",
        45: "Neblina",
        48: "Neblina densa",
        51: "Llovizna ligera",
        61: "Lluvia ligera",
        63: "Lluvia moderada",
        80: "Chubascos",
        95: "Tormenta"
    };

    return labels[code] || "Clima actualizado";
}

function historyRow(label, fromDate, toDate) {
    return `
        <div class="history-row">
            <div>
                <strong>${escapeHtml(label)}</strong>
                <p class="muted">Desde ${formatDate(fromDate)}</p>
            </div>
            <div class="history-value">${formatDate(toDate)}</div>
        </div>
    `;
}

function fullName(person) {
    return `${person.first_name || ""} ${person.last_name || ""}`.trim();
}

function formatDate(value) {
    if (!value) {
        return "Sin dato";
    }

    if (String(value).startsWith("9999-01-01")) {
        return "Vigente";
    }

    return new Intl.DateTimeFormat("es-MX", {
        year: "numeric",
        month: "short",
        day: "numeric"
    }).format(new Date(value));
}

function showMessage(message, tone = "neutral") {
    if (messageTimer) {
        window.clearTimeout(messageTimer);
    }

    refs.appMessage.textContent = message;
    refs.appMessage.className = `app-message is-visible ${tone === "error" ? "is-error" : ""} ${tone === "success" ? "is-success" : ""}`.trim();

    messageTimer = window.setTimeout(() => {
        refs.appMessage.className = "app-message";
    }, 3200);
}

function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function handleAsyncError(error) {
    console.error(error);
    showMessage(error.message || "No se pudo completar la accion.", "error");
}
