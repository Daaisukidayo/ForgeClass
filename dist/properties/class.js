"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readProperties = exports.ClassProperties = exports.ClassProperty = void 0;
const forgescript_1 = require("@tryforge/forgescript");
/**
 * The properties available through `$classInfo`.
 */
var ClassProperty;
(function (ClassProperty) {
    ClassProperty["name"] = "name";
    ClassProperty["parent"] = "parent";
    ClassProperty["children"] = "children";
    ClassProperty["fields"] = "fields";
    ClassProperty["methods"] = "methods";
    ClassProperty["staticFields"] = "staticFields";
    ClassProperty["staticMethods"] = "staticMethods";
})(ClassProperty || (exports.ClassProperty = ClassProperty = {}));
/**
 * The readers of the class properties. Only public members are returned, including inherited ones.
 */
exports.ClassProperties = (0, forgescript_1.defineProperties)({
    name: (x) => x?.def.name,
    parent: (x) => x?.def.parent,
    // Properties allows only primitive results, while $classInfo serializes the arrays itself
    children: (x) => x?.classes.childrenOf(x.def.name),
    fields: (x) => x?.classes.fieldNamesOf(x.def),
    methods: (x) => x?.classes.methodNamesOf(x.def),
    staticFields: (x) => x?.classes.staticFieldNamesOf(x.def),
    staticMethods: (x) => x?.classes.staticMethodNamesOf(x.def),
});
/**
 * Returns all properties of a class by name.
 * @param source The class with its manager.
 */
const readProperties = (source) => Object.fromEntries(Object.entries(exports.ClassProperties).map(([property, read]) => [property, read(source)]));
exports.readProperties = readProperties;
//# sourceMappingURL=class.js.map