import { fail, ok, Result } from "./result"

/**
 * The access level of a member.
 */
export type Access = "public" | "protected" | "private"

/**
 * The name of a member with its modifiers.
 */
export interface IDeclaration {
    name: string
    access: Access
    static: boolean
    readonly: boolean
}

/**
 * The access modifiers, from the least to the most restrictive.
 */
export const ACCESS: readonly string[] = ["public", "protected", "private"]

const WORDS = new Set([...ACCESS, "static", "readonly"])

/**
 * Parses a member declaration such as `private readonly hp`.
 * @param text The modifiers followed by the name.
 * @param kind The kind of member being declared.
 * @returns The name with its modifiers or an error for an invalid name or an unknown, repeated or conflicting modifier.
 */
export function parseDeclaration(text: string, kind: "field" | "method"): Result<IDeclaration> {
    const words = text.trim().split(/\s+/)
    const name = words.pop() ?? ""
    if (!name) return fail(`The ${kind} is missing its name`)

    const used = new Set<string>()

    for (const word of words) {
        if (!WORDS.has(word)) return fail(`Unknown modifier "${word}", must be one of: ${[...WORDS].join(", ")}`)
        if (used.has(word)) return fail(`Modifier "${word}" is used twice`)

        used.add(word)
    }

    const access = [...used].filter((word) => ACCESS.includes(word))
    const label = `${kind === "field" ? "Field" : "Method"} "${name}"`

    if (name === "#") return fail(`The ${kind} is missing its name after the #`)
    if (name === "#constructor") return fail(`Cannot use "#constructor" as a name`)
    if (access.length > 1) return fail(`${label} cannot be both ${access[0]} and ${access[1]}`)
    if (name.startsWith("#") && access.length)
        return fail(`${label} is private because of its # and cannot have access modifiers`)
    if (kind === "method" && used.has("readonly")) return fail(`Method "${name}" cannot be readonly`)
    if (name === "constructor" && used.size) return fail("The constructor cannot have modifiers")

    return ok({
        name,
        access: (access[0] as Access | undefined) ?? (name.startsWith("#") ? "private" : "public"),
        static: used.has("static"),
        readonly: used.has("readonly"),
    })
}
