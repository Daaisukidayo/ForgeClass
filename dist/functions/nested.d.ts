import { Result } from "./result";
/**
 * Returns the value nested under the given keys or undefined if there is none.
 * @param value The value to read from.
 * @param keys The keys leading to the nested value.
 */
export declare function valueAt(value: unknown, keys: string[]): unknown;
/**
 * Sets a value nested inside the value of a field.
 * @param value The value of the field.
 * @param keys The keys leading to the nested value.
 * @param to The new nested value.
 * @param field The name of the field for error messages.
 * @returns An error if the keys do not lead into an object or array, or the last key is not valid there.
 */
export declare function setAt(value: unknown, keys: string[], to: unknown, field: string): Result<void>;
//# sourceMappingURL=nested.d.ts.map