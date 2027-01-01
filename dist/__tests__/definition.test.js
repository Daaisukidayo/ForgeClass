"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const harness_1 = require("./support/harness");
(0, node_test_1.beforeEach)(() => harness_1.bot.ext.classes.clear());
(0, node_test_1.describe)("ForgeClass", () => {
    (0, node_test_1.it)("has the name getExtension and requireExtensions look for", () => {
        strict_1.default.equal(harness_1.bot.ext.name, "ForgeClass");
    });
});
(0, node_test_1.describe)("$class", () => {
    (0, node_test_1.it)("registers a class with its fields and methods", async () => {
        await (0, harness_1.output)("$class[Player;$field[name]$field[hp;100]$constructor[$setField[this;name;$env[name]];name]$method[heal;ok]]");
        strict_1.default.equal(await (0, harness_1.output)("$classExists[Player]"), "true");
        strict_1.default.deepEqual(await (0, harness_1.json)("$classFields[Player]"), ["name", "hp"]);
        strict_1.default.deepEqual(await (0, harness_1.json)("$classMethods[Player]"), ["heal"], "the constructor is not a method to call");
        strict_1.default.equal(await (0, harness_1.output)("$classParent[Player]"), "");
    });
    (0, node_test_1.it)("outputs nothing of its body", async () => {
        strict_1.default.equal(await (0, harness_1.output)("$class[A;text $field[x] more]after"), "after");
    });
    (0, node_test_1.it)("replaces a class declared again under the same name", async () => {
        await (0, harness_1.output)("$class[A;$field[x]]$class[A;$field[y]]");
        strict_1.default.deepEqual(await (0, harness_1.json)("$classFields[A]"), ["y"]);
    });
    (0, node_test_1.it)("drops spaces and line breaks around names", async () => {
        await (0, harness_1.output)("$class[\n  Animal;\n  $method[name;$return[$env[a]-$env[b]];\n    a;\n    b\n  ]\n]" +
            "$class[ Dog ;$extends[ Animal ]]");
        strict_1.default.equal(await (0, harness_1.output)("$new[d;Dog]$callMethod[d;name;1;2]"), "1-2");
        strict_1.default.equal(await (0, harness_1.output)("$new[d; Dog ]$className[d]|$instanceOf[d; Animal]|$classExists[ Dog ]"), "Dog|true|true");
        strict_1.default.deepEqual(harness_1.bot.ext.classes.childrenOf("\n  Animal "), ["Dog"]);
        strict_1.default.equal(await (0, harness_1.output)("$deleteClass[ Dog ]|$classExists[Dog]"), "true|false");
        strict_1.default.match(await (0, harness_1.failure)("$class[ ;$field[x]]"), /\$class.*is missing argument.*name/);
    });
    for (const fn of ["$field[x]", "$method[m;code]", "$constructor[code]", "$extends[A]"]) {
        (0, node_test_1.it)(`refuses ${fn} outside $class`, async () => {
            strict_1.default.match(await (0, harness_1.failure)(fn), /can only be used inside \$class/);
        });
    }
    for (const [code, reason] of [
        ["$class[;$field[x]]", /Function.*\$class.*is missing argument.*name/],
        ["$class[A;$extends[ ]]", /Function.*\$extends.*is missing argument.*parent/],
        ["$class[A;$field[ ]]", /Function.*\$field.*is missing argument.*name/],
        ["$class[A;$method[ ;1]]", /Function.*\$method.*is missing argument.*name/],
    ]) {
        (0, node_test_1.it)(`refuses an empty name: ${code}`, async () => {
            strict_1.default.match(await (0, harness_1.failure)(code), reason);
        });
    }
    (0, node_test_1.it)("refuses a method without code, but takes empty code", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$class[A;$method[m]]"), /Function.*\$method.*is missing argument.*code/);
        strict_1.default.equal(await (0, harness_1.output)("$class[A;$method[m;]]$new[a;A]<$callMethod[a;m]>"), "<>");
    });
    for (const fn of [
        "$classFields[Nope]",
        "$classMethods[Nope]",
        "$classParent[Nope]",
        "$classInfo[Nope;name]",
        "$getStatic[Nope;x]",
        "$setStatic[Nope;x;1]",
        "$callStatic[Nope;m]",
    ]) {
        (0, node_test_1.it)(`refuses ${fn} for a class that isn't defined`, async () => {
            strict_1.default.match(await (0, harness_1.failure)(fn), /Unknown.*class.*with name.*Nope/);
        });
    }
    (0, node_test_1.it)("refuses a class inside a class", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$class[A;$class[B;$field[x]]]"), /Cannot declare class "B" inside class "A"/);
        strict_1.default.equal(await (0, harness_1.output)("$classExists[A]"), "false");
    });
    (0, node_test_1.it)("refuses $return in the class body", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$class[A;$return[x]]"), /Cannot use \$return in the body of class "A"/);
    });
});
(0, node_test_1.describe)("$classInfo", () => {
    (0, node_test_1.beforeEach)(() => (0, harness_1.output)("$class[Pet;$field[name]$field[private age]$field[#chip]$constructor[1]$method[speak;...]" +
        "$field[static count;0]$field[static max;9]$field[static #seed;1]$method[static make;1]$method[static #log;1]]" +
        "$class[Dog;$extends[Pet]$field[breed]$method[fetch;1]$field[private static max;3]]" +
        "$class[Cat;$extends[Pet]]"));
    (0, node_test_1.it)("returns a property, lists as JSON arrays", async () => {
        strict_1.default.equal(await (0, harness_1.output)("$classInfo[ Dog ;name]|$classInfo[Dog;parent]|$classInfo[Pet;parent]"), "Dog|Pet|");
        strict_1.default.deepEqual(await (0, harness_1.json)("$classInfo[Pet;children]"), ["Dog", "Cat"]);
        strict_1.default.deepEqual(await (0, harness_1.json)("$classInfo[Cat;children]"), []);
    });
    (0, node_test_1.it)("returns every property without one, with the public members only", async () => {
        const dog = {
            name: "Dog",
            parent: "Pet",
            children: [],
            fields: ["name", "breed"],
            methods: ["fetch", "speak"],
            staticFields: ["count"],
            staticMethods: ["make"],
        };
        strict_1.default.deepEqual(await (0, harness_1.json)("$classInfo[Dog]"), dog, "Dog's private max hides Pet's public one");
        strict_1.default.deepEqual(await (0, harness_1.json)("$classInfo[Pet;staticFields]"), ["count", "max"]);
    });
    for (const property of ["size", "constructor"]) {
        (0, node_test_1.it)(`refuses the property ${property}`, async () => {
            strict_1.default.match(await (0, harness_1.failure)(`$classInfo[Dog;${property}]`), /property.*is not of type.*Enum/);
        });
    }
});
(0, node_test_1.describe)("a class that can't be used", () => {
    const cases = [
        ["a field declared twice", "$field[x]$field[x]", /Cannot declare field "A\.x" twice/],
        ["a method declared twice", "$method[m;1]$method[m;2]", /Cannot declare method "A\.m" twice/],
        ["two constructors", "$constructor[1]$constructor[2]", /Cannot declare the constructor of class "A" twice/],
        [
            "a constructor through $method",
            "$method[constructor;1]",
            /The constructor can only be declared with \$constructor/,
        ],
        ["a field named __class", "$field[__class]", /holds the class name/],
        ["a field leading to the prototype", "$field[__proto__]", /leads to the prototype/],
        ["a parameter named this", "$method[m;1;this]", /Cannot use "this" as a param name/],
        ["a parameter named twice", "$method[m;1;a;a]", /Could not declare method "A\.m": Param "a" is declared twice/],
        ["a parent that isn't defined", "$extends[Nope]", /Class "A" extends unknown class "Nope"/],
        ["a class extending itself", "$extends[A]", /Class "A" cannot extend itself/],
        ["two parents", "$extends[B]$extends[C]", /Class "A" already extends class "B"/],
    ];
    for (const [what, body, reason] of cases) {
        (0, node_test_1.it)(`is refused for ${what}, and not registered`, async () => {
            await (0, harness_1.output)("$class[B;$field[b]]$class[C;$field[c]]");
            strict_1.default.match(await (0, harness_1.failure)(`$class[A;${body}]`), reason);
            strict_1.default.equal(await (0, harness_1.output)("$classExists[A]"), "false");
        });
    }
    (0, node_test_1.it)("keeps the old class when the new one would close a circle", async () => {
        await (0, harness_1.output)("$class[A;$field[a]]$class[B;$extends[A]]");
        strict_1.default.match(await (0, harness_1.failure)("$class[A;$extends[B]]"), /Classes extend each other in a circle: A → B → A/);
        strict_1.default.equal(await (0, harness_1.output)("$classParent[A]"), "");
        strict_1.default.deepEqual(await (0, harness_1.json)("$classFields[A]"), ["a"]);
    });
});
//# sourceMappingURL=definition.test.js.map