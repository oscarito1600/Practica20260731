const express = require('express');
const app = express();

app.use(express.json());

// 1. MIDDLEWARE: Auditoría de Peticiones (Logger Interno)
const auditoriaPeticiones = (req, res, next) => {
    const inicio = Date.now();
    const { method, url } = req;

    // Se ejecuta al finalizar la respuesta para calcular el tiempo
    res.on('finish', () => {
        const tiempo = Date.now() - inicio;
        console.log(`[AUDITORÍA] ${method} ${url} | Estado: ${res.statusCode} | ${tiempo}ms`);
    });

    next();
};

// 2. MIDDLEWARE GENERADOR: Verificar Rol
const requerirRol = (rolRequerido) => {
    return (req, res, next) => {
        const rolUsuario = req.headers['x-user-role'];

        if (!rolUsuario) {
            const error = new Error('No se proporcionó la cabecera x-user-role');
            error.status = 401;
            return next(error); // Salta directo al middleware de errores
        }

        if (rolUsuario !== rolRequerido) {
            const error = new Error(`Acceso denegado. Se requiere rol [${rolRequerido}]`);
            error.status = 403;
            return next(error);
        }

        req.usuarioLogueado = { rol: rolUsuario };
        next();
    };
};

// --- RUTAS Y MIDDLEWARES GLOBALES ---
app.use(auditoriaPeticiones);

app.post('/notas', requerirRol('profesor'), (req, res, next) => {
    const { nota } = req.body;

    // Validación de datos de entrada
    if (nota < 0 || nota > 10) {
        const error = new Error('La nota debe estar entre 0 y 10.');
        error.status = 400;
        return next(error);
    }

    res.json({ mensaje: 'Nota publicada con éxito', nota, por: req.usuarioLogueado });
});

// 3. MIDDLEWARE GLOBAL DE MANEJO DE ERRORES (4 Parámetros)
app.use((err, req, res, next) => {
    const status = err.status || 500;
    res.status(status).json({
        error: err.message || 'Error interno en el servidor',
        codigo: status
    });
});

app.listen(3000, () => console.log('Servidor en http://localhost:3000'));