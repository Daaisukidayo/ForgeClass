import assert from "node:assert/strict"
import { ArgType } from "@tryforge/forgescript"
import { beforeEach, describe, it } from "node:test"
import { ParamType } from ".."
import { bot, failure, json, output } from "./support/harness"

beforeEach(() => bot.ext.classes.clear())

describe("$param", () => {
    it("converts an arg to its type", async () => {
        await output("$class[Calc;$method[double;$return[$math[$env[n]*2]];$param[n;Number]]]")
        assert.equal(await output("$new[c;Calc]$callMethod[c;double;21]"), "42")
    })

    it("refuses an arg of the wrong type, as ForgeScript does", async () => {
        // ForgeScript throws a JavaScript error for a BigInt and accepts any text as a Date
        for (const type of ["Number", "BigInt", "Date"]) {
            await output(`$class[Calc;$method[double;$return[$math[$env[n]*2]];$param[n;${type}]]]`)
            assert.match(
                await failure("$new[c;Calc]$callMethod[c;double;abc]"),
                new RegExp(`abc.*for argument.*n.*is not of type.*${type}`)
            )
        }
    })

    it("hands the method what the type gives", async () => {
        await output(`$class[Box;$method[get;$return[$env[data;a]];$param[data;Json]]]`)
        assert.equal(await output(`$new[b;Box]$callMethod[b;get;{"a":5}]`), "5")
    })

    for (const [type, value] of [
        ["Date", "2027-01-01T00:00:00.000Z"],
        ["BigInt", "12345678901234567890"],
    ]) {
        it(`takes a ${type} back from the field it was saved in`, async () => {
            await output(`$class[Box;$field[v]$method[save;$setField[this;v;$env[v]];$param[v;${type}]]]`)

            const code = `$new[b;Box]$callMethod[b;save;${value}]$callMethod[b;save;$getField[b;v]]$getField[b;v]`
            assert.equal(await output(code), value)
        })
    }

    it("leaves params without $param as text", async () => {
        await output("$class[M;$method[m;$return[$env[a]/$env[b]];a;$param[b;Number]]]")
        assert.equal(await output("$new[m;M]$callMethod[m;m;007;007]"), "007/7")
    })

    it("is a String without a type", async () => {
        await output("$class[M;$method[m;$return[$env[a]|$env[b]];$param[a];$param[b;;false]]]")
        assert.equal(await output("$new[m;M]$callMethod[m;m;007]"), "007|")
    })

    it("keeps its type on a line of its own", async () => {
        await output("$class[M;$method[m;$return[$env[a]/$env[b]];\n    $param[a;Number];\n    b\n]]")
        assert.equal(await output("$new[m;M]$callMethod[m;m;007;007]"), "7/007")
    })

    it("takes an optional arg, or none", async () => {
        await output("$class[G;$method[greet;$return[Hi$if[$env[name]!=; $env[name]]];$param[name;String;false]]]")

        assert.equal(await output("$new[g;G]$callMethod[g;greet]|$callMethod[g;greet;Ann]"), "Hi|Hi Ann")
        assert.match(
            await failure("$new[g;G]$callMethod[g;greet;a;b]"),
            /Calling method "G\.greet" requires at most 1 argument, received 2/
        )
    })

    it("gives nothing for an empty optional arg, like for an omitted one", async () => {
        for (const type of ["String", "Number", "Date", "BigInt", "User", "Instance", "Enum"]) {
            const param = `$param[x;${type};false${type === "Enum" ? ";;sides" : ""}]`
            const code = `$class[A;$method[m;<$env[x]>;${param}]]$new[a;A]$callMethod[a;m]$callMethod[a;m;]`
            assert.equal(await output(code, { sides: ["buy", "sell"] }), "<><>", type)
        }
    })

    it("gathers the rest into an array", async () => {
        await output(
            "$class[R;" +
                "$method[nums;$return[$env[nums]];$param[nums;Number;true;true]]" +
                "$method[tags;$return[$env[tags]];$param[tags;String;false;true]]]"
        )

        assert.deepEqual(await json("$new[r;R]$callMethod[r;nums;1;2;3]"), [1, 2, 3])
        assert.deepEqual(await json("$new[r;R]$callMethod[r;tags]"), [])
        assert.match(
            await failure("$new[r;R]$callMethod[r;nums]"),
            /Calling method "R\.nums" requires at least 1 argument, received 0/
        )
    })

    it("types the constructor's params too", async () => {
        await output("$class[P;$field[age]$constructor[$setField[this;age;$env[age]];$param[age;Number]]]")

        assert.equal(await output("$new[p;P;5]$getField[p;age]"), "5")
        assert.match(await failure("$new[p;P;old]"), /old.*for argument.*age.*is not of type.*Number/)
    })

    for (const code of [
        "$param[x;Number]",
        "$class[A;$param[x;Number]]",
        "$class[A;$method[m;$param[x;Number]]]$new[a;A]$callMethod[a;m]",
    ]) {
        it(`is refused outside the params: ${code}`, async () => {
            assert.match(await failure(code), /\$param can only be used in the params of \$method or \$constructor/)
        })
    }

    it("refuses a type that doesn't exist", async () => {
        assert.match(await failure("$class[A;$method[m;1;$param[x;Numbr]]]"), /Numbr.*is not of type.*Enum/)
    })

    it("is required when that arg is left empty", async () => {
        await output("$class[A;$method[m;1;$param[n;Number;;true]]]")
        assert.match(
            await failure("$new[a;A]$callMethod[a;m]"),
            /Calling method "A\.m" requires at least 1 argument, received 0/
        )
    })

    it("refuses a rest param before the last, and a required one after an optional", async () => {
        assert.match(
            await failure("$class[A;$method[m;1;$param[a;String;true;true];b]]"),
            /Param "a" cannot be rest because it is not the last one/
        )
        assert.match(
            await failure("$class[A;$method[m;1;$param[a;Number;false];b]]"),
            /Required param "b" cannot follow an optional one/
        )
    })
})

describe("$param with Instance", () => {
    beforeEach(() =>
        output(
            "$class[Fighter;$field[name]$field[hp;10]" +
                "$constructor[$setField[this;name;$env[name]];name]" +
                "$method[hit;$setField[this;hp;$math[$getField[this;hp]-3]]$return[$getField[by;name] hits $getField[this;name]];" +
                "$param[by;Instance]]" +
                "$method[attack;$return[$callMethod[target;hit;this]];$param[target;Instance]]]"
        )
    )

    const NEW = "$new[hero;Fighter;Ann]$new[target;Fighter;Orc]"

    it("takes the instance itself, whatever its variable is called", async () => {
        assert.equal(
            await output(`${NEW}$callMethod[hero;attack;target]|$getField[target;hp]|$getField[hero;hp]`),
            "Ann hits Orc|7|10"
        )
        assert.equal(await output(`${NEW}$callMethod[target;attack;hero]|$getField[hero;hp]`), "Orc hits Ann|7")
    })

    it("refuses a variable without one", async () => {
        assert.match(
            await failure(`${NEW}$callMethod[hero;attack;nope]`),
            /Variable "nope" does not hold a class instance/
        )
    })

    it("takes several, or none", async () => {
        await output(
            "$class[Healer;" +
                "$method[all;$arrayForEach[team;one;$setField[one;hp;99]];$param[team;Instance;false;true]]" +
                "$method[one;$return[$isInstance[target]];$param[target;Instance;false]]]"
        )

        assert.equal(
            await output(`${NEW}$new[h;Healer]$callMethod[h;all;hero;target]$getField[hero;hp] $getField[target;hp]`),
            "99 99"
        )
        assert.equal(
            await output(
                `${NEW}$new[h;Healer]$callMethod[h;all]$callMethod[h;one] $callMethod[h;one;] $callMethod[h;one;hero]`
            ),
            "false false true",
            "the caller's target isn't taken for a missing one"
        )
    })
})

describe("$param with a default", () => {
    it("uses it when the arg is left out or empty", async () => {
        await output(
            "$class[G;$method[greet;$return[$env[name] $env[n]];$param[name;String;;;;Ann];$param[n;Number;;;;$math[1+1]]]]"
        )

        assert.equal(
            await output("$new[g;G]$callMethod[g;greet]|$callMethod[g;greet;Bob]|$callMethod[g;greet;;5]"),
            "Ann 2|Bob 2|Ann 5"
        )

        await output("$class[P;$field[hp]$constructor[$setField[this;hp;$env[hp]];$param[hp;Number;;;;100]]]")
        assert.equal(await output("$new[a;P]$new[b;P;7]$getField[a;hp] $getField[b;hp]"), "100 7")
    })

    it("runs it on every call, as code of the method", async () => {
        await output(
            "$class[C;$field[private n;0]" +
                "$method[next;$return[$env[id]/$env[twice]];" +
                "$param[id;Number;;;;$setField[this;n;$math[$getField[this;n]+1]]$getField[this;n]];" +
                "$param[twice;Number;;;;$math[$env[id]*2]]]]"
        )

        assert.equal(
            await output("$new[c;C]$callMethod[c;next]|$callMethod[c;next]|$callMethod[c;next;7]"),
            "1/2|2/4|7/14"
        )
    })

    it("keeps the caller's variables out of the params that come after it", async () => {
        await output("$class[C;$method[m;$return[$env[a]];$param[a;String;;;;<$env[b]>];$param[b;String;false]]]")
        assert.equal(await output(`$new[c;C]$jsonLoad[b;{"x":1}]$callMethod[c;m]`), "<>")
    })

    it("gives nothing when it is empty", async () => {
        for (const type of ["Number;;;", "Enum;;;sides"]) {
            const code = `$class[A;$method[m;<$env[x]>;$param[x;${type};$get[none]]]]$new[a;A]$callMethod[a;m]`
            assert.equal(await output(code, { sides: ["buy", "sell"] }), "<>", type)
        }
    })

    it("checks its type, and refuses $return in it", async () => {
        await output("$class[C;$method[m;1;$param[n;Number;;;;abc]]$method[r;1;$param[n;Number;;;;$return[1]]]]")

        assert.match(await failure("$new[c;C]$callMethod[c;m]"), /abc.*for argument.*n.*is not of type.*Number/)
        assert.match(
            await failure("$new[c;C]$callMethod[c;r]"),
            /Cannot use \$return in the default of param "n" of method "C\.r"/
        )
    })

    for (const [what, params, reason] of [
        ["a required param", "$param[a;String;true;;;x]", /Param "a" has a default and cannot be required/],
        ["a rest param", "$param[a;String;;true;;x]", /Rest param "a" cannot have a default/],
        ["one before a required param", "$param[a;String;;;;x];b", /Required param "b" cannot follow an optional one/],
    ] as const) {
        it(`refuses it on ${what}`, async () => {
            assert.match(await failure(`$class[A;$method[m;1;${params}]]`), reason)
        })
    }
})

describe("$param with Enum", () => {
    const list = "$arrayLoad[sides;,;buy,sell]"

    it("takes only the values of the array in the variable", async () => {
        await output(`${list}$class[Shop;$method[trade;$return[$env[side]];$param[side;Enum;;;sides]]]`)

        assert.equal(await output("$new[s;Shop]$callMethod[s;trade;sell]"), "sell", "the variable isn't needed anymore")

        for (const side of ["hold", "", "constructor"]) {
            assert.match(
                await failure(`$new[s;Shop]$callMethod[s;trade;${side}]`),
                new RegExp(`"${side}" for argument "side" of method "Shop\\.trade" must be one of: buy, sell`)
            )
        }
    })

    it("gives the value of a key when the variable holds an object", async () => {
        const env: Record<string, unknown> = { sides: { buy: 1, sell: -1 } }
        await output("$class[Shop;$method[trade;$return[$env[side]];$param[side;Enum;;;sides;buy]]]", env)

        assert.equal(await output("$new[s;Shop]$callMethod[s;trade;sell]|$callMethod[s;trade]"), "-1|1")
    })

    it("checks a default, and every arg of a rest param", async () => {
        await output(
            `${list}$class[Shop;$method[one;1;$param[side;Enum;;;sides;hold]]` +
                "$method[all;$return[$arrayJoin[side;+]];$param[side;Enum;false;true;sides]]" +
                "$method[maybe;<$env[side]>;$param[side;Enum;false;;sides]]]"
        )

        assert.match(
            await failure("$new[s;Shop]$callMethod[s;one]"),
            /"hold" for argument "side" of method "Shop\.one" must be one of: buy, sell/
        )
        assert.equal(await output("$new[s;Shop]$callMethod[s;all;buy;sell]|$callMethod[s;maybe]"), "buy+sell|<>")
        assert.match(
            await failure("$new[s;Shop]$callMethod[s;all;buy;x]"),
            /"x" for argument "side" of method "Shop\.all" must be one of: buy, sell/
        )
    })

    for (const [what, param, reason] of [
        ["an Enum without values", "Enum", /Param "x" is of type Enum but has no enum/],
        ["values with another type", "Number;;;sides", /Param "x" has an enum, so its type must be Enum/],
        ["a variable that doesn't exist", "Enum;;;nope", /Unknown.*variable.*with name.*nope/],
        ["an empty array", "Enum;;;empty", /The enum of param "x" must be an array or object of strings/],
        ["text", "Enum;;;text", /The enum of param "x" must be an array or object of strings/],
        ["objects as values", "Enum;;;deep", /The enum of param "x" must be an array or object of strings/],
        ["an array with empty items", "Enum;;;holes", /The enum of param "x" must be an array or object of strings/],
    ] as const) {
        it(`refuses ${what}`, async () => {
            const holes = Object.assign([], { 2: "buy" })
            const env = { sides: ["buy"], empty: [], text: "buy", deep: [{}], holes }
            assert.match(await failure(`$class[A;$method[m;1;$param[x;${param}]]]`, env), reason)
        })
    }
})

describe("typed params in class files", () => {
    it("are written as in ForgeScript's own functions", async () => {
        bot.ext.classes.add({
            name: "Calc",
            methods: {
                double: { params: [{ name: "n", type: "Number" }], code: "$return[$math[$env[n]*2]]" },
                mix: {
                    params: ["a", { name: "b", type: ArgType.Number, required: false }],
                    code: "$return[$env[a]/$env[b]]",
                },
            },
        })

        assert.equal(await output("$new[c;Calc]$callMethod[c;double;21]"), "42")
        assert.equal(await output("$new[c;Calc]$callMethod[c;mix;x]|$callMethod[c;mix;x;3]"), "x/|x/3")
    })

    it("type the constructor's params too", async () => {
        bot.ext.classes.add({
            name: "Age",
            fields: { years: 0 },
            methods: {
                constructor: {
                    params: [
                        { name: "years", type: ParamType.Number },
                        { name: "unit", type: "String", required: false },
                    ],
                    code: "$setField[this;years;$env[years]]",
                },
            },
        })

        assert.equal(await output("$new[a;Age;4]$getField[a;years]"), "4")
        assert.match(await failure("$new[a;Age;old]"), /old.*for argument.*years.*is not of type.*Number/)
    })

    it("take a ParamType, which is ForgeScript's arg types and Instance", async () => {
        bot.ext.classes.add({
            name: "Box",
            methods: { get: { params: [{ name: "data", type: ParamType.Json }], code: "$return[$env[data;a]]" } },
        })

        assert.equal(await output(`$new[b;Box]$callMethod[b;get;{"a":5}]`), "5")
        assert.equal(ParamType.Number, ArgType.Number)
        assert.ok(!(ParamType.Instance in ArgType), "Instance is ForgeClass's own")
    })

    it("take Instance and defaults", async () => {
        bot.ext.classes.add({
            name: "Box",
            fields: { size: 2 },
            methods: {
                fit: {
                    params: [
                        { name: "other", type: ParamType.Instance },
                        { name: "extra", type: "Number", default: 3 },
                        { name: "tags", type: "Json", default: ["new", "$math[1+$getField[this;size]]"] },
                    ],
                    code: "$return[$math[$getField[other;size]+$env[extra]] $env[tags;1]]",
                },
                same: { params: [{ name: "with", type: "Instance", default: "this" }], code: "$getField[with;size]" },
            },
        })

        assert.equal(await output("$new[a;Box]$new[b;Box]$setField[b;size;10]$callMethod[a;fit;b]"), "13 3")
        assert.equal(await output("$new[a;Box]$callMethod[a;same]"), "2")

        assert.throws(
            () =>
                bot.ext.classes.add({
                    name: "A",
                    methods: { m: { params: [{ name: "n", default: (() => 1) as never }], code: "1" } },
                }),
            /Could not declare method "A\.m": Param "n" can only default to strings, numbers, booleans, null, arrays and objects/
        )
    })

    it("take the values of an Enum as an array or object", async () => {
        bot.ext.classes.add({
            name: "Shop",
            methods: {
                trade: {
                    params: [
                        { name: "side", type: "Enum", enum: ["buy", "sell"] },
                        { name: "speed", type: ParamType.Enum, enum: { slow: 1, fast: 5 }, default: "slow" },
                    ],
                    code: "$return[$env[side] $env[speed]]",
                },
            },
        })

        assert.equal(
            await output("$new[s;Shop]$callMethod[s;trade;buy]|$callMethod[s;trade;sell;fast]"),
            "buy 1|sell 5"
        )
        assert.match(
            await failure("$new[s;Shop]$callMethod[s;trade;hold]"),
            /"hold" for argument "side" of method "Shop\.trade" must be one of: buy, sell/
        )
    })

    it("refuse a type that doesn't exist, and an Enum without values", () => {
        assert.throws(
            () =>
                bot.ext.classes.add({
                    name: "A",
                    methods: { m: { params: [{ name: "n", type: "Enum" }], code: "1" } },
                }),
            /Param "n" is of type Enum but has no enum/
        )
        assert.throws(
            () =>
                bot.ext.classes.add({
                    name: "A",
                    methods: { m: { params: [{ name: "n", type: "Numbr" as never }], code: "1" } },
                }),
            /Unknown type "Numbr" for param "n"/
        )
    })
})
