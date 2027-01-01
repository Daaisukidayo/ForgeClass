import { Result } from "./result";
/**
 * Checks if a text starts like a JSON object or array.
 * @param text The text to check.
 */
export declare function looksLikeJSON(text: string): boolean;
/**
 * Parses JSON, keeping integers that are too long to be exact as text.
 * @param text The JSON to parse.
 * @returns The parsed value or an error if the JSON is invalid.
 */
export declare function parseJSON(text: string): Result<unknown>;
/**
 * Converts text to the value a field stores: null, parsed JSON or the result of `parseScalar`.
 * IDs and other numbers that would lose precision stay text.
 * @param text The text to convert.
 */
export declare function parseValue(text: string): unknown;
/**
 * Converts text to a boolean or a number. Other text is returned unchanged, including its quotes.
 * Numbers that would not convert back to the same text also stay text.
 * @param text The text to convert.
 */
export declare function parseScalar(text: string): unknown;
/**
 * Serializes a value as JSON, writing bigints as strings.
 * @param value The value to serialize.
 * @param indent The number of spaces to indent with.
 */
export declare function stringify(value: unknown, indent?: number): string;
/**
 * Converts a value to the output of a function. Objects are serialized as JSON.
 * @param value The value to convert.
 */
export declare function toText(value: unknown): string | undefined;
//# sourceMappingURL=value.d.ts.map