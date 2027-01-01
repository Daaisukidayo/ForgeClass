import { checkName } from "./checkName"
import { done, fail, Result } from "./result"

/**
 * Returns the value nested under the given keys or undefined if there is none.
 * @param value The value to read from.
 * @param keys The keys leading to the nested value.
 */
export function valueAt(value: unknown, keys: string[]) {
    for (const key of keys) {
        if (typeof value !== "object" || value === null || !Object.hasOwn(value, key)) return undefined
        value = (value as Record<string, unknown>)[key]
    }

    return value
}

/**
 * Sets a value nested inside the value of a field.
 * @param value The value of the field.
 * @param keys The keys leading to the nested value.
 * @param to The new nested value.
 * @param field The name of the field for error messages.
 * @returns An error if the keys do not lead into an object or array, or the last key is not valid there.
 */
export function setAt(value: unknown, keys: string[], to: unknown, field: string): Result<void> {
    const path = keys.slice(0, -1)
    const key = keys[path.length]

    const holder = valueAt(value, path)
    const where = [field, ...path].join(".")

    if (typeof holder !== "object" || holder === null) return fail(`Field "${where}" is not an object or an array`)

    if (Array.isArray(holder)) {
        // The index after the last item adds a new one, while a later index would leave a hole
        const isIndex = /^(0|[1-9]\d*)$/.test(key) && Number(key) <= holder.length
        if (!isIndex) {
            return fail(`Key "${key}" is not a valid index of field "${where}", which has a length of ${holder.length}`)
        }
    } else {
        const checked = checkName(key, "a key")
        if (!checked.ok) return fail(`Could not set a key of field "${where}": ${checked.reason}`)
    }

    ;(holder as Record<string, unknown>)[key] = to
    return done
}
