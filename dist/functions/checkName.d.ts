import { Result } from "./result";
/**
 * The names that lead to the prototype of an object.
 */
export declare const FORBIDDEN_KEYS: ReadonlySet<string>;
/**
 * Checks that a name is not empty and does not lead to the prototype.
 * @param name The name to check.
 * @param what The kind of name for the error message, such as "a field name".
 */
export declare function checkName(name: string, what: string): Result<string>;
//# sourceMappingURL=checkName.d.ts.map