// services/ciudades/index.js — Puerto 3002
const express = require('express');
const cors    = require('cors');
const db      = require('../../shared/db');

const app = express();
app.use(cors({ origin: true, credentials: true, allowedHeaders: ['Content-Type','Authorization','x-user-id','x-user-rol','x-username'], methods: ['GET','POST','PATCH','PUT','DELETE','OPTIONS'] }));
app.options('*', cors());
app.use(express.json());

// GET /api/ciudades
app.get('/api/ciudades', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT c.id, c.nombre, COUNT(s.id) AS suc, SUM(s.empleados) AS emp
      FROM ciudades c
      LEFT JOIN sucursales s ON s.ciudad_id = c.id AND s.activa = 1
      GROUP BY c.id, c.nombre ORDER BY c.nombre
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ciudades
app.post('/api/ciudades', async (req, res) => {
  try {
    const { nombre } = req.body;
    const [result] = await db.query(
      'INSERT INTO ciudades (nombre) VALUES (?)', [nombre]
    );
    res.json({ id: result.insertId, message: 'Ciudad creada' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3002, () => console.log('🏙️  Ciudades service   → http://localhost:3002'));
