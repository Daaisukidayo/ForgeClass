import { ForgeClient, ForgeExtension } from "@tryforge/forgescript"
import { ClassManager } from "../managers"
import { description, version } from "../../package.json"
import { join } from "node:path"

export class ForgeClass extends ForgeExtension {
    name = "ForgeClass"
    description = description
    version = version

    /** The class manager used by this extension, also available as `client.classes`. */
    public readonly classes = new ClassManager()

    /**
     * Returns the ForgeClass instance of a client. Throws if the extension is not loaded.
     * @param client The client to pull the extension from.
     */
    public static of(client: ForgeClient) {
        return client.getExtension(ForgeClass, true)
    }

    /**
     * Loads the functions and sets `client.classes`. ForgeScript calls it when the client is created.
     * @param client The client instance.
     */
    public init(client: ForgeClient) {
        this.load(join(__dirname, "..", "native"))
        client.classes = this.classes
    }
}

declare module "@tryforge/forgescript" {
    interface ForgeClient {
        classes: ClassManager
    }
}
