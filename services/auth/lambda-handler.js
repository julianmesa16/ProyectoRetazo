// services/auth/lambda-handler.js
// ─────────────────────────────────────────────────────────
//  Adaptador AWS Lambda + API Gateway para el servicio auth
//  ─────────────────────────────────────────────────────────
//  Opciones de despliegue en AWS:
//
//  A) LAMBDA (serverless, más barato para tráfico bajo):
//     - Empaquetar: zip -r auth-lambda.zip index.js init-users.js
//       lambda-handler.js package.json ../../shared/db.js node_modules/
//     - Runtime: Node.js 20.x
//     - Handler: lambda-handler.handler
//     - Variables de entorno en Lambda Console o Secrets Manager:
//         DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME,
//         JWT_SECRET, NODE_ENV=production, ALLOWED_ORIGINS
//     - Conectar a RDS MySQL via VPC o RDS Proxy
//
//  B) ECS FARGATE (contenedor, más adecuado si ya tienes ECS):
//     - Usar index.js directamente (es un servidor Express normal)
//     - Dockerfile incluido abajo (comentado)
//     - Variables de entorno en Task Definition o Secrets Manager
//
//  C) EC2 (más simple, ideal para empezar):
//     - Copiar el proyecto, instalar Node 20, correr con PM2
//     - pm2 start index.js --name auth -- --port 3009
// ─────────────────────────────────────────────────────────
'use strict';

// Importar serverless-http para adaptar Express a Lambda
const serverless = require('serverless-http');
const app        = require('./index'); // el servidor Express

// Handler que AWS Lambda invoca
exports.handler = serverless(app);

// ─────────────────────────────────────────────────────────
//  Dockerfile (opción ECS/EC2 con contenedor)
//  Guardar como: services/auth/Dockerfile
// ─────────────────────────────────────────────────────────
/*
FROM node:20-alpine
WORKDIR /app

# Copiar shared primero (necesario para ../../shared/db.js)
COPY shared/ ./shared/
COPY services/auth/ ./services/auth/

WORKDIR /app/services/auth
RUN npm ci --omit=dev

ENV NODE_ENV=production
ENV PORT=3009

EXPOSE 3009
CMD ["node", "index.js"]
*/
