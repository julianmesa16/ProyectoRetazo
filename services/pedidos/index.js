// services/pedidos/index.js — Puerto 3006
'use strict';
const express = require('express');
const cors    = require('cors');
const db      = require('../../shared/db');

const app = express();
app.use(cors({ origin: true, credentials: true, allowedHeaders: ['Content-Type','Authorization','x-user-id','x-user-rol','x-username'], methods: ['GET','POST','PATCH','PUT','DELETE','OPTIONS'] }));
app.options('*', cors());
app.use(express.json());

const ORDEN_ESTADOS = ['Pendiente', 'En preparación', 'En tránsito', 'Entregado'];

// GET /api/pedidos?q=&estado=&ciudad=
app.get('/api/pedidos', async (req, res) => {
  try {
    const { q, estado, ciudad } = req.query;
    let sql = `
      SELECT p.id, s.nombre AS sucursal, c.nombre AS ciudad,
             p.prendas, p.valor, p.fecha, p.estado
      FROM pedidos p
      JOIN sucursales s ON s.id = p.sucursal_id
      JOIN ciudades   c ON c.id = s.ciudad_id
      WHERE 1=1
    `;
    const params = [];
    if (q)      { sql += ' AND (p.id LIKE ? OR s.nombre LIKE ?)'; params.push(`%${q}%`,`%${q}%`); }
    if (estado) { sql += ' AND p.estado = ?'; params.push(estado); }
    if (ciudad) { sql += ' AND c.nombre = ?'; params.push(ciudad); }
    sql += ' ORDER BY p.fecha DESC';
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error('Error en /api/pedidos GET:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/pedidos
// CORREGIDO: usa UUID basado en timestamp para evitar race conditions
app.post('/api/pedidos', async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { sucursal_id, prendas, valor, fecha } = req.body;
    if (!sucursal_id || !prendas || !valor)
      return res.status(400).json({ error: 'sucursal_id, prendas y valor son requeridos' });

    // ID único usando timestamp + random para evitar colisiones concurrentes
    const ts     = Date.now().toString(36).toUpperCase();
    const rand   = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    const newId  = `PED-${ts}${rand}`;

    await conn.query(
      'INSERT INTO pedidos (id, sucursal_id, prendas, valor, fecha) VALUES (?,?,?,?,?)',
      [newId, sucursal_id, prendas, valor, fecha || new Date().toISOString().slice(0, 10)]
    );
    await conn.commit();
    res.status(201).json({ id: newId, message: 'Pedido registrado' });
  } catch (err) {
    await conn.rollback();
    console.error('Error en /api/pedidos POST:', err);
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// PATCH /api/pedidos/:id/avanzar
app.patch('/api/pedidos/:id/avanzar', async (req, res) => {
  try {
    const [[pedido]] = await db.query('SELECT estado FROM pedidos WHERE id = ?', [req.params.id]);
    if (!pedido) return res.status(404).json({ error: 'Pedido no encontrado' });
    const idx = ORDEN_ESTADOS.indexOf(pedido.estado);
    if (idx === ORDEN_ESTADOS.length - 1)
      return res.json({ estado: pedido.estado, message: 'Ya está entregado' });
    const nuevoEstado = ORDEN_ESTADOS[idx + 1];
    await db.query('UPDATE pedidos SET estado = ? WHERE id = ?', [nuevoEstado, req.params.id]);
    res.json({ estado: nuevoEstado, message: `Pedido → ${nuevoEstado}` });
  } catch (err) {
    console.error('Error en /api/pedidos/:id/avanzar:', err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(3006, () => console.log('📋 Pedidos service    → http://localhost:3006'));
