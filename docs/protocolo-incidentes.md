# Protocolo de incidentes de BookMyHour

El titular coordina la respuesta y asigna suplente y responsable técnico. Mantener fuera del repositorio un directorio de emergencia con responsables de cada negocio, proveedores, asesoría y DPD si procede. Ante compromiso del correo usar un canal alternativo verificado.

## Al detectar

1. Abrir un expediente restringido con identificador, informante, detección y momento de constancia en UTC por cada responsable. Separar hechos de hipótesis. Registrar quién toma cada decisión y cuándo. Distinguir indisponibilidad, alteración y acceso o divulgación indebidos.
2. Preservar registros de accesos y despliegues con marcas horarias, origen, integridad, custodios y accesos. Limitar copias y no pegar claves ni datos de clientes en tickets. Suspender purgas pertinentes y coordinar preservación con proveedores.
3. Contener. Aislar el componente, restringir permisos, revocar sesiones y rotar credenciales implicadas en origen y consumidores. Para Neon revisar roles, conexiones y consultas. Para Google OAuth sustituir el secreto en Vercel, desplegar, revocar el anterior y revisar redirecciones y accesos. Comprobar la revocación. Una clave expuesta exige investigar, por sí sola no acredita lectura de datos.
4. Delimitar cuentas y centros afectados, categorías y cantidades aproximadas de personas y registros, duración, destinatarios, facilidad de identificación, cifrado, posibles daños, vulnerabilidad y probabilidad. Tratar la falta de trazas como incertidumbre.

## Decidir y notificar

Aplicar los [arts. 33 y 34 RGPD](https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX%3A32016R0679) y la [orientación de la AEPD](https://www.aepd.es/preguntas-frecuentes/2-tus-obligaciones-como-responsable-del-tratamiento/11-brechas-de-datos-personales/FAQ-0233-a-quien-hay-que-notificar-las-brechas-de-datos-personales).

- Como encargado, informar a cada responsable afectado sin dilación indebida desde la constancia de la brecha. Separar los datos de cada centro, confirmar recepción y asistir en la evaluación. No esperar al informe final.
- Como responsable, notificar a la autoridad competente sin dilación indebida y, de ser posible, dentro de 72 horas desde la constancia, salvo que sea improbable el riesgo para las personas. Registrar el cómputo, autoridad, justificante o motivos para no notificar. Si se excede el plazo explicar la demora. Completar por fases si faltan datos.
- Con alto riesgo comunicar a las personas sin dilación indebida, de forma clara y directa, salvo excepción documentada del art. 34.2–3. Verificar el canal y evitar revelar destinatarios. Documentar toda brecha incluso si no se comunica.

### Plantilla para responsable o autoridad

Referencia y fechas UTC, rol y contacto, naturaleza, sistemas y periodo afectados, categorías y cifras aproximadas, consecuencias probables, medidas realizadas y previstas, mitigación, incertidumbres, próxima actualización y motivo de demora si aplica.

### Plantilla para afectados

«El [fecha] detectamos [hecho]. Podría afectar a [categorías] y ocasionar [consecuencias]. Hemos tomado [medidas]. Recomendamos [acciones concretas]. Puedes contactar con [canal seguro]. No te pediremos contraseñas ni códigos por correo».

## Recuperar y cerrar

Corregir la causa, restaurar en entorno aislado, reaplicar supresiones y bloqueos posteriores a la copia, revisar aislamiento de centros y sesiones y validar integridad antes de reabrir. Vigilar recurrencias. Registrar recuperación, evidencias, comunicaciones, riesgo residual, acciones con responsable y fecha, revisión de conservación y autorización de cierre. Ensayar semestralmente con datos ficticios una fuga entre centros y una restauración. Guardar resultado y tiempos medidos.
