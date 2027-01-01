"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const structures_1 = require("../../structures");
const access_1 = require("../../functions/access");
const hidden_1 = require("../../functions/hidden");
const lookup_1 = require("../../functions/lookup");
exports.default = new forgescript_1.NativeFunction({
    name: "$hasMethod",
    version: "1.2.0",
    description: "Checks whether an instance has a method",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "variable",
            description: "The variable holding the instance",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "method",
            description: "The name of the method to check",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
    ],
    output: forgescript_1.ArgType.Boolean,
    execute(ctx, [variable, method]) {
        const classes = ctx.client.classes;
        const found = (0, lookup_1.instanceIn)(ctx, variable);
        if (!found.ok)
            return this.customError(found.reason);
        const { def } = found.value;
        if ((0, structures_1.isHidden)(method))
            return this.success((0, hidden_1.hasHiddenMethod)(ctx, def, method));
        const member = method === structures_1.CONSTRUCTOR ? null : classes.findMethod(def, method);
        return this.success(member !== null && (0, access_1.canReach)(ctx, member));
    },
});
//# sourceMappingURL=hasMethod.js.map