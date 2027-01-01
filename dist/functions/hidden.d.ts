import type { Context } from "@tryforge/forgescript";
import { ClassDefinition } from "../structures";
import { IFoundField, IFoundMethod } from "../managers";
import { Result } from "./result";
/**
 * Returns the key of a hidden field in `ClassManager.hiddenOf`.
 * No other field gets the same key because field names cannot contain spaces.
 * @param owner The class that declares the field.
 * @param name The name of the field.
 */
export declare const slotOf: (owner: ClassDefinition, name: string) => string;
/**
 * Finds a hidden field of the class whose code is running.
 * @param ctx The context of the running code.
 * @param def The class of the instance to access.
 * @param name The name of the field, including the `#`.
 * @returns The field or an error if it does not exist or the instance is of an unrelated class.
 */
export declare function hiddenField(ctx: Context, def: ClassDefinition, name: string): Result<IFoundField>;
/**
 * Finds a hidden method of the class whose code is running.
 * @param ctx The context of the running code.
 * @param def The class of the instance to access.
 * @param name The name of the method, including the `#`.
 * @returns The method or an error if it does not exist or the instance is of an unrelated class.
 */
export declare function hiddenMethod(ctx: Context, def: ClassDefinition, name: string): Result<IFoundMethod>;
/**
 * Checks if the running code can access a hidden field on an instance.
 * @param ctx The context of the running code.
 * @param def The class of the instance to access.
 * @param name The name of the field, including the `#`.
 */
export declare function hasHiddenField(ctx: Context, def: ClassDefinition, name: string): boolean;
/**
 * Checks if the running code can access a hidden method on an instance.
 * @param ctx The context of the running code.
 * @param def The class of the instance to access.
 * @param name The name of the method, including the `#`.
 */
export declare function hasHiddenMethod(ctx: Context, def: ClassDefinition, name: string): boolean;
//# sourceMappingURL=hidden.d.ts.map