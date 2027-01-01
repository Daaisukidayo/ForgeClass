import { ArgType, ErrorType, NativeFunction } from "@tryforge/forgescript"
import { CONSTRUCTOR } from "../../structures"
import { canReach, unreachable } from "../../functions/access"
import { runMethod } from "../../functions/run"

export default new NativeFunction({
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
            type: ArgType.String,
        },
        {
            name: "method",
            description: "The name of the static method to call",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "args",
            description: "The args to call the method with",
            rest: true,
            type: ArgType.String,
        },
    ],
    output: ArgType.Unknown,
    async execute(ctx, [name, method, args]) {
        const classes = ctx.client.classes

        const def = classes.get(name)
        if (!def) return this.error(ErrorType.UnknownXName, "class", name)

        if (method === CONSTRUCTOR) {
            return this.customError(
                "The constructor can only be called with $new, or with $super in the constructor of a child class"
            )
        }

        const member = classes.staticMethodOf(def, method)
        if (!member) {
            return this.customError(
                classes.findMethod(def, method)
                    ? `Method "${def.name}.${method}" is not static and must be called on an instance with $callMethod`
                    : `Class "${def.name}" has no static method "${method}"`
            )
        }
        if (!canReach(ctx, member)) return this.customError(unreachable(member, method))

        const rt = await runMethod(this, ctx, null, member, args)
        if (!rt.success) return rt

        return this.success(rt.value)
    },
})
