"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const class_1 = require("../../properties/class");
exports.default = new forgescript_1.NativeFunction({
    name: "$classInfo",
    version: "1.3.0",
    description: "Returns a class or a property of it",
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
            name: "property",
            description: "The property to return, leave empty to return all properties as a JSON object",
            rest: false,
            type: forgescript_1.ArgType.Enum,
            enum: class_1.ClassProperty,
            check: (property) => Object.hasOwn(class_1.ClassProperties, property),
        },
    ],
    output: [forgescript_1.ArgType.Json, forgescript_1.ArgType.Unknown],
    execute(ctx, [name, property]) {
        const classes = ctx.client.classes;
        const def = classes.get(name);
        if (!def)
            return this.error(forgescript_1.ErrorType.UnknownXName, "class", name);
        if (!property)
            return this.successJSON((0, class_1.readProperties)({ classes, def }));
        const value = class_1.ClassProperties[property]({ classes, def });
        return value === null ? this.success() : this.successJSON(value);
    },
});
//# sourceMappingURL=classInfo.js.map