"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ForgeClassBuilder = exports.CustomClass = void 0;
/**
 * The description of a class for class files and `client.classes.add()`, similar to `ForgeFunction` for functions.
 */
class CustomClass {
    data;
    /**
     * Creates a new custom class.
     * @param data The data of the class.
     */
    constructor(data) {
        this.data = data;
    }
}
exports.CustomClass = CustomClass;
exports.ForgeClassBuilder = CustomClass;
//# sourceMappingURL=CustomClass.js.map