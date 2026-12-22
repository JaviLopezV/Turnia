# BookMyHour · ciclo 1

Base local 15a8b2c. Revisión parcial de historial, README, inventario de rutas, dependencias, proxy, metadatos, worker y pruebas. Next 16, Prisma y PostgreSQL. El portal anterior separa usuarios CLIENT, ADMIN y SUPERADMIN de la agenda multiempresa. Esta admite titular, cuenta de cliente y acceso verificado por correo sin registro. Ya existen informes CSV, recordatorios y controles de privacidad. El panel antiguo no equivale a una consola global de negocios.

## Cambios y decisiones

- P0. El worker v5.1.0 guardaba navegación y GET genéricos, con riesgo de reutilizar respuestas privadas entre sesiones. v6 elimina cachés antiguas con el patrón versionado anterior al activarse y solo persiste recursos de /_next/static/. La navegación sin red ofrece reintento local en tres idiomas. No garantiza que una operación pendiente se haya confirmado. Los dispositivos deben recibir y activar la actualización.
- P2/P3. Portadas con descripción de reserva sin cuenta, título, Open Graph, canonical y alternancias es/en/ca. Robots anuncia el sitemap. Se requiere NEXT_PUBLIC_SITE_URL con el origen definitivo al compilar. Sin URL válida se omiten enlaces absolutos y el mapa queda vacío. No se enumeran agendas hasta definir publicación voluntaria. Robots no controla permisos.
- Referencia de producto [Calendly](https://calendly.com/help/how-to-share-your-scheduling-link). El enlace compartible ya existe. Medir publicación y primera reserva antes de añadir más canales.

## Verificación local

Build correcto con DATABASE_URL inactiva. TypeScript sin diagnósticos. 41 pruebas aprobadas con PostgreSQL temporal, incluidas simulación del worker y rutas SEO. HTTP anónimo 200 para las tres portadas con canonical correcto, empresa y cliente en español, robots y sitemap. Administración de clases 307. Lint global pendiente con 120 errores y 7 avisos. Sin despliegue ni comunicaciones.

## Siguiente ciclo

1. P0. Preparar perfiles sintéticos aislados y verificar permisos entre negocios, cierre de sesión en dispositivo compartido y actualización real del worker desde v5.1.0. Revisar dependencias y políticas de caché HTTP.
2. P1. Recorrer en navegador móvil y escritorio registro, primer turno, reserva, cancelación y administración. Auditar accesibilidad y corregir deuda de lint por módulo.
3. P2. Medir con datos agregados negocios registrados, con turnos publicados y con primera reserva. Evaluar panel global con permisos específicos.
4. P3. Corregir lang fijo en español del layout raíz, revisar OG visual, medir Web Vitals y validar dominio antes de publicar. No se ha medido conversión ni indexación.
