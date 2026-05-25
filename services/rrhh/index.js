// services/rrhh/index.js — Puerto 3008
'use strict';
const express = require('express');
const cors    = require('cors');
const db      = require('../../shared/db');

const app = express();
app.use(cors({ origin: true, credentials: true, allowedHeaders: ['Content-Type','Authorization','x-user-id','x-user-rol','x-username'], methods: ['GET','POST','PATCH','PUT','DELETE','OPTIONS'] }));
app.options('*', cors());
app.use(express.json()); // CORREGIDO: faltaba este middleware

// GET /api/rrhh
app.get('/api/rrhh', async (req, res) => {
  try {
    const rol = req.headers['x-user-rol'] || '';
    const verSalarios = ['superadmin', 'rrhh'].includes(rol);

    const [[{ total, nomina }]] = await db.query(
      'SELECT COUNT(*) AS total, SUM(salario) AS nomina FROM empleados WHERE activo = 1'
    );
    const [areas] = await db.query(
      'SELECT area, COUNT(*) AS cantidad FROM empleados GROUP BY area ORDER BY cantidad DESC'
    );
    const [ciudades] = await db.query(`
      SELECT c.nombre AS ciudad, COUNT(e.id) AS cantidad
      FROM empleados e JOIN ciudades c ON c.id = e.ciudad_id
      WHERE e.activo = 1
      GROUP BY c.nombre ORDER BY cantidad DESC
    `);

    res.json({
      total,
      nomina: verSalarios ? nomina : null,
      areas,
      ciudades,
    });
  } catch (err) {
    console.error('Error en /api/rrhh:', err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(3008, () => console.log('📁 RRHH service       → http://localhost:3008'));
