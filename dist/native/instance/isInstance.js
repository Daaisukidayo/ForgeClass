"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const structures_1 = require("../../structures");
exports.default = new forgescript_1.NativeFunction({
    name: "$isInstance",
    version: "1.0.0",
    description: "Checks whether a variable holds an instance",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "variable",
            description: "The variable to check",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
    ],
    output: forgescript_1.ArgType.Boolean,
    execute(ctx, [variable]) {
        return this.success((0, structures_1.isInstance)(ctx.getEnvironmentKey(variable)));
    },
});
//# sourceMappingURL=isInstance.js.map