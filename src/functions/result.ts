/**
 * The result of an operation: its value or the reason it failed.
 */
export type Result<T> = { ok: true; value: T } | { ok: false; reason: string }

/**
 * Creates a successful result.
 * @param value The value of the result.
 */
export const ok = <T>(value: T): Result<T> => ({ ok: true, value })

/**
 * Creates a failed result.
 * @param reason The error message explaining the failure.
 */
export const fail = (reason: string): { ok: false; reason: string } => ({ ok: false, reason })

/**
 * The successful result of an operation without a value.
 */
export const done: Result<void> = ok(undefined)
