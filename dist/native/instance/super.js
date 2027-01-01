"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const structures_1 = require("../../structures");
const access_1 = require("../../functions/access");
const run_1 = require("../../functions/run");
const scope_1 = require("../../functions/scope");
exports.default = new forgescript_1.NativeFunction({
    name: "$super",
    version: "1.0.0",
    description: "Calls a parent class method",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "method",
            description: "The name of the parent method to call",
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
    async execute(ctx, [name, args]) {
        const frame = (0, scope_1.frameOf)(ctx);
        if (!frame)
            return this.customError(`${this.fn.name} can only be used inside a method`);
        const { owner, instance } = frame;
        if (owner.parent === null)
            return this.customError(`Class "${owner.name}" has no parent class`);
        // Running the constructor again could change readonly fields
        if (name === structures_1.CONSTRUCTOR && !(instance && (0, access_1.canWrite)(ctx, instance))) {
            return this.customError(`${this.fn.name}[constructor] can only be used in a constructor`);
        }
        const classes = ctx.client.classes;
        const parent = classes.get(owner.parent);
        if (!parent)
            return this.customError(`Class "${owner.name}" extends unknown class "${owner.parent}"`);
        const method = instance ? classes.findMethod(parent, name) : classes.staticMethodOf(parent, name);
        if (!method) {
            const missing = name === structures_1.CONSTRUCTOR ? "constructor" : `${instance ? "" : "static "}method "${name}"`;
            return this.customError(`Class "${parent.name}" has no ${missing}`);
        }
        if (!(0, access_1.canReach)(ctx, method))
            return this.customError((0, access_1.unreachable)(method, name));
        const rt = await (0, run_1.runMethod)(this, ctx, instance, method, args);
        if (!rt.success)
            return rt;
        return this.success(rt.value);
    },
});
//# sourceMappingURL=super.js.map