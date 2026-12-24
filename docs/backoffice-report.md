# BookMyHour · Informe de mejoras del backoffice

## Resultado

El directorio de negocios permite localizar cuentas de titular y diagnosticar desde el backoffice por qué una agenda aún no está lista. Los propietarios siguen gestionando sus turnos y solicitudes desde su panel de empresa.

| Hallazgo | Cambio entregado |
| --- | --- |
| El correo del titular no permitía localizar un negocio | Búsqueda por correo exacto sin distinción de mayúsculas. Se mantiene la búsqueda por nombre, enlace y sector. |
| El directorio solo enlazaba a la agenda pública | Ficha interna con contacto del titular, elegibilidad, acuerdos vigentes, próximo turno abierto, servicios, reservas aceptadas, solicitudes pendientes y ajustes operativos. |
| Las solicitudes pendientes eran difíciles de encontrar | Acceso directo al filtro con el número de negocios que tienen solicitudes para turnos futuros. Los filtros activos se pueden limpiar en un paso. |
| El acceso a los datos del titular necesita control explícito | La ficha comprueba el rol y estado actuales en PostgreSQL. El correo se muestra en la ficha protegida. Los recuentos se calculan sin exponer nombres, correos ni notas de clientes. |

La fecha de los turnos se muestra en hora peninsular. Los turnos abiertos pueden estar completos o fuera del plazo de reserva. Con reservas aceptadas se cuentan los estados confirmada, atendida y ausencia presentes en los registros conservados.

## Validación

- Build de producción con TypeScript y lint de los archivos TypeScript modificados.
- 44 pruebas aprobadas con PostgreSQL temporal. Se comprobó la búsqueda por correo, la coincidencia literal al buscar comodines, el recuento de pendientes y la autorización de las fichas para roles vigentes.
- En navegador local, una cuenta sintética de superadministrador abrió el directorio, filtró los negocios con pendientes y consultó la ficha a 390 px sin desbordamiento horizontal.
- La actualización no requiere migraciones ni modificación de datos de producción.

## Criterios para el siguiente ciclo

1. **Seguimiento de incidencias.** Implantar asignación, estado y resolución cuando exista un flujo de soporte definido.
2. **Activación por cohortes.** Medir el tiempo desde registro hasta el primer horario publicado y la primera reserva aceptada. Los recuentos actuales se basan en registros conservados y no reconstruyen el histórico eliminado.
3. **Búsqueda privada.** El correo escrito en la búsqueda se conserva en la URL de resultados y puede aparecer en el historial o en registros de peticiones. Si se requiere evitarlo, convertir la búsqueda por correo en una búsqueda independiente mediante formulario POST.

## Suspensión de negocios

En **Listado de negocios**, abre la ficha y confirma **Suspender negocio**. El filtro **Suspendidos** permite localizarlo para **Reactivar negocio**. La agenda sigue disponible para consultar o cancelar citas existentes. Mientras dure la suspensión se detienen las reservas nuevas y la aprobación de solicitudes. La reactivación vuelve a mostrar los turnos que sigan disponibles según las reglas del negocio.

La operación exige un SUPERADMIN activo y registra el actor y el cambio en la misma transacción. El titular ve el aviso de suspensión, el contacto de soporte y el cambio en su actividad. La migración `20261224010000_business_suspension` añade el estado y la referencia de auditoría. Los negocios existentes comienzan activos.
