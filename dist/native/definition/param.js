"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const structures_1 = require("../../structures");
exports.default = new forgescript_1.NativeFunction({
    name: "$param",
    version: "1.0.0",
    description: "Declares a typed param, in the params of $method or $constructor",
    unwrap: false,
    brackets: true,
    args: [
        {
            name: "name",
            description: "The name of the param",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "type",
            description: "The type to convert the arg to, defaults to String",
            rest: false,
            type: forgescript_1.ArgType.Enum,
            enum: structures_1.ParamType,
        },
        {
            name: "required",
            description: "Whether it must be given, defaults to true unless there is a default value",
            rest: false,
            type: forgescript_1.ArgType.Boolean,
        },
        {
            name: "rest",
            description: "Whether it takes all the remaining args, defaults to false",
            rest: false,
            type: forgescript_1.ArgType.Boolean,
        },
        {
            name: "enum",
            description: "The variable holding the array or object of values an Enum takes",
            rest: false,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "default",
            description: "The value to use when it's left out or empty",
            rest: false,
            type: forgescript_1.ArgType.String,
        },
    ],
    output: forgescript_1.ArgType.String,
    async execute(ctx) {
        const params = ctx.paramTypes;
        if (!params)
            return this.customError("$param can only be used in the params of $method or $constructor");
        const init = this.data.fields[5];
        const { args, return: rt } = await this["resolveMultipleArgs"](ctx, 0, 1, 2, 3, 4);
        if (!this["isValidReturnType"](rt))
            return rt;
        const [name, type, required, rest, variable] = args;
        const values = variable ? ctx.getEnvironmentKey(variable) : undefined;
        if (variable && values === undefined)
            return this.error(forgescript_1.ErrorType.UnknownXName, "variable", variable);
        params.set(name.trim(), {
            type: type || type === forgescript_1.ArgType.URL ? type : undefined,
            // ForgeScript passes "" for an empty arg, which would count as false
            required: typeof required === "boolean" ? required : undefined,
            rest: rest ?? undefined,
            enum: values,
            default: init && new structures_1.Body(init),
        });
        return this.success(name);
    },
});
//# sourceMappingURL=param.js.map