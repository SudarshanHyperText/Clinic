export const APPOINTMENT_FLOW = [
  "booked",
  "confirmed",
  "waiting",
  "engaged",
  "completed",
] as const;

export function statusLabel(status: string) {
  const map: Record<string, string> = {
    booked: "Booked",
    confirmed: "Confirmed",
    waiting: "In queue",
    engaged: "With doctor",
    completed: "Checked out",
    cancelled: "Cancelled",
    no_show: "No show",
    unpaid: "Due",
    paid: "Settled",
    partial: "Partial",
    draft: "Draft",
    queued: "Queued",
    sent: "Sent",
  };
  return map[status] ?? status;
}
