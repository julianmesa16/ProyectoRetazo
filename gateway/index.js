// gateway/index.js — Punto de entrada único (puerto 3000)
// Valida JWT contra el servicio auth antes de reenviar al microservicio
'use strict';

const express = require('express');
const cors    = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');
const jwt     = require('jsonwebtoken');

const app = express();
app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(express.json());

// ── Configuración ────────────────────────────────────────
const JWT_SECRET = process.env.JWT_SECRET || 'retazo-dev-secret-cambiar-en-prod';

// URL del servicio auth: local o en AWS
// En producción establecer: AUTH_SERVICE_URL=https://tu-api-gateway.amazonaws.com/prod
const AUTH_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:3009';

// ── Mapa de rutas → microservicios ──────────────────────
const SERVICES = {
  '/api/dashboard':  'http://localhost:3001',
  '/api/ciudades':   'http://localhost:3002',
  '/api/sucursales': 'http://localhost:3003',
  '/api/empleados':  'http://localhost:3004',
  '/api/inventario': 'http://localhost:3005',
  '/api/pedidos':    'http://localhost:3006',
  '/api/facturas':   'http://localhost:3007',
  '/api/rrhh':       'http://localhost:3008',
  // Auth siempre apunta a AUTH_URL (local o AWS)
  '/api/auth':       AUTH_URL,
};

// ── Permisos por ruta ── qué roles pueden acceder ────────
// Las rutas de auth son públicas (login/verify no requieren token previo)
const ROUTE_ROLES = {
  '/api/dashboard':  ['superadmin', 'admin'],
  '/api/ciudades':   ['superadmin', 'admin'],
  '/api/sucursales': ['superadmin', 'admin'],
  '/api/empleados':  ['superadmin', 'admin', 'rrhh'],
  '/api/inventario': ['superadmin', 'admin', 'produccion'],
  '/api/pedidos':    ['superadmin', 'admin', 'produccion'],
  '/api/facturas':   ['superadmin', 'admin'],
  '/api/rrhh':       ['superadmin', 'admin', 'rrhh'],
  '/api/auth':       null, // null = pública (el servicio auth maneja sus propias restricciones internas)
};

// ── Middleware de autenticación y autorización ───────────
function authMiddleware(req, res, next) {
  // Las rutas de auth (/api/auth/login, /api/auth/verify) son públicas
  if (req.path.startsWith('/api/auth')) return next();

  const header = req.headers.authorization || '';
  const token  = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Token de autenticación requerido' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;

    // Verificar que el rol tiene acceso a esta ruta
    const routePrefix = Object.keys(ROUTE_ROLES).find(p => req.path.startsWith(p));
    if (routePrefix) {
      const rolesPermitidos = ROUTE_ROLES[routePrefix];
      if (rolesPermitidos && !rolesPermitidos.includes(payload.rol)) {
        return res.status(403).json({
          error: 'Acceso denegado',
          detalle: `El rol '${payload.rol}' no tiene permiso para acceder a este módulo`,
        });
      }
    }

    // Reenviar identidad del usuario al microservicio destino
    req.headers['x-user-id']  = String(payload.id);
    req.headers['x-user-rol'] = payload.rol;
    req.headers['x-username'] = payload.username;

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError')
      return res.status(401).json({ error: 'Token expirado, inicia sesión nuevamente' });
    return res.status(401).json({ error: 'Token inválido' });
  }
}

// Aplicar auth a todas las rutas antes del proxy
app.use(authMiddleware);

// ── Proxy hacia cada microservicio ───────────────────────
Object.entries(SERVICES).forEach(([path, target]) => {
  app.use(path, createProxyMiddleware({
    target,
    changeOrigin: true,
    on: {
      error: (err, req, res) => {
        console.error(`Proxy error [${path}]:`, err.message);
        if (!res.headersSent) {
          res.status(502).json({ error: `Servicio ${path} no disponible` });
        }
      },
    },
  }));
});

// ── Health check (sin auth) ──────────────────────────────
app.get('/health', (_, res) => res.json({
  status: 'ok',
  gateway: 'El Retazo',
  auth_service: AUTH_URL,
  servicios: Object.keys(SERVICES),
}));

app.listen(3000, () => {
  console.log('🚪 Gateway corriendo en http://localhost:3000');
  console.log(`   Auth service: ${AUTH_URL}`);
  console.log('   Rutas activas:');
  Object.entries(SERVICES).forEach(([p, t]) => console.log(`   ${p} → ${t}`));
});
