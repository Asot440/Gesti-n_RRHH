const express = require("express");
const { promisePool } = require("../db");
const { listIncidents } = require("../lib/incidentsStore");

const router = express.Router();

router.get("/", async (req, res) => {
    try {
        const [
            [employeeCountRows],
            [activeEmployeeRows],
            [departmentCountRows],
            [avgSalaryRows],
            [recentHireRows],
            [departmentHeadcountRows],
            [salaryByTitleRows],
            [genderDistributionRows],
            incidents
        ] = await Promise.all([
            promisePool.query("SELECT COUNT(*) AS total FROM employees"),
            promisePool.query("SELECT COUNT(*) AS total FROM dept_emp WHERE to_date = '9999-01-01'"),
            promisePool.query("SELECT COUNT(*) AS total FROM departments"),
            promisePool.query("SELECT ROUND(AVG(salary), 2) AS avg_salary FROM salaries WHERE to_date = '9999-01-01'"),
            promisePool.query(`
                SELECT emp_no, first_name, last_name, hire_date
                FROM employees
                ORDER BY hire_date DESC
                LIMIT 5
            `),
            promisePool.query(`
                SELECT d.dept_name, COUNT(*) AS total
                FROM departments d
                JOIN dept_emp de ON d.dept_no = de.dept_no
                WHERE de.to_date = '9999-01-01'
                GROUP BY d.dept_no, d.dept_name
                ORDER BY total DESC
                LIMIT 5
            `),
            promisePool.query(`
                SELECT
                    t.title,
                    ROUND(AVG(s.salary), 2) AS avg_salary,
                    MIN(s.salary) AS min_salary,
                    MAX(s.salary) AS max_salary,
                    COUNT(DISTINCT t.emp_no) AS total_people
                FROM titles t
                JOIN salaries s ON t.emp_no = s.emp_no AND s.to_date = '9999-01-01'
                WHERE t.to_date = '9999-01-01'
                GROUP BY t.title
                ORDER BY avg_salary DESC
                LIMIT 6
            `),
            promisePool.query(`
                SELECT e.gender, COUNT(*) AS total
                FROM employees e
                JOIN dept_emp de ON e.emp_no = de.emp_no
                WHERE de.to_date = '9999-01-01'
                GROUP BY e.gender
                ORDER BY total DESC
            `),
            listIncidents({ status: "Abierta" })
        ]);

        const largestDepartment = departmentHeadcountRows[0] || null;
        const highestPaidTitle = salaryByTitleRows[0] || null;
        const newestHire = recentHireRows[0] || null;

        res.json({
            metrics: {
                totalEmployees: employeeCountRows[0]?.total || 0,
                activeEmployees: activeEmployeeRows[0]?.total || 0,
                departments: departmentCountRows[0]?.total || 0,
                avgSalary: Number(avgSalaryRows[0]?.avg_salary || 0),
                openIncidents: incidents.length
            },
            highlights: {
                largestDepartment,
                highestPaidTitle,
                newestHire
            },
            recentHires: recentHireRows,
            departmentHeadcount: departmentHeadcountRows,
            salaryByTitle: salaryByTitleRows,
            genderDistribution: genderDistributionRows,
            incidentsSnapshot: incidents.slice(0, 4)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "No se pudo cargar el dashboard" });
    }
});

module.exports = router;
