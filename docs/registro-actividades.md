# BookMyHour · Registro de actividades de tratamiento · v1

Documento de trabajo para la beta española. El titular Javier López Villanueva mantiene este registro y el inventario privado de contratos. Contacto y domicilio vigentes en el aviso legal. Registrar en el expediente interno fecha de aprobación, suplente, representante y DPD si proceden, revisión de necesidad de DPD y EIPD, cambios y próxima revisión. Revisar trimestralmente y antes de incorporar proveedores, nuevas finalidades, sectores o países. No incluir expedientes personales en Git.

## BookMyHour como responsable

Inventario inicial conforme al [art. 30.1 RGPD](https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX%3A32016R0679). Las bases propuestas deben validarse para cada relación.

| Actividad y finalidad                 | Personas y datos                                                                                       | Base a revisar y destinatarios                                                                                                                      | Fin de uso y conservación                                                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Alta y gestión de negocios            | Profesionales y representantes, nombre, contacto, sector, credenciales derivadas, aceptación y versión | Contrato con persona física o interés legítimo documentado para interlocutores. Proveedores de infraestructura y correo. Perfil y contacto públicos | Hasta baja. Separar evidencias exigibles y revisar prescripción. El enlace queda reservado                                     |
| Cuenta opcional y acceso              | Clientes, nombre, correo verificado, identificador Google opcional, preferencias, favoritos, sesiones  | Prestación solicitada. Alojamiento, correo y Google si se elige                                                                                     | Baja por código. Sesiones de cliente hasta 30 días. Las reservas siguen bajo control del centro                                |
| Seguridad y prevención de abuso       | Visitantes y usuarios, IP, marcas de tiempo, intentos, cookies y registros técnicos                    | Interés legítimo sujeto a ponderación y medidas de seguridad. Infraestructura y limitador                                                           | Ventanas según ruta. Revisar TTL real de Redis y registros con proveedores. Cron retira autenticación vencida                  |
| Derechos y gestión de brechas propios | Solicitantes y afectados, correo, identificador, hechos, fechas, actuaciones y respuesta               | Obligación legal. Personal autorizado y autoridad competente cuando proceda                                                                         | Revisar al cerrar, minimizar y fijar fecha de bloqueo y destrucción individual. Expedientes cerrados requieren revisión manual |

## BookMyHour como encargado

[Arts. 28 y 30.2 RGPD](https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX%3A32016R0679). Mantener una ficha restringida por cada responsable con razón social, domicilio, contacto, representante, DPD si existe, jurisdicción, referencia del contrato, instrucciones, fechas, medidas y transferencias. Partir de Business y LegalAcceptance, comprobar identidad y poderes aparte. No dar por válidas aceptaciones históricas ausentes.

- Por cuenta de cada negocio, alojar y consultar agenda, gestionar disponibilidad, verificar invitados, tramitar reservas y cancelaciones, enviar recordatorios, registrar asistencias, límites y cobros declarados, gestionar derechos y devolver o eliminar por instrucción. El negocio determina finalidad, legitimación, destinatarios y plazos.
- Clientes e invitados aportan nombre, correo, idioma, servicio y horario. Se registran condiciones, estado, bloqueos y trazas. Acceso del centro y de la persona verificada a sus citas. No admitir información clínica. Si aparece, aislar y escalar.
- Verificar por negocio si la agregación de reservas entre centros requiere información o base adicional. El módulo anterior de clases, créditos y usuarios NextAuth queda fuera del autoservicio nuevo. Inventariar sus datos, permisos, notas y plazos por separado o retirar su acceso antes de usarlo con datos reales.

## Proveedores y medidas

| Servicio previsto | Tratamiento                                   | Comprobación pendiente con evidencia                                       |
| ----------------- | --------------------------------------------- | -------------------------------------------------------------------------- |
| Vercel            | Peticiones, IP, funciones y registros         | Regiones, cachés, trazas, acceso de soporte y plan                         |
| Neon              | PostgreSQL, copias, ramas y recuperación      | Confirmar Fráncfort, permisos, cifrado, ventanas de restauración y borrado |
| Upstash           | IP, límites e identificadores                 | Región y caducidad de claves                                               |
| Google            | SMTP, cuentas OAuth si se habilitan           | Entidad contratante, roles según producto, permisos, retención y registros |
| cron-job.org      | Invocación autenticada y resultados agregados | Restringir secreto, logs y acceso administrativo                           |

Para cada fila conservar entidad, país y accesos remotos, contrato aplicable, subencargados, autorización y evidencia de garantías. Si hay transferencia internacional comprobar decisión de adecuación aplicable o garantías, evaluación y medidas complementarias según [capítulo V RGPD](https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX%3A32016R0679). No presumir cobertura por la región del servidor.

Controles de aplicación: sesiones verificadas en servidor, comprobación del destinatario, límites de solicitudes, contraseñas derivadas, acceso por código, descargas privadas y separación del historial bloqueado. Validar externamente MFA, privilegios mínimos, acceso a archivos bloqueados, alertas, copias y restauración. Registrar prueba, resultado y corrección. Ver [operación](fase-2.md) y [brechas](protocolo-incidentes.md).
