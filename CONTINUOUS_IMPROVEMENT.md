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

## Ciclo 3 · reservas verificadas, aforo e informes

Base local `7974d73`. Se revisaron el historial desde el ciclo 2, rutas y roles, documentación de operación y privacidad, dependencias, modelo de datos, acciones de reserva, panel de informes, caché offline y metadatos. El módulo multiempresa admite una agenda por negocio con turnos individuales, grupales y por comensales. La cuenta de cliente es opcional. El backoffice vigente permite a SUPERADMIN diagnosticar la activación de negocios y consultar sus solicitudes pendientes. El portal de clases mantiene sus roles y flujos propios.

### Cambios completados

- **P0. Aprobación y cierre de turnos.** La aprobación bloquea el turno antes de leer su disponibilidad. Si el cierre se confirma primero, la solicitud sigue pendiente y la aprobación se rechaza. La suma de comensales confirmados se comprueba dentro de la misma transacción.
- **P0. Dependencias.** Prisma incluye el controlador transitivo `mysql2`. Se fijó la versión corregida 3.25.0 con un override limitado a Prisma. BookMyHour usa PostgreSQL. También se actualizaron las dos versiones transitivas afectadas de `semver` en la cadena de ESLint a 6.3.2 y 7.8.6. Revisar si el override de `mysql2` sigue siendo necesario al actualizar Prisma. [Aviso de mysql2](https://github.com/advisories/GHSA-f763-mv98-7rv9) · [Aviso de semver](https://github.com/advisories/GHSA-rfgr-cjwv-66j6)
- **P1. Reserva sin cuenta.** Cambiar el correo o solicitar otro código conserva el horario elegido y vuelve al formulario de acceso. El alta de negocios muestra un ejemplo de identificador coherente con las actividades admitidas.
- **P1. Informes del titular.** Los restaurantes y negocios con reservas históricas para varias personas pueden ver y exportar el total de comensales reservados. El indicador suma plazas de reservas confirmadas, atendidas o con ausencia registrada. La tabla y el CSV mantienen el recuento de reservas como indicador independiente.
- **P2/P3. Enlaces compartidos.** La agenda incluye título de negocio, descripción localizada y Open Graph. La canonical usa el origen configurado y la URL del idioma, sin los parámetros de selección o vista previa. Se solicita `noindex` en las agendas hasta definir publicación voluntaria. Un enlace inexistente muestra ayuda localizada y una salida a la portada.

### Referencias de producto

Tablein y CoverManager ofrecen reglas por tamaño de grupo, asignación de mesas y gestión de sala. BookMyHour ya puede cubrir el caso de aforo compartido por turno. Conviene validar ese caso con negocios piloto y medir su activación antes de añadir mesas, recursos o listas de espera. [Tablein](https://tablein.com/features/booking-rules) · [CoverManager](https://www.covermanager.com/en/solution/reservations)

### Validación y límites

- 45 pruebas aprobadas con PostgreSQL temporal. Se comprobó que la aprobación espera a un cierre en curso y respeta el estado confirmado por ese cierre. La prueba de informes cubre los totales por periodo, mes y servicio, incluidas ausencias y cancelaciones.
- Build de producción con TypeScript y lint de los archivos TypeScript tocados. La ejecución inicial del lint global encontró 109 errores y 6 avisos previos. Tras actualizar las dependencias transitivas, `npm audit` informó de cero vulnerabilidades conocidas.
- Chrome local con PostgreSQL sintético y buzón en disco. A 390 px se comprobó el alta por correo de un estudio de pilates, la creación de su primer servicio y la publicación de su primer turno. También se comprobó la selección de turno en un restaurante, el reinicio del correo, la verificación, una reserva para cuatro, la cancelación, la navegación por pestañas con teclado y el acceso de SUPERADMIN. En escritorio se verificó el informe del titular y su CSV.
- En las tres agendas localizadas se comprobó Open Graph, canonical, `noindex` y `Cache-Control: no-store`. El fallo localizado se mostró con HTTP 200 al llegar tras el inicio del streaming. Queda pendiente adelantar la comprobación para emitir una respuesta 404.
- En Chrome, tras la activación del service worker v6 desde v5.1.0, se eliminó la caché antigua de contenido y se conservó una caché ajena. La navegación a la zona de clientes sin conexión devolvió HTTP 503 en catalán sin reproducir el contenido sintético almacenado.
- La revisión no requiere migraciones ni cambios de configuración. La mejora de captación esperada es una agenda más reconocible al compartirla y menos pérdida de selección durante la verificación. El recuento de comensales facilita planificar el turno. El impacto comercial, el tráfico y Core Web Vitals siguen sin medir.

### Backlog priorizado

1. **P0.** Ampliar la matriz de permisos HTTP con ADMIN, CLIENT y roles revocados. Revisar el override cuando la versión de Prisma fijada por el proyecto incluya un controlador corregido.
2. **P1.** Servir HTTP 404 para agendas ausentes y comprobar la experiencia completa por teclado y lector de pantalla. Evaluar cambios de reserva y gestión de excepciones tras observar el uso real.
3. **P2.** Medir el tiempo desde registro hasta el primer turno y la primera reserva aceptada con datos agregados que permitan analizar cohortes. Definir el flujo de soporte antes de añadir asignación y seguimiento al backoffice.
4. **P3.** Confirmar el dominio y medir Core Web Vitals. Definir publicación voluntaria antes de incluir agendas y datos estructurados en la estrategia de indexación.

### Revisión

Los cambios están disponibles en el diff local. Para reproducirlos, ejecutar `npm test` con loopback habilitado y construir en un entorno aislado con `npm run build`. En Chrome, usar un restaurante sintético de seis plazas y el buzón local. Elegir un turno, cambiar el correo tras pedir el código, reservar cuatro plazas y comprobar **Informes** y el CSV antes de cancelar. Las comprobaciones de publicación quedan para un entorno aprobado.

### Publicación del ciclo 3 · 24 de diciembre de 2026

Tras la aprobación del titular, se comprobó en modo de solo lectura que las 18 migraciones existentes estaban aplicadas. Se compiló en Vercel desde una copia temporal con un script de compilación que omite migraciones. Se verificaron las tres portadas localizadas, las agendas ausentes con `noindex`, robots y la redirección del backoffice anónimo antes y después de promover el despliegue. El dominio público sirve el despliegue `dpl_6YjzMra2ihM4mgDcMKVEEyFsVBxE`. El despliegue anterior es `turnia-bezb4pis8-arrow-apps.vercel.app`. [BookMyHour](https://bookmyhour.vercel.app) · [Registro del despliegue](https://vercel.com/arrow-apps/turnia/6YjzMra2ihM4mgDcMKVEEyFsVBxE)

## Ciclo 4 · permisos vigentes, enlaces de agenda y descarga de citas

Base local `7974d73` más los cambios del ciclo 3 que ya estaban en el árbol de trabajo. Se revisaron el historial, el inventario de rutas, el esquema Prisma, las sesiones del portal y del módulo multiempresa, las entradas del backoffice, el flujo público de reservas y el estado de SEO. El producto admite una agenda por negocio con reservas individuales, grupales y por comensales. La cuenta de cliente es opcional. El titular dispone de publicación, enlace, QR e informes. El backoffice global es de consulta y convive con la administración del portal de clases.

### Cambios completados y decisiones

- **P0. Permisos vigentes.** Las sesiones del portal anterior consultan PostgreSQL al resolverse. Una cuenta deshabilitada o eliminada pierde acceso en la siguiente petición al servidor. Un cambio de rol afecta tanto al backoffice como a las APIs que consumen la sesión. El proxy conserva la comprobación inicial de que hay un token y las lecturas y acciones administrativas comparten una comprobación de rol cerca del acceso a los datos. El panel global conserva su comprobación transaccional de SUPERADMIN. La sesión depende de que PostgreSQL esté disponible y el servidor rechaza el acceso si la consulta falla. [Guía de autenticación de Next.js](https://nextjs.org/docs/app/guides/authentication)
- **P1/P3. Agendas ausentes.** En español, inglés y catalán, los enlaces con un identificador inexistente devuelven 404 y ofrecen volver a la portada. Las pantallas de carga de servidor se limitan al área de titular y cliente para que la agenda pública pueda resolver su estado antes del streaming. El indicador de navegación sigue disponible. Las agendas válidas conservan canonical, Open Graph y `noindex` mientras se define la publicación voluntaria. [Códigos HTTP con streaming en Next.js](https://nextjs.org/docs/app/api-reference/file-conventions/loading#status-codes)
- **P1. Calendario personal.** Los invitados verificados y los clientes con cuenta pueden descargar una copia `.ics` de una cita futura confirmada desde la agenda o el área de cliente. Incluye servicio, negocio y horario UTC. El archivo se genera en la aplicación y su importación es manual. Puede ayudar a recordar la cita sin añadir trabajo de configuración al titular. El impacto en ausencias y retención queda por medir. [Especificación iCalendar](https://www.rfc-editor.org/rfc/rfc5545.html)

### Verificación local

- **47 pruebas aprobadas** con PostgreSQL temporal. Se añadieron comprobaciones de cambio de rol con sesión existente, deshabilitación y borrado lógico, y del formato iCalendar con UTC, caracteres multibyte y escape de texto. TypeScript, build de producción y `git diff --check` satisfactorios. El lint global sigue pendiente con 95 errores y 6 avisos.
- **Chrome con datos sintéticos.** A 390 px se comprobó la reserva sin cuenta, el cambio de correo, la verificación por buzón local, la descarga de la cita, el área de cliente, la cancelación, la retirada del enlace `.ics` y la navegación entre pestañas con teclado. A 1280 px se comprobó el inicio de sesión del titular y el informe y CSV de comensales.
- **Permisos y HTTP.** Se comprobó visitante, CLIENT, ADMIN y SUPERADMIN, además de cambios de rol, deshabilitación y borrado lógico con sesión previa. Se verificaron el acceso al panel y a la ficha global, la redirección al portal de clases y las respuestas de autorización de la API de clases. En el build local, las portadas y agendas válidas devolvieron 200 y las agendas ausentes 404 con `noindex` en los tres idiomas. Se verificaron canonical, Open Graph, `Cache-Control: no-store`, robots y las tres URLs del sitemap.

### Backlog priorizado

1. **P0.** Completar el inventario de avisos de dependencias en cada actualización y ampliar las comprobaciones a operaciones sobre reservas ajenas y a cambios de permisos simultáneos a escrituras.
2. **P1.** Completar la revisión con lector de pantalla y evaluar la reprogramación con reglas del titular y traslado atómico de la plaza. Setmore y Calendly permiten reprogramar desde enlaces de confirmación. [Setmore](https://support.setmore.com/en/articles/491038-customer-email-notifications-reminders) · [Calendly](https://calendly.com/blog/appointment-manager-software)
3. **P2.** Medir por cohorte el tiempo desde registro hasta el primer turno y la primera reserva aceptada. Definir el flujo de soporte y sus necesidades de auditoría antes de ampliar el panel global.
4. **P3.** Medir Core Web Vitals y fijar criterios de publicación voluntaria antes de indexar agendas o añadir datos estructurados.

### Revisión y aprobación

El diff local contiene este ciclo y conserva los cambios que ya estaban pendientes. Los puntos de entrada del ciclo son `app/lib/auth.ts`, `app/lib/backoffice-auth.ts`, `proxy.ts`, el backoffice, las rutas de titular, cliente y agenda, y el generador `app/lib/calendar-event.ts`. Ejecutar `npm test` con loopback y `npm run build` con un origen y una base de datos de pruebas. Para validar manualmente, descargar el `.ics` de una cita confirmada, cancelar esa cita y abrir un enlace de agenda inexistente. Para revisar permisos, cambiar el rol de una cuenta sintética con sesión abierta y repetir una petición al backoffice. Esta revisión queda pendiente de aprobación en el diff local y no requiere migraciones ni servicios nuevos.

### Publicación del ciclo 4 · 24 de diciembre de 2026

Se publicó el despliegue `dpl_KBuAFJQ3N6psmkS3Wa45Y5FjmVyZ` tras la aprobación del titular. El build de Vercel validó la configuración y omitió las migraciones. Se verificaron en el candidato y en el dominio público las tres portadas con canonical, los 404 localizados con `noindex`, robots, sitemap y la redirección del backoffice anónimo. El despliegue anterior es `dpl_6YjzMra2ihM4mgDcMKVEEyFsVBxE`. El repositorio remoto conserva su estado. [BookMyHour](https://bookmyhour.vercel.app) · [Registro del despliegue](https://vercel.com/arrow-apps/turnia/KBuAFJQ3N6psmkS3Wa45Y5FjmVyZ)

## Moderación · suspensión reversible de negocios

- **Cambio.** SUPERADMIN puede suspender y reactivar desde la ficha. El directorio muestra el estado y permite filtrar negocios suspendidos. El titular ve un aviso con acceso a soporte.
- **Alcance.** Se oculta la disponibilidad pública y se bloquean las reservas nuevas y las aprobaciones. Las citas confirmadas, la configuración, los horarios y el acceso del titular se conservan. Los clientes pueden consultar y cancelar sus citas. Al reactivar, vuelven a ofrecerse los turnos que sigan disponibles.
- **Integridad.** La escritura comprueba que el SUPERADMIN sigue activo y bloquea la misma fila de negocio que usa el flujo de reserva. La suspensión y el evento de actividad se guardan juntos. Una confirmación duplicada sobre un estado anterior se rechaza. Se reutiliza el historial de actividad y el identificador del actor queda registrado para revisión interna.
- **Validación.** Las 48 pruebas con PostgreSQL temporal incluyen autorización, dos solicitudes simultáneas de suspensión, rechazo de nuevas reservas y aprobaciones, cancelación durante la pausa y recuperación del turno. Build de producción local y lint de los archivos TypeScript tocados correctos. En Chrome a 390 px se comprobó el filtro, la ficha, el aviso al titular y los permisos.
- **Publicado tras aprobación.** Se aplicó únicamente la migración `20261224010000_business_suspension` y se verificó el registro y las dos columnas opcionales antes de promover el despliegue. Las comprobaciones funcionales de suspensión se hicieron con datos sintéticos.

### Publicación de moderación · 24 de diciembre de 2026

Se cotejaron las 19 migraciones ya aplicadas con sus archivos, incluida `20261223000000_business_google`, recuperada del commit `4c6fbda` para la copia temporal de migración. Después se aplicó la migración de suspensión y se promovió `dpl_qJzeoZr5mWiLSSsrU9m5pWniSnBi`. Las verificaciones públicas confirmaron las portadas, canonical, los 404 localizados, robots, sitemap y el redireccionamiento del backoffice anónimo. El despliegue anterior es `dpl_KBuAFJQ3N6psmkS3Wa45Y5FjmVyZ`. [BookMyHour](https://bookmyhour.vercel.app) · [Registro del despliegue](https://vercel.com/arrow-apps/turnia/qJzeoZr5mWiLSSsrU9m5pWniSnBi)

## Ciclo 5 · coherencia de disponibilidad y avisos de reservas

Base local `a272935`. Se revisaron el historial, README, inventario de rutas, modelo Prisma y pruebas, con foco en los flujos de agenda, titular y SUPERADMIN. El producto admite una agenda por negocio con reservas individuales, grupales y por comensales, acceso verificado por correo, QR, informes y moderación reversible. El portal de clases mantiene sus propios roles. El embudo global se calcula sobre registros conservados.

### Cambios completados

- **P1. Gestión de turnos.** El titular recibe un aviso en español, inglés o catalán cuando un turno ya no se puede abrir, cerrar o eliminar. Por ejemplo, si se reabre en otra pestaña antes de que llegue la solicitud de borrado, se conserva y el panel muestra el estado actualizado.
- **P1. Formularios de reserva.** Un formulario antiguo que apunta a una agenda inexistente lleva al 404 localizado. Un identificador inválido lleva a la portada del idioma. La validación ocurre antes de operar sobre la agenda.
- **P1/P2. Backoffice.** Al suspender un negocio, sus turnos dejan de aparecer en la métrica, el filtro y la ficha como abiertos. Las solicitudes futuras siguen en la cola y la reactivación recupera los turnos que sigan abiertos. El indicador operativo puede incluir turnos llenos o fuera del plazo de reserva.
- **P0. Regresión de permisos.** Las pruebas cubren la cancelación con otra identidad, el alcance por negocio y el rechazo de acciones reservadas al titular cuando actúa un cliente. Square también separa la recepción pública de reservas de la gestión interna de citas. [Square Appointments](https://squareup.com/help/us/en/article/5351-manage-your-square-appointments-account-settings)

### Validación y límites

- 48 pruebas aprobadas con PostgreSQL temporal. Build de producción con TypeScript en una copia sin archivos de entorno del proyecto. Lint de los archivos TypeScript tocados y `git diff --check` correctos. El lint global detectó 88 errores y 6 avisos fuera de los archivos modificados. `npm audit` no pudo resolver el registro npm.
- Chrome con datos sintéticos. Se comprobó el intento de eliminar un turno reabierto desde otra pestaña, la retirada y recuperación del negocio en el filtro de abiertos, la reserva sin cuenta, la cancelación, el informe y su CSV. El flujo de agenda y el backoffice se probaron a 390 px y el informe a 1280 px. También se verificaron los envíos con identificador inválido o agenda inexistente, y el 404, canonical, Open Graph, `noindex` y `no-store` de las agendas en los tres idiomas.
- Este ciclo mejora la fiabilidad de los avisos y la lectura del embudo. El efecto en captación, reservas completadas y retención queda por medir.
- La revisión queda en el diff local y no requiere migraciones ni servicios nuevos. Para aprobar, revisar el diff y repetir `npm test` con loopback y `npm run build` en un entorno aislado. En el panel, cerrar un turno vacío, abrirlo desde otra pestaña y solicitar su eliminación en la primera. En el backoffice, suspender y reactivar un negocio de pruebas con un turno futuro y comprobar el filtro de abiertos.

### Backlog priorizado

1. **P0.** Completar la auditoría de dependencias con acceso al registro. Ampliar la validación de cambios de rol simultáneos a escrituras administrativas.
2. **P1.** Evaluar reprogramación con traslado atómico de la plaza y comprobar agenda, formularios y paneles con lector de pantalla.
3. **P2.** Medir el tiempo desde registro hasta publicación y primera reserva por cohorte. Definir el flujo de soporte antes de añadir asignación y seguimiento al backoffice.
4. **P3.** Medir Core Web Vitals y definir publicación voluntaria antes de indexar agendas o añadir datos estructurados.

### Publicación del ciclo 5 · 25 de diciembre de 2026

Tras la aprobación del titular, Vercel compiló y promovió `dpl_2Q2ZLPWchyj9PQhqJN4sompoPkXF`. El build validó el entorno y omitió las migraciones. Se verificaron en el candidato y en el dominio público las tres portadas con canonical, los 404 localizados con `noindex`, robots, sitemap y la redirección del backoffice anónimo. El dominio público apunta al nuevo despliegue. El despliegue anterior es `dpl_937ZW5UYA73AU3JnkyYZsAvaroLw`. [BookMyHour](https://bookmyhour.vercel.app) · [Registro del despliegue](https://vercel.com/arrow-apps/turnia/2Q2ZLPWchyj9PQhqJN4sompoPkXF)

## Unificación de marca

- Los correos automáticos de la agenda usan el nombre configurado de la plataforma, con BookMyHour como valor predeterminado. Se revisaron también los textos visibles, los nombres de descarga y la configuración de ejemplo.
- Se preservan las claves internas de cookies y caché para mantener la compatibilidad con los navegadores instalados. Las traducciones jurídicas se actualizan al mostrarse y se conserva el contenido fuente usado por la versión de aceptación.
- Pasaron 48 pruebas, el build de producción, TypeScript y el lint de los archivos TypeScript tocados. En Chrome se verificaron páginas públicas en español, inglés y catalán y el manifiesto. El flujo de restablecimiento de un negocio sintético generó en el buzón local el asunto «BookMyHour · Restablece tu contraseña».

## Cambio de correo de contacto

El remitente SMTP se cambió a `bookmyhour.app@gmail.com` y Vercel verificó la autenticación sin enviar correos. En el despliegue `dpl_4Pu98fuJLGMHuDKZBKXVE8gAjqA1`, la misma dirección pasó a ser el contacto de soporte y privacidad. Se verificaron ayuda, aviso legal y privacidad en los tres idiomas. Se mantiene la validez de los acuerdos firmados con el contacto anterior mediante `LEGAL_PREVIOUS_CONTACT_EMAIL`. Pasaron 48 pruebas y el build se hizo sin migraciones. El acceso a la bandeja de privacidad sigue pendiente de una cuenta de cliente verificada para la dirección nueva. [Despliegue en Vercel](https://vercel.com/arrow-apps/turnia/4Pu98fuJLGMHuDKZBKXVE8gAjqA1)
