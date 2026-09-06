# Reservas y saldos

Las sesiones tienen dos tipos: `COMUN` y `PRIVADA`. Cada reserva consume una unidad de su saldo correspondiente. En la base de datos, `User.availableClasses` conserva el saldo de comunes y `User.availablePrivateClasses` guarda el de privadas. Ambos se editan desde la administración de usuarios.

Una reserva requiere cuenta activa, saldo, aforo y una sesión que no haya empezado. Se rechazan reservas activas con horarios solapados, incluso entre tipos diferentes. Dos clases consecutivas (una termina cuando empieza la siguiente) son compatibles. No hay lista de espera.

Los clientes pueden cancelar hasta 24 horas antes del inicio, inclusive. Administración puede cancelar hasta el inicio. Cada cancelación devuelve una unidad al saldo registrado en `Booking.creditType`; repetirla no devuelve más saldo. Reactivar una reserva consume el saldo del tipo actual de la sesión.

`app/lib/bookings.ts` centraliza reservas, cancelaciones y edición de sesiones para las API y las acciones de administración. Las transacciones serializables se reintentan ante conflictos para proteger aforo, saldo y solapamientos. Una edición no puede reducir el aforo por debajo de las reservas activas, cambiar el tipo con reservas activas ni crear solapamientos para sus clientes.

El calendario recibe los motivos que bloquean cada acción y muestra los dos saldos. Los límites temporales se actualizan mientras permanece abierto; el servidor vuelve a comprobar todas las condiciones al actuar. «Mis reservas» separa próximas, historial y canceladas.

## Migración

`20260906120000_typed_booking_credits` conserva el saldo anterior como común e inicializa el privado a cero. Normaliza privadas a `PRIVADA` y el resto de tipos anteriores a `COMUN`. Las reservas antiguas registran `creditType = COMUN`, porque consumieron el saldo único anterior, incluso si la sesión era privada. Esto evita devolver créditos a un saldo del que nunca se descontaron.

Aplicar con `npx prisma migrate deploy` y regenerar el cliente con `npx prisma generate` antes de arrancar la aplicación actualizada. La migración se ha aplicado a la base de desarrollo durante este cambio.

## Comprobación

`npm test` levanta un PostgreSQL temporal independiente: nunca usa la base configurada en `.env`. Comprueba migración, saldos separados, solapamientos, límites temporales, permisos, edición y peticiones simultáneas. Requiere poder abrir un puerto local y ejecutar los binarios de PostgreSQL incluidos como dependencia de desarrollo.
