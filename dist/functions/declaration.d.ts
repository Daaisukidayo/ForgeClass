import { Result } from "./result";
/**
 * The access level of a member.
 */
export type Access = "public" | "protected" | "private";
/**
 * The name of a member with its modifiers.
 */
export interface IDeclaration {
    name: string;
    access: Access;
    static: boolean;
    readonly: boolean;
}
/**
 * The access modifiers, from the least to the most restrictive.
 */
export declare const ACCESS: readonly string[];
/**
 * Parses a member declaration such as `private readonly hp`.
 * @param text The modifiers followed by the name.
 * @param kind The kind of member being declared.
 * @returns The name with its modifiers or an error for an invalid name or an unknown, repeated or conflicting modifier.
 */
export declare function parseDeclaration(text: string, kind: "field" | "method"): Result<IDeclaration>;
//# sourceMappingURL=declaration.d.ts.map