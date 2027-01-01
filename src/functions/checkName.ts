import { fail, ok, Result } from "./result"

/**
 * The names that lead to the prototype of an object.
 */
export const FORBIDDEN_KEYS: ReadonlySet<string> = new Set(["__proto__", "prototype", "constructor"])

/**
 * Checks that a name is not empty and does not lead to the prototype.
 * @param name The name to check.
 * @param what The kind of name for the error message, such as "a field name".
 */
export function checkName(name: string, what: string): Result<string> {
    if (!name) return fail(`${what[0].toUpperCase()}${what.slice(1)} cannot be empty`)
    if (FORBIDDEN_KEYS.has(name)) return fail(`Cannot use "${name}" as ${what} because it leads to the prototype`)

    return ok(name)
}
