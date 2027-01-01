import type { Context } from "@tryforge/forgescript";
import type { IFoundField, IFoundMethod } from "../managers";
import { ClassDefinition, IInstance } from "../structures";
import { Result } from "./result";
/**
 * Checks if the running code can access a member.
 * Private members are accessible only from the class that declares them.
 * Protected ones are accessible from the topmost class that declares them and from its children.
 * @param ctx The context of the running code.
 * @param member The member to access.
 */
export declare function canReach(ctx: Context, { owner, origin, access }: IFoundField | IFoundMethod): boolean;
/**
 * Returns the error message for a member that the running code cannot access.
 * @param member The member that was accessed.
 * @param name The name of the member.
 */
export declare const unreachable: ({ owner, access }: IFoundField | IFoundMethod, name: string) => string;
/**
 * Finds an instance field that the running code can access, including hidden fields.
 * @param ctx The context of the running code.
 * @param def The class of the instance.
 * @param name The name of the field.
 * @returns The field or an error if it does not exist or is not accessible.
 */
export declare function reachField(ctx: Context, def: ClassDefinition, name: string): Result<IFoundField>;
/**
 * Checks if the running code can set the readonly fields of an instance.
 * Only its constructors can, each until it ends. Code left in `$setTimeout` or `$async` cannot after that.
 * @param ctx The context of the running code.
 * @param instance The instance to change.
 */
export declare function canWrite(ctx: Context, instance: IInstance): boolean;
//# sourceMappingURL=access.d.ts.map