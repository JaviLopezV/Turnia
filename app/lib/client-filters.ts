import type { ClientSummary } from "./business-clients";

export function withoutReturnVisit(
  client: Pick<ClientSummary, "last" | "next" | "pending" | "blocked">,
  cutoff: Date,
) {
  return (
    client.last !== null &&
    client.last <= cutoff &&
    !client.next &&
    !client.pending &&
    !client.blocked
  );
}
