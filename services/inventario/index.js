// services/inventario/index.js — Puerto 3005
const express = require('express');
const cors    = require('cors');
const db      = require('../../shared/db');

const app = express();
app.use(cors({ origin: true, credentials: true, allowedHeaders: ['Content-Type','Authorization','x-user-id','x-user-rol','x-username'], methods: ['GET','POST','PATCH','PUT','DELETE','OPTIONS'] }));
app.options('*', cors());
app.use(express.json());

// GET /api/inventario?q=&categoria=
app.get('/api/inventario', async (req, res) => {
  try {
    const { q, categoria } = req.query;
    let sql = 'SELECT * FROM inventario WHERE 1=1';
    const params = [];
    if (q)         { sql += ' AND (nombre LIKE ? OR sku LIKE ?)'; params.push(`%${q}%`,`%${q}%`); }
    if (categoria) { sql += ' AND categoria = ?'; params.push(categoria); }
    sql += ' ORDER BY categoria, nombre';
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/inventario/:id/stock  { ajuste: +N o -N }
app.patch('/api/inventario/:id/stock', async (req, res) => {
  try {
    const { ajuste } = req.body;
    await db.query(
      'UPDATE inventario SET stock = GREATEST(0, stock + ?) WHERE id = ?',
      [ajuste, req.params.id]
    );
    const [[item]] = await db.query('SELECT stock FROM inventario WHERE id = ?', [req.params.id]);
    res.json({ stock: item.stock, message: 'Stock actualizado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3005, () => console.log('📦 Inventario service → http://localhost:3005'));
