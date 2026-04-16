//***Este archivo levanta servidor Express. Configura las rutas, conecta con la base de datos y el frontend.***/

const path = require("path");

require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const db = require("./db");

//Importa las rutas  y maneja los endpoints relacionados con el dashboard, empleados, departamentos, compensaciones e incidentes.
const dashboardRouter = require("./routes/dashboard");
const employeesRouter = require("./routes/employees");
const departmentsRouter = require("./routes/departments");
const compensationRouter = require("./routes/compensation");
const incidentsRouter = require("./routes/incidents");

//Se crea la aplicacion Express y se define el puerto en el que se ejecutará el servidor.
const app = express();
const PORT = process.env.PORT || 3000;

const frontendDir = path.join(__dirname, "..", "frontend");

app.use(express.json());
//Se carga frontend.
app.use(express.static(frontendDir));

//Conecta las rutas con URLs.
app.use("/api/dashboard", dashboardRouter);
app.use("/api/employees", employeesRouter);
app.use("/api/departments", departmentsRouter);
app.use("/api/compensation", compensationRouter);
app.use("/api/incidents", incidentsRouter);

//Endpoint de prueba para verificar que la API está funcionando correctamente.
app.get("/api", (req, res) => {
    res.json({ message: "API RRHH funcionando" });
});

//Endpoint de prueba para verificar la conexión a la base de datos.
app.get("/api/test-db", (req, res) => {
    db.query("SELECT 1 + 1 AS resultado", (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).send("Error en la BD");
        }

        res.json(results);
    });
});

// Manejo de rutas para servir el frontend, cualquier ruta que no comience con /api se redirige a index.html. 
app.get(/^\/(?!api).*/, (req, res) => {
    res.sendFile(path.join(frontendDir, "index.html"));
});

// Inicia el servidor.
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Servidor corriendo en http://localhost:${PORT}`);
    });
}

module.exports = app;
