"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const structures_1 = require("../../structures");
exports.default = new forgescript_1.NativeFunction({
    name: "$constructor",
    version: "1.0.0",
    description: "Declares the class constructor",
    unwrap: false,
    brackets: true,
    args: [
        {
            name: "code",
            description: "The code to run when an instance is created",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "params",
            description: "The params of the constructor, names or $param",
            rest: true,
            type: forgescript_1.ArgType.String,
        },
    ],
    async execute(ctx) {
        const def = ctx.class;
        if (!def)
            return this.customError("$constructor can only be used inside $class");
        const code = this.data.fields[0];
        const types = new Map();
        let resolved;
        ctx.paramTypes = types;
        try {
            resolved = await this["resolveMultipleArgs"](ctx, 1);
        }
        finally {
            ctx.paramTypes = undefined;
        }
        const { args, return: rt } = resolved;
        if (!this["isValidReturnType"](rt))
            return rt;
        const [params] = args;
        const typed = params.map((param) => ({ name: param, ...types.get(param.trim()) }));
        const added = def.addMethod(structures_1.CONSTRUCTOR, typed, new structures_1.Body(code));
        if (!added.ok)
            return this.customError(added.reason);
        return this.success();
    },
});
//# sourceMappingURL=constructor.js.map