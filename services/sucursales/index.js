// services/sucursales/index.js — Puerto 3003
const express = require('express');
const cors    = require('cors');
const db      = require('../../shared/db');

const app = express();
app.use(cors({ origin: true, credentials: true, allowedHeaders: ['Content-Type','Authorization','x-user-id','x-user-rol','x-username'], methods: ['GET','POST','PATCH','PUT','DELETE','OPTIONS'] }));
app.options('*', cors());
app.use(express.json());

// GET /api/sucursales?ciudad=Bogotá
app.get('/api/sucursales', async (req, res) => {
  try {
    const { ciudad } = req.query;
    let sql = `
      SELECT s.id, s.nombre, c.nombre AS ciudad, s.cc, s.empleados, s.activa
      FROM sucursales s JOIN ciudades c ON c.id = s.ciudad_id
    `;
    const params = [];
    if (ciudad) { sql += ' WHERE c.nombre = ?'; params.push(ciudad); }
    sql += ' ORDER BY c.nombre, s.nombre';
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/sucursales
app.post('/api/sucursales', async (req, res) => {
  try {
    const { nombre, ciudad_id, cc, empleados } = req.body;
    const [result] = await db.query(
      'INSERT INTO sucursales (nombre, ciudad_id, cc, empleados) VALUES (?,?,?,?)',
      [nombre, ciudad_id, cc, empleados || 9]
    );
    res.json({ id: result.insertId, message: 'Sucursal creada' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/sucursales/:id/toggle
app.patch('/api/sucursales/:id/toggle', async (req, res) => {
  try {
    await db.query('UPDATE sucursales SET activa = NOT activa WHERE id = ?', [req.params.id]);
    const [[s]] = await db.query('SELECT activa FROM sucursales WHERE id = ?', [req.params.id]);
    res.json({ activa: s.activa, message: s.activa ? 'Sucursal activada' : 'Sucursal desactivada' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3003, () => console.log('🏪 Sucursales service → http://localhost:3003'));
