import { ArgType, NativeFunction } from "@tryforge/forgescript"
import { CLASS_KEY, isInstance } from "../../structures"

export default new NativeFunction({
    name: "$className",
    version: "1.0.0",
    description: "Returns the class name of an instance",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "variable",
            description: "The variable holding the instance",
            rest: false,
            required: true,
            type: ArgType.String,
        },
    ],
    output: ArgType.String,
    execute(ctx, [variable]) {
        const value = ctx.getEnvironmentKey(variable)
        if (!isInstance(value)) return this.customError(`Variable "${variable}" does not hold a class instance`)

        return this.success(value[CLASS_KEY])
    },
})
