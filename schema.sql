-- ═══════════════════════════════════════════════════════════
--  EL RETAZO — Schema MySQL
--  Ejecutar en MySQL Workbench: File > Open SQL Script > schema.sql
-- ═══════════════════════════════════════════════════════════

CREATE DATABASE IF NOT EXISTS retazo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE retazo;

-- ──────────────────────────────────────────────────────────
--  CIUDADES
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ciudades (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  nombre    VARCHAR(80)  NOT NULL,
  admin     TINYINT(1)   NOT NULL DEFAULT 1
);

-- ──────────────────────────────────────────────────────────
--  SUCURSALES
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sucursales (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  nombre      VARCHAR(120) NOT NULL,
  ciudad_id   INT          NOT NULL,
  cc          VARCHAR(100) NOT NULL,
  empleados   INT          NOT NULL DEFAULT 9,
  activa      TINYINT(1)   NOT NULL DEFAULT 1,
  FOREIGN KEY (ciudad_id) REFERENCES ciudades(id)
);

-- ──────────────────────────────────────────────────────────
--  EMPLEADOS
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS empleados (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  nombre    VARCHAR(120) NOT NULL,
  cedula    VARCHAR(20)  NOT NULL UNIQUE,
  cargo     VARCHAR(80)  NOT NULL,
  area      VARCHAR(80)  NOT NULL,
  ciudad_id INT          NOT NULL,
  salario   DECIMAL(12,2) NOT NULL DEFAULT 1200000,
  activo    TINYINT(1)   NOT NULL DEFAULT 1,
  FOREIGN KEY (ciudad_id) REFERENCES ciudades(id)
);

-- ──────────────────────────────────────────────────────────
--  INVENTARIO
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS inventario (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  sku       VARCHAR(30)   NOT NULL UNIQUE,
  nombre    VARCHAR(150)  NOT NULL,
  categoria VARCHAR(60)   NOT NULL,
  stock     INT           NOT NULL DEFAULT 0,
  bodega    INT           NOT NULL DEFAULT 0,
  precio    DECIMAL(12,2) NOT NULL DEFAULT 0
);

-- ──────────────────────────────────────────────────────────
--  PEDIDOS
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pedidos (
  id           VARCHAR(20)   PRIMARY KEY,
  sucursal_id  INT           NOT NULL,
  prendas      INT           NOT NULL DEFAULT 0,
  valor        DECIMAL(14,2) NOT NULL DEFAULT 0,
  fecha        DATE          NOT NULL,
  estado       ENUM('Pendiente','En preparación','En tránsito','Entregado') NOT NULL DEFAULT 'Pendiente',
  FOREIGN KEY (sucursal_id) REFERENCES sucursales(id)
);

-- ──────────────────────────────────────────────────────────
--  FACTURAS
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS facturas (
  id           VARCHAR(20)   PRIMARY KEY,
  sucursal_id  INT           NOT NULL,
  concepto     VARCHAR(100)  NOT NULL,
  valor        DECIMAL(14,2) NOT NULL DEFAULT 0,
  fecha        DATE          NOT NULL,
  estado       ENUM('Pagada','Pendiente','Vencida') NOT NULL DEFAULT 'Pendiente',
  FOREIGN KEY (sucursal_id) REFERENCES sucursales(id)
);

-- ──────────────────────────────────────────────────────────
--  USUARIOS — Sistema de roles y perfiles
--  Roles:
--    superadmin → acceso total (nómina, config, todo)
--    admin      → acceso operativo completo (sin ver salarios ni config)
--    rrhh       → sólo módulos empleados + rrhh
--    produccion → sólo inventario + pedidos (sin precios de nómina)
-- ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS usuarios (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(60)   NOT NULL UNIQUE,
  password_hash VARCHAR(255)  NOT NULL,
  nombre        VARCHAR(120)  NOT NULL,
  rol           ENUM('superadmin','admin','rrhh','produccion') NOT NULL DEFAULT 'produccion',
  activo        TINYINT(1)    NOT NULL DEFAULT 1,
  creado_en     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ultimo_login  DATETIME      NULL
);

-- ═══════════════════════════════════════════════════════════
--  DATOS INICIALES (seed)
-- ═══════════════════════════════════════════════════════════

INSERT INTO ciudades (nombre) VALUES
  ('Bogotá'), ('Medellín'), ('Cali'),
  ('Barranquilla'), ('Bucaramanga'), ('Pereira');

INSERT INTO sucursales (nombre, ciudad_id, cc, empleados, activa) VALUES
  ('Suc. Bogotá #1',       1, 'Andino',          9, 1),
  ('Suc. Bogotá #2',       1, 'Santa Fe',         9, 1),
  ('Suc. Bogotá #3',       1, 'Gran Estación',    9, 1),
  ('Suc. Bogotá #4',       1, 'Palatino',         9, 1),
  ('Suc. Bogotá #5',       1, 'Unicentro',        9, 1),
  ('Suc. Bogotá #6',       1, 'Plaza Imperial',   9, 1),
  ('Suc. Bogotá #7',       1, 'Tintal Plaza',     9, 1),
  ('Suc. Bogotá #8',       1, 'Hayuelos',         9, 1),
  ('Suc. Bogotá #9',       1, 'Bulevar Niza',     9, 1),
  ('Suc. Bogotá #10',      1, 'Multiplaza',       9, 1),
  ('Suc. Bogotá #11',      1, 'Gran Vía',         9, 1),
  ('Suc. Bogotá #12',      1, 'El Tesoro',        9, 1),
  ('Suc. Medellín #1',     2, 'El Tesoro',        9, 1),
  ('Suc. Medellín #2',     2, 'Andino',           9, 1),
  ('Suc. Medellín #3',     2, 'Santa Fe',         9, 1),
  ('Suc. Medellín #4',     2, 'Gran Estación',    9, 1),
  ('Suc. Medellín #5',     2, 'Palatino',         9, 1),
  ('Suc. Medellín #6',     2, 'Unicentro',        9, 1),
  ('Suc. Medellín #7',     2, 'Plaza Imperial',   9, 1),
  ('Suc. Medellín #8',     2, 'Tintal Plaza',     9, 1),
  ('Suc. Medellín #9',     2, 'Hayuelos',         9, 1),
  ('Suc. Medellín #10',    2, 'Bulevar Niza',     9, 1),
  ('Suc. Cali #1',         3, 'Chipichape',       9, 1),
  ('Suc. Cali #2',         3, 'Unicentro Cali',   9, 1),
  ('Suc. Cali #3',         3, 'Jardín Plaza',     9, 1),
  ('Suc. Cali #4',         3, 'Andino',           9, 1),
  ('Suc. Cali #5',         3, 'Santa Fe',         9, 1),
  ('Suc. Cali #6',         3, 'Gran Estación',    9, 1),
  ('Suc. Cali #7',         3, 'Plaza Imperial',   9, 1),
  ('Suc. Cali #8',         3, 'Palatino',         9, 1),
  ('Suc. Cali #9',         3, 'Tintal Plaza',     9, 1),
  ('Suc. Barranquilla #1', 4, 'Buenavista',       9, 1),
  ('Suc. Barranquilla #2', 4, 'La Cascada',       9, 1),
  ('Suc. Barranquilla #3', 4, 'Andino',           9, 1),
  ('Suc. Barranquilla #4', 4, 'Santa Fe',         9, 1),
  ('Suc. Barranquilla #5', 4, 'Gran Estación',    9, 1),
  ('Suc. Barranquilla #6', 4, 'Palatino',         9, 1),
  ('Suc. Bucaramanga #1',  5, 'Cabecera',         9, 1),
  ('Suc. Bucaramanga #2',  5, 'La Florida',       9, 1),
  ('Suc. Bucaramanga #3',  5, 'Andino',           9, 1),
  ('Suc. Bucaramanga #4',  5, 'Santa Fe',         9, 1),
  ('Suc. Bucaramanga #5',  5, 'Gran Estación',    9, 1),
  ('Suc. Bucaramanga #6',  5, 'Palatino',         9, 1),
  ('Suc. Bucaramanga #7',  5, 'Unicentro',        9, 1),
  ('Suc. Pereira #1',      6, 'Unicentro Pereira',9, 1),
  ('Suc. Pereira #2',      6, 'Victoria',         9, 1),
  ('Suc. Pereira #3',      6, 'Andino',           9, 1),
  ('Suc. Pereira #4',      6, 'Santa Fe',         9, 1),
  ('Suc. Pereira #5',      6, 'Gran Estación',    9, 1);

INSERT INTO empleados (nombre, cedula, cargo, area, ciudad_id, salario, activo) VALUES
  ('Carlos Mendoza',  '10000000', 'Cajero/a',       'Facturación',      1, 1200000, 1),
  ('Ana Ríos',        '11234567', 'Tesorero/a',     'Tesorería',        2, 1500000, 1),
  ('Jorge Vargas',    '12469134', 'Jefe de bodega', 'Bodega',           3, 1800000, 1),
  ('María López',     '13703701', 'Auxiliar RRHH',  'Recursos Humanos', 4, 2000000, 1),
  ('Pedro Gómez',     '14938268', 'Jefe de compras','Compras',          5, 2500000, 1),
  ('Luisa Martínez',  '16172835', 'Operario',       'Producción',       6, 1100000, 1),
  ('Andrés Ruiz',     '17407402', 'Supervisor',     'Facturación',      1, 3000000, 0),
  ('Camila Torres',   '18641969', 'Cajero/a',       'Tesorería',        2, 1200000, 1),
  ('Felipe Díaz',     '19876536', 'Tesorero/a',     'Bodega',           3, 1500000, 1),
  ('Valentina Cruz',  '21111103', 'Jefe de bodega', 'Recursos Humanos', 4, 1800000, 1),
  ('Santiago Herrera','22345670', 'Auxiliar RRHH',  'Compras',          5, 2000000, 1),
  ('Daniela Mora',    '23580237', 'Jefe de compras','Producción',       6, 2500000, 1),
  ('Julián Ramírez',  '24814804', 'Operario',       'Facturación',      1, 1100000, 1),
  ('Isabela Ortiz',   '26049371', 'Supervisor',     'Tesorería',        2, 3000000, 0),
  ('Nicolás Castro',  '27283938', 'Cajero/a',       'Bodega',           3, 1200000, 1),
  ('Carlos Mendoza',  '28518505', 'Tesorero/a',     'Recursos Humanos', 4, 1500000, 1),
  ('Ana Ríos',        '29753072', 'Jefe de bodega', 'Compras',          5, 1800000, 1),
  ('Jorge Vargas',    '30987639', 'Auxiliar RRHH',  'Producción',       6, 2000000, 1),
  ('María López',     '32222206', 'Jefe de compras','Facturación',      1, 2500000, 1),
  ('Pedro Gómez',     '33456773', 'Operario',       'Tesorería',        2, 1100000, 1);

INSERT INTO inventario (sku, nombre, categoria, stock, bodega, precio) VALUES
  ('RET-CAM-001', 'Camiseta cuello V Damas',    'Camisetería',  340,  120, 45000),
  ('RET-CAM-002', 'Camiseta polo Caballeros',   'Camisetería',  210,  80,  52000),
  ('RET-PAN-001', 'Pantalón drill Caballeros',  'Pantalónería', 18,   10,  89000),
  ('RET-PAN-002', 'Jean Damas skinny',          'Pantalónería', 145,  60,  76000),
  ('RET-SPO-001', 'Sudadera deportiva',         'Ropa Sport',   95,   40,  63000),
  ('RET-SPO-002', 'Conjunto gym Damas',         'Ropa Sport',   8,    3,   98000),
  ('RET-IMP-001', 'Camiseta importada Tommy',   'Importado',    220,  90,  135000),
  ('RET-IMP-002', "Jean importado Levi's",      'Importado',    75,   30,  195000);

INSERT INTO pedidos (id, sucursal_id, prendas, valor, fecha, estado) VALUES
  ('PED-01001', 1,  50,  3250000, '2026-05-01', 'Pendiente'),
  ('PED-01002', 2,  80,  5200000, '2026-05-02', 'En preparación'),
  ('PED-01003', 3,  110, 7150000, '2026-05-03', 'En tránsito'),
  ('PED-01004', 4,  140, 9100000, '2026-05-04', 'Entregado'),
  ('PED-01005', 5,  170, 11050000,'2026-05-05', 'Pendiente'),
  ('PED-01006', 6,  200, 13000000,'2026-05-06', 'En preparación'),
  ('PED-01007', 1,  230, 14950000,'2026-05-07', 'En tránsito'),
  ('PED-01008', 2,  260, 16900000,'2026-05-08', 'Entregado'),
  ('PED-01009', 3,  290, 18850000,'2026-05-09', 'Pendiente'),
  ('PED-01010', 4,  320, 20800000,'2026-05-10', 'En preparación'),
  ('PED-01011', 5,  350, 22750000,'2026-05-11', 'En tránsito'),
  ('PED-01012', 6,  380, 24700000,'2026-05-12', 'Entregado'),
  ('PED-01013', 1,  410, 26650000,'2026-05-01', 'Pendiente'),
  ('PED-01014', 2,  440, 28600000,'2026-05-02', 'En preparación'),
  ('PED-01015', 3,  470, 30550000,'2026-05-03', 'En tránsito');

INSERT INTO facturas (id, sucursal_id, concepto, valor, fecha, estado) VALUES
  ('FACT-020001', 1, 'Venta al detal',   1500000, '2026-05-01', 'Pagada'),
  ('FACT-020002', 2, 'Despacho pedido',  2300000, '2026-05-02', 'Pagada'),
  ('FACT-020003', 3, 'Devolución',       3100000, '2026-05-03', 'Pendiente'),
  ('FACT-020004', 4, 'Cruce cartera',    3900000, '2026-05-04', 'Vencida'),
  ('FACT-020005', 5, 'Venta al detal',   4700000, '2026-05-05', 'Pagada'),
  ('FACT-020006', 6, 'Despacho pedido',  5500000, '2026-05-06', 'Pagada'),
  ('FACT-020007', 1, 'Devolución',       6300000, '2026-05-07', 'Pendiente'),
  ('FACT-020008', 2, 'Cruce cartera',    7100000, '2026-05-08', 'Vencida'),
  ('FACT-020009', 3, 'Venta al detal',   7900000, '2026-05-09', 'Pagada'),
  ('FACT-020010', 4, 'Despacho pedido',  8700000, '2026-05-10', 'Pagada'),
  ('FACT-020011', 5, 'Devolución',       9500000, '2026-05-11', 'Pendiente'),
  ('FACT-020012', 6, 'Cruce cartera',   10300000, '2026-05-12', 'Vencida');

-- Usuarios se crean vía: node services/auth/init-users.js
-- (usa bcrypt para hashear las contraseñas)
