"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const structures_1 = require("../../structures");
exports.default = new forgescript_1.NativeFunction({
    name: "$method",
    version: "1.0.0",
    description: "Declares a class method",
    unwrap: false,
    brackets: true,
    args: [
        {
            name: "name",
            description: "The name of the method, after its modifiers",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "code",
            description: "The code to run when the method is called",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "params",
            description: "The params of the method, names or $param",
            rest: true,
            type: forgescript_1.ArgType.String,
        },
    ],
    async execute(ctx) {
        const def = ctx.class;
        if (!def)
            return this.customError("$method can only be used inside $class");
        const code = this.data.fields[1];
        const types = new Map();
        let resolved;
        ctx.paramTypes = types;
        try {
            resolved = await this["resolveMultipleArgs"](ctx, 0, 2);
        }
        finally {
            ctx.paramTypes = undefined;
        }
        const { args, return: rt } = resolved;
        if (!this["isValidReturnType"](rt))
            return rt;
        const [name, params] = args;
        if (!name.trim())
            return this.error(forgescript_1.ErrorType.MissingArg, this.data.name, "name");
        if (!code)
            return this.error(forgescript_1.ErrorType.MissingArg, this.data.name, "code");
        if (name === structures_1.CONSTRUCTOR)
            return this.customError("The constructor can only be declared with $constructor");
        const typed = params.map((param) => ({ name: param, ...types.get(param.trim()) }));
        const added = def.addMethod(name, typed, new structures_1.Body(code));
        if (!added.ok)
            return this.customError(added.reason);
        return this.success();
    },
});
//# sourceMappingURL=method.js.map