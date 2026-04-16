const express = require("express");
const {
    buildIncidentPayload,
    listIncidents,
    getIncidentById,
    createIncident,
    updateIncident,
    deleteIncident
} = require("../lib/incidentsStore");

const router = express.Router();

//Validacion de datos.
function validateIncident(payload) {
    const incident = buildIncidentPayload(payload);

    if (Number.isNaN(incident.emp_no)) {
        return "El numero de empleado es invalido";
    }

    if (!incident.tipo) {
        return "El tipo es obligatorio";
    }

    if (!incident.descripcion) {
        return "La descripcion es obligatoria";
    }

    if (!incident.estatus) {
        return "El estatus es obligatorio";
    }

    return null;
}

//Obtiene todas las incidencias.
router.get("/", async (req, res) => {
    try {
        const incidents = await listIncidents(req.query);
        res.json(incidents);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "No se pudieron cargar las incidencias" });
    }
});

//Obtiene una incidencia por ID
router.get("/:id", async (req, res) => {
    try {
        const incident = await getIncidentById(req.params.id);

        if (!incident) {
            return res.status(404).json({ message: "Incidencia no encontrada" });
        }

        res.json(incident);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "No se pudo cargar la incidencia" });
    }
});

//Crea una incidencia
router.post("/", async (req, res) => {
    const validationError = validateIncident(req.body);

    if (validationError) {
        return res.status(400).json({ message: validationError });
    }

    try {
        const incident = await createIncident(req.body);
        res.status(201).json(incident);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "No se pudo crear la incidencia" });
    }
});

//Actualizar incidencia por ID
router.put("/:id", async (req, res) => {
    const validationError = validateIncident(req.body);

    if (validationError) {
        return res.status(400).json({ message: validationError });
    }

    try {
        const incident = await updateIncident(req.params.id, req.body);

        if (!incident) {
            return res.status(404).json({ message: "Incidencia no encontrada" });
        }

        res.json(incident);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "No se pudo actualizar la incidencia" });
    }
});

//Elimina incidencia por ID.
router.delete("/:id", async (req, res) => {
    try {
        const deleted = await deleteIncident(req.params.id);

        if (!deleted) {
            return res.status(404).json({ message: "Incidencia no encontrada" });
        }

        res.status(204).send();
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "No se pudo eliminar la incidencia" });
    }
});

module.exports = router;
