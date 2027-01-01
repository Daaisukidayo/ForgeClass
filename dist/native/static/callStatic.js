"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const structures_1 = require("../../structures");
const access_1 = require("../../functions/access");
const run_1 = require("../../functions/run");
exports.default = new forgescript_1.NativeFunction({
    name: "$callStatic",
    version: "1.1.0",
    description: "Calls a static method of a class",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "class",
            description: "The name of the class",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "method",
            description: "The name of the static method to call",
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
    async execute(ctx, [name, method, args]) {
        const classes = ctx.client.classes;
        const def = classes.get(name);
        if (!def)
            return this.error(forgescript_1.ErrorType.UnknownXName, "class", name);
        if (method === structures_1.CONSTRUCTOR) {
            return this.customError("The constructor can only be called with $new, or with $super in the constructor of a child class");
        }
        const member = classes.staticMethodOf(def, method);
        if (!member) {
            return this.customError(classes.findMethod(def, method)
                ? `Method "${def.name}.${method}" is not static and must be called on an instance with $callMethod`
                : `Class "${def.name}" has no static method "${method}"`);
        }
        if (!(0, access_1.canReach)(ctx, member))
            return this.customError((0, access_1.unreachable)(member, method));
        const rt = await (0, run_1.runMethod)(this, ctx, null, member, args);
        if (!rt.success)
            return rt;
        return this.success(rt.value);
    },
});
//# sourceMappingURL=callStatic.js.map