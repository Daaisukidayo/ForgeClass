"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const forgescript_1 = require("@tryforge/forgescript");
const node_test_1 = require("node:test");
const __1 = require("..");
const harness_1 = require("./support/harness");
(0, node_test_1.beforeEach)(() => harness_1.bot.ext.classes.clear());
(0, node_test_1.describe)("$param", () => {
    (0, node_test_1.it)("converts an arg to its type", async () => {
        await (0, harness_1.output)("$class[Calc;$method[double;$return[$math[$env[n]*2]];$param[n;Number]]]");
        strict_1.default.equal(await (0, harness_1.output)("$new[c;Calc]$callMethod[c;double;21]"), "42");
    });
    (0, node_test_1.it)("refuses an arg of the wrong type, as ForgeScript does", async () => {
        // ForgeScript throws a JavaScript error for a BigInt and accepts any text as a Date
        for (const type of ["Number", "BigInt", "Date"]) {
            await (0, harness_1.output)(`$class[Calc;$method[double;$return[$math[$env[n]*2]];$param[n;${type}]]]`);
            strict_1.default.match(await (0, harness_1.failure)("$new[c;Calc]$callMethod[c;double;abc]"), new RegExp(`abc.*for argument.*n.*is not of type.*${type}`));
        }
    });
    (0, node_test_1.it)("hands the method what the type gives", async () => {
        await (0, harness_1.output)(`$class[Box;$method[get;$return[$env[data;a]];$param[data;Json]]]`);
        strict_1.default.equal(await (0, harness_1.output)(`$new[b;Box]$callMethod[b;get;{"a":5}]`), "5");
    });
    for (const [type, value] of [
        ["Date", "2027-01-01T00:00:00.000Z"],
        ["BigInt", "12345678901234567890"],
    ]) {
        (0, node_test_1.it)(`takes a ${type} back from the field it was saved in`, async () => {
            await (0, harness_1.output)(`$class[Box;$field[v]$method[save;$setField[this;v;$env[v]];$param[v;${type}]]]`);
            const code = `$new[b;Box]$callMethod[b;save;${value}]$callMethod[b;save;$getField[b;v]]$getField[b;v]`;
            strict_1.default.equal(await (0, harness_1.output)(code), value);
        });
    }
    (0, node_test_1.it)("leaves params without $param as text", async () => {
        await (0, harness_1.output)("$class[M;$method[m;$return[$env[a]/$env[b]];a;$param[b;Number]]]");
        strict_1.default.equal(await (0, harness_1.output)("$new[m;M]$callMethod[m;m;007;007]"), "007/7");
    });
    (0, node_test_1.it)("is a String without a type", async () => {
        await (0, harness_1.output)("$class[M;$method[m;$return[$env[a]|$env[b]];$param[a];$param[b;;false]]]");
        strict_1.default.equal(await (0, harness_1.output)("$new[m;M]$callMethod[m;m;007]"), "007|");
    });
    (0, node_test_1.it)("keeps its type on a line of its own", async () => {
        await (0, harness_1.output)("$class[M;$method[m;$return[$env[a]/$env[b]];\n    $param[a;Number];\n    b\n]]");
        strict_1.default.equal(await (0, harness_1.output)("$new[m;M]$callMethod[m;m;007;007]"), "7/007");
    });
    (0, node_test_1.it)("takes an optional arg, or none", async () => {
        await (0, harness_1.output)("$class[G;$method[greet;$return[Hi$if[$env[name]!=; $env[name]]];$param[name;String;false]]]");
        strict_1.default.equal(await (0, harness_1.output)("$new[g;G]$callMethod[g;greet]|$callMethod[g;greet;Ann]"), "Hi|Hi Ann");
        strict_1.default.match(await (0, harness_1.failure)("$new[g;G]$callMethod[g;greet;a;b]"), /Calling method "G\.greet" requires at most 1 argument, received 2/);
    });
    (0, node_test_1.it)("gives nothing for an empty optional arg, like for an omitted one", async () => {
        for (const type of ["String", "Number", "Date", "BigInt", "User", "Instance", "Enum"]) {
            const param = `$param[x;${type};false${type === "Enum" ? ";;sides" : ""}]`;
            const code = `$class[A;$method[m;<$env[x]>;${param}]]$new[a;A]$callMethod[a;m]$callMethod[a;m;]`;
            strict_1.default.equal(await (0, harness_1.output)(code, { sides: ["buy", "sell"] }), "<><>", type);
        }
    });
    (0, node_test_1.it)("gathers the rest into an array", async () => {
        await (0, harness_1.output)("$class[R;" +
            "$method[nums;$return[$env[nums]];$param[nums;Number;true;true]]" +
            "$method[tags;$return[$env[tags]];$param[tags;String;false;true]]]");
        strict_1.default.deepEqual(await (0, harness_1.json)("$new[r;R]$callMethod[r;nums;1;2;3]"), [1, 2, 3]);
        strict_1.default.deepEqual(await (0, harness_1.json)("$new[r;R]$callMethod[r;tags]"), []);
        strict_1.default.match(await (0, harness_1.failure)("$new[r;R]$callMethod[r;nums]"), /Calling method "R\.nums" requires at least 1 argument, received 0/);
    });
    (0, node_test_1.it)("types the constructor's params too", async () => {
        await (0, harness_1.output)("$class[P;$field[age]$constructor[$setField[this;age;$env[age]];$param[age;Number]]]");
        strict_1.default.equal(await (0, harness_1.output)("$new[p;P;5]$getField[p;age]"), "5");
        strict_1.default.match(await (0, harness_1.failure)("$new[p;P;old]"), /old.*for argument.*age.*is not of type.*Number/);
    });
    for (const code of [
        "$param[x;Number]",
        "$class[A;$param[x;Number]]",
        "$class[A;$method[m;$param[x;Number]]]$new[a;A]$callMethod[a;m]",
    ]) {
        (0, node_test_1.it)(`is refused outside the params: ${code}`, async () => {
            strict_1.default.match(await (0, harness_1.failure)(code), /\$param can only be used in the params of \$method or \$constructor/);
        });
    }
    (0, node_test_1.it)("refuses a type that doesn't exist", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$class[A;$method[m;1;$param[x;Numbr]]]"), /Numbr.*is not of type.*Enum/);
    });
    (0, node_test_1.it)("is required when that arg is left empty", async () => {
        await (0, harness_1.output)("$class[A;$method[m;1;$param[n;Number;;true]]]");
        strict_1.default.match(await (0, harness_1.failure)("$new[a;A]$callMethod[a;m]"), /Calling method "A\.m" requires at least 1 argument, received 0/);
    });
    (0, node_test_1.it)("refuses a rest param before the last, and a required one after an optional", async () => {
        strict_1.default.match(await (0, harness_1.failure)("$class[A;$method[m;1;$param[a;String;true;true];b]]"), /Param "a" cannot be rest because it is not the last one/);
        strict_1.default.match(await (0, harness_1.failure)("$class[A;$method[m;1;$param[a;Number;false];b]]"), /Required param "b" cannot follow an optional one/);
    });
});
(0, node_test_1.describe)("$param with Instance", () => {
    (0, node_test_1.beforeEach)(() => (0, harness_1.output)("$class[Fighter;$field[name]$field[hp;10]" +
        "$constructor[$setField[this;name;$env[name]];name]" +
        "$method[hit;$setField[this;hp;$math[$getField[this;hp]-3]]$return[$getField[by;name] hits $getField[this;name]];" +
        "$param[by;Instance]]" +
        "$method[attack;$return[$callMethod[target;hit;this]];$param[target;Instance]]]"));
    const NEW = "$new[hero;Fighter;Ann]$new[target;Fighter;Orc]";
    (0, node_test_1.it)("takes the instance itself, whatever its variable is called", async () => {
        strict_1.default.equal(await (0, harness_1.output)(`${NEW}$callMethod[hero;attack;target]|$getField[target;hp]|$getField[hero;hp]`), "Ann hits Orc|7|10");
        strict_1.default.equal(await (0, harness_1.output)(`${NEW}$callMethod[target;attack;hero]|$getField[hero;hp]`), "Orc hits Ann|7");
    });
    (0, node_test_1.it)("refuses a variable without one", async () => {
        strict_1.default.match(await (0, harness_1.failure)(`${NEW}$callMethod[hero;attack;nope]`), /Variable "nope" does not hold a class instance/);
    });
    (0, node_test_1.it)("takes several, or none", async () => {
        await (0, harness_1.output)("$class[Healer;" +
            "$method[all;$arrayForEach[team;one;$setField[one;hp;99]];$param[team;Instance;false;true]]" +
            "$method[one;$return[$isInstance[target]];$param[target;Instance;false]]]");
        strict_1.default.equal(await (0, harness_1.output)(`${NEW}$new[h;Healer]$callMethod[h;all;hero;target]$getField[hero;hp] $getField[target;hp]`), "99 99");
        strict_1.default.equal(await (0, harness_1.output)(`${NEW}$new[h;Healer]$callMethod[h;all]$callMethod[h;one] $callMethod[h;one;] $callMethod[h;one;hero]`), "false false true", "the caller's target isn't taken for a missing one");
    });
});
(0, node_test_1.describe)("$param with a default", () => {
    (0, node_test_1.it)("uses it when the arg is left out or empty", async () => {
        await (0, harness_1.output)("$class[G;$method[greet;$return[$env[name] $env[n]];$param[name;String;;;;Ann];$param[n;Number;;;;$math[1+1]]]]");
        strict_1.default.equal(await (0, harness_1.output)("$new[g;G]$callMethod[g;greet]|$callMethod[g;greet;Bob]|$callMethod[g;greet;;5]"), "Ann 2|Bob 2|Ann 5");
        await (0, harness_1.output)("$class[P;$field[hp]$constructor[$setField[this;hp;$env[hp]];$param[hp;Number;;;;100]]]");
        strict_1.default.equal(await (0, harness_1.output)("$new[a;P]$new[b;P;7]$getField[a;hp] $getField[b;hp]"), "100 7");
    });
    (0, node_test_1.it)("runs it on every call, as code of the method", async () => {
        await (0, harness_1.output)("$class[C;$field[private n;0]" +
            "$method[next;$return[$env[id]/$env[twice]];" +
            "$param[id;Number;;;;$setField[this;n;$math[$getField[this;n]+1]]$getField[this;n]];" +
            "$param[twice;Number;;;;$math[$env[id]*2]]]]");
        strict_1.default.equal(await (0, harness_1.output)("$new[c;C]$callMethod[c;next]|$callMethod[c;next]|$callMethod[c;next;7]"), "1/2|2/4|7/14");
    });
    (0, node_test_1.it)("keeps the caller's variables out of the params that come after it", async () => {
        await (0, harness_1.output)("$class[C;$method[m;$return[$env[a]];$param[a;String;;;;<$env[b]>];$param[b;String;false]]]");
        strict_1.default.equal(await (0, harness_1.output)(`$new[c;C]$jsonLoad[b;{"x":1}]$callMethod[c;m]`), "<>");
    });
    (0, node_test_1.it)("gives nothing when it is empty", async () => {
        for (const type of ["Number;;;", "Enum;;;sides"]) {
            const code = `$class[A;$method[m;<$env[x]>;$param[x;${type};$get[none]]]]$new[a;A]$callMethod[a;m]`;
            strict_1.default.equal(await (0, harness_1.output)(code, { sides: ["buy", "sell"] }), "<>", type);
        }
    });
    (0, node_test_1.it)("checks its type, and refuses $return in it", async () => {
        await (0, harness_1.output)("$class[C;$method[m;1;$param[n;Number;;;;abc]]$method[r;1;$param[n;Number;;;;$return[1]]]]");
        strict_1.default.match(await (0, harness_1.failure)("$new[c;C]$callMethod[c;m]"), /abc.*for argument.*n.*is not of type.*Number/);
        strict_1.default.match(await (0, harness_1.failure)("$new[c;C]$callMethod[c;r]"), /Cannot use \$return in the default of param "n" of method "C\.r"/);
    });
    for (const [what, params, reason] of [
        ["a required param", "$param[a;String;true;;;x]", /Param "a" has a default and cannot be required/],
        ["a rest param", "$param[a;String;;true;;x]", /Rest param "a" cannot have a default/],
        ["one before a required param", "$param[a;String;;;;x];b", /Required param "b" cannot follow an optional one/],
    ]) {
        (0, node_test_1.it)(`refuses it on ${what}`, async () => {
            strict_1.default.match(await (0, harness_1.failure)(`$class[A;$method[m;1;${params}]]`), reason);
        });
    }
});
(0, node_test_1.describe)("$param with Enum", () => {
    const list = "$arrayLoad[sides;,;buy,sell]";
    (0, node_test_1.it)("takes only the values of the array in the variable", async () => {
        await (0, harness_1.output)(`${list}$class[Shop;$method[trade;$return[$env[side]];$param[side;Enum;;;sides]]]`);
        strict_1.default.equal(await (0, harness_1.output)("$new[s;Shop]$callMethod[s;trade;sell]"), "sell", "the variable isn't needed anymore");
        for (const side of ["hold", "", "constructor"]) {
            strict_1.default.match(await (0, harness_1.failure)(`$new[s;Shop]$callMethod[s;trade;${side}]`), new RegExp(`"${side}" for argument "side" of method "Shop\\.trade" must be one of: buy, sell`));
        }
    });
    (0, node_test_1.it)("gives the value of a key when the variable holds an object", async () => {
        const env = { sides: { buy: 1, sell: -1 } };
        await (0, harness_1.output)("$class[Shop;$method[trade;$return[$env[side]];$param[side;Enum;;;sides;buy]]]", env);
        strict_1.default.equal(await (0, harness_1.output)("$new[s;Shop]$callMethod[s;trade;sell]|$callMethod[s;trade]"), "-1|1");
    });
    (0, node_test_1.it)("checks a default, and every arg of a rest param", async () => {
        await (0, harness_1.output)(`${list}$class[Shop;$method[one;1;$param[side;Enum;;;sides;hold]]` +
            "$method[all;$return[$arrayJoin[side;+]];$param[side;Enum;false;true;sides]]" +
            "$method[maybe;<$env[side]>;$param[side;Enum;false;;sides]]]");
        strict_1.default.match(await (0, harness_1.failure)("$new[s;Shop]$callMethod[s;one]"), /"hold" for argument "side" of method "Shop\.one" must be one of: buy, sell/);
        strict_1.default.equal(await (0, harness_1.output)("$new[s;Shop]$callMethod[s;all;buy;sell]|$callMethod[s;maybe]"), "buy+sell|<>");
        strict_1.default.match(await (0, harness_1.failure)("$new[s;Shop]$callMethod[s;all;buy;x]"), /"x" for argument "side" of method "Shop\.all" must be one of: buy, sell/);
    });
    for (const [what, param, reason] of [
        ["an Enum without values", "Enum", /Param "x" is of type Enum but has no enum/],
        ["values with another type", "Number;;;sides", /Param "x" has an enum, so its type must be Enum/],
        ["a variable that doesn't exist", "Enum;;;nope", /Unknown.*variable.*with name.*nope/],
        ["an empty array", "Enum;;;empty", /The enum of param "x" must be an array or object of strings/],
        ["text", "Enum;;;text", /The enum of param "x" must be an array or object of strings/],
        ["objects as values", "Enum;;;deep", /The enum of param "x" must be an array or object of strings/],
        ["an array with empty items", "Enum;;;holes", /The enum of param "x" must be an array or object of strings/],
    ]) {
        (0, node_test_1.it)(`refuses ${what}`, async () => {
            const holes = Object.assign([], { 2: "buy" });
            const env = { sides: ["buy"], empty: [], text: "buy", deep: [{}], holes };
            strict_1.default.match(await (0, harness_1.failure)(`$class[A;$method[m;1;$param[x;${param}]]]`, env), reason);
        });
    }
});
(0, node_test_1.describe)("typed params in class files", () => {
    (0, node_test_1.it)("are written as in ForgeScript's own functions", async () => {
        harness_1.bot.ext.classes.add({
            name: "Calc",
            methods: {
                double: { params: [{ name: "n", type: "Number" }], code: "$return[$math[$env[n]*2]]" },
                mix: {
                    params: ["a", { name: "b", type: forgescript_1.ArgType.Number, required: false }],
                    code: "$return[$env[a]/$env[b]]",
                },
            },
        });
        strict_1.default.equal(await (0, harness_1.output)("$new[c;Calc]$callMethod[c;double;21]"), "42");
        strict_1.default.equal(await (0, harness_1.output)("$new[c;Calc]$callMethod[c;mix;x]|$callMethod[c;mix;x;3]"), "x/|x/3");
    });
    (0, node_test_1.it)("type the constructor's params too", async () => {
        harness_1.bot.ext.classes.add({
            name: "Age",
            fields: { years: 0 },
            methods: {
                constructor: {
                    params: [
                        { name: "years", type: __1.ParamType.Number },
                        { name: "unit", type: "String", required: false },
                    ],
                    code: "$setField[this;years;$env[years]]",
                },
            },
        });
        strict_1.default.equal(await (0, harness_1.output)("$new[a;Age;4]$getField[a;years]"), "4");
        strict_1.default.match(await (0, harness_1.failure)("$new[a;Age;old]"), /old.*for argument.*years.*is not of type.*Number/);
    });
    (0, node_test_1.it)("take a ParamType, which is ForgeScript's arg types and Instance", async () => {
        harness_1.bot.ext.classes.add({
            name: "Box",
            methods: { get: { params: [{ name: "data", type: __1.ParamType.Json }], code: "$return[$env[data;a]]" } },
        });
        strict_1.default.equal(await (0, harness_1.output)(`$new[b;Box]$callMethod[b;get;{"a":5}]`), "5");
        strict_1.default.equal(__1.ParamType.Number, forgescript_1.ArgType.Number);
        strict_1.default.ok(!(__1.ParamType.Instance in forgescript_1.ArgType), "Instance is ForgeClass's own");
    });
    (0, node_test_1.it)("take Instance and defaults", async () => {
        harness_1.bot.ext.classes.add({
            name: "Box",
            fields: { size: 2 },
            methods: {
                fit: {
                    params: [
                        { name: "other", type: __1.ParamType.Instance },
                        { name: "extra", type: "Number", default: 3 },
                        { name: "tags", type: "Json", default: ["new", "$math[1+$getField[this;size]]"] },
                    ],
                    code: "$return[$math[$getField[other;size]+$env[extra]] $env[tags;1]]",
                },
                same: { params: [{ name: "with", type: "Instance", default: "this" }], code: "$getField[with;size]" },
            },
        });
        strict_1.default.equal(await (0, harness_1.output)("$new[a;Box]$new[b;Box]$setField[b;size;10]$callMethod[a;fit;b]"), "13 3");
        strict_1.default.equal(await (0, harness_1.output)("$new[a;Box]$callMethod[a;same]"), "2");
        strict_1.default.throws(() => harness_1.bot.ext.classes.add({
            name: "A",
            methods: { m: { params: [{ name: "n", default: (() => 1) }], code: "1" } },
        }), /Could not declare method "A\.m": Param "n" can only default to strings, numbers, booleans, null, arrays and objects/);
    });
    (0, node_test_1.it)("take the values of an Enum as an array or object", async () => {
        harness_1.bot.ext.classes.add({
            name: "Shop",
            methods: {
                trade: {
                    params: [
                        { name: "side", type: "Enum", enum: ["buy", "sell"] },
                        { name: "speed", type: __1.ParamType.Enum, enum: { slow: 1, fast: 5 }, default: "slow" },
                    ],
                    code: "$return[$env[side] $env[speed]]",
                },
            },
        });
        strict_1.default.equal(await (0, harness_1.output)("$new[s;Shop]$callMethod[s;trade;buy]|$callMethod[s;trade;sell;fast]"), "buy 1|sell 5");
        strict_1.default.match(await (0, harness_1.failure)("$new[s;Shop]$callMethod[s;trade;hold]"), /"hold" for argument "side" of method "Shop\.trade" must be one of: buy, sell/);
    });
    (0, node_test_1.it)("refuse a type that doesn't exist, and an Enum without values", () => {
        strict_1.default.throws(() => harness_1.bot.ext.classes.add({
            name: "A",
            methods: { m: { params: [{ name: "n", type: "Enum" }], code: "1" } },
        }), /Param "n" is of type Enum but has no enum/);
        strict_1.default.throws(() => harness_1.bot.ext.classes.add({
            name: "A",
            methods: { m: { params: [{ name: "n", type: "Numbr" }], code: "1" } },
        }), /Unknown type "Numbr" for param "n"/);
    });
});
//# sourceMappingURL=params.test.js.map