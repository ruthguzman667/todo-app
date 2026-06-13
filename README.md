# Todo App — Sistema de Gestión de Tareas

Aplicación fullstack para organizar tareas diarias con autenticación segura, desarrollada como take-home challenge.

---

## Stack tecnológico

| Capa | Tecnología | Por qué |
|------|-----------|---------|
| Frontend | React 18 + Vite | Componentes reutilizables, hot reload rápido |
| Backend | Node.js + Express | Ecosistema JavaScript unificado, minimalista |
| Base de datos | SQLite (sql.js) | Sin servidor extra, ideal para desarrollo local |
| Auth | JWT (jsonwebtoken) | Stateless, estándar de la industria |
| Passwords | bcryptjs | Hash lento con salt, protección contra fuerza bruta |
| Validación | express-validator | Sanitización y validación declarativa |
| Rate limiting | express-rate-limit | Protección contra ataques automatizados |
| HTTP headers | helmet.js | Cabeceras de seguridad en una línea |
| Tests e2e | Cypress | Browser real, flujos completos |
| Tests unitarios | Jest + Supertest | Rápidos, sin levantar servidor |

---

## Funcionalidades

- ✅ Registro e inicio de sesión con JWT
- ✅ Crear tareas con título, descripción y fecha de vencimiento
- ✅ Editar y eliminar tareas
- ✅ Marcar tareas como completadas / pendientes
- ✅ Filtros: Todas, Pendientes, Completadas
- ✅ Paginación (10 tareas por página)
- ✅ Fechas vencidas resaltadas en rojo
- ✅ Sesión persistente (sobrevive al cerrar el browser)

---

## Estructura del proyecto

```
todo-app/
├── backend/
│   ├── src/
│   │   ├── controllers/       # Lógica de negocio
│   │   │   ├── authController.js
│   │   │   └── taskController.js
│   │   ├── middleware/        # Funciones intermedias
│   │   │   ├── auth.js        # Verificación JWT
│   │   │   └── validate.js    # Manejo de errores de validación
│   │   ├── routes/            # Definición de endpoints
│   │   │   ├── authRoutes.js
│   │   │   └── taskRoutes.js
│   │   ├── db/
│   │   │   └── database.js    # Conexión SQLite + migraciones
│   │   └── app.js             # Servidor Express + middlewares globales
│   ├── tests/
│   │   └── auth.test.js       # Tests de integración
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/               # Funciones que llaman al backend
│   │   │   ├── auth.js
│   │   │   └── tasks.js
│   │   ├── context/
│   │   │   └── AuthContext.jsx  # Estado global de autenticación
│   │   ├── components/
│   │   │   └── PrivateRoute.jsx # Protección de rutas
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   └── TasksPage.jsx
│   │   └── App.jsx            # Router principal
│   └── package.json
├── cypress/
│   ├── e2e/
│   │   ├── auth.cy.js         # Tests de autenticación
│   │   ├── tasks.cy.js        # Tests de CRUD
│   │   └── security.cy.js     # Tests de seguridad
│   └── support/
│       ├── commands.js        # Comandos personalizados
│       └── e2e.js
├── cypress.config.js
├── cypress.env.json           # Credenciales de test (no se sube a git)
└── README.md
```

---

## Instalación y uso

### Prerequisitos
- Node.js 18 o superior
- npm 9 o superior

### 1. Clonar el repositorio

```bash
git clone https://github.com/tu-usuario/todo-app.git
cd todo-app
```

### 2. Configurar el backend

```bash
cd backend
npm install
cp .env.example .env
```

Editá el archivo `.env` con tus valores:

```env
PORT=3001
JWT_SECRET=reemplaza_esto_con_una_cadena_larga_y_aleatoria
JWT_EXPIRES_IN=2h
CORS_ORIGIN=http://localhost:5173
DATABASE_PATH=./database.db
```

> Para generar un JWT_SECRET seguro:
> ```bash
> node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
> ```

Iniciar el backend:

```bash
npm run dev
```

Deberías ver:
```
Base de datos lista en .../database.db
Servidor corriendo en http://localhost:3001
```

### 3. Configurar el frontend

```bash
cd ../frontend
npm install
```

Crear `.env`:

```env
VITE_API_URL=http://localhost:3001
```

Iniciar el frontend:

```bash
npm run dev
```

Abrí `http://localhost:5173` en el browser.

### 4. Correr los tests

**Tests de integración (backend):**

```bash
cd backend
npm test
```

**Tests e2e (Cypress):**

> Requiere que backend y frontend estén corriendo.

Primero creá el archivo `cypress.env.json` en la raíz del proyecto con las credenciales de un usuario ya registrado en tu instancia local:

```json
{
  "TEST_USERNAME": "tu_usuario",
  "TEST_EMAIL": "tu@email.com",
  "TEST_PASSWORD": "tu_password"
}
```

Luego ejecutá Cypress. En Windows (PowerShell):

```powershell
# Levantar el backend en modo test (sin rate limiting)
cd backend
$env:NODE_ENV="test"; npm start
```

```bash
# En otra terminal, desde la raíz del proyecto
npx cypress open
```

En la interfaz de Cypress:
1. Elegí **E2E Testing**
2. Seleccioná **Chrome**
3. Ejecutá `auth.cy.js`, `tasks.cy.js` o `security.cy.js`

---

## Decisiones de diseño

### ¿Por qué JWT y no sesiones?

Se eligió **JWT (JSON Web Token)** por las siguientes razones:

- **Stateless**: el servidor no necesita almacenar sesiones en base de datos ni memoria. Cada token es autocontenido y verificable con la firma criptográfica.
- **Escalabilidad**: en una arquitectura con múltiples servidores, las sesiones requieren sincronización (Redis, sticky sessions). Con JWT, cualquier instancia puede verificar el token.
- **Estándar de la industria**: ampliamente adoptado en APIs REST modernas.

**Consideración de seguridad**: los tokens se guardan en `localStorage`. En producción con requisitos de seguridad máximos, se prefieren cookies `httpOnly` (inaccesibles desde JavaScript) para mitigar XSS. Para este take-home, `localStorage` es apropiado por su simplicidad y transparencia.

**Expiración**: los tokens expiran en 2 horas. Si el token expira, el frontend detecta el 403 del backend y redirige automáticamente al login.

### ¿Por qué SQLite y no PostgreSQL?

- **Cero configuración**: cualquiera puede clonar el repo y ejecutar `npm install` sin instalar un servidor de base de datos.
- **sql.js**: versión compilada a WebAssembly, no requiere compiladores de C++ en Windows.
- **Suficiente para el scope**: para un take-home con un usuario a la vez, SQLite es más que adecuado.
- **Migración sencilla**: los controllers usan prepared statements estándar SQL, migrar a PostgreSQL requeriría cambiar solo el driver.

### Separación de responsabilidades

```
routes/      → SOLO define URLs y validaciones
controllers/ → SOLO lógica de negocio
middleware/  → SOLO funciones transversales (auth, validación)
db/          → SOLO conexión y migración
```

Cada capa tiene una única responsabilidad. Agregar un endpoint nuevo requiere tocar exactamente dos archivos: una ruta y un controller.

---

## Seguridad implementada

| Amenaza | Defensa | Dónde |
|---------|---------|-------|
| SQL Injection | Prepared statements | `database.js` |
| XSS | Sanitización de inputs, helmet CSP | `taskRoutes.js`, `app.js` |
| Fuerza bruta | Rate limiting en rutas de auth | `authRoutes.js` |
| IDOR | Filtro por `user_id` en todas las queries | `taskController.js` |
| Token robado | JWT con expiración 2h | `authController.js` |
| Passwords en texto plano | bcrypt con 12 salt rounds | `authController.js` |
| Enumeración de usuarios | Mensaje genérico + timing attack mitigation | `authController.js` |
| Payloads gigantes | `express.json({ limit: '10kb' })` | `app.js` |
| Origen no autorizado | CORS estricto | `app.js` |
| Headers inseguros | helmet.js | `app.js` |
| Secretos en código | Variables de entorno (.env) | `.env` / `.gitignore` |

---

## API Reference

### Auth

| Método | Endpoint | Body | Descripción |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | `{username, email, password}` | Registrar usuario |
| POST | `/api/auth/login` | `{email, password}` | Iniciar sesión |

### Tasks (requieren `Authorization: Bearer <token>`)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/tasks?page=1&filter=all` | Listar tareas con paginación |
| POST | `/api/tasks` | Crear tarea |
| PUT | `/api/tasks/:id` | Actualizar tarea |
| PATCH | `/api/tasks/:id/toggle` | Cambiar estado completada |
| DELETE | `/api/tasks/:id` | Eliminar tarea |

---

## Autor

Desarrollado por **Ruth Guzmán**
