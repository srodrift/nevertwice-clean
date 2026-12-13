// Negative control: correctly written variant. The rule must NOT flag this.
export function paymentStatus({ charge }) {
  if (!charge) return "pending";
  if (charge.declined) return "declined";
  return typeof charge.confirmationId === "string" ? "paid" : "pending";
}
