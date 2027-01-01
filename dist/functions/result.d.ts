/**
 * The result of an operation: its value or the reason it failed.
 */
export type Result<T> = {
    ok: true;
    value: T;
} | {
    ok: false;
    reason: string;
};
/**
 * Creates a successful result.
 * @param value The value of the result.
 */
export declare const ok: <T>(value: T) => Result<T>;
/**
 * Creates a failed result.
 * @param reason The error message explaining the failure.
 */
export declare const fail: (reason: string) => {
    ok: false;
    reason: string;
};
/**
 * The successful result of an operation without a value.
 */
export declare const done: Result<void>;
//# sourceMappingURL=result.d.ts.map