// services/dashboard/index.js — Puerto 3001
const express = require('express');
const cors    = require('cors');
const db      = require('../../shared/db');

const app = express();
app.use(cors({ origin: true, credentials: true, allowedHeaders: ['Content-Type','Authorization','x-user-id','x-user-rol','x-username'], methods: ['GET','POST','PATCH','PUT','DELETE','OPTIONS'] }));
app.options('*', cors());

app.get('/api/dashboard', async (req, res) => {
  try {
    const [[{ total_empleados }]] = await db.query(
      'SELECT COUNT(*) AS total_empleados FROM empleados WHERE activo = 1'
    );
    const [[{ total_pedidos }]] = await db.query(
      'SELECT COUNT(*) AS total_pedidos FROM pedidos'
    );
    const [[{ facturacion }]] = await db.query(
      "SELECT SUM(valor) AS facturacion FROM facturas WHERE estado = 'Pagada'"
    );
    const [[{ total_sucursales }]] = await db.query(
      'SELECT COUNT(*) AS total_sucursales FROM sucursales WHERE activa = 1'
    );
    const [ciudades] = await db.query(`
      SELECT c.nombre, COUNT(s.id) AS suc, SUM(s.empleados) AS emp
      FROM ciudades c
      LEFT JOIN sucursales s ON s.ciudad_id = c.id AND s.activa = 1
      GROUP BY c.id, c.nombre ORDER BY suc DESC
    `);
    const [pedidos_recientes] = await db.query(`
      SELECT p.id, s.nombre AS sucursal, p.prendas, p.estado
      FROM pedidos p
      JOIN sucursales s ON s.id = p.sucursal_id
      ORDER BY p.fecha DESC LIMIT 5
    `);
    res.json({ total_empleados, total_pedidos, facturacion, total_sucursales, ciudades, pedidos_recientes });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3001, () => console.log('📊 Dashboard service  → http://localhost:3001'));
