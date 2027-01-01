"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.enter = enter;
exports.frameOf = frameOf;
/**
 * The key of the running class code on the runtime.
 */
const FRAME = Symbol("ForgeClass.frame");
/**
 * Marks a context as running class code. The mark is kept on the runtime because timers and `$scope` copy the runtime.
 * @param ctx The context to mark.
 * @param frame The class code about to run.
 * @returns The frame that all copies of the context share.
 */
function enter(ctx, frame) {
    return (ctx.runtime[FRAME] = { ...frame, data: ctx.runtime.data });
}
/**
 * Returns the class code that is running or null outside of it.
 * @param ctx The context of the running code.
 */
function frameOf(ctx) {
    const frame = ctx.runtime[FRAME];
    // A custom function called from a method also gets a copy of the runtime but runs its own code
    return frame?.data === ctx.runtime.data ? frame : null;
}
//# sourceMappingURL=scope.js.map