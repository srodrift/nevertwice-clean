export const STALE_MS: number;
export type Status = "healthy" | "degraded" | "down" | "unknown";
export function computeStatus(input: { worker?: { error?: string; lastHeartbeat?: number } | null; now: number }): Status;
