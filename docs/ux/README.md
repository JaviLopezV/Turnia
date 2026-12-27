# BookMyHour · Revisión de producto

## Alcance y criterio

Se revisaron las rutas y componentes del proyecto y se recorrió en Chrome el circuito multiempresa que identifica el README como BookMyHour. El trabajo se concentra en la demo de portada, `/[locale]/reservar/[slug]`, `/[locale]/cliente` y `/[locale]/empresa`. El portal anterior de clases, saldos y administración interna conserva sus pantallas y permisos. Los cambios en idioma y aviso de cookies son compartidos.

Las capturas proceden de una instancia local con PostgreSQL temporal, sesiones de prueba y correo local. Studio Numa y sus reservas solo existen en esa instancia. Entre capturas se aprobaron solicitudes, se cancelaron citas y se creó un servicio de prueba. Los avisos de modo local y las diferencias de recuentos se deben a estas condiciones.

## Diagnóstico y decisiones

| Problema observado | Cambio y motivo |
| --- | --- |
| Nombre y contacto sin identidad visual. Los servicios se descubrían al abrir un selector. | Portada vectorial propia con tres paletas por actividad. El catálogo compara precio, duración, modalidad y primer horario publicado con plazas. Se puede buscar a partir de seis servicios. Solo se muestran los datos que permite el servidor. |
| Horarios muy anchos con información apilada y selección alejada del contexto. | En escritorio se comparan catálogo y calendario en paralelo. Las filas separan hora, nombre, plazas y tarifa. En móvil se deslizan los servicios y la selección dirige el foco al resumen. Se conserva el nombre al cambiar de hora antes del envío. |
| Tras reservar se volvía a un listado sin destacar la cita. | El recibo se obtiene de las citas activas de la sesión y del turno enviado. Diferencia confirmación y solicitud, muestra fecha local, tarifa, condiciones disponibles y enlace a la cita. La verificación del correo por sí sola no acredita una reserva. |
| Cuenta con poca diferencia visual entre cita principal y resto del contenido. | La próxima cita gana jerarquía, con fecha, estado, descarga y acceso a gestión. La navegación desplaza la opción activa al área visible. Se conservan calendario, historial, favoritos, perfil, seguridad y privacidad. |
| El inicio del negocio se centraba en la configuración incluso con actividad. | Inicio pasa a ser la entrada del panel. Muestra los seis turnos próximos, ocupación confirmada, total de solicitudes futuras y las cinco primeras. Permite abrir todas las pendientes. La lista de primeros pasos se conserva y es el contenido principal si nunca se publicó un turno. |
| La agenda expandía todos los asistentes. En la primera pantalla apenas se podía comparar más de un turno. | Semana de siete columnas, alternativa de lista, búsqueda por cliente o servicio y filtros de estado. Hora de Madrid actualizada cada minuto e indicador de turno en curso. El panel lateral conserva las acciones, las condiciones y los enlaces directos. Rechazar, bloquear, eliminar un turno y retirar una validación requieren confirmación adicional. |
| Para localizar un cliente había que recorrer los turnos. | Directorio paginado por correo, limitado al negocio autenticado, con búsqueda por nombre o correo mediante POST. Cada consulta valida al titular en el servidor. Al desplegar un cliente se accede a sus turnos futuros y anteriores. |
| Se podía enviar un servicio de pago con importe cero y perder el formulario. | El mínimo es 0,01 € para tarifas monetarias. Bonos, cuotas y servicios gratuitos ocultan el importe y envían cero. Las políticas se agrupan en reservas, avisos y condiciones. Se conserva la validación del servidor. |
| La demo tenía una presentación distinta. | Comparte la portada de actividad y el tratamiento visual de los turnos. Conserva su simulación local de reserva, ocupación, cancelación y reinicio, sin escribir en la agenda. |

## Sistema visual y adaptación

Se mantienen marca, violeta, tipografía del sistema y la base de MUI. Los colores, radios, superficies, focos, formularios, avisos y estados interactivos del producto se centralizan en el ámbito de `.agenda`. Los estados de cita combinan texto y color. El tema oscuro sigue limitado al panel empresarial. Se respeta la preferencia de movimiento reducido y se conserva la carga global de Next.

La barra lateral pasa a navegación horizontal hasta 1150 px. La semana pasa a días con actividad en orden cronológico hasta 960 px. La página pública cambia a una columna hasta 900 px. El detalle se abre en un diálogo nativo y se puede cerrar con Escape. Se corrigieron los nombres accesibles del selector de idioma y las regiones de navegación, portada y cookies.

## Comparativas

Cada imagen enlaza al PNG original. La carpeta `antes` contiene 12 capturas y `despues` contiene 20.

### 1440 px

| Pantalla | Antes | Después |
| --- | --- | --- |
| Página pública | [![Página pública antes](antes/publica1440.png)](antes/publica1440.png) | [![Página pública despues](despues/publica1440.png)](despues/publica1440.png) |
| Agenda | [![Agenda antes](antes/agenda1440.png)](antes/agenda1440.png) | [![Agenda despues](despues/agenda1440.png)](despues/agenda1440.png) |
| Inicio del negocio | [![Inicio del negocio antes](antes/inicio1440.png)](antes/inicio1440.png) | [![Inicio del negocio despues](despues/inicio1440.png)](despues/inicio1440.png) |
| Cuenta de cliente | [![Cuenta de cliente antes](antes/cliente1440.png)](antes/cliente1440.png) | [![Cuenta de cliente despues](despues/cliente1440.png)](despues/cliente1440.png) |
| Servicios | [![Servicios antes](antes/servicios1440.png)](antes/servicios1440.png) | [![Servicios despues](despues/servicios1440.png)](despues/servicios1440.png) |
| Demo | [![Demo antes](antes/demo1440.png)](antes/demo1440.png) | [![Demo despues](despues/demo1440.png)](despues/demo1440.png) |

### 390 px

| Pantalla | Antes | Después |
| --- | --- | --- |
| Página pública | [![Página pública antes](antes/publica390.png)](antes/publica390.png) | [![Página pública despues](despues/publica390.png)](despues/publica390.png) |
| Agenda | [![Agenda antes](antes/agenda390.png)](antes/agenda390.png) | [![Agenda despues](despues/agenda390.png)](despues/agenda390.png) |
| Inicio del negocio | [![Inicio del negocio antes](antes/inicio390.png)](antes/inicio390.png) | [![Inicio del negocio despues](despues/inicio390.png)](despues/inicio390.png) |
| Cuenta de cliente | [![Cuenta de cliente antes](antes/cliente390.png)](antes/cliente390.png) | [![Cuenta de cliente despues](despues/cliente390.png)](despues/cliente390.png) |
| Servicios | [![Servicios antes](antes/servicios390.png)](antes/servicios390.png) | [![Servicios despues](despues/servicios390.png)](despues/servicios390.png) |
| Demo | [![Demo antes](antes/demo390.png)](antes/demo390.png) | [![Demo despues](despues/demo390.png)](despues/demo390.png) |

### Detalles adicionales

- [Directorio](despues/clientes1440.png)
- [Directorio móvil](despues/clientes390.png)
- [Políticas](despues/politicas1440.png)
- [Políticas en móvil](despues/politicas390.png)
- [Detalle de turno](despues/detalle390.png)
- [Panel oscuro](despues/oscuro.png)
- [Reserva confirmada, primera iteración](despues/recibo390.png)
- [Solicitud pendiente](despues/pendiente390.png)

## Validación

| Prueba | Resultado |
| --- | --- |
| TypeScript, compilación local y comprobación de diferencias | Pasan `tsc --noEmit`, `npm run build` y `git diff --check`. |
| Pruebas automáticas | 52 de 52 en `npm test`, incluidas concurrencia con PostgreSQL temporal, disponibilidad, privacidad, sesiones y demo. |
| ESLint | Los 18 archivos TS/TSX de la intervención pasan. El análisis global registra 88 errores y 6 advertencias en archivos ajenos al cambio, incluidos scripts locales, portal anterior, componentes compartidos, API y seed. |
| Navegador | Chrome con Playwright, 320, 390, 768, 1024, 1440 y 1920 px. Sin desbordamiento horizontal del documento en las 11 secciones empresariales, 7 de cliente, página pública y portada con demo en español. Se permite desplazamiento dentro de carruseles y navegación. |
| Idiomas | Las seis vistas de las comparativas se comprobaron también en inglés y catalán a los seis anchos durante la iteración. |
| Accesibilidad | axe-core sin infracciones detectadas en 390 px en español en las seis vistas comparadas, directorio y políticas. Se probó Escape en el detalle, preferencia de movimiento reducido, búsqueda de 90 caracteres y estado vacío a 320 px. |
| Cliente | Verificación de invitado con código de buzón local y recuperación del turno. Reserva confirmada con cuenta, cancelación, solicitud pendiente y retirada. |
| Negocio | Redirección sin sesión, acceso y salida con credenciales sintéticas, búsqueda privada sin datos en URL, enlace al turno, aprobación, creación de servicio y guardado de políticas. |
| Demo | Selección, simulación de reserva, comprobación desde el negocio y cancelación. |

Las comprobaciones de navegador se ejecutaron con scripts temporales fuera del repositorio. La última revisión del directorio repitió la búsqueda privada, el enlace al turno y el estado vacío. No se añadieron dependencias, migraciones ni servicios externos.

## Límites y siguientes comprobaciones

- La revisión automática no certifica WCAG 2.2 AA. Quedan por probar lectores de pantalla reales, teclado virtual, instalación PWA, Safari y Firefox, además de todas las combinaciones de tema, idioma y permisos.
- Se usaron correo local y sesiones de prueba. No se ejercitaron Google OAuth, SMTP real, WhatsApp, pagos externos ni todas las operaciones destructivas. El portal anterior quedó fuera del recorrido visual.
- El modelo de negocio no proporciona fotografías ni logotipo y conserva las tarifas históricas mediante servicios nuevos. No se añadieron edición retroactiva, pasarela ni estados comerciales ficticios.
- La agenda conserva la consulta de todos los turnos de la vista. Conviene medir el volumen transmitido con historiales grandes y evaluar paginación por rango y carga bajo demanda del detalle.
- Para reproducir la revisión, usar una base desechable y SMTP deshabilitado. Crear un negocio de prueba con servicios individuales y grupales, publicar dos semanas, reservar con cuentas de prueba y alternar aprobación automática y manual. Verificar los enlaces desde Inicio y Clientes, el filtrado y las cancelaciones antes de repetir las capturas.

## Archivos de aplicación modificados o nuevos

- `app/[locale]/cliente/customer.css`
- `app/[locale]/cliente/page.tsx`
- `app/[locale]/components/BusinessCover.tsx`
- `app/[locale]/components/CookieBanner.tsx`
- `app/[locale]/components/LocaleSwitcher.tsx`
- `app/[locale]/components/cover.module.css`
- `app/[locale]/empresa/Directory.tsx`
- `app/[locale]/empresa/Overview.tsx`
- `app/[locale]/empresa/PanelNav.tsx`
- `app/[locale]/empresa/Planner.tsx`
- `app/[locale]/empresa/Policies.tsx`
- `app/[locale]/empresa/Pricing.tsx`
- `app/[locale]/empresa/agenda.css`
- `app/[locale]/empresa/directory-actions.ts`
- `app/[locale]/empresa/page.tsx`
- `app/[locale]/empresa/ui.tsx`
- `app/[locale]/landing.tsx`
- `app/[locale]/preview.module.css`
- `app/[locale]/preview.tsx`
- `app/[locale]/reservar/[slug]/Calendar.tsx`
- `app/[locale]/reservar/[slug]/calendar.css`
- `app/[locale]/reservar/[slug]/page.tsx`
- `app/lib/agenda-copy.json`
- `app/lib/guest-actions.ts`
