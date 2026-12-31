# Publicar BookMyHour

Usa un proyecto nuevo en Vercel (Hobby solo para pruebas personales sin uso comercial) con el repositorio JaviLopezV/Turnia. Mantén separado personal-and-pilates y sus credenciales. Importar el proyecto puede iniciar el primer despliegue. Hazlo cuando vayas a publicar.

## Antes del primer despliegue

1. Prepara un dominio, un PostgreSQL vacío dedicado a BookMyHour con copias de seguridad y una base Redis de Upstash. Elige regiones cercanas entre sí. Para las funciones usa la conexión PostgreSQL con pool y TLS en DATABASE_URL.
2. Para Gmail activa la verificación en dos pasos y genera una [contraseña de aplicación](https://myaccount.google.com/apppasswords) para BookMyHour. Usa smtp.gmail.com, puerto 465 y SMTP_SECURE=true. En SMTP_USER escribe la dirección completa y en SMTP_FROM usa el formato `BookMyHour <usuario@gmail.com>` con esa misma dirección. Guarda la contraseña de aplicación sin espacios en SMTP_PASS. Nunca uses la contraseña habitual. En Vercel introduce los valores sin comillas exteriores.
3. Genera NEXTAUTH*SECRET y CRON_SECRET por separado ejecutando dos veces `openssl rand -hex 32`. Configura las tres URL públicas con el mismo origen HTTPS sin barra final. Completa el titular y correo de contacto reales y revisa los textos legales. Solo las variables NEXT_PUBLIC* son públicas.
4. Incluye las migraciones de prisma/migrations en Git junto con los cambios de esquema. Verifica la rama de Neon y las copias de seguridad antes de publicar.

## Lanzamiento

Importa la raíz con Next.js, Node 24 y npm ci. En Production configura las variables del ejemplo. Prisma usa DIRECT_URL si está definida y, en su defecto, DATABASE_URL. Para Neon se recomienda configurar DIRECT_URL con la conexión directa sin pool de la misma rama y base de datos que DATABASE_URL.

El comando de vercel.json valida el entorno y ejecuta prisma migrate deploy solo cuando VERCEL_ENV es production y VERCEL_TARGET_ENV, si está definido, también es production. Mantén activas las variables de sistema de Vercel. Si falla la migración, se detiene el despliegue. Después se ejecuta npm run build, que genera el cliente y compila Next.js. Una compilación fallida no revierte migraciones aplicadas.

Si solo cambia el correo público del mismo titular, actualiza NEXT_PUBLIC_CONTACT_EMAIL y guarda el correo anterior en LEGAL_PREVIOUS_CONTACT_EMAIL para que se reconozcan los acuerdos ya aceptados con esa dirección. Las altas nuevas usan el contacto vigente. Para habilitar la bandeja de privacidad, configura PRIVACY_OPERATOR_CUSTOMER_ID con el identificador de la cuenta verificada que corresponda al nuevo correo.

Para Preview usa otra base migrada, Redis separado, otras claves, un dominio de pruebas estable y SMTP de pruebas. Las vistas previas y npm run build local omiten las migraciones. Promover una vista previa sin recompilar no ejecuta el script.

Comprueba registro y acceso de empresa, creación de servicio y horario, código de reserva, confirmación y cancelación con datos de prueba. Comprueba la recepción en el buzón de prueba. Antes de abrir al público revisa también las rutas del portal antiguo y la política de conservación de datos.

Para revertir la aplicación recupera el despliegue anterior compatible con el esquema. La restauración de la base se gestiona por separado.

## Recordatorios con cron-job.org

El despliegue no crea tareas automáticas. Configura una sola tarea por entorno cuando dispongas de una URL HTTPS accesible desde Internet. En desarrollo local sigue funcionando instrumentation.ts.

1. En [cron-job.org](https://cron-job.org/) crea una tarea llamada BookMyHour con método GET y URL `https://<dominio>/api/cron/reminders`. Usa el dominio definitivo sin redirecciones.
2. Selecciona cada 15 minutos (`*/15 * * * *`) en la zona horaria Europe/Madrid. En las opciones avanzadas añade la cabecera `Authorization` con valor `Bearer <CRON_SECRET>`. Sustituye el marcador por el secreto del entorno, sin los signos angulares. El programador almacenará esa credencial. Nunca la incluyas en la URL. Si cambias de proveedor, rótala.
3. Activa los avisos de error. Prueba primero con datos de prueba. Una ejecución autenticada puede enviar correos reales. Espera HTTP 200 con processed, failed y pending. Un 401 indica que falta autorización y un 503 indica fallos de envío.
4. Comprueba el historial tras la siguiente ejecución programada (minutos 00, 15, 30 y 45). Si desactivas el entorno, pausa también la tarea.

Cada ejecución consulta hasta 50 reservas por orden de inicio. Durante los primeros 10 segundos puede iniciar envíos. El margen restante permite terminar el último antes del [límite de 30 segundos](https://cron-job.org/en/faq/). Si la base de datos o SMTP tardan demasiado, la petición aún puede superar ese límite. Comprueba la entrega en el buzón de destino antes de reenviar manualmente. Las reservas pendientes y los envíos fallidos se vuelven a evaluar en el siguiente ciclo mientras sigan vigentes.
