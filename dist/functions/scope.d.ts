import type { Context } from "@tryforge/forgescript";
import type { ClassDefinition, IInstance } from "../structures";
import type { ParamInput } from "./params";
/**
 * The key of the running class code on the runtime.
 */
declare const FRAME: unique symbol;
/**
 * The params declared by `$param`, by name, while `$method` or `$constructor` reads its params.
 */
export type ParamTypes = Map<string, Omit<Exclude<ParamInput, string>, "name">>;
/**
 * The class code that is currently running.
 */
export interface IFrame {
    /** The class that declares the running code. */
    owner: ClassDefinition;
    /** The instance the code runs on, or null in static code. */
    instance: IInstance | null;
    /** The name of the running method, or null while a field default runs. */
    method: string | null;
    /** Whether the method has ended. Code it leaves in `$setTimeout` or `$async` still has this frame. */
    ended?: boolean;
}
/**
 * Marks a context as running class code. The mark is kept on the runtime because timers and `$scope` copy the runtime.
 * @param ctx The context to mark.
 * @param frame The class code about to run.
 * @returns The frame that all copies of the context share.
 */
export declare function enter(ctx: Context, frame: IFrame): {
    data: import("@tryforge/forgescript").IExtendedCompilationResult;
    /** The class that declares the running code. */
    owner: ClassDefinition;
    /** The instance the code runs on, or null in static code. */
    instance: IInstance | null;
    /** The name of the running method, or null while a field default runs. */
    method: string | null;
    /** Whether the method has ended. Code it leaves in `$setTimeout` or `$async` still has this frame. */
    ended?: boolean;
};
/**
 * Returns the class code that is running or null outside of it.
 * @param ctx The context of the running code.
 */
export declare function frameOf(ctx: Context): IFrame | null;
declare module "@tryforge/forgescript" {
    interface Context {
        /** The class being declared by `$class`, used by the functions in its body. */
        class?: ClassDefinition;
        /** The params being declared, filled by `$param`. */
        paramTypes?: ParamTypes;
    }
    interface IRunnable {
        [FRAME]?: IFrame & {
            data: IRunnable["data"];
        };
    }
}
export {};
//# sourceMappingURL=scope.d.ts.map