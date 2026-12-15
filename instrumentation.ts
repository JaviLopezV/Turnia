export async function register() {
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.NODE_ENV === "development"
  ) {
    const { reminders } = await import("./app/lib/guest-mail");
    const tick = () =>
      reminders().catch(() => console.error("Error al revisar recordatorios"));
    setInterval(tick, 5 * 60 * 1000).unref();
    await tick();
  }
}
