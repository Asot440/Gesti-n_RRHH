//Lógica real de datos.

//Conexion a la base de datos
const { promisePool } = require("../db");

function normalizeText(value) {
    return String(value || "").trim();
}

function normalizeEmployeeNumber(value) {
    if (value === undefined || value === null || value === "") {
        return null;
    }

    const employeeNumber = Number(value);
    return Number.isInteger(employeeNumber) ? employeeNumber : Number.NaN;
}

function normalizeDate(value) {
    if (!value) {
        return new Date().toISOString().slice(0, 10);
    }

    if (value instanceof Date) {
        return value.toISOString().slice(0, 10);
    }

    return String(value).slice(0, 10);
}

function mapIncidentRow(row) {
    return {
        id_incidencia: row.id_incidencia,
        emp_no: row.emp_no,
        tipo: row.tipo || "",
        fecha: normalizeDate(row.fecha),
        descripcion: row.descripcion || "",
        estatus: row.status || row.estatus || ""
    };
}

function buildIncidentPayload(payload = {}) {
    return {
        emp_no: normalizeEmployeeNumber(payload.emp_no ?? payload.employeeId),
        tipo: normalizeText(payload.tipo ?? payload.type),
        fecha: normalizeDate(payload.fecha ?? payload.reportedAt),
        descripcion: normalizeText(payload.descripcion ?? payload.subject ?? payload.notes),
        estatus: normalizeText(payload.estatus ?? payload.status)
    };
}

async function listIncidents(filters = {}) {
    const conditions = [];
    const params = [];
    const search = normalizeText(filters.search);
    const estatus = normalizeText(filters.estatus ?? filters.status);

    if (search) {
        conditions.push("(CAST(id_incidencia AS CHAR) LIKE ? OR CAST(emp_no AS CHAR) LIKE ? OR tipo LIKE ? OR descripcion LIKE ?)");
        const searchPattern = `%${search}%`;
        params.push(searchPattern, searchPattern, searchPattern, searchPattern);
    }

    if (estatus) {
        conditions.push("status = ?");
        params.push(estatus);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [rows] = await promisePool.query(
        `
            SELECT id_incidencia, emp_no, tipo, fecha, descripcion, status
            FROM incidencias_rrhh
            ${whereClause}
            ORDER BY fecha DESC, id_incidencia DESC
        `,
        params
    );

    return rows.map(mapIncidentRow);
}

async function getIncidentById(id) {
    const incidentId = Number(id);

    if (!Number.isInteger(incidentId)) {
        return null;
    }

    const [rows] = await promisePool.query(
        `
            SELECT id_incidencia, emp_no, tipo, fecha, descripcion, status
            FROM incidencias_rrhh
            WHERE id_incidencia = ?
            LIMIT 1
        `,
        [incidentId]
    );

    return rows[0] ? mapIncidentRow(rows[0]) : null;
}

async function createIncident(payload) {
    const incident = buildIncidentPayload(payload);
    const [result] = await promisePool.query(
        `
            INSERT INTO incidencias_rrhh (emp_no, tipo, fecha, descripcion, status)
            VALUES (?, ?, ?, ?, ?)
        `,
        [incident.emp_no, incident.tipo, incident.fecha, incident.descripcion, incident.estatus]
    );

    return getIncidentById(result.insertId);
}

async function updateIncident(id, payload) {
    const incidentId = Number(id);

    if (!Number.isInteger(incidentId)) {
        return null;
    }

    const incident = buildIncidentPayload(payload);
    const [result] = await promisePool.query(
        `
            UPDATE incidencias_rrhh
            SET emp_no = ?, tipo = ?, fecha = ?, descripcion = ?, status = ?
            WHERE id_incidencia = ?
        `,
        [incident.emp_no, incident.tipo, incident.fecha, incident.descripcion, incident.estatus, incidentId]
    );

    if (result.affectedRows === 0) {
        return null;
    }

    return getIncidentById(incidentId);
}

async function deleteIncident(id) {
    const incidentId = Number(id);

    if (!Number.isInteger(incidentId)) {
        return false;
    }

    const [result] = await promisePool.query(
        "DELETE FROM incidencias_rrhh WHERE id_incidencia = ?",
        [incidentId]
    );

    return result.affectedRows > 0;
}

module.exports = {
    buildIncidentPayload,
    listIncidents,
    getIncidentById,
    createIncident,
    updateIncident,
    deleteIncident
};
