//***Crea y configura la conexión a la base de datos MySQL utilizando el paquete mysql2.***

const path = require("path");
const mysql = require("mysql2");

require("dotenv").config({ path: path.join(__dirname, ".env") });

// Crear un pool de conexiones "reutilizables" a MySQL, mejora el rendimiento. 
// Carga la configuracion desde .env, lo que permite separar la configuracion del codigo fuente y facilita el cambio de configuracion sin modificar el codigo.
// Tambien se utiliza para no compartir datos sensibles en el codigo fuente, como el host, usuario, contraseña y nombre de la base de datos. 

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Verifica la conexion a MySQL, si hay un error se muestra en la consola, de lo contrario se muestra un mensaje de éxito. Luego se libera la conexión (.release()) para que pueda ser reutilizada por otras partes de la aplicación (muy importante).
pool.getConnection((err, connection) => {
    if (err) {
        console.error("Error de conexion a MySQL:", err.message);
        return;
    }
    console.log("Conectado a MySQL");
    connection.release();
});

module.exports = pool;
module.exports.promisePool = pool.promise();
