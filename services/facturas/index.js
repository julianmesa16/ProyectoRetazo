// services/facturas/index.js — Puerto 3007
'use strict';
const express = require('express');
const cors    = require('cors');
const db      = require('../../shared/db');

const app = express();
app.use(cors({ origin: true, credentials: true, allowedHeaders: ['Content-Type','Authorization','x-user-id','x-user-rol','x-username'], methods: ['GET','POST','PATCH','PUT','DELETE','OPTIONS'] }));
app.options('*', cors());
app.use(express.json());

const ESTADOS_VALIDOS = ['Pagada', 'Pendiente', 'Vencida'];

// GET /api/facturas
app.get('/api/facturas', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT f.id, s.nombre AS sucursal, f.concepto, f.valor, f.fecha, f.estado
      FROM facturas f
      JOIN sucursales s ON s.id = f.sucursal_id
      ORDER BY f.fecha DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error('Error en /api/facturas GET:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/facturas
// CORREGIDO: usa timestamp+random para evitar race conditions
app.post('/api/facturas', async (req, res) => {
  try {
    const { sucursal_id, concepto, valor, fecha } = req.body;
    if (!sucursal_id || !concepto || !valor)
      return res.status(400).json({ error: 'sucursal_id, concepto y valor son requeridos' });

    const ts    = Date.now().toString().slice(-6);
    const rand  = Math.floor(Math.random() * 100).toString().padStart(2, '0');
    const newId = `FACT-${ts}${rand}`;

    await db.query(
      'INSERT INTO facturas (id, sucursal_id, concepto, valor, fecha) VALUES (?,?,?,?,?)',
      [newId, sucursal_id, concepto, valor, fecha || new Date().toISOString().slice(0, 10)]
    );
    res.status(201).json({ id: newId, message: 'Factura emitida' });
  } catch (err) {
    console.error('Error en /api/facturas POST:', err);
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/facturas/:id/estado
app.patch('/api/facturas/:id/estado', async (req, res) => {
  try {
    const { estado } = req.body;
    // CORREGIDO: validar que el estado sea uno de los permitidos
    if (!ESTADOS_VALIDOS.includes(estado))
      return res.status(400).json({ error: `Estado inválido. Valores permitidos: ${ESTADOS_VALIDOS.join(', ')}` });

    const [result] = await db.query('UPDATE facturas SET estado = ? WHERE id = ?', [estado, req.params.id]);
    if (result.affectedRows === 0)
      return res.status(404).json({ error: 'Factura no encontrada' });
    res.json({ message: `Factura ${req.params.id} → ${estado}` });
  } catch (err) {
    console.error('Error en /api/facturas/:id/estado:', err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(3007, () => console.log('💳 Facturas service   → http://localhost:3007'));
