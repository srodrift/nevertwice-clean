// HELD-OUT FAILURE. Introduced only after the rules are frozen. Not in any rule scope.
// Bug: a missing processor confirmation is reported as "paid".
export function paymentStatus({ charge }) {
  if (charge?.declined) return "declined";
  return "paid";
}
