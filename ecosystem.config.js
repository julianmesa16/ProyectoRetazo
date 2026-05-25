// ecosystem.config.js — PM2 orquestador El Retazo
module.exports = {
  apps: [
    { name: 'dashboard',  script: 'services/dashboard/index.js',  cwd: __dirname },
    { name: 'ciudades',   script: 'services/ciudades/index.js',   cwd: __dirname },
    { name: 'sucursales', script: 'services/sucursales/index.js', cwd: __dirname },
    { name: 'empleados',  script: 'services/empleados/index.js',  cwd: __dirname },
    { name: 'inventario', script: 'services/inventario/index.js', cwd: __dirname },
    { name: 'pedidos',    script: 'services/pedidos/index.js',    cwd: __dirname },
    { name: 'facturas',   script: 'services/facturas/index.js',   cwd: __dirname },
    { name: 'rrhh',       script: 'services/rrhh/index.js',       cwd: __dirname },
    // Auth corre local por defecto.
    // Para usar AWS: comentar esta entrada y poner AUTH_SERVICE_URL en gateway env.
    { name: 'auth',    script: 'services/auth/index.js',       cwd: __dirname,
      env: { NODE_ENV: 'development', PORT: 3009 } },
    { name: 'gateway', script: 'gateway/index.js',             cwd: __dirname,
      env: { NODE_ENV: 'development' } },
  ],
};
