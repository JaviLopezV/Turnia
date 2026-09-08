# Personal & Pilates (Private)

**Personal & Pilates** es una aplicación web privada para una empresa de pilates: gestión de **clases**, **reservas**, clientes y administración interna. Está construida con **Next.js (App Router)** e incluye autenticación con roles, backoffice, internacionalización, PWA/offline, rate limiting y persistencia en **PostgreSQL**.

> Este repositorio es **privado** y está pensado para uso interno de la empresa.

---

## 🧱 Stack Tecnológico

- **Next.js** 16.1.1 (App Router)
- **React** 19
- **TypeScript**
- **MUI v7** + Emotion
- **Bootstrap 5.3**
- **NextAuth** (Credentials Provider)
- **next-intl** (i18n con routing por locale)
- **PostgreSQL** (ej. Neon)
- **Prisma ORM** 7.x + adapter-pg
- **Upstash Redis** (rate limiting)
- **Zod** (validaciones)
- **bcryptjs** (hash de passwords)
- **PWA / Service Worker**
- **ESLint 9**

---

## 🎯 Funcionalidades principales

### Frontoffice (clientes)

- Acceso por idioma (`/es`, `/en`)
- Visualización de clases
- Gestión de reservas
- PWA con soporte offline

### Backoffice (administración)

- Panel de administración con control por roles
- Gestión de clases y reservas
- Gestión de usuarios
- Acciones protegidas por permisos

---

## 🔐 Autenticación y Roles

Implementado con **NextAuth (Credentials Provider)**

### Roles

- `SUPERADMIN`
- `ADMIN`
- `CLIENT`

### Flujo

- Login con email/password
- Passwords hasheadas con bcrypt
- Sesión con JWT
- `role` e `id` se inyectan en token y sesión

### Redirecciones

- Sin sesión → `/[locale]/home`, con acceso a inicio de sesión y registro.
- Navegación pública: `/home`, `/services`, `/about` y `/contact` (español e inglés).
- `/auth` redirige a `/home`; `/privacy-policy` y `/terms` reutilizan las páginas legales existentes.
- Home conserva el resumen de cuenta para usuarios con sesión. Las páginas públicas no dependen del estado de las páginas privadas en base de datos.
- ADMIN/SUPERADMIN → `/[locale]/bo/classes`
- CLIENT → sección Frontoffice

---

## 📝 Registro de Usuarios

Endpoint:

```
POST /api/auth/register
```

- Rate limit: **5 registros/min/IP**
- Rol por defecto: `CLIENT`
- Password hasheada con bcrypt

---

## 🗄️ Base de Datos

### User

- id (cuid)
- email (unique)
- password
- role
- disabled
- deleted (soft delete)
- deletedAt

### ORM

- Prisma + adapter-pg
- PostgreSQL (Neon recomendado)

---

## 🌱 Seed (Superadmin)

Archivo:

```
prisma/seed.js
```

Crea o actualiza un usuario **SUPERADMIN**.

Variables:

```
SEED_ADMIN_EMAIL
SEED_ADMIN_PASSWORD
```

Ejecutar:

```
npx prisma db seed
```

---

## 🧨 Borrado de Cuenta

Endpoint:

```
DELETE /api/account
```

Modo: **soft delete**

- `deleted = true`
- `deletedAt = now()`

---

## 🚦 Rate Limiting

- Registro: **5/min**
- Login: **20/min**
- Borrado de cuenta: **3/hora**

Implementado con **Upstash Redis**.

En desarrollo (`npm run dev`), si faltan las credenciales de Redis, se usa un
contador en memoria por proceso que se reinicia al reiniciar el servidor.
En producción Redis es obligatorio: una configuración incompleta o un fallo de
Redis devuelve `503 RATE_LIMIT_UNAVAILABLE` para mantener la protección.

Para usar Redis, configura en `.env.local` (local) o en las variables del
proveedor de hosting (producción) las credenciales REST de tu base de Upstash:

```dotenv
UPSTASH_REDIS_REST_URL=https://<tu-base>.upstash.io
UPSTASH_REDIS_REST_TOKEN=<tu-token-rest>
```

Reinicia el servidor o vuelve a desplegar después de cambiar las variables.

---

## 🌍 Internacionalización

- Idiomas: `es`, `en`
- Default: `es`
- Routing por locale
- Timezone fija: `Europe/Madrid`

---

## 📦 PWA / Offline

- Manifest en `app/manifest.ts`
- Service Worker en `public/sw.js`
- Página offline dedicada

---

## 📁 Estructura

```
app/
 ├─ api/
 ├─ [locale]/
 │   ├─ (auth)/
 │   ├─ (bo)/
 │   └─ (fo)/
 ├─ lib/
 └─ manifest.ts

prisma/
 ├─ schema.prisma
 ├─ seed.js
```

---

## ⚙️ Variables de Entorno

Requeridas:

```
DATABASE_URL
NEXTAUTH_SECRET
UPSTASH_REDIS_REST_URL
UPSTASH_REDIS_REST_TOKEN
```

Opcionales:

```
NEXTAUTH_URL
SEED_ADMIN_EMAIL
SEED_ADMIN_PASSWORD
```

---

## 🚀 Arranque local

```
npm install
npx prisma generate
npx prisma db push
npx prisma db seed
npm run dev
```

---

## ✅ Estado

✔ Proyecto privado  
✔ Enfocado a gestión de pilates  
✔ Sin módulo de blog/posts  
✔ Listo para producción
