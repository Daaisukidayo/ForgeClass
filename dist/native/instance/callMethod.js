"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const structures_1 = require("../../structures");
const access_1 = require("../../functions/access");
const hidden_1 = require("../../functions/hidden");
const lookup_1 = require("../../functions/lookup");
const run_1 = require("../../functions/run");
exports.default = new forgescript_1.NativeFunction({
    name: "$callMethod",
    version: "1.0.0",
    description: "Calls a method of an instance",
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
            description: "The name of the method to call",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "args",
            description: "The args to call the method with",
            rest: true,
            type: forgescript_1.ArgType.String,
        },
    ],
    output: forgescript_1.ArgType.Unknown,
    async execute(ctx, [variable, name, args]) {
        const classes = ctx.client.classes;
        const found = (0, lookup_1.instanceIn)(ctx, variable);
        if (!found.ok)
            return this.customError(found.reason);
        const { instance, def } = found.value;
        if (name === structures_1.CONSTRUCTOR) {
            return this.customError("The constructor can only be called with $new, or with $super in the constructor of a child class");
        }
        let method;
        if ((0, structures_1.isHidden)(name)) {
            const found = (0, hidden_1.hiddenMethod)(ctx, def, name);
            if (!found.ok)
                return this.customError(found.reason);
            method = found.value;
        }
        else {
            method = classes.findMethod(def, name);
            if (!method) {
                return this.customError(classes.staticMethodOf(def, name)
                    ? `Method "${def.name}.${name}" is static and must be called with $callStatic`
                    : `Class "${def.name}" has no method "${name}"`);
            }
            if (!(0, access_1.canReach)(ctx, method))
                return this.customError((0, access_1.unreachable)(method, name));
        }
        const rt = await (0, run_1.runMethod)(this, ctx, instance, method, args);
        if (!rt.success)
            return rt;
        return this.success(rt.value);
    },
});
//# sourceMappingURL=callMethod.js.map