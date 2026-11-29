// Do not log request bodies, exception messages, database URLs or credentials.
export function logError(event: string, requestId: string) {
 console.error(JSON.stringify({ level: "error", event, requestId, at: new Date().toISOString() }));
}
