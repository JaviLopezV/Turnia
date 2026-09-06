# Patrones responsive

- Navegación de clientes: menú compacto por debajo de 1200 px, con el selector de idioma dentro del menú. Navegación completa a partir de 1200 px.
- Administración: drawer temporal por debajo de 900 px; sidebar de 260 px a partir de ese ancho. El contenido usa `minWidth: 0` para poder encogerse.
- Clases: agenda de una columna en móvil, dos columnas desde 600 px y calendario semanal desde 1200 px. El desplazamiento del calendario queda dentro de su panel.
- Filtros: grid `auto-fit` con columnas de al menos 200 px, limitado al ancho del contenedor. Los filtros no quedan fijos en móvil; en escritorio respetan los 64 px de la cabecera.
- Listados: identidad, metadatos y acciones se separan cuando no caben. Las reservas pasan de una a dos y luego cuatro columnas; los estados de páginas usan tres columnas solo desde 1200 px.
- Tema compartido: pestañas desplazables, botones de icono de 44 px, diálogos con márgenes móviles, campos de 16 px en móvil y textos largos que pueden partirse.
- Autenticación: altura dinámica `100dvh`, espacio vertical para pantallas bajas y padding interior reducido en móvil.
- Pie y cookies: enlaces con área táctil, espaciado compatible con salto de línea, pie adaptado al sidebar y aviso de cookies en el flujo para que se pueda alcanzar el contenido final.
- CSS global: no ocultar desbordamientos del documento; resolverlos en el componente responsable. Respetar foco visible y preferencia de movimiento reducido.

## Comprobaciones realizadas

Inspección del código de las rutas y componentes compartidos. Comprobaciones de ancho y revisión visual en el navegador local con vistas públicas y una vista temporal de componentes de administración y clases alimentados con datos ficticios; la vista temporal se eliminó.

- Administración: 320, 768, 1024 y 1440 px, con títulos y correos largos y filtros abiertos.
- Clases de clientes: móvil de 320 px, tablet de 768 px y escritorio de 1440 px; menú móvil y tarjetas con contenido de ejemplo.
- Acceso, registro, recuperación, verificación, páginas legales, offline y mantenimiento: 320 px.
- Sin desbordamiento horizontal del documento en las comprobaciones anteriores.

Las comprobaciones visuales de las áreas privadas usaron componentes con datos ficticios; no se ejecutaron operaciones de reserva, edición de usuarios ni cambios en la base de datos.
