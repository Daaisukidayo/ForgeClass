import { NativeFunction } from "@tryforge/forgescript"

export default new NativeFunction({
    name: "$reloadClasses",
    version: "1.3.0",
    description: "Reloads all class files",
    unwrap: false,
    execute(ctx) {
        try {
            ctx.client.classes.reload()
        } catch (err) {
            ctx.noop(err)
        }

        return this.success()
    },
})
