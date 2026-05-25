# El Retazo — Sistema de Gestión Microservicios v1.1

## Arquitectura

```
retazo/
├── schema.sql                  ← Base de datos MySQL
├── retazo_admin.html           ← Frontend (abrir en navegador)
├── ecosystem.config.js         ← PM2 orquestador
├── .env.example                ← Variables de entorno (copiar a .env)
├── shared/
│   └── db.js                   ← Pool MySQL (lee variables de entorno)
├── gateway/
│   └── index.js                ← Puerto 3000 — valida JWT antes de reenviar
└── services/
    ├── auth/                   ← Puerto 3009 ⭐ PREPARADO PARA AWS
    │   ├── index.js            ← Servidor Express (login, JWT, roles)
    │   ├── init-users.js       ← Seed de usuarios demo
    │   ├── lambda-handler.js   ← Adaptador para AWS Lambda
    │   └── package.json
    ├── dashboard/index.js      ← Puerto 3001
    ├── ciudades/index.js       ← Puerto 3002
    ├── sucursales/index.js     ← Puerto 3003
    ├── empleados/index.js      ← Puerto 3004
    ├── inventario/index.js     ← Puerto 3005
    ├── pedidos/index.js        ← Puerto 3006
    ├── facturas/index.js       ← Puerto 3007
    └── rrhh/index.js           ← Puerto 3008
```

---

## Inicio rápido (local completo)

### 1. Base de datos
```bash
# En MySQL Workbench: File > Open SQL Script > schema.sql > ejecutar
```

### 2. Variables de entorno
```bash
cp .env.example .env
# Editar .env con tu usuario/contraseña de MySQL
```

### 3. Instalar dependencias
```bash
# Gateway
cd gateway && npm install && cd ..

# Servicio auth
cd services/auth && npm install && cd ../..

# Resto de servicios (todos usan mysql2, cors, express)
for svc in dashboard ciudades sucursales empleados inventario pedidos facturas rrhh; do
  cd services/$svc && npm install && cd ../..
done
```

### 4. Crear usuarios demo
```bash
node services/auth/init-users.js
```

### 5. Arrancar con PM2
```bash
npm install -g pm2
pm2 start ecosystem.config.js
pm2 logs   # ver logs en tiempo real
```

### 6. Abrir el frontend
Abrir `retazo_admin.html` en el navegador.

---

## Sistema de Roles y Permisos

| Rol | Dashboard | Sucursales | Empleados | Inventario | Pedidos | Facturación | RRHH | Reportes | Config | Ver salarios |
|-----|:---------:|:----------:|:---------:|:----------:|:-------:|:-----------:|:----:|:--------:|:------:|:------------:|
| **superadmin** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **admin** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| **rrhh** | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ✅ |
| **produccion** | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |

**Usuarios demo:**
| Usuario | Contraseña | Rol |
|---------|-----------|-----|
| `superadmin` | `Admin2024!` | Superadministrador |
| `admin` | `Admin2024!` | Administrador |
| `rrhh` | `Rrhh2024!` | Recursos Humanos |
| `produccion` | `Prod2024!` | Producción |

---

## Despliegue del módulo Auth en AWS

El servicio `services/auth/` está diseñado para correrse en AWS manteniendo el resto de la app local.

### Opción A — AWS Lambda + API Gateway (recomendado para empezar)

**Paso 1: Instalar dependencias del adaptador**
```bash
cd services/auth
npm install serverless-http
```

**Paso 2: Empaquetar**
```bash
# Desde la raíz del proyecto
zip -r auth-lambda.zip \
  services/auth/index.js \
  services/auth/lambda-handler.js \
  services/auth/package.json \
  services/auth/node_modules/ \
  shared/db.js
```

**Paso 3: Crear la función Lambda**
- Runtime: Node.js 20.x
- Handler: `lambda-handler.handler`
- Memoria: 256 MB, Timeout: 30s
- Subir el ZIP

**Paso 4: Variables de entorno en Lambda**
```
DB_HOST       = <endpoint RDS MySQL>
DB_PORT       = 3306
DB_USER       = retazo
DB_PASSWORD   = <contraseña segura>
DB_NAME       = retazo
JWT_SECRET    = <cadena aleatoria de 64 chars>
NODE_ENV      = production
ALLOWED_ORIGINS = https://tu-dominio.com
```

**Paso 5: Configurar API Gateway**
- Crear HTTP API
- Ruta: `ANY /api/auth/{proxy+}` → función Lambda
- Habilitar CORS para tu dominio

**Paso 6: Apuntar el gateway local a AWS**
```bash
# En .env o al arrancar PM2:
AUTH_SERVICE_URL=https://XXXX.execute-api.us-east-1.amazonaws.com/prod
```
Y en `ecosystem.config.js`, comentar el app `auth` (ya no corre local).

**Paso 7: Migrar la base de datos a RDS**
```bash
# Crear instancia MySQL en RDS (db.t3.micro es suficiente para empezar)
# Ejecutar schema.sql en la instancia RDS
# Ejecutar init-users.js apuntando a RDS:
DB_HOST=<rds-endpoint> node services/auth/init-users.js
```

---

### Opción B — ECS Fargate (contenedor Docker)

Ver el `Dockerfile` comentado dentro de `services/auth/lambda-handler.js`.

### Opción C — EC2 (más simple)

```bash
# En la instancia EC2:
git clone <repo> && cd retazo
cd services/auth && npm install
# Configurar variables de entorno
pm2 start index.js --name auth
pm2 save && pm2 startup
```

---

## Correcciones aplicadas en v1.1

| Archivo | Error corregido |
|---------|----------------|
| `services/rrhh/index.js` | Faltaba `express.json()` middleware |
| `services/pedidos/index.js` | Race condition en generación de IDs con `COUNT(*)` concurrente → cambiado a timestamp+random |
| `services/facturas/index.js` | Mismo bug de ID + sin validación del campo `estado` en PATCH |
| `services/empleados/index.js` | Sin validación de campos requeridos en POST; sin manejo de `ER_DUP_ENTRY` |
| `services/sucursales/index.js` | `id/toggle` sin validación de ID numérico |
| `gateway/index.js` | No validaba JWT; cualquiera podía acceder a todos los microservicios |
| `shared/db.js` | Credenciales hardcodeadas → ahora usa variables de entorno |
| `retazo_admin.html` | Sin login; todos tenían acceso total; nómina visible sin restricción |
| `package.json` (raíz) | Express 5 como dependencia causaba incompatibilidad con http-proxy-middleware v3 |


   ┌──────────────────────────────────────────┐
   │                                          │
   │   Serving!                               │
   │                                          │
   │   - Local:    http://localhost:8080      │
   │   - Network:  http://192.168.56.1:8080   │
   │                                          │
   │   Copied local address to clipboard!     │
   │                                          │
   └──────────────────────────────────────────┘