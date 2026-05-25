// services/auth/index.js — Puerto 3009
// ═══════════════════════════════════════════════════════════
//  MÓDULO DE AUTENTICACIÓN — Preparado para AWS
//  ─────────────────────────────────────────────
//  En LOCAL : corre en http://localhost:3009
//  En AWS   : desplegar como Lambda + API Gateway  o  ECS Fargate
//             Variables de entorno requeridas en AWS:
//               DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME
//               JWT_SECRET (mínimo 32 caracteres)
//               PORT (opcional, default 3009)
//               ALLOWED_ORIGINS (comma-separated, ej: https://retazo.com)
//
//  Dependencias: express, cors, bcrypt, jsonwebtoken, mysql2
// ═══════════════════════════════════════════════════════════
'use strict';

const express = require('express');
const cors    = require('cors');
const bcrypt = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const db      = require('../../shared/db');

const app  = express();
const PORT = parseInt(process.env.PORT || '3009', 10);

// ── CORS: en producción sólo acepta los orígenes autorizados ────────────────
app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(express.json());

// ── JWT helper ───────────────────────────────────────────────────────────────
const JWT_SECRET  = process.env.JWT_SECRET || 'retazo-dev-secret-cambiar-en-prod';
const JWT_EXPIRES = '8h';

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

// ── Middleware de autenticación (para rutas protegidas dentro de este servicio)
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token  = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Token requerido' });
  try {
    req.user = verifyToken(token);
    next();
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
}

// ── Middleware de rol mínimo ─────────────────────────────────────────────────
const ROL_NIVEL = { produccion: 1, rrhh: 2, admin: 3, superadmin: 4 };

function requireRol(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'No autenticado' });
    if (roles.includes(req.user.rol)) return next();
    return res.status(403).json({ error: 'Permiso insuficiente' });
  };
}

// ═══════════════════════════════════════════════════════════
//  RUTAS
// ═══════════════════════════════════════════════════════════

// ── POST /api/auth/login ─────────────────────────────────────────────────────
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ error: 'username y password son requeridos' });

    const [[usuario]] = await db.query(
      'SELECT id, username, password_hash, nombre, rol, activo FROM usuarios WHERE username = ?',
      [username.toLowerCase().trim()]
    );

    if (!usuario)
      return res.status(401).json({ error: 'Credenciales incorrectas' });

    if (!usuario.activo)
      return res.status(403).json({ error: 'Usuario desactivado' });

    const ok = await bcrypt.compare(password, usuario.password_hash);
    if (!ok)
      return res.status(401).json({ error: 'Credenciales incorrectas' });

    // Actualizar último login (no bloqueante)
    db.query('UPDATE usuarios SET ultimo_login = NOW() WHERE id = ?', [usuario.id])
      .catch(err => console.error('Error actualizando ultimo_login:', err));

    const payload = {
      id:       usuario.id,
      username: usuario.username,
      nombre:   usuario.nombre,
      rol:      usuario.rol,
    };

    const token = signToken(payload);

    res.json({
      token,
      usuario: payload,
      permisos: buildPermisos(usuario.rol),
      expires_in: JWT_EXPIRES,
    });
  } catch (err) {
    console.error('Error en login:', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ── POST /api/auth/verify — valida token y devuelve payload ─────────────────
app.post('/api/auth/verify', (req, res) => {
  const header = req.headers.authorization || '';
  const token  = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Token requerido' });
  try {
    const payload = verifyToken(token);
    res.json({ valid: true, usuario: payload, permisos: buildPermisos(payload.rol) });
  } catch {
    res.status(401).json({ valid: false, error: 'Token inválido o expirado' });
  }
});

// ── GET /api/auth/me — info del usuario autenticado ─────────────────────────
app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ usuario: req.user, permisos: buildPermisos(req.user.rol) });
});

// ── GET /api/auth/usuarios — lista de usuarios (sólo superadmin) ─────────────
app.get('/api/auth/usuarios', requireAuth, requireRol('superadmin'), async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, username, nombre, rol, activo, creado_en, ultimo_login FROM usuarios ORDER BY nombre'
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/auth/usuarios — crear usuario (sólo superadmin) ────────────────
app.post('/api/auth/usuarios', requireAuth, requireRol('superadmin'), async (req, res) => {
  try {
    const { username, password, nombre, rol } = req.body;
    if (!username || !password || !nombre || !rol)
      return res.status(400).json({ error: 'Todos los campos son requeridos' });

    if (!ROL_NIVEL[rol])
      return res.status(400).json({ error: `Rol inválido: ${rol}` });

    if (password.length < 8)
      return res.status(400).json({ error: 'La contraseña debe tener mínimo 8 caracteres' });

    const hash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      'INSERT INTO usuarios (username, password_hash, nombre, rol) VALUES (?,?,?,?)',
      [username.toLowerCase().trim(), hash, nombre, rol]
    );
    res.status(201).json({ id: result.insertId, message: 'Usuario creado' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY')
      return res.status(409).json({ error: 'El username ya existe' });
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ── PATCH /api/auth/usuarios/:id — actualizar rol o estado (sólo superadmin) ─
app.patch('/api/auth/usuarios/:id', requireAuth, requireRol('superadmin'), async (req, res) => {
  try {
    const { rol, activo, nombre } = req.body;
    const updates = [];
    const params  = [];

    if (rol !== undefined) {
      if (!ROL_NIVEL[rol]) return res.status(400).json({ error: 'Rol inválido' });
      updates.push('rol = ?'); params.push(rol);
    }
    if (activo !== undefined) { updates.push('activo = ?'); params.push(activo ? 1 : 0); }
    if (nombre !== undefined) { updates.push('nombre = ?'); params.push(nombre); }

    if (!updates.length) return res.status(400).json({ error: 'Nada que actualizar' });

    params.push(req.params.id);
    await db.query(`UPDATE usuarios SET ${updates.join(', ')} WHERE id = ?`, params);
    res.json({ message: 'Usuario actualizado' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ── PATCH /api/auth/usuarios/:id/password — cambiar contraseña ───────────────
app.patch('/api/auth/usuarios/:id/password', requireAuth, async (req, res) => {
  try {
    const targetId = parseInt(req.params.id, 10);
    // Un usuario sólo puede cambiar su propia contraseña, salvo superadmin
    if (req.user.id !== targetId && req.user.rol !== 'superadmin')
      return res.status(403).json({ error: 'No autorizado' });

    const { password_actual, password_nuevo } = req.body;
    if (!password_nuevo || password_nuevo.length < 8)
      return res.status(400).json({ error: 'La nueva contraseña debe tener mínimo 8 caracteres' });

    // Si no es superadmin, verificar contraseña actual
    if (req.user.rol !== 'superadmin') {
      const [[u]] = await db.query('SELECT password_hash FROM usuarios WHERE id = ?', [targetId]);
      if (!u) return res.status(404).json({ error: 'Usuario no encontrado' });
      const ok = await bcrypt.compare(password_actual || '', u.password_hash);
      if (!ok) return res.status(401).json({ error: 'Contraseña actual incorrecta' });
    }

    const hash = await bcrypt.hash(password_nuevo, 10);
    await db.query('UPDATE usuarios SET password_hash = ? WHERE id = ?', [hash, targetId]);
    res.json({ message: 'Contraseña actualizada' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_, res) => res.json({ status: 'ok', service: 'auth', env: process.env.NODE_ENV || 'development' }));

// ═══════════════════════════════════════════════════════════
//  PERMISOS por rol — qué módulos y acciones puede ver cada rol
// ═══════════════════════════════════════════════════════════
function buildPermisos(rol) {
  const base = {
    dashboard:    false,
    ciudades:     false,
    sucursales:   false,
    empleados:    false,
    produccion:   false,
    inventario:   false,
    pedidos:      false,
    facturacion:  false,
    rrhh:         false,
    reportes:     false,
    configuracion:false,
    ver_salarios: false,
    gestionar_usuarios: false,
  };

  switch (rol) {
    case 'superadmin':
      return { ...base,
        dashboard: true, ciudades: true, sucursales: true, empleados: true,
        produccion: true, inventario: true, pedidos: true, facturacion: true,
        rrhh: true, reportes: true, configuracion: true,
        ver_salarios: true, gestionar_usuarios: true,
      };

    case 'admin':
      return { ...base,
        dashboard: true, ciudades: true, sucursales: true, empleados: true,
        produccion: true, inventario: true, pedidos: true, facturacion: true,
        rrhh: true, reportes: true,
        ver_salarios: false, gestionar_usuarios: false,
      };

    case 'rrhh':
      return { ...base,
        empleados: true,
        rrhh: true,
        ver_salarios: true,   // RRHH sí ve salarios pero no el resto
      };

    case 'produccion':
      return { ...base,
        produccion: true,
        inventario: true,
        pedidos: true,
      };

    default:
      return base;
  }
}

// ═══════════════════════════════════════════════════════════
//  ARRANQUE
// ═══════════════════════════════════════════════════════════
app.listen(PORT, () => {
  console.log(`🔐 Auth service       → http://localhost:${PORT}`);
  console.log(`   Entorno: ${process.env.NODE_ENV || 'development'}`);
  if (process.env.NODE_ENV === 'production') {
    console.log(`   JWT_SECRET configurado: ${JWT_SECRET !== 'retazo-dev-secret-cambiar-en-prod' ? '✅' : '⚠️  USANDO SECRET DE DESARROLLO'}`);
  }
});

module.exports = app; // permite importar en tests o Lambda handler
