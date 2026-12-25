#!/bin/sh
set -eu

node scripts/check-env.mjs

# NODE_ENV is also production for preview builds.
if [ "${VERCEL_ENV:-}" = production ] && [ "${VERCEL_TARGET_ENV:-production}" = production ]; then
  echo "BookMyHour: aplicando migraciones de producción"
  ./node_modules/.bin/prisma migrate deploy
else
  echo "BookMyHour: se omiten las migraciones fuera de producción"
fi

npm run build
