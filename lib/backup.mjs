// Did last night's backup complete?
export function backupStatus({ job }) {
  if (!job) return "unknown";
  if (job.failed) return "failed";
  if (!job.completedAt) return "pending";
  return "confirmed";
}
