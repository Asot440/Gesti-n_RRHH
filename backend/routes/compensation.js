//Importacion de dependencias y configuracion de la base de datos.
const express = require("express");
const { promisePool } = require("../db");

const router = express.Router();

//Endpoint Overview: Devuelve un resumen de los titulos y salarios actuales, incluyendo el numero total de personas, salario promedio, minimo y maximo para cada titulo. Se ordena por salario promedio descendente y luego por numero total de personas descendente.
router.get("/overview", async (req, res) => {
    try {
        const [rows] = await promisePool.query(`
            SELECT
                t.title,
                COUNT(DISTINCT t.emp_no) AS total_people,
                ROUND(AVG(s.salary), 2) AS avg_salary,
                MIN(s.salary) AS min_salary,
                MAX(s.salary) AS max_salary
            FROM titles t
            JOIN salaries s ON t.emp_no = s.emp_no AND s.to_date = '9999-01-01'
            WHERE t.to_date = '9999-01-01'
            GROUP BY t.title
            ORDER BY avg_salary DESC, total_people DESC
        `);

        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "No se pudo cargar el comparativo de titulos y salarios" });
    }
});

//Endpoint Historial: Se consulta el historial de un empleado por su ID y si es valido se muestra los datos no. de empleado, nombre, fecha de ingreso, su puesto y su salario.
router.get("/history/:empNo", async (req, res) => {
    const empNo = Number(req.params.empNo);

    if (!Number.isInteger(empNo)) {
        return res.status(400).json({ message: "El numero de empleado es invalido" });
    }

    try {
        const [employeeRows] = await promisePool.query(
            `
                SELECT
                    e.emp_no,
                    e.first_name,
                    e.last_name,
                    e.hire_date,
                    d.dept_name,
                    t.title AS current_title,
                    s.salary AS current_salary
                FROM employees e
                LEFT JOIN dept_emp de ON e.emp_no = de.emp_no AND de.to_date = '9999-01-01'
                LEFT JOIN departments d ON de.dept_no = d.dept_no
                LEFT JOIN titles t ON e.emp_no = t.emp_no AND t.to_date = '9999-01-01'
                LEFT JOIN salaries s ON e.emp_no = s.emp_no AND s.to_date = '9999-01-01'
                WHERE e.emp_no = ?
            `,
            [empNo]
        );

// Valida si el empleado existe.
        if (employeeRows.length === 0) {
            return res.status(404).json({ message: "Empleado no encontrado" });
        }

// Hace 2 consultas al mismo tiempo, historial de puestos y de salarios.
        const [[titleHistory], [salaryHistory]] = await Promise.all([
            //Historial de puestos.
            promisePool.query(
                `
                    SELECT title, from_date, to_date
                    FROM titles
                    WHERE emp_no = ?
                    ORDER BY from_date DESC
                `,
                [empNo]
            ),
            //Historial de salarios.
            promisePool.query(
                `
                    SELECT salary, from_date, to_date
                    FROM salaries
                    WHERE emp_no = ?
                    ORDER BY from_date DESC
                `,
                [empNo]
            )
        ]);

        res.json({
            employee: employeeRows[0],
            titleHistory,
            salaryHistory
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "No se pudo cargar el historial del empleado" });
    }
});

module.exports = router;
