# BookMyHour · plantilla de reservas

La portada está en `/es`. Las empresas se registran en `/es/empresa/registro` y comparten `/es/reservar/{identificador}`. Los clientes reservan sin cuenta. Los propietarios gestionan disponibilidad, cancelaciones y validaciones de cobro. Cada cliente verifica su correo antes de reservar.

Las altas nuevas requieren un código por correo antes de crear la agenda. El correo de bienvenida incluye el panel y el enlace público. Las cuentas existentes mantienen el acceso. En `/es/empresa/recuperar` el titular puede cambiar su contraseña con un código y cerrar la sesión anterior. Completa ambos procesos en el navegador donde solicitaste el código. Los códigos duran diez minutos, admiten cinco intentos y se pueden reenviar pasado un minuto. La siguiente solicitud de código elimina los registros caducados.

Consulta los [manuales para negocios y clientes, la guía comercial y la auditoría](docs/producto/README.md).

## Instalación del módulo multiempresa

1. Instala con `npm ci`. Configura DATABASE_URL para PostgreSQL, NEXTAUTH_SECRET y NEXTAUTH_URL. En producción se requieren HTTPS y UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN para limitar intentos.
2. Personaliza NEXT_PUBLIC_PLATFORM_NAME, NEXT_PUBLIC_CONTACT_EMAIL, NEXT_PUBLIC_LEGAL_OWNER y NEXT_PUBLIC_SITE_URL antes de compilar. Sustituye los iconos y revisa los textos legales y el tratamiento de datos antes de admitir clientes.
3. En una base nueva o con las migraciones anteriores aplicadas, ejecuta `npx prisma migrate deploy`, `npx prisma generate` y `npm run dev`. No hace falta ejecutar el seed. Usa `npm test` para probar con PostgreSQL temporal.
4. Registra una empresa, crea un servicio y publica turnos. Para cambiar una tarifa crea otro servicio. Cierra los turnos antiguos y elimina solo los que estén vacíos. La cancelación conserva el historial y libera la plaza.

Los horarios semanales conservan la hora de inicio de Madrid. Si esa hora se salta o se repite por el cambio de hora en alguna de las semanas seleccionadas, el panel pide elegir otra hora y no publica ningún turno de esa serie.

## Verificación y prevención de ausencias

En desarrollo sin SMTP, consulta el buzón local con `tail -f .local/mail.jsonl`. Es privado y contiene códigos y datos de prueba. No lo compartas. El acceso dura una hora y solo sirve en el negocio verificado. El código caduca en diez minutos o tras cinco intentos. Para enviar mensajes reales configura SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS y SMTP_FROM. Si no hay SMTP fuera de desarrollo, se rechaza el envío del código.

En el panel, abre **Protección de reservas** para definir límites, plazos y aprobación manual. Las solicitudes pendientes no ocupan plaza y vencen al empezar el turno. Una dirección puede crear hasta tres reservas por turno y hora aunque cancele. El historial permite corregir la asistencia y bloquear nuevas reservas por correo en ese negocio. No se garantiza la asistencia ni se procesan cobros. Las reservas previas a la migración no tienen aceptación registrada.

En restaurantes, una reserva confirmada ocupa tantas plazas como comensales se hayan indicado. El panel **Informes** y su CSV muestran por separado las reservas y los comensales reservados. Ese total incluye las plazas de reservas confirmadas, atendidas o con ausencia registrada.

Las citas futuras confirmadas ofrecen **Añadir al calendario (.ics)** desde la agenda del negocio y el área de cliente. El archivo es una copia puntual con el servicio, el negocio y el horario de la cita.

Con el servidor de desarrollo encendido, cada cinco minutos se comprueban las reservas confirmadas creadas hace más de una hora que comienzan en las próximas 24 horas. En un despliegue hay que programar la comprobación cada cinco minutos con cron-job.org. Consulta la [guía de despliegue](docs/vercel.md).

## Alcance

Una cuenta y una agenda por negocio, una sesión de acceso activa por cuenta. Hora peninsular española, euros e interfaz en castellano, catalán e inglés. El precio es por plaza. Bonos y cuotas son etiquetas de validación manual. No hay pasarela, facturación ni verificación de identidad empresarial. No almacenar historias clínicas. Antes de abrir el registro público, revisar la verificación de identidad, prevención de reservas falsas y políticas de conservación de datos.

La gestión interna de clases conserva sus usuarios, clases y saldos y se accede desde `/es/login`. Los clientes de BookMyHour acceden desde `/es/cliente`. Las cuentas y reservas anteriores se conservan en su modelo original.

## 🧱 Stack Tecnológico

- **Next.js** 16.5.2 (App Router)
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

### Área de clientes de BookMyHour

- Acceso en castellano, catalán e inglés
- Calendario y reserva desde el enlace del negocio
- Consulta y gestión de citas en `/[locale]/cliente`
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
- El token identifica al usuario. Al resolver cada sesión, NextAuth consulta el rol vigente en PostgreSQL y exige que la cuenta esté activa.

### Redirecciones

- El backoffice redirige a `/[locale]/login` cuando se abre sin sesión. `/auth` también lleva al login.
- Las antiguas páginas públicas `/services`, `/about` y `/contact` redirigen a la portada localizada. `/home` y `/classes` también llevan a la portada. Las antiguas páginas de cuenta llevan a `/cliente`.
- `/privacy-policy` y `/terms` reutilizan las páginas legales existentes.
- SUPERADMIN → `/[locale]/bo`, con métricas de activación, listado de negocios y filtro de solicitudes pendientes.
- ADMIN → `/[locale]/bo/classes`. Las herramientas del portal de clases siguen disponibles para ambos roles.
- CLIENT → `/[locale]/cliente`, con su propio acceso.

El panel global comprueba el rol y el estado de la cuenta en PostgreSQL. Desde la ficha de un negocio, SUPERADMIN puede suspender o reactivar la recepción de reservas. La suspensión frena las reservas nuevas y la aprobación de solicitudes. Las citas confirmadas, la configuración y los horarios se conservan. El titular mantiene el acceso a su panel y los clientes pueden consultar y cancelar sus citas. Cada cambio queda registrado en la actividad del negocio.

Las métricas se calculan sobre los registros conservados. «Con reservas aceptadas» cuenta negocios con al menos una reserva confirmada, atendida o con ausencia registrada. «Con turnos abiertos futuros» cuenta negocios sin suspensión que tienen un turno abierto cuya hora de inicio aún no ha llegado. Una solicitud se muestra como pendiente si su turno aún no ha empezado, incluso si el negocio está suspendido.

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
prisma/seed.mjs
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

- Idiomas: `es`, `ca`, `en`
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
 ├─ seed.mjs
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

## Privacidad y operaciones

Consulta la [activación de fase 2](docs/fase-2.md), el [registro de actividades](docs/registro-actividades.md) y el [protocolo de incidentes](docs/protocolo-incidentes.md).
