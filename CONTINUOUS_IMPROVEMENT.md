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

## Ciclo 2 · fiabilidad de la agenda y accesibilidad

Base local `accec17`. El panel actual ya incluye guía de publicación, enlace, QR, turnos, historial e informes. La agenda admite turnos de una plaza o de grupo con un solo calendario por negocio y permite reservar con acceso invitado verificado. El backoffice heredado conserva roles administrativos y gestiona clases, páginas y usuarios del portal anterior. El titular opera su negocio con una sesión propia. Las cuentas de cliente pueden consultar citas y favoritos entre negocios.

### Cambios completados

- **Sesión del titular.** Cerrar sesión invalida el token presentado. Un cierre iniciado desde una sesión anterior deja intacta una sesión nueva. El navegador también elimina la cookie cuando el token ya había caducado o había sido sustituido.
- **Publicación de turnos.** Una serie semanal conserva la hora de inicio de Madrid. Si esa hora desaparece en primavera o se repite en otoño, se rechaza toda la serie dentro de la transacción y se explica cómo corregirla en español, inglés o catalán. Los turnos consecutivos conservan la duración del servicio en minutos.
- **Idioma del documento.** El layout raíz toma el idioma del segmento localizado. El selector actualiza el atributo `lang` al navegar. Se conserva el selector de tema del titular y el indicador de carga localizado.

### Auditoría y comprobaciones

- Build de producción y comprobación TypeScript del build satisfactorios. Lint de los archivos TypeScript modificados y `git diff --check` satisfactorios. El lint global sigue pendiente con 119 errores y 6 avisos.
- 43 pruebas aprobadas con PostgreSQL temporal. Cubren la revocación del token presentado, el rechazo atómico en ambos cambios de hora, el aislamiento entre negocios y la competencia por la última plaza.
- Navegador local con datos sintéticos. Se verificaron el cambio de español a inglés en una agenda, el portal de cliente en catalán, el aviso de cambio de hora y cierre de sesión desde el panel del titular, y el acceso al backoffice como SUPERADMIN. La agenda catalana mostró el turno y su formulario de confirmación, sin desbordamiento horizontal a 390 px.
- Auditoría HTTP y SEO del build local. Las tres portadas declararon su idioma y URL canónica. Robots anunció el sitemap con las tres portadas. Las respuestas HTML anónimas de agenda, cliente y empresa incluyeron `private, no-store`. El backoffice redirigió las solicitudes anónimas. Los datos de indexación, consultas, tráfico y Core Web Vitals requieren un dominio confirmado y mediciones. Las páginas de agenda todavía necesitan una estrategia de publicación voluntaria.
- Dependencias. El endpoint de auditoría de npm no resolvió por DNS en la ejecución. La revisión de avisos queda pendiente.
- Referencias de producto. Square ofrece reservas desde Instagram, recordatorios y gestión de recursos. Setmore ofrece páginas compartibles, cuentas de personal y reservas grupales. Para BookMyHour, el siguiente paso de activación es medir cuántos negocios que se registran publican disponibilidad y reciben su primera reserva. [Square Appointments](https://squareup.com/us/en/appointments/features) · [Setmore](https://www.setmore.com/book-appointments-online-free)

### Backlog para continuar

1. **P0.** Completar el inventario de avisos de dependencias y verificar con un navegador la transición del service worker desde v5.1.0. Ampliar la matriz de permisos HTTP de cliente, titular y roles administrativos.
2. **P1.** Probar de principio a fin el alta por correo, la primera reserva y la cancelación en navegador con buzón aislado. Evaluar accesibilidad por teclado y lector de pantalla en calendario y backoffice. Revisar la respuesta HTTP de una agenda inexistente, que durante el streaming mostró la página de error con estado 200 en desarrollo y en el build local.
3. **P2.** Definir el embudo agregado desde registro hasta primera reserva y el acceso interno a sus métricas. El panel heredado no ofrece supervisión de negocios.
4. **P3.** Validar el dominio y medir Core Web Vitals. Evaluar metadata de agendas, indexación voluntaria, datos estructurados y vistas previas Open Graph según el contenido de cada negocio.

### Revisión

Revisar el diff local, ejecutar `npm test` con acceso a loopback y construir con `npm run build` en un entorno aislado. Para comprobar los horarios, usar un negocio sintético con servicio publicado y programar dos semanas a las 02:30 empezando el domingo anterior al cambio de hora. Los cambios se pueden aprobar en el diff local. No requieren migración ni configuración adicional.

## Backoffice de BookMyHour

- `/[locale]/bo` es la entrada de SUPERADMIN. Presenta métricas de activación sobre registros conservados y un directorio con búsqueda, paginación y filtros por turnos y solicitudes. El panel verifica el rol vigente en PostgreSQL y expone únicamente información pública del negocio y recuentos operativos.
- ADMIN entra al portal de clases y sus herramientas se conservan. Los titulares mantienen la gestión de sus agendas y reservas.
- Comprobado en navegador local el acceso de SUPERADMIN, el listado con negocios sintéticos y el filtro de pendientes a 390 px. Las pruebas de integración cubren el recuento y la denegación de acceso a una cuenta sin el rol, deshabilitada o degradada.
- Pendiente la gestión de incidencias con asignación, seguimiento y auditoría, así como un histórico de activación independiente de las políticas de conservación. El panel actual es de consulta y no requiere migraciones.

La siguiente revisión añadió búsqueda por correo del titular, fichas operativas y acceso directo a la cola de pendientes. Los resultados y pendientes están en el [informe del backoffice](docs/backoffice-report.md).
