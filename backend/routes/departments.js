const express = require("express");
const { promisePool } = require("../db");

const router = express.Router();

router.get("/", async (req, res) => {
    const search = String(req.query.search || "").trim();
    const searchPattern = `%${search}%`;

    try {
        const [rows] = await promisePool.query(
            `
                SELECT
                    d.dept_no,
                    d.dept_name,
                    COALESCE(headcount.current_headcount, 0) AS current_headcount,
                    COALESCE(headcount.avg_salary, 0) AS avg_salary,
                    COALESCE(managers.active_managers, 0) AS active_managers
                FROM departments d
                LEFT JOIN (
                    SELECT
                        de.dept_no,
                        COUNT(*) AS current_headcount,
                        ROUND(AVG(s.salary), 2) AS avg_salary
                    FROM dept_emp de
                    LEFT JOIN salaries s ON de.emp_no = s.emp_no AND s.to_date = '9999-01-01'
                    WHERE de.to_date = '9999-01-01'
                    GROUP BY de.dept_no
                ) headcount ON d.dept_no = headcount.dept_no
                LEFT JOIN (
                    SELECT dept_no, COUNT(*) AS active_managers
                    FROM dept_manager
                    WHERE to_date = '9999-01-01'
                    GROUP BY dept_no
                ) managers ON d.dept_no = managers.dept_no
                WHERE d.dept_name LIKE ?
                ORDER BY current_headcount DESC, d.dept_name ASC
            `,
            [searchPattern]
        );

        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "No se pudieron cargar los departamentos" });
    }
});

module.exports = router;
