# Inventario funcional de BookMyHour

La columna de verificación describe la evidencia disponible para cada función. **Prueba** indica una regla ejercitada por la suite, **Chrome** un recorrido local con datos ficticios y **Código** una revisión estática. La prueba de una regla cubre el comportamiento citado en la celda. Los proveedores externos quedan fuera del entorno local.

## Agenda para negocios

| Función | Descripción y rol | Valor para el negocio | Valor para el cliente | Estado y límites | Verificación |
| --- | --- | --- | --- | --- | --- |
| Alta y acceso | Titular verifica correo y accede con contraseña. | Activación autónoma. | Identifica el negocio. | Implementado. Una agenda y una sesión activa por negocio. | Chrome, alta con código. Prueba de sesión y recuperación. |
| Perfil y actividad | Titular configura identidad pública, contacto, actividad y acepta acuerdos vigentes. | Publica el contacto de atención. | Sabe con quién contactar. | Implementado para actividades no sanitarias. Identificador permanente. | Chrome, alta. Prueba de actividad y acuerdos. |
| Servicios y tarifas | Titular define duración, aforo y modalidad de pago. | Diferencia citas y clases. | Ve el servicio y sus condiciones. | Implementado. De 5 a 480 minutos y de 1 a 500 plazas. Cambiar precio requiere otro servicio. EUR. | Chrome, alta de servicio gratuito. Código de tarifas. |
| Publicación | Titular publica turnos individuales, consecutivos o semanales. | Prepara la agenda por adelantado. | Ve horarios futuros. | Implementado. Agenda única sin solapes. Madrid. Hasta 12 semanas y 12 turnos por tanda. | Chrome, dos turnos consecutivos. Prueba de semanas y cambio de hora. |
| Pausa y retirada | Titular cierra, reabre o elimina turnos sin historial. | Cambia la oferta conservando citas. | Ve huecos publicados. | Implementado. Solo se elimina un turno cerrado y sin registros. | Código de acciones. |
| Reservas y aforo | Cliente elige turno. Titular consulta ocupación. | Control de capacidad. | Confirmación acorde a disponibilidad. | Implementado. Restaurantes cuentan comensales. La última plaza se revalida al reservar. | Chrome y prueba de concurrencia y restauración. |
| Aprobación | Titular acepta o rechaza solicitudes. | Revisa antes de confirmar. | Sabe si tiene plaza. | Implementado. Pendientes cuentan para límites, sin ocupar plaza. Vencen al inicio. | Prueba de aprobación simultánea y vencimiento. |
| Normas | Titular define anticipación, límites por correo, condiciones y aviso de cancelación. | Adapta la operativa. | Conoce las reglas. | Implementado. Cambios aplicados a nuevas reservas. | Prueba de revisión y aviso guardado. Código de formulario. |
| Cancelación | Cliente retira o cancela. Titular cancela una futura cita. | Libera plazas con historial. | Puede avisar de que no irá. | Implementado hasta el inicio. La tardía conserva su clasificación. Cambio de hora manual. | Chrome y prueba de cancelación tardía. |
| Asistencia y bloqueo | Titular registra o corrige asistencia y bloquea un correo. | Gestiona reincidencias. | Puede recibir revisión individual. | Implementado por negocio. La asistencia se registra al finalizar. | Prueba de ausencia, corrección y bloqueo. |
| Gestión de cobro | Titular indica método y marca pago o saldo validado. | Registra una comprobación. | Conoce precio o condición. | Manual. Centro, transferencia, Bizum, bono, cuota o gratis. Cobro, saldo, reembolso y facturación son externos. | Código de servicio y de cambio de estado. |
| Confirmaciones | Cliente recibe códigos y avisos de reserva. | El estado se consulta aunque falle el aviso. | Recibe novedades. | Implementado con dependencia de SMTP. | Chrome y buzón local. SMTP externo pendiente. |
| Recordatorios | Titular activa el recordatorio por correo al cliente. | Facilita el seguimiento. | Aviso durante las 24 horas previas. | Condicionado a reserva confirmada de más de una hora, cron y SMTP. | Prueba de selección y autenticación de cron. Proveedor real pendiente. |
| Compartición | Titular copia enlace, abre WhatsApp, descarga QR y consulta ayuda para redes o Google. | Reutiliza el enlace. | Accede desde su canal habitual. | Implementado. El titular envía el mensaje. Google depende del perfil. | Código. Canales externos pendientes. |
| Informes | Titular consulta periodos, asistencia, cancelaciones, clientes únicos y servicios. Exporta CSV. | Compara uso de su agenda. | Mejora indirecta de planificación. | Implementado sobre registros conservados. Restaurantes distinguen comensales. | Prueba de agregación y CSV. |
| Privacidad | Titular exporta datos, tramita solicitudes y puede cerrar negocios elegibles. | Gestiona datos y peticiones. | Dispone de vías para ejercer derechos. | Implementado con requisitos de cierre. Conservación sujeta a operación. | Prueba de exportación, restricción y eliminación. Código de cierre. |

## Clientes

| Función | Descripción y rol | Valor para el negocio | Valor para el cliente | Estado y límites | Verificación |
| --- | --- | --- | --- | --- | --- |
| Agenda pública | Visitante consulta día, semana o mes y filtra por servicio o franja. | Oferta visible en un enlace. | Busca una hora. | Implementada. Turnos públicos aptos y con plaza. Vista previa de titular de solo lectura. | Chrome, selección. Prueba de fechas. Código de filtros. |
| Acceso sin cuenta | Cliente usa código verificado para un negocio. | Correo validado para la cita. | Reserva sin contraseña. | Implementado. Una hora de acceso en ese negocio. | Chrome y prueba de verificación y aislamiento. |
| Mis reservas | Cliente consulta citas vigentes, historial, condiciones y cancelación. | Reduce consultas sobre estados. | Revisa sus propias citas. | Implementado. Hasta 20 registros antiguos por enlace. | Chrome y prueba de aislamiento y vigencia. |
| Agenda personal | Cliente descarga un .ics de cita confirmada futura. | Facilita seguimiento. | Guarda el horario. | Implementado como copia puntual. | Prueba de formato iCalendar. |
| Cuenta opcional | Cliente crea o recupera cuenta, actualiza datos y gestiona sesiones. | Reutiliza acceso verificado. | Reúne citas de distintos negocios con el mismo correo. | Implementada. Sesiones de hasta 30 días. Eliminar cuenta conserva reservas de los negocios. | Pruebas de sesión, verificación y eliminación. Código de formularios. |
| Favoritos | Cliente con cuenta guarda páginas de negocios. | Facilita visitas repetidas. | Acceso rápido. | Implementado por cuenta. | Código. |
| Acceso con Google | Cliente accede mediante Google cuando está habilitado. | Opción adicional de acceso. | Reutiliza su identidad. | Condicionado a OAuth y comprobación inicial por correo. | Código. Proveedor externo pendiente. |

## Plataforma, portal anterior y demo

| Función | Descripción y rol | Valor para el negocio | Valor para el cliente | Estado y límites | Verificación |
| --- | --- | --- | --- | --- | --- |
| Supervisión | SUPERADMIN consulta activación, negocios, solicitudes y detalle operativo. | Soporte de plataforma. | Mejora indirecta del servicio. | Implementada sobre registros existentes. | Prueba de permisos y agregación. |
| Suspensión | SUPERADMIN pausa o reactiva nuevas reservas y aprobaciones. | Conserva turnos, citas y panel. | Conserva consulta y cancelación. | Implementada con registro de cambios. | Prueba de suspensión, permisos y reactivación. |
| Portal de clases | ADMIN y SUPERADMIN gestionan clases, importaciones, usuarios reservas y páginas según permisos. | Mantiene la operativa anterior. | CLIENT consulta su cuenta, reserva con saldo y cancela. | Implementado con modelos y sesiones independientes. Saldos común y privado, plazo de 24 h para CLIENT. | Prueba de solapes, aforo, saldo, importación y roles. Código de páginas. |
| Idiomas y PWA | Visitantes y usuarios usan español, catalán o inglés. Hay manifest y página sin conexión. | Admite distintos idiomas. | Elige idioma de interfaz. | Implementación parcial de localización en el portal anterior. Agenda en hora de Madrid. | Chrome en demo y prueba de caché sin reproducción de datos privados. |
| Demo pública | Visitante cambia sector y perspectiva, reserva, cancela, reinicia y accede al registro. | Evalúa el producto. | Ve el proceso de elegir hora. | Implementada en memoria con una reserva activa de ejemplo. La configuración opcional es independiente. | Chrome y pruebas de estados y capacidad. |

Para reprogramar hay que coordinar el cambio. Las agendas paralelas por profesional, las listas de espera, el cobro integrado y la sincronización bidireccional de calendarios quedan fuera de la oferta actual.
