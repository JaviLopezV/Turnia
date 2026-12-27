"use client";
import { useState } from "react";
import { useLocale } from "next-intl";
import { agendaText } from "@/app/lib/agenda-language";

export default function Pricing({ methods }: { methods: readonly string[] }) {
  const t = agendaText(useLocale());
  const [payment, setPayment] = useState(methods[0]);
  const paid = !["Gratis", "Bono", "Cuota"].includes(payment);
  return (
    <div className="pair">
      <label>
        {t("Forma de cobro")}
        <select
          name="payment"
          value={payment}
          onChange={(event) => setPayment(event.target.value)}
        >
          {methods.map((method) => (
            <option key={method} value={method}>
              {t(method)}
            </option>
          ))}
        </select>
      </label>
      {paid ? (
        <label>
          {t("Precio por plaza (€)")}
          <input
            type="number"
            step=".01"
            min=".01"
            max="999999.99"
            name="amount"
            required
          />
        </label>
      ) : (
        <input type="hidden" name="amount" value="0" />
      )}
    </div>
  );
}
