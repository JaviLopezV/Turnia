# Publicar Turnia

Usa un proyecto nuevo en Vercel Pro con el repositorio JaviLopezV/Turnia. Mantén separado personal-and-pilates y sus credenciales. Importar el proyecto puede iniciar el primer despliegue. Hazlo cuando vayas a publicar.

## Antes del primer despliegue

1. Prepara un dominio, un PostgreSQL vacío dedicado a Turnia con copias de seguridad y una base Redis de Upstash. Elige regiones cercanas entre sí. Para las funciones usa la conexión PostgreSQL con pool y TLS en DATABASE_URL.
2. En [Resend](https://resend.com/domains) verifica el dominio del remitente mediante DNS y crea una clave con permiso de envío. Usa los valores SMTP de [.env.example](../.env.example), con la clave en SMTP_PASS y tu remitente verificado en SMTP_FROM. En Vercel introduce el valor sin comillas exteriores. No uses onboarding@resend.dev para clientes.
3. Genera NEXTAUTH_SECRET y CRON_SECRET por separado ejecutando dos veces `openssl rand -hex 32`. Configura las tres URL públicas con el mismo origen HTTPS sin barra final. Completa el titular y correo de contacto reales y revisa los textos legales. Solo las variables NEXT_PUBLIC_ son públicas.
4. Prepara un archivo privado .env.production.local a partir del ejemplo. Para migrar incluye DIRECT_URL con la conexión directa a la base de destino. Desde una copia limpia con Node 24 ejecuta tras verificar el destino y disponer de copia de seguridad

```sh
npm ci
node --env-file=.env.production.local scripts/check-env.mjs
node --env-file=.env.production.local node_modules/prisma/build/index.js migrate deploy
node --env-file=.env.production.local node_modules/prisma/build/index.js migrate status
```

Detente si algún paso falla. No ejecutes seed ni db push. Repite las migraciones pendientes antes de cada versión compatible con el esquema actual. Las compilaciones nunca migran automáticamente.

## Lanzamiento

Importa la raíz con Next.js, Node 24 y npm ci. En Production configura las variables del ejemplo salvo DIRECT_URL. El comando de vercel.json comprueba la configuración antes de compilar. Para Preview usa otra base migrada, Redis separado, otras claves, un dominio de pruebas estable y SMTP de pruebas. Si faltan valores, la compilación se detiene.

Comprueba registro y acceso de empresa, creación de servicio y horario, código de reserva, confirmación y cancelación con datos de prueba. Verifica los envíos en Resend. Antes de abrir al público revisa también las rutas del portal antiguo y la política de conservación de datos.

[Vercel Cron](https://vercel.com/docs/cron-jobs/manage-cron-jobs) llama en producción a GET /api/cron/reminders cada cinco minutos con CRON_SECRET como Bearer. Sin autorización devuelve 401. Procesa hasta 50 reservas por ejecución, empezando por las más próximas. Revisa los logs y respuestas 503. Los envíos fallidos se vuelven a intentar en la siguiente ejecución mientras siga vigente la reserva. Si se interrumpe una función durante el envío, comprueba la entrega antes de volver a enviar manualmente.

Para revertir la aplicación recupera el despliegue anterior compatible con el esquema. La restauración de la base se gestiona por separado.
