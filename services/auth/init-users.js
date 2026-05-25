// services/auth/init-users.js
// ─────────────────────────────────────────────────────────
//  Script de seed: crea los usuarios demo con bcrypt
//  Ejecutar UNA VEZ después de crear el schema:
//    node services/auth/init-users.js
// ─────────────────────────────────────────────────────────
'use strict';

const bcrypt = require('bcryptjs');
const db     = require('../../shared/db');

const USUARIOS_DEMO = [
  { username: 'superadmin', password: 'Admin2024!',  nombre: 'Administrador Principal', rol: 'superadmin' },
  { username: 'admin',      password: 'Admin2024!',  nombre: 'Gerente Regional',        rol: 'admin'      },
  { username: 'rrhh',       password: 'Rrhh2024!',   nombre: 'Coordinadora RRHH',       rol: 'rrhh'       },
  { username: 'produccion', password: 'Prod2024!',   nombre: 'Jefe de Producción',      rol: 'produccion' },
];

async function seed() {
  console.log('🔐 Creando usuarios demo...\n');
  for (const u of USUARIOS_DEMO) {
    const hash = await bcrypt.hash(u.password, 10);
    try {
      await db.query(
        `INSERT INTO usuarios (username, password_hash, nombre, rol)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), nombre = VALUES(nombre), rol = VALUES(rol)`,
        [u.username, hash, u.nombre, u.rol]
      );
      console.log(`  ✅ ${u.username.padEnd(12)} → rol: ${u.rol.padEnd(12)} pass: ${u.password}`);
    } catch (err) {
      console.error(`  ❌ ${u.username}:`, err.message);
    }
  }
  console.log('\n✔  Seed completado. Cambia las contraseñas en producción.');
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
