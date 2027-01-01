/**
 * The key of an instance that holds its class name.
 */
export declare const CLASS_KEY = "__class";
/**
 * An instance of a class. A plain object with the class name and all fields except hidden ones.
 */
export interface IInstance {
    [CLASS_KEY]: string;
    [field: string]: unknown;
}
/**
 * Checks if a value is an instance, even if its class is not declared.
 * @param value The value to check.
 */
export declare function isInstance(value: unknown): value is IInstance;
/**
 * Returns a copy of the fields of an instance without its class name.
 * @param instance The instance to pull fields from.
 */
export declare function fieldsOf(instance: IInstance): Record<string, unknown>;
//# sourceMappingURL=Instance.d.ts.map