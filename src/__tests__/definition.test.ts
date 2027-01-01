import assert from "node:assert/strict"
import { beforeEach, describe, it } from "node:test"
import { bot, failure, json, output } from "./support/harness"

beforeEach(() => bot.ext.classes.clear())

describe("ForgeClass", () => {
    it("has the name getExtension and requireExtensions look for", () => {
        assert.equal(bot.ext.name, "ForgeClass")
    })
})

describe("$class", () => {
    it("registers a class with its fields and methods", async () => {
        await output(
            "$class[Player;$field[name]$field[hp;100]$constructor[$setField[this;name;$env[name]];name]$method[heal;ok]]"
        )

        assert.equal(await output("$classExists[Player]"), "true")
        assert.deepEqual(await json("$classFields[Player]"), ["name", "hp"])
        assert.deepEqual(await json("$classMethods[Player]"), ["heal"], "the constructor is not a method to call")
        assert.equal(await output("$classParent[Player]"), "")
    })

    it("outputs nothing of its body", async () => {
        assert.equal(await output("$class[A;text $field[x] more]after"), "after")
    })

    it("replaces a class declared again under the same name", async () => {
        await output("$class[A;$field[x]]$class[A;$field[y]]")
        assert.deepEqual(await json("$classFields[A]"), ["y"])
    })

    it("drops spaces and line breaks around names", async () => {
        await output(
            "$class[\n  Animal;\n  $method[name;$return[$env[a]-$env[b]];\n    a;\n    b\n  ]\n]" +
                "$class[ Dog ;$extends[ Animal ]]"
        )

        assert.equal(await output("$new[d;Dog]$callMethod[d;name;1;2]"), "1-2")
        assert.equal(
            await output("$new[d; Dog ]$className[d]|$instanceOf[d; Animal]|$classExists[ Dog ]"),
            "Dog|true|true"
        )
        assert.deepEqual(bot.ext.classes.childrenOf("\n  Animal "), ["Dog"])
        assert.equal(await output("$deleteClass[ Dog ]|$classExists[Dog]"), "true|false")
        assert.match(await failure("$class[ ;$field[x]]"), /\$class.*is missing argument.*name/)
    })

    for (const fn of ["$field[x]", "$method[m;code]", "$constructor[code]", "$extends[A]"]) {
        it(`refuses ${fn} outside $class`, async () => {
            assert.match(await failure(fn), /can only be used inside \$class/)
        })
    }

    for (const [code, reason] of [
        ["$class[;$field[x]]", /Function.*\$class.*is missing argument.*name/],
        ["$class[A;$extends[ ]]", /Function.*\$extends.*is missing argument.*parent/],
        ["$class[A;$field[ ]]", /Function.*\$field.*is missing argument.*name/],
        ["$class[A;$method[ ;1]]", /Function.*\$method.*is missing argument.*name/],
    ] as const) {
        it(`refuses an empty name: ${code}`, async () => {
            assert.match(await failure(code), reason)
        })
    }

    it("refuses a method without code, but takes empty code", async () => {
        assert.match(await failure("$class[A;$method[m]]"), /Function.*\$method.*is missing argument.*code/)
        assert.equal(await output("$class[A;$method[m;]]$new[a;A]<$callMethod[a;m]>"), "<>")
    })

    for (const fn of [
        "$classFields[Nope]",
        "$classMethods[Nope]",
        "$classParent[Nope]",
        "$classInfo[Nope;name]",
        "$getStatic[Nope;x]",
        "$setStatic[Nope;x;1]",
        "$callStatic[Nope;m]",
    ]) {
        it(`refuses ${fn} for a class that isn't defined`, async () => {
            assert.match(await failure(fn), /Unknown.*class.*with name.*Nope/)
        })
    }

    it("refuses a class inside a class", async () => {
        assert.match(await failure("$class[A;$class[B;$field[x]]]"), /Cannot declare class "B" inside class "A"/)
        assert.equal(await output("$classExists[A]"), "false")
    })

    it("refuses $return in the class body", async () => {
        assert.match(await failure("$class[A;$return[x]]"), /Cannot use \$return in the body of class "A"/)
    })
})

describe("$classInfo", () => {
    beforeEach(() =>
        output(
            "$class[Pet;$field[name]$field[private age]$field[#chip]$constructor[1]$method[speak;...]" +
                "$field[static count;0]$field[static max;9]$field[static #seed;1]$method[static make;1]$method[static #log;1]]" +
                "$class[Dog;$extends[Pet]$field[breed]$method[fetch;1]$field[private static max;3]]" +
                "$class[Cat;$extends[Pet]]"
        )
    )

    it("returns a property, lists as JSON arrays", async () => {
        assert.equal(await output("$classInfo[ Dog ;name]|$classInfo[Dog;parent]|$classInfo[Pet;parent]"), "Dog|Pet|")
        assert.deepEqual(await json("$classInfo[Pet;children]"), ["Dog", "Cat"])
        assert.deepEqual(await json("$classInfo[Cat;children]"), [])
    })

    it("returns every property without one, with the public members only", async () => {
        const dog = {
            name: "Dog",
            parent: "Pet",
            children: [],
            fields: ["name", "breed"],
            methods: ["fetch", "speak"],
            staticFields: ["count"],
            staticMethods: ["make"],
        }

        assert.deepEqual(await json("$classInfo[Dog]"), dog, "Dog's private max hides Pet's public one")
        assert.deepEqual(await json("$classInfo[Pet;staticFields]"), ["count", "max"])
    })

    for (const property of ["size", "constructor"]) {
        it(`refuses the property ${property}`, async () => {
            assert.match(await failure(`$classInfo[Dog;${property}]`), /property.*is not of type.*Enum/)
        })
    }
})

describe("a class that can't be used", () => {
    const cases: Array<[string, string, RegExp]> = [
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
    ]

    for (const [what, body, reason] of cases) {
        it(`is refused for ${what}, and not registered`, async () => {
            await output("$class[B;$field[b]]$class[C;$field[c]]")

            assert.match(await failure(`$class[A;${body}]`), reason)
            assert.equal(await output("$classExists[A]"), "false")
        })
    }

    it("keeps the old class when the new one would close a circle", async () => {
        await output("$class[A;$field[a]]$class[B;$extends[A]]")

        assert.match(await failure("$class[A;$extends[B]]"), /Classes extend each other in a circle: A → B → A/)
        assert.equal(await output("$classParent[A]"), "")
        assert.deepEqual(await json("$classFields[A]"), ["a"])
    })
})
