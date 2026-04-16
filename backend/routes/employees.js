const express = require("express");
const { promisePool } = require("../db");

const router = express.Router();

router.get("/", async (req, res) => {
    const search = String(req.query.search || "").trim();
    const requestedLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isInteger(requestedLimit)
        ? Math.min(Math.max(requestedLimit, 1), 100)
        : 25;

    const params = [];
    let whereClause = "";

    if (search) {
        const searchPattern = `%${search}%`;
        whereClause = `
            WHERE
                CAST(e.emp_no AS CHAR) LIKE ?
                OR e.first_name LIKE ?
                OR e.last_name LIKE ?
                OR CONCAT(e.first_name, ' ', e.last_name) LIKE ?
        `;
        params.push(searchPattern, searchPattern, searchPattern, searchPattern);
    }

    try {
        const [rows] = await promisePool.query(
            `
                SELECT
                    e.emp_no,
                    e.first_name,
                    e.last_name,
                    e.gender,
                    e.birth_date,
                    e.hire_date,
                    d.dept_name,
                    t.title,
                    s.salary
                FROM employees e
                LEFT JOIN dept_emp de ON e.emp_no = de.emp_no AND de.to_date = '9999-01-01'
                LEFT JOIN departments d ON de.dept_no = d.dept_no
                LEFT JOIN titles t ON e.emp_no = t.emp_no AND t.to_date = '9999-01-01'
                LEFT JOIN salaries s ON e.emp_no = s.emp_no AND s.to_date = '9999-01-01'
                ${whereClause}
                ORDER BY e.emp_no ASC
                LIMIT ?
            `,
            [...params, limit]
        );

        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener empleados" });
    }
});

router.get("/:id", async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
        return res.status(400).json({ message: "El numero de empleado es invalido" });
    }

    try {
        const [employeeRows] = await promisePool.query(
            `
                SELECT
                    e.emp_no,
                    e.birth_date,
                    e.first_name,
                    e.last_name,
                    e.gender,
                    e.hire_date,
                    d.dept_name,
                    t.title,
                    s.salary
                FROM employees e
                LEFT JOIN dept_emp de ON e.emp_no = de.emp_no AND de.to_date = '9999-01-01'
                LEFT JOIN departments d ON de.dept_no = d.dept_no
                LEFT JOIN titles t ON e.emp_no = t.emp_no AND t.to_date = '9999-01-01'
                LEFT JOIN salaries s ON e.emp_no = s.emp_no AND s.to_date = '9999-01-01'
                WHERE e.emp_no = ?
            `,
            [id]
        );

        if (employeeRows.length === 0) {
            return res.status(404).json({ message: "Empleado no encontrado" });
        }

        const [[titleHistory], [salaryHistory], [departmentHistory]] = await Promise.all([
            promisePool.query(
                `
                    SELECT title, from_date, to_date
                    FROM titles
                    WHERE emp_no = ?
                    ORDER BY from_date DESC
                `,
                [id]
            ),
            promisePool.query(
                `
                    SELECT salary, from_date, to_date
                    FROM salaries
                    WHERE emp_no = ?
                    ORDER BY from_date DESC
                    LIMIT 12
                `,
                [id]
            ),
            promisePool.query(
                `
                    SELECT d.dept_name, de.from_date, de.to_date
                    FROM dept_emp de
                    JOIN departments d ON de.dept_no = d.dept_no
                    WHERE de.emp_no = ?
                    ORDER BY de.from_date DESC
                `,
                [id]
            )
        ]);

        res.json({
            ...employeeRows[0],
            titleHistory,
            salaryHistory,
            departmentHistory
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error en la consulta" });
    }
});

module.exports = router;
