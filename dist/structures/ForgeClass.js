"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ForgeClass = void 0;
const forgescript_1 = require("@tryforge/forgescript");
const managers_1 = require("../managers");
const package_json_1 = require("../../package.json");
const node_path_1 = require("node:path");
class ForgeClass extends forgescript_1.ForgeExtension {
    name = "ForgeClass";
    description = package_json_1.description;
    version = package_json_1.version;
    /** The class manager used by this extension, also available as `client.classes`. */
    classes = new managers_1.ClassManager();
    /**
     * Returns the ForgeClass instance of a client. Throws if the extension is not loaded.
     * @param client The client to pull the extension from.
     */
    static of(client) {
        return client.getExtension(ForgeClass, true);
    }
    /**
     * Loads the functions and sets `client.classes`. ForgeScript calls it when the client is created.
     * @param client The client instance.
     */
    init(client) {
        this.load((0, node_path_1.join)(__dirname, "..", "native"));
        client.classes = this.classes;
    }
}
exports.ForgeClass = ForgeClass;
//# sourceMappingURL=ForgeClass.js.map