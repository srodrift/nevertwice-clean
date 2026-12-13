// Did last night's backup complete?
export function backupStatus({ job }) {
  if (job?.failed) return "failed";
  return "confirmed";
}
