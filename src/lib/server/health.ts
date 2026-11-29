export type Probe = () => Promise<void>;
export async function readiness(probe?: Probe) {
 if (!probe) return { status: "not_configured", database: "not_configured" } as const;
 try { await probe(); return { status: "ready", database: "connected" } as const; }
 catch { return { status: "unavailable", database: "unavailable" } as const; }
}
