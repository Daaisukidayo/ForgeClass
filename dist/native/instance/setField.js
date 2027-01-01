"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const structures_1 = require("../../structures");
const access_1 = require("../../functions/access");
const hidden_1 = require("../../functions/hidden");
const lookup_1 = require("../../functions/lookup");
const nested_1 = require("../../functions/nested");
const run_1 = require("../../functions/run");
const value_1 = require("../../functions/value");
exports.default = new forgescript_1.NativeFunction({
    name: "$setField",
    version: "1.0.0",
    description: "Sets a field of an instance",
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
            name: "field",
            description: "The name of the field to set",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "keys;value",
            description: "The keys to traverse inside the field, with the new value at the end",
            rest: true,
            required: true,
            type: forgescript_1.ArgType.String,
        },
    ],
    async execute(ctx, [variable, name, args]) {
        const found = (0, lookup_1.instanceIn)(ctx, variable);
        if (!found.ok)
            return this.customError(found.reason);
        const { instance, def } = found.value;
        if (name === structures_1.CLASS_KEY)
            return this.customError(`Cannot change field "${structures_1.CLASS_KEY}" because it holds the class name`);
        const field = (0, access_1.reachField)(ctx, def, name);
        if (!field.ok)
            return this.customError(field.reason);
        const { owner, readonly } = field.value;
        if (readonly && !(0, access_1.canWrite)(ctx, instance))
            return this.customError(`Field "${owner.name}.${name}" is readonly`);
        const value = (0, value_1.parseValue)(args.at(-1));
        const keys = args.slice(0, -1);
        if (keys.length) {
            const rt = await (0, run_1.fieldValue)(this, ctx, found.value, name, owner);
            if (!rt.success)
                return rt;
            const set = (0, nested_1.setAt)(rt.value, keys, value, `${owner.name}.${name}`);
            return set.ok ? this.success() : this.customError(set.reason);
        }
        if ((0, structures_1.isHidden)(name))
            ctx.client.classes.hiddenOf(instance).set((0, hidden_1.slotOf)(owner, name), value);
        else
            (0, run_1.holderOf)(instance, name)[name] = value;
        return this.success();
    },
});
//# sourceMappingURL=setField.js.map