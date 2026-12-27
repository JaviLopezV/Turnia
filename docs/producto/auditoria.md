# Auditoría de BookMyHour

## Decisión comercial

**Preparado para demostraciones y pilotos acompañados** con pequeños negocios no sanitarios que trabajen con una agenda. El recorrido probado cubre publicar horarios, reservar desde el enlace, consultar la cita y liberar la plaza. Para una apertura general falta comprobar en un entorno autorizado la entrega de correo, el programador de recordatorios y los límites de solicitudes con los proveedores definitivos. La conversión comercial queda por medir con usuarios.

El primer segmento al que presentaría la herramienta es un estudio con clases o un profesional que atiende por turnos y responde a consultas de disponibilidad por WhatsApp. La pregunta para decidir si encaja es «¿Puedes publicar la disponibilidad de tu negocio en una sola agenda?». Si varios profesionales necesitan aceptar citas simultáneas, el modelo de agenda única limita la adopción.

## Estado de partida y alcance

- La portada ofrecía un enlace de reserva, gestión de plazas, recordatorios, asistencia, cancelaciones y validación de cobros. El mensaje principal «Más tiempo para lo tuyo» dependía del texto secundario para identificar el producto. El botón de prueba llevaba a un formulario de configuración de cinco pasos.
- El simulador de negocio permitía elegir servicio, cobro, horario y reglas. La vista del cliente tenía un calendario propio. Cambiar de perspectiva desmontaba esa vista. La reserva de ejemplo del titular era independiente de la que acababa de hacer el visitante. La configuración, el precio fijo y la disponibilidad podían describir experiencias distintas.
- El código combina Next.js App Router, React, TypeScript, next-intl, MUI y estilos locales. PostgreSQL y Prisma almacenan la agenda. Los formularios de negocio y reserva usan acciones de servidor. NextAuth y las API de clases siguen dando servicio al portal anterior. Redis limita solicitudes en producción. Nodemailer y el trabajo de recordatorios dependen del entorno. La demo pública se puede ejecutar con estado local.
- Las rutas se localizan con es, ca y en. Las áreas de negocio, cliente y portal de clases tienen identidades distintas. El alta de un negocio comienza en /es/empresa/registro. Una cuenta del portal anterior no sustituye al titular ni a la cuenta opcional de cliente.
- Alcance de la revisión estática: estructura del repositorio, dependencias, configuración de compilación y despliegue, rutas, modelos, acciones, formularios, calendario, correo, informes, permisos, documentación operativa y pruebas. El [inventario](inventario.md) especifica la evidencia de cada función. Los archivos de entorno con credenciales quedan fuera de la documentación.

## Flujos, permisos y datos

| Actor | Recorrido y frontera de acceso | Comprobación |
| --- | --- | --- |
| Visitante | Portada, ayuda y demo. El registro sale de la simulación hacia la ruta localizada. | Chrome en los tres idiomas. |
| Titular | Business y BusinessCode identifican la agenda. Service, Slot y Reservation vinculan oferta y asistencia. El titular publica y gestiona su negocio. El enlace propio ofrece gestión y vista previa. | Alta, publicación y consulta en Chrome. Pruebas de sesiones y aislamiento. |
| Invitado | GuestAccess requiere el código del negocio y el correo verificado. La reserva se vincula al turno. El historial y la cancelación comprueban identidad. | Chrome y pruebas de acceso, sesión caducada y cancelación ajena. |
| Cliente con cuenta | Customer, CustomerSession, CustomerCode y CustomerFavorite permiten reunir reservas por correo y guardar centros. | Pruebas de acceso y revocación. Favoritos y Google revisados en código. |
| Plataforma | SUPERADMIN activo consulta indicadores, revisa negocios y suspende o reactiva la admisión. La suspensión conserva la agenda. AgendaEvent registra acciones. | Pruebas de rol vigente, acceso y suspensión. |
| Portal anterior | CLIENT, ADMIN y SUPERADMIN usan User, ClassSession y Booking. La gestión de clases y usuarios depende del rol. La administración de páginas usa requireBoUser. | Suite de permisos, importación, saldo, horarios y concurrencia. |
| Privacidad | LegalAcceptance identifica los acuerdos. PrivacyRequest y BlockedRecord separan solicitudes y conservación. Las exportaciones requieren una sesión del ámbito pedido. | Pruebas de exportación, restricción y borrado en base temporal. Revisión funcional, sin dictamen jurídico. |

## Hallazgos y prioridades

P1 indica impacto directo en el recorrido comercial o en la fiabilidad antes de escalar. P2 identifica fricción y deuda técnica. P3 agrupa ajustes menores. El esfuerzo es relativo a esta base de código. La gravedad valora el efecto potencial y la columna final describe la evidencia o actuación.

| Prioridad | Gravedad | Esfuerzo | Hallazgo e impacto | Resultado |
| --- | --- | --- | --- | --- |
| P1 | Alta | Medio | La reserva desaparecía al cambiar de perspectiva. El visitante no podía comprobar el efecto en el negocio. | Corregido con estado compartido y prueba de reserva y cancelación. |
| P1 | Alta | Bajo | Al empezar un turno, una solicitud sin aprobar podía seguir activa hasta el final para el cliente, consumir límites y admitir rechazo pese a aparecer vencida en el panel. | Corregido en consultas públicas, cuenta, límites, presentación y acción de rechazo. Prueba de inicio y fin exactos. |
| P1 | Alta | Medio | La verificación depende de entrega de códigos y los avisos dependen del correo. Una reserva puede quedar guardada aunque falle su aviso. | Buzón local comprobado. Pendiente comprobar entrega, errores, reintentos, límites y programación reales en preproducción. |
| P1 | Media | Bajo | El titular genérico y la configuración inicial tardaban en mostrar qué problema se resolvía. | Portada explícita, llamada a probar sin registro y ejemplo preparado. Efecto en conversión pendiente de medición. |
| P2 | Media | Medio | La agenda del titular consulta todos los turnos de la vista, sus reservas, bloqueos y ausencias. El coste crece con el historial. | Pendiente medir con un volumen representativo y paginar por fechas conservando acceso directo al turno. |
| P2 | Media | Medio | El aviso de reserva consulta el estado de nuevo después de la transacción. Dos cambios rápidos pueden solapar envíos. El recordatorio se marca antes del envío y una interrupción puede dejar la marca sin entrega. | Riesgo identificado por lectura de guest-mail y acciones. Sin incidente reproducido. Evaluar eventos de entrega persistentes con deduplicación y recuperación. |
| P2 | Media | Alto | El portal de clases y la agenda tienen entradas, permisos, plazos y cobros distintos. Una explicación común induciría errores. | Manuales y matriz identifican ambos productos. Pendiente decidir el alcance futuro del portal anterior. |
| P2 | Media | Medio | El lint global falla por deuda previa del portal, API, seed y utilidades locales. | Lint de archivos editados correcto. Registrar la limpieza del resto en cambios acotados, sin desactivar reglas. |
| P2 | Media | Bajo | Dos preguntas solapadas sobre cancelación y texto que sugería reservar dentro de WhatsApp. El texto de aforo asumía una sola plaza. | Unificada la respuesta, explicitado el enlace y ajustado el texto a grupos. |
| P3 | Baja | Bajo | Compartir y la validación del cobro podían aparecer en castellano en otros idiomas. El README omitía el catalán. | Corregidas las cadenas y el índice de documentación. |

## Demo y portada antes y después

| Momento | Antes | Ahora |
| --- | --- | --- |
| Primer vistazo | Eslogan general y selector de sector secundario. | Reserva online identificable, enlace desde WhatsApp y sectores visibles con iconos. |
| Primer gesto | Configurar parámetros sin ver el resultado. | Elegir hora para Dani en una agenda ficticia con clientes existentes. |
| Perspectiva del negocio | Ejemplo independiente de la reserva del cliente. | Misma hora, servicio, ocupación y estado. Actividad reciente y cancelación desde ambas perspectivas. |
| Exploración | Calendario amplio y cinco pasos de configuración. | Tres turnos de ejemplo, visita opcional de cuatro pasos y simulador de configuración desplegable. La página real conserva calendario y filtros. |
| Decisión | Registro al final del asistente. | Acceso contextual para crear la agenda o volver al panel y ejemplo de distribución del enlace. |

Se han conservado la imagen, Archivo, la paleta e iconos del proyecto. Los controles reflejan selección y disponibilidad, los resultados se anuncian mediante una región activa y se orienta el foco a la confirmación. Hay seis ejemplos sectoriales y una opción personalizable. Cada ejemplo incluye horarios, duración y capacidad. Se permite una reserva activa de prueba por vez. La visita parte de un correo ya verificado y de confirmación automática. El simulador de configuración es independiente y permite explorar aprobación, pago y asistencia. Los valores elegidos allí no modifican la agenda de prueba ni se transfieren al registro.

El estado reside en el componente de cada visitante. El reinicio y el cambio de sector lo reconstruyen. Las acciones de la simulación prescinden de credenciales, base de datos, pagos y envíos. El calendario de reservas reales conserva sus acciones de servidor y se ha retirado la rama antigua de simulación. La página puede cargar recursos normales de Next.js y consultar la sesión. La prueba de red abarca los gestos de la demo.

## Validación reproducida localmente

| Comprobación | Resultado |
| --- | --- |
| npm test | 52 pruebas superadas, 0 fallos, 0 omitidas. PostgreSQL embebido temporal. La primera ejecución restringida no pudo abrir el puerto local. La repetición con permiso para localhost completó la suite. |
| Nuevas regresiones | Reserva y cancelación, intento duplicado, turno inexistente o lleno, ocupación de grupo, independencia entre visitantes y vencimiento de solicitudes al inicio. |
| npx tsc --noEmit | Correcto. |
| npm run build | Correcto con Prisma y Next.js 16.5.2. Compilación local sin script de despliegue. |
| npm run lint | 88 errores y 6 advertencias. De ellos, 29 errores y una advertencia pertenecen a .local, directorio ignorado por Git. En el resto hay 59 errores y 5 advertencias, principalmente any, reglas de efectos de React, require e identificadores sin usar. |
| ESLint de los TS y TSX editados | Correcto. Sin reglas desactivadas. |
| Chrome, producto real | Copia temporal sin archivos de entorno del proyecto, PostgreSQL aislado y buzón local. Alta y código, servicio gratuito de una plaza, dos turnos consecutivos, verificación del invitado, reserva, consulta del titular, cancelación por el invitado y recuperación de los dos turnos. Recorrido en español y consulta de pantallas en inglés. |
| Chrome, demo | ES a 1440 y 375 px, EN a 1366 y 390 px, CA a 1280 y 360 px. Reserva, cambio de perspectiva, cancelación, reinicio y destino de registro. Sin solicitudes de escritura durante esos gestos. Dos pestañas con estados independientes. Pilates de 4 a 5 plazas ocupadas y vuelta a 4. Apertura de opciones personalizadas y configuración. |
| Chrome, portada | ES a 1440 y 320 px, EN a 390 px y CA a 360 px. En cada caso el enlace de prueba cupo en el primer pantallazo y el ancho de página coincidió con el del dispositivo emulado. |
| Manuales | Cuatro PDF con capturas reales de la instancia de prueba. Extracción de texto y revisión visual de las doce páginas. |
| Revisión de cambios | Diff de aplicación y pruebas revisado junto a los nuevos archivos. git diff --check correcto. |

Las comprobaciones de navegador se ejecutaron con scripts temporales de Chrome local. Las pruebas de regresión de Node se incluyen en el repositorio. La emulación de anchos no cubre dispositivos físicos, Safari, Firefox ni una revisión completa con lector de pantalla. La navegación del administrador, el alta opcional del cliente y los proveedores externos carecen de un recorrido completo en Chrome. Tampoco se realizaron pruebas de carga ni una auditoría de seguridad independiente.

## Archivos y entrega

- Portada y experiencia en app/[locale]/landing.tsx, landing.css, preview.tsx, preview.module.css y SetupPreview.tsx. Datos y reglas en app/lib/booking-demo.ts e idiomas en app/lib/agenda-copy.json.
- Vigencia de solicitudes en app/lib/protection.ts y, bajo app/[locale], cliente/page.tsx, empresa/page.tsx y reservar/[slug]/page.tsx. Simplificación en reservar/[slug]/Calendar.tsx. Texto de canales en empresa/ShareGuide.tsx.
- Pruebas en tests/booking-demo.test.ts y tests/bookings.test.ts.
- [Índice de entrega](README.md) enlazado desde el README general. Manuales de negocios y clientes en Markdown y PDF en español e inglés, guías comerciales en ambos idiomas, capturas, inventario y este informe en docs/producto.
- Ya había cambios locales en .env.example, CONTINUOUS_IMPROVEMENT.md, app/[locale]/empresa/page.tsx, app/lib/legal.ts y docs/vercel.md. El ajuste del panel se hizo sobre esos cambios y conserva la selección de acuerdos que ya contenía el archivo.

## Próximas decisiones

1. **Antes de abrir la captación general**, validar correo, recuperación, ejecución del cron, límites de solicitudes y operación de privacidad con configuración de preproducción. Probar también el aviso de fallo cuando la reserva se ha guardado.
2. **Durante el piloto**, observar si el titular consigue publicar un servicio, copiar el enlace y recibir una primera reserva. Medir por separado selección de sector, primera reserva simulada, visita al negocio e inicio de alta si se autoriza instrumentación. Aún no hay datos de conversión.
3. **Si se repiten las peticiones de cambio**, priorizar reprogramación con comprobación de plaza y condiciones. Hoy el cambio exige coordinación manual y una reserva nueva.
4. **Antes de ampliar a equipos**, comprobar la demanda de calendarios por profesional y permisos delegados. Exige redefinir la regla de solapamiento, los accesos y la disponibilidad pública.
5. **Si aumenta el volumen**, medir el historial y los avisos concurrentes, acotar las consultas y trabajar la recuperación de envíos interrumpidos.
