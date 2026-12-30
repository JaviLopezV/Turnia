export const rights = {
  services: "Crear servicios y fijar su precio",
  reports: "Consultar informes del negocio",
  exportCsv: "Descargar informes en CSV",
  all: "Ver turnos de todo el equipo",
  others: "Gestionar turnos ajenos con los permisos seleccionados",
  publish: "Publicar horarios",
  availability: "Abrir y cerrar turnos",
  names: "Ver nombres de clientes",
  contact: "Ver correos de clientes",
  review: "Aprobar o rechazar solicitudes",
  cancel: "Cancelar reservas",
  attendance: "Registrar asistencia",
  payments: "Registrar pagos y consultar importes",
  blocks: "Bloquear y desbloquear clientes",
};
export const templates = {
  MANAGER: [
    "all",
    "others",
    "availability",
    "publish",
    "names",
    "review",
    "cancel",
    "attendance",
  ],
  EMPLOYEE: ["names", "attendance"],
};
export const operations = {
  CONFIRMED: "review",
  DECLINED: "review",
  CANCELED: "cancel",
  ATTENDED: "attendance",
  ABSENT: "attendance",
  PAID: "payments",
  UNPAID: "payments",
  BLOCK: "blocks",
  UNBLOCK: "blocks",
} as const;

export function canManageSlot(
  member: { id: string; permissions: string[] },
  memberId: string | null,
) {
  return (
    member.id === memberId ||
    (member.permissions.includes("all") &&
      member.permissions.includes("others"))
  );
}
