# Google para empresas

La entrada desde acceso y registro de empresa reutiliza el cliente OAuth y la URI de retorno de clientes, `/api/customer/google/callback` bajo `NEXT_PUBLIC_SITE_URL`. Se necesitan `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`. El origen debe coincidir con el registrado en Google. Con las variables ausentes se conserva el acceso por correo. No se guardan tokens de Google en la base de datos.

La migración `20261223000000_business_google` añade un identificador de Google opcional y único para cada negocio. Los perfiles de cliente y negocio tienen identificadores y sesiones independientes. Es necesario aplicar la migración en el entorno de destino antes de usar la nueva versión, incluso sin Google activo. Vercel solo ejecuta las migraciones automáticamente en producción. Para las pruebas usar una base temporal o aislada.

## Comportamiento

- El área elegida se conserva junto al estado de autorización. Solo se usa la identidad devuelta tras comprobar el estado, el nonce, PKCE y el correo verificado. La operación pendiente de alta o vinculación caduca en diez minutos.
- Si el negocio ya tiene ese identificador y el correo coincide, se renueva la sesión de empresa. Si solo coincide el correo, se exige la contraseña actual antes de vincular Google. El usuario puede recuperar su contraseña por correo y volver a iniciar el proceso.
- En el alta se mantienen los datos, el enlace permanente y los acuerdos del negocio. La contraseña alternativa es opcional. Para definirla después, cerrar sesión y usar la recuperación por correo. Es necesaria para eliminar la cuenta desde Privacidad.
- En cuentas de Google que usan correo externo sin dominio gestionado, se exige un código enviado al buzón antes de activar la empresa. Se sigue el [criterio de Google para identificar correos bajo su control](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).
- El cierre del negocio desvincula su identificador de Google. El perfil de cliente queda intacto.

## Comprobación antes del despliegue

Ejecutar la suite con PostgreSQL temporal. En un dominio de pruebas registrado, comprobar con cuentas de prueba el consentimiento, la cancelación, el retorno a empresa, el alta con y sin código, el acceso posterior y la vinculación a un negocio existente. Verificar que la sesión de cliente no cambia. No reutilizar datos de producción.
