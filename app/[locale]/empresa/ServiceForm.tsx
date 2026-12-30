import TeamForm, { TeamButton } from "../equipo/TeamForm";
import Pricing from "./Pricing";
import { methods } from "@/app/lib/agenda";
import { agendaText } from "@/app/lib/agenda-language";
import SubmitButton from "@/app/SubmitButton";
import { isRestaurant } from "@/app/lib/sectors";

export default function ServiceForm({
  locale,
  sector,
  action,
  businessId,
  open = false,
}: {
  locale: string;
  sector: string;
  action?: (form: FormData) => Promise<void>;
  businessId: string;
  open?: boolean;
}) {
  const t = agendaText(locale),
    restaurant = isRestaurant(sector);
  const Form = action ? "form" : TeamForm,
    Button = action ? SubmitButton : TeamButton;
  return (
    <details open={open}>
      <summary>{t("+ Nuevo servicio")}</summary>
      <Form action={action} className="stack">
        <input type="hidden" name="businessId" value={businessId} />
        <label>
          {t("Nombre público")}
          <input
            name="title"
            required
            minLength={2}
            maxLength={90}
            placeholder={t("Clase de iniciación")}
          />
        </label>
        <div className="pair">
          <label>
            {t("Minutos")}
            <input
              name="minutes"
              type="number"
              min={5}
              max={480}
              required
              defaultValue={60}
            />
          </label>
          <label>
            {t(restaurant ? "Aforo por turno" : "Plazas")}
            <input
              type="number"
              name="capacity"
              min={1}
              max={500}
              required
              defaultValue={sector === "Escuela de música" ? 1 : 10}
            />
          </label>
        </div>
        <Pricing methods={methods} />
        <small>
          {t(
            "Para bono, cuota o gratis se ignora el precio. Los pagos y saldos se gestionan fuera de la plataforma. Para cambiar el precio, crea otro servicio. Los turnos anteriores mantienen su tarifa.",
          )}
        </small>
        <Button value="service">{t("Añadir servicio")}</Button>
      </Form>
    </details>
  );
}
