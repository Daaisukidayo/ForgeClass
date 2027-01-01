import { ArgType, ErrorType, NativeFunction } from "@tryforge/forgescript"
import { ClassProperties, ClassProperty, readProperties } from "../../properties/class"

export default new NativeFunction({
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
            type: ArgType.String,
        },
        {
            name: "property",
            description: "The property to return, leave empty to return all properties as a JSON object",
            rest: false,
            type: ArgType.Enum,
            enum: ClassProperty,
            check: (property: ClassProperty) => Object.hasOwn(ClassProperties, property),
        },
    ],
    output: [ArgType.Json, ArgType.Unknown],
    execute(ctx, [name, property]) {
        const classes = ctx.client.classes

        const def = classes.get(name)
        if (!def) return this.error(ErrorType.UnknownXName, "class", name)

        if (!property) return this.successJSON(readProperties({ classes, def }))

        const value = ClassProperties[property]({ classes, def })
        return value === null ? this.success() : this.successJSON(value)
    },
})
