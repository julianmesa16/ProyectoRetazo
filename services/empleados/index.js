// services/empleados/index.js — Puerto 3004
'use strict';
const express = require('express');
const cors    = require('cors');
const db      = require('../../shared/db');

const app = express();
app.use(cors({
  origin: true,
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id', 'x-user-rol', 'x-username'],
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
}));
app.options('*', cors());
app.use(express.json());

// GET /api/empleados?q=&ciudad=&area=&status=
app.get('/api/empleados', async (req, res) => {
  try {
    const { q, ciudad, area, status } = req.query;
    const rol = req.headers['x-user-rol'] || '';
    // Salario sólo visible para superadmin y rrhh
    const verSalario = ['superadmin', 'rrhh'].includes(rol);

    let sql = `
      SELECT e.id, e.nombre, e.cedula, e.cargo, e.area,
             c.nombre AS ciudad,
             ${verSalario ? 'e.salario,' : 'NULL AS salario,'}
             e.activo
      FROM empleados e JOIN ciudades c ON c.id = e.ciudad_id
      WHERE 1=1
    `;
    const params = [];
    if (q)      { sql += ' AND (e.nombre LIKE ? OR e.cedula LIKE ? OR e.cargo LIKE ?)'; params.push(`%${q}%`,`%${q}%`,`%${q}%`); }
    if (ciudad) { sql += ' AND c.nombre = ?';  params.push(ciudad); }
    if (area)   { sql += ' AND e.area = ?';    params.push(area); }
    if (status === 'Activo')   sql += ' AND e.activo = 1';
    if (status === 'Inactivo') sql += ' AND e.activo = 0';
    sql += ' ORDER BY e.nombre';
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error('Error en /api/empleados GET:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/empleados
app.post('/api/empleados', async (req, res) => {
  try {
    const { nombre, cedula, cargo, area, ciudad_id, salario } = req.body;
    if (!nombre || !cedula || !cargo || !area || !ciudad_id)
      return res.status(400).json({ error: 'nombre, cedula, cargo, area y ciudad_id son requeridos' });

    const [result] = await db.query(
      'INSERT INTO empleados (nombre, cedula, cargo, area, ciudad_id, salario) VALUES (?,?,?,?,?,?)',
      [nombre, cedula, cargo, area, ciudad_id, salario || 1200000]
    );
    res.status(201).json({ id: result.insertId, message: 'Empleado registrado' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY')
      return res.status(409).json({ error: 'Ya existe un empleado con esa cédula' });
    console.error('Error en /api/empleados POST:', err);
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/empleados/:id — editar datos del empleado
app.patch('/api/empleados/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'ID inválido' });

    const { nombre, cedula, cargo, area, ciudad_id, salario } = req.body;
    const updates = [];
    const params  = [];

    if (nombre    !== undefined) { updates.push('nombre = ?');    params.push(nombre); }
    if (cedula    !== undefined) { updates.push('cedula = ?');    params.push(cedula); }
    if (cargo     !== undefined) { updates.push('cargo = ?');     params.push(cargo); }
    if (area      !== undefined) { updates.push('area = ?');      params.push(area); }
    if (ciudad_id !== undefined) { updates.push('ciudad_id = ?'); params.push(ciudad_id); }
    if (salario   !== undefined) { updates.push('salario = ?');   params.push(salario); }

    if (!updates.length) return res.status(400).json({ error: 'Nada que actualizar' });

    params.push(id);
    await db.query(`UPDATE empleados SET ${updates.join(', ')} WHERE id = ?`, params);
    const [[emp]] = await db.query(
      'SELECT e.id, e.nombre, e.cedula, e.cargo, e.area, c.nombre AS ciudad, e.salario, e.activo FROM empleados e JOIN ciudades c ON c.id = e.ciudad_id WHERE e.id = ?',
      [id]
    );
    if (!emp) return res.status(404).json({ error: 'Empleado no encontrado' });
    res.json({ message: 'Empleado actualizado', empleado: emp });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY')
      return res.status(409).json({ error: 'Ya existe un empleado con esa cédula' });
    console.error('Error en /api/empleados/:id PATCH:', err);
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/empleados/:id/toggle
app.patch('/api/empleados/:id/toggle', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'ID inválido' });

    await db.query('UPDATE empleados SET activo = NOT activo WHERE id = ?', [id]);
    const [[e]] = await db.query('SELECT activo FROM empleados WHERE id = ?', [id]);
    if (!e) return res.status(404).json({ error: 'Empleado no encontrado' });
    res.json({ activo: e.activo, message: e.activo ? 'Empleado activado' : 'Empleado desactivado' });
  } catch (err) {
    console.error('Error en /api/empleados/:id/toggle:', err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(3004, () => console.log('👥 Empleados service  → http://localhost:3004'));
