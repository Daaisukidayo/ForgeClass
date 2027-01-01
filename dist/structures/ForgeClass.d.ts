import { ForgeClient, ForgeExtension } from "@tryforge/forgescript";
import { ClassManager } from "../managers";
export declare class ForgeClass extends ForgeExtension {
    name: string;
    description: string;
    version: string;
    /** The class manager used by this extension, also available as `client.classes`. */
    readonly classes: ClassManager;
    /**
     * Returns the ForgeClass instance of a client. Throws if the extension is not loaded.
     * @param client The client to pull the extension from.
     */
    static of(client: ForgeClient): ForgeClass;
    /**
     * Loads the functions and sets `client.classes`. ForgeScript calls it when the client is created.
     * @param client The client instance.
     */
    init(client: ForgeClient): void;
}
declare module "@tryforge/forgescript" {
    interface ForgeClient {
        classes: ClassManager;
    }
}
//# sourceMappingURL=ForgeClass.d.ts.map