# Auditoría de Turnia

Base limpia main e607d1c. Rama local improvement/autonomous-audit. En revisión los flujos de identidad y reservas. Se evita next dev con la configuración habitual porque instrumentation.ts ejecuta recordatorios al arrancar.

## Primer ciclo

La compilación con PostgreSQL aislado pasó. La emisión de códigos ahora usa una escritura condicional en lugar de leer antes de escribir. Las comprobaciones finales de estado, código y vencimiento se realizan en la propia actualización.

## Resumen ejecutivo y alcance

La intervención se concentró en el registro y la recuperación de cuentas. Se revisaron también el proxy, la inicialización, la configuración de compilación y las pruebas de reservas. La auditoría del repositorio es parcial. No se modificaron dependencias, esquema, infraestructura ni datos reales.

## Segundo ciclo y archivos

- En app/api/auth/send-verify-code/route.ts se eliminó la escritura de estado de cuenta al reenviar. Antes podía borrar la verificación de una cuenta suspendida. En app/api/auth/verify-email-code/route.ts solo se activa un CLIENT pendiente con código vigente. Se eliminó la respuesta de éxito para cuentas ya verificadas.
- En app/api/auth/forgot-password/route.ts, app/api/auth/verify-reset-code/route.ts y app/api/auth/reset-password/route.ts se excluyen bajas y suspensiones. Una operación concurrente que sustituya o consuma el código impide la escritura posterior. Las lecturas de comprobación solo seleccionan tres columnas.
- En ambos envíos se pasa de dos operaciones Prisma a una para cuentas elegibles. No se midió latencia. Se evita registrar excepciones SMTP completas en los tres envíos.
- app/api/auth/register/route.ts devuelve 400 ante JSON ilegible y 409 ante inserciones concurrentes del mismo correo. Se conserva la consulta previa para evitar calcular bcrypt en duplicados conocidos.
- app/lib/auth-input.ts centraliza los códigos de seis dígitos, los idiomas es/en/ca interpolados en HTML y el máximo de 72 bytes UTF-8 que ya usaba app/api/account/password/route.ts. Se aplica también al registro y recuperación.

## Evidencia

- npm test pasó 41 de 41, con PostgreSQL temporal para reservas. tests/auth-input.test.ts añade cuatro pruebas de entradas, reenvío y rechazo de escrituras concurrentes simuladas en ambos flujos. No se verificó la entrega SMTP ni una carrera real de autenticación en PostgreSQL.
- npm run lint global falla con 119 errores y 8 avisos fuera de los archivos tocados. git diff --check limpio.
- /es/reset-password en compilación local con servicios aislados, sin desbordamiento horizontal a 1280 y 375 px. En móvil el aviso de cookies cubre enlaces inferiores mientras permanece abierto. No se completó el envío. El título aparece como h5 en el árbol de accesibilidad.

## Riesgos y pendientes

Revisar cuentas históricas sin hash de verificación, que quedan fuera del reenvío. El estado pendiente se infiere del registro actual. Una suspensión administrativa antes de la primera verificación necesita un estado distinguible o invalidar el código. Valorar mensajes traducidos para contraseñas largas y códigos usados. Probar altas simultáneas y correo en entorno desechable. Priorizar después permisos por negocio, caducidad de sesiones y lint por módulo. Quedan pendientes auditorías completas de índices, caché, dependencias, WCAG, SEO, Core Web Vitals y cobertura.

## Revisión y publicación

Tras autorización posterior se publicó el commit 6dcc1a7 en origin/improvement/autonomous-audit. Informe conservado localmente. Revisar con git diff main...HEAD. No se modificó main. Antes de desplegar, autorizar la ejecución automática de prisma migrate deploy en Vercel y verificar el destino y la copia recuperable.

Verificación final correcta con npm run build, tsc --noEmit y ESLint sobre los nueve archivos TypeScript modificados o añadidos.

## Agenda de empresa y navegación de cliente

Cambios locales posteriores a 9b901f6 en improvement/autonomous-audit. Sin cambios de dependencias ni de esquema. No se publicó esta iteración.

- En empresa/page.tsx, Schedule.tsx y schedule.css, Mi agenda integra día, semana, mes y lista. Semana presenta todos los turnos del periodo. Elegir un día de esa semana abre su detalle. Mes conserva la cuadrícula al elegir día. La preferencia explícita se recuerda en la cookie turnia-view del navegador durante un año. El filtro de servicio y la fecha se conservan en la URL de gestión. La lista separa próximos e historial en páginas de 25 con totales por página.
- En empresa/actions.ts, ui.tsx y app/lib/agenda.ts, la revisión de la serie calcula inicios en Madrid y comprueba solapamientos sin escribir. Al publicar se repite el cálculo con bloqueo de negocio. La revisión no reserva huecos. El resultado correcto abre el día del primer turno.
- En empresa/AreaNav.tsx, agenda.css y cliente/page.tsx se agrupan los ajustes y el historial. En reservar/[slug]/Calendar.tsx el enlace de gestión identifica el día y turno. Nuevos textos en app/lib/agenda-copy.json y reglas en app/lib/owner-calendar.ts.
- tests/owner-calendar.test.ts y tests/bookings.test.ts cubren el calendario, ocupación, aislamiento entre negocios y equivalencia entre revisión y publicación. Pasaron 44 pruebas con PostgreSQL temporal, build, TypeScript, ESLint de archivos TS/TSX modificados y git diff --check. El lint global sigue con 119 errores y 8 avisos.
- Navegador local con usuarios ficticios a 1280, 375 y 360 px. Se verificaron selección de fecha, detalle, horario ocupado, creación de un turno libre y retorno al día con tres turnos en lugar de dos, filtro de servicio, historial de cliente y Mi cuenta. Faltan pruebas manuales de segunda página con más de 25 turnos, enlace directo desde reserva pública, cobros y asistencia en el nuevo detalle. No se enviaron correos reales.

## Google para empresas

Implementación local sin publicar. Se reutiliza el retorno OAuth de clientes y se separa la identidad empresarial mediante Business.googleId, con índice único opcional. Se añade la migración 20261223000000_business_google. Requiere revisión antes de desplegar. No se han cambiado servicios externos, dependencias ni datos reales.

Se actualizaron los formularios, acciones, perfil y estilos de empresa, agenda-copy.json, el callback de Google, business-codes.ts y privacy.ts. Se añadió business-google.ts y se amplió tests/bookings.test.ts. Véase docs/google-empresas.md para configuración y comprobaciones.

46 pruebas correctas con PostgreSQL temporal, incluidas la coexistencia de perfiles, la caducidad, la contraseña de vinculación, la renovación de sesión y el cierre. Build, TypeScript y ESLint de los archivos TypeScript tocados correctos. ESLint global conserva 119 errores y 8 avisos. El navegador confirmó los botones con configuración ficticia y el enlace de registro corregido en móvil. Falta validar el intercambio OAuth completo con Google y la entrega SMTP en un entorno autorizado.

## Renovación visual de Turnia

Se unificaron la tipografía, la paleta y las superficies de Turnia. Se actualizaron la portada, las reservas, los paneles, el aviso de cookies y el tema de Material UI. El inicio de negocio consulta hasta tres turnos futuros del negocio autenticado. Cada enlace abre su detalle en la agenda. El área de cliente destaca fechas y separa citas y favoritos.

Pruebas con PostgreSQL temporal y datos ficticios. A 375 px se comprobaron portada, reserva y ambos paneles. A 1280 px se abrió el detalle de un turno desde Inicio. Las 48 pruebas, TypeScript, la compilación y ESLint de los archivos editados pasaron. El lint global sigue con 119 errores y 8 avisos. En desarrollo apareció una advertencia de hidratación relacionada con el selector de idioma. Sin migraciones ni despliegue.

## Clientes del negocio

Directorio por correo con búsqueda local, filtros, métricas, ficha, historial paginado, enlace a cada turno y gestión de bloqueos. El negocio solo consulta sus reservas, eventos y bloqueos. Se conserva en el evento de reserva el tipo de acceso usado. Los registros antiguos con evidencia de verificación sin canal muestran «Correo verificado». La recurrencia exige dos asistencias y la antigüedad se calcula sobre el historial conservado.

Se probaron la búsqueda y el bloqueo reversible en móvil con datos ficticios. Se ampliaron las comprobaciones de aislamiento, verificación y asistencia en PostgreSQL. Pasan las 48 pruebas, la compilación, TypeScript y ESLint de los archivos modificados. Sin migraciones ni publicación.

## Demo conectada de la portada

Negocio y cliente comparten en memoria una reserva de ejemplo. El calendario usa el día, la hora, las semanas, la antelación, la capacidad y el precio seleccionados. Se probó el recorrido manual y automático en local, incluido el cambio de vista, la cancelación y el reinicio. Comprobados anchos de 375 y 1280 px. Pasaron 49 pruebas, la compilación, TypeScript y ESLint de los archivos modificados. Sin publicación ni cambios de datos reales.

## Revisión legal previa a producción

Textos y avisos en tres idiomas, copia de aceptación, resumen de reserva y justificante, restricciones de caché y pruebas. Las 18 rutas legales respondieron con HTTP 200 en local. Pasaron 51 pruebas, compilación, TypeScript y ESLint de los archivos revisados. Ver [efectos al publicar y comprobaciones pendientes](docs/revision-legal-produccion.md). No se ha publicado ni se han alterado las aceptaciones existentes.

## Buscador de negocios para clientes

Acceso desde Inicio y Negocios con sesión de cliente. Búsqueda por nombre, actividad, enlace y servicios disponibles, con filtro de plazas, favoritos y acceso al turno. El listado requiere una agenda con al menos un turno publicado, actividad admitida y aceptación vigente. Se excluyen contactos y datos internos. La disponibilidad es orientativa y se vuelve a comprobar al reservar.

Validación local con agenda ficticia, búsqueda con tilde, favorito y turno preseleccionado. Se probaron también agendas sin plazas y búsquedas vacías de resultados en PostgreSQL. Pasaron 52 pruebas, compilación, TypeScript y ESLint de los archivos modificados. Sin migraciones ni publicación.

## Pausa de reservas del negocio

El panel explica la causa y ofrece la acción correspondiente. La pausa oculta publicación, nuevos servicios, reapertura y aprobación, sin cancelar citas existentes. Se distinguen turnos pausados, cerrados, en curso y finalizados. Se conserva la exclusión sanitaria. Se verificaron seis vistas compiladas con un negocio ficticio y pasaron 54 pruebas, TypeScript, compilación y ESLint de los archivos modificados. Sin despliegue.
