"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const structures_1 = require("../../structures");
const run_1 = require("../../functions/run");
exports.default = new forgescript_1.NativeFunction({
    name: "$class",
    version: "1.0.0",
    description: "Declares a class",
    unwrap: false,
    brackets: true,
    args: [
        {
            name: "name",
            description: "The name of the class",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "body",
            description: "The class body, with its fields, methods and constructor",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
    ],
    async execute(ctx) {
        const body = this.data.fields[1];
        const { args, return: rt } = await this["resolveMultipleArgs"](ctx, 0);
        if (!this["isValidReturnType"](rt))
            return rt;
        const def = new structures_1.ClassDefinition(args[0]);
        if (!def.name)
            return this.error(forgescript_1.ErrorType.MissingArg, this.data.name, "name");
        const outer = ctx.class;
        if (outer)
            return this.customError(`Cannot declare class "${def.name}" inside class "${outer.name}"`);
        let ran;
        ctx.class = def;
        try {
            ran = await this["resolveCode"](ctx, body);
        }
        finally {
            ctx.class = undefined;
        }
        const failure = (0, run_1.failureOf)(this, ran, `the body of class "${def.name}"`, false);
        if (failure)
            return failure;
        const defined = ctx.client.classes.define(def);
        if (!defined.ok)
            return this.customError(defined.reason);
        return this.success();
    },
});
//# sourceMappingURL=class.js.map