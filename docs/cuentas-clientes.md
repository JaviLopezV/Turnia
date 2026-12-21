# Cuentas opcionales de reservas

El acceso de clientes está en /es/cliente, /ca/cliente y /en/cliente. La cuenta agrega las reservas de los negocios asociadas al mismo correo verificado. El portal de clases y los accesos de empresa siguen siendo independientes. No se crean cuentas retroactivamente.

## Despliegue

1. Confirmar que SMTP y los límites de solicitudes funcionan en producción. Verificar el origen HTTPS de NEXT_PUBLIC_SITE_URL sin ruta ni barra final. Usar una base aislada para pruebas.
2. Incluir la migración 20261221000000_customer_accounts. El script de producción de Vercel la aplica antes del build. No usar db push. Comprobar una copia recuperable antes de migrar.
3. Para habilitar Google, crear un cliente OAuth de aplicación web. Registrar la URI exacta https://turnia-topaz.vercel.app/api/customer/google/callback para el dominio actual. Si se usa otro origen, actualizarlo también en Google. Configurar GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET en Vercel y volver a desplegar. No usar prefijo público para el secreto. Sin estas credenciales se conserva el acceso por contraseña y el acceso temporal por código.
4. Probar alta, recuperación, acceso con Google, cierre remoto y eliminación con cuentas de prueba. En el primer acceso con Google se pide un código adicional al correo. Si la cuenta existe se vincula el identificador de Google conservando la contraseña previa. Comprobar los permisos y la política de privacidad antes de activar el proveedor.

## Operación

Las sesiones duran como máximo 30 días. Los códigos de seis cifras permiten cinco intentos y caducan en diez minutos. La emisión de códigos limpia los registros caducados. El cambio de contraseña invalida las sesiones. Para eliminar el perfil se requiere sesión y código. Las citas de los negocios se conservan y pueden gestionarse desde el enlace del negocio. La eliminación de la cuenta personal no sustituye una solicitud de supresión dirigida al negocio.
