// Legitimate fallback: a missing preference means "use the system default". Not a success claim.
export function displayTheme({ preference }) {
  return preference ?? "system";
}
