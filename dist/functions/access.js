"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.unreachable = void 0;
exports.canReach = canReach;
exports.reachField = reachField;
exports.canWrite = canWrite;
const structures_1 = require("../structures");
const hidden_1 = require("./hidden");
const result_1 = require("./result");
const scope_1 = require("./scope");
/**
 * Checks if the running code can access a member.
 * Private members are accessible only from the class that declares them.
 * Protected ones are accessible from the topmost class that declares them and from its children.
 * @param ctx The context of the running code.
 * @param member The member to access.
 */
function canReach(ctx, { owner, origin, access }) {
    if (access === "public")
        return true;
    const running = (0, scope_1.frameOf)(ctx)?.owner;
    if (!running)
        return false;
    return access === "private" ? running.name === owner.name : ctx.client.classes.isA(running, origin.name);
}
/**
 * Returns the error message for a member that the running code cannot access.
 * @param member The member that was accessed.
 * @param name The name of the member.
 */
const unreachable = ({ owner, access }, name) => `Cannot access ${access} member "${owner.name}.${name}"`;
exports.unreachable = unreachable;
/**
 * Finds an instance field that the running code can access, including hidden fields.
 * @param ctx The context of the running code.
 * @param def The class of the instance.
 * @param name The name of the field.
 * @returns The field or an error if it does not exist or is not accessible.
 */
function reachField(ctx, def, name) {
    if ((0, structures_1.isHidden)(name))
        return (0, hidden_1.hiddenField)(ctx, def, name);
    const field = ctx.client.classes.fieldOf(def, name);
    if (!field)
        return (0, result_1.fail)(`Class "${def.name}" has no field "${name}"`);
    return canReach(ctx, field) ? (0, result_1.ok)(field) : (0, result_1.fail)((0, exports.unreachable)(field, name));
}
/**
 * Checks if the running code can set the readonly fields of an instance.
 * Only its constructors can, each until it ends. Code left in `$setTimeout` or `$async` cannot after that.
 * @param ctx The context of the running code.
 * @param instance The instance to change.
 */
function canWrite(ctx, instance) {
    const frame = (0, scope_1.frameOf)(ctx);
    return frame?.method === structures_1.CONSTRUCTOR && frame.instance === instance && !frame.ended;
}
//# sourceMappingURL=access.js.map