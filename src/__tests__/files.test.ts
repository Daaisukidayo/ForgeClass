import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, beforeEach, describe, it } from "node:test"
import { CustomClass, ForgeClassBuilder } from ".."
import { bot, failure, json, output } from "./support/harness"

const folders: string[] = []

/**
 * Writes files to a new temporary folder that is removed after the tests.
 * @param files The contents of the files by their paths.
 * @returns The path of the folder.
 */
function folderWith(files: Record<string, string>) {
    const root = mkdtempSync(join(tmpdir(), "forgeclass-test-"))
    folders.push(root)

    for (const [file, content] of Object.entries(files)) {
        mkdirSync(join(root, file, ".."), { recursive: true })
        writeFileSync(join(root, file), content)
    }

    return root
}

beforeEach(() => bot.ext.classes.clear())

after(() => {
    for (const folder of folders) rmSync(folder, { recursive: true, force: true })
})

describe("classes.add", () => {
    it("adds classes written as objects, a child before its parent", async () => {
        bot.ext.classes.add([
            { name: "Dog", extends: "Animal", fields: { sound: "woof" } },
            {
                name: "Animal",
                fields: { name: "", sound: "..." },
                methods: {
                    constructor: { params: ["name"], code: "$setField[this;name;$env[name]]" },
                    speak: "$getField[this;name] says $getField[this;sound]",
                },
            },
        ])

        assert.equal(await output("$new[d;Dog;Rex]$callMethod[d;speak]"), "Rex says woof")
    })

    it("takes numbers as defaults", async () => {
        bot.ext.classes.add({ name: "Counter", fields: { count: 0 } })
        assert.equal(await output("$new[c;Counter]$getField[c;count]"), "0")
    })

    it("runs every string of a default as code, even inside arrays and objects", async () => {
        bot.ext.classes.add({
            name: "Run",
            fields: {
                list: [],
                stats: { best: 1, by: "$math[1+1]", name: "Ann", id: "123456789012345678" },
                tags: ["a", "$math[2+2]"],
                owner: null,
                level: 2,
                code: "$math[1+1]",
                "static runs": [],
            },
        })

        assert.deepEqual(await json("$new[r;Run]$instanceFields[r]"), {
            list: [],
            stats: { best: 1, by: 2, name: "Ann", id: "123456789012345678" },
            tags: ["a", 4],
            owner: null,
            level: 2,
            code: 2,
        })
        assert.equal(await output("$getStatic[Run;runs]"), "[]")
    })

    it("reports a string inside a default that doesn't compile when it first runs", async () => {
        bot.ext.classes.add({ name: "Broken", fields: { stats: { by: "$getField[this" } } })
        assert.match(await failure("$new[b;Broken]"), /Could not compile the default of field "Broken\.stats"/)
    })

    it("gives every instance its own copy of a default", async () => {
        bot.ext.classes.add({ name: "Bag", fields: { items: [] } })

        const { env } = await bot.run("$new[a;Bag]$new[b;Bag]")
        assert.deepEqual(env.a, { __class: "Bag", items: [] })
        assert.notEqual((env.a as { items: unknown }).items, (env.b as { items: unknown }).items)
    })

    it("throws on a default that holds anything else", () => {
        assert.throws(
            () => bot.ext.classes.add({ name: "Bad", fields: { run: { f: (() => 1) as never } } }),
            /Field "Bad\.run" can only default to strings, numbers, booleans, null, arrays and objects/
        )
    })

    it("throws on a class that can't be used, and adds none of them", async () => {
        assert.throws(
            () => bot.ext.classes.add({ name: "A" }, { name: "B", extends: "Nope" }),
            /^Error: \[ForgeClass\] Class "B" extends unknown class "Nope"$/
        )
        assert.equal(await output("$classExists[A]"), "false")

        assert.throws(() => bot.ext.classes.add({ name: "A" }, { name: "A" }), /Cannot declare class "A" twice/)
    })

    for (const [what, data, reason] of [
        [
            "an empty parent name",
            { extends: " " },
            /^Error: \[ForgeClass\] Class "A" is missing the name of its parent$/,
        ],
        [
            "a method without code",
            { methods: { run: {} } },
            /^Error: \[ForgeClass\] Method "A\.run" is missing its code$/,
        ],
        [
            "a method that is null",
            { methods: { run: null } },
            /^Error: \[ForgeClass\] Method "A\.run" is missing its code$/,
        ],
        [
            "a constructor without code",
            { methods: { constructor: {} } },
            /^Error: \[ForgeClass\] The constructor of class "A" is missing its code$/,
        ],
    ] as const) {
        it(`throws on ${what}`, () => {
            assert.throws(() => bot.ext.classes.add({ name: "A", ...data } as never), reason)
        })
    }

    it("throws on params that aren't in an array", () => {
        assert.throws(
            () => bot.ext.classes.add({ name: "A", methods: { run: { params: "id" as never, code: "1" } } }),
            /^Error: \[ForgeClass\] Could not declare method "A\.run": The params must be an array/
        )
    })

    it("reports code that doesn't compile when it first runs", async () => {
        bot.ext.classes.add({ name: "Broken", methods: { run: "$getField[this" } })
        assert.match(await failure("$new[b;Broken]$callMethod[b;run]"), /Could not compile method "Broken\.run"/)
    })
})

describe("classes.load", () => {
    it("loads the .js files of a folder and its subfolders", async () => {
        const root = folderWith({
            "player.js": `module.exports = ${JSON.stringify({
                name: "Player",
                fields: { hp: "100" },
                methods: { hit: { params: ["n"], code: "$setField[this;hp;$math[$getField[this;hp]-$env[n]]]" } },
            })}`,
            "pets/cats.js": `exports.default = [{ name: "Cat", fields: { lives: "9" } }]`,
            "helpers.js": `const unused = 1`,
            "dog.json": JSON.stringify({ name: "Dog" }),
        })

        bot.ext.classes.load(root)

        assert.equal(await output("$new[p;Player]$callMethod[p;hit;30]$getField[p;hp]"), "70")
        assert.equal(await output("$new[c;Cat]$getField[c;lives]"), "9")
        assert.equal(await output("$classExists[Dog]"), "false", "only .js files are loaded")
    })

    it("names the file of a class that can't be used", () => {
        const root = folderWith({ "bad.js": `module.exports = { name: "Bad", fields: { __class: "x" } }` })
        assert.throws(
            () => bot.ext.classes.load(root),
            /^Error: \[ForgeClass\] bad\.js: Cannot use "__class" as a field name/
        )
    })

    it("names the file of code that doesn't compile", async () => {
        const root = folderWith({
            "broken.js": `module.exports = {
                name: "Broken",
                fields: { "static stats": { by: "$getField[this" } },
                methods: {
                    run: "ok\\n$getField[this",
                    typed: { params: [{ name: "n", default: "$getField[this" }], code: "ok" },
                },
            }`,
        })

        bot.ext.classes.load(root)

        const missing = "Function $getField is missing brace closure at"
        const at = async (code: string) => (await failure(code)).split("`")[1]

        assert.equal(
            await at("$new[b;Broken]$callMethod[b;run]"),
            `Could not compile method "Broken.run": ${missing} 2:14 (broken.js)`
        )
        assert.equal(
            await at("$getStatic[Broken;stats]"),
            `Could not compile the default of static field "Broken.stats": ${missing} 1:14 (broken.js)`
        )
        assert.equal(
            await at("$new[b;Broken]$callMethod[b;typed]"),
            `Could not compile the default of param "n" of method "Broken.typed": ${missing} 1:14 (broken.js)`
        )
    })
})

describe("classes.reload", () => {
    const pet = (name: string, says: string) =>
        `module.exports = { name: "${name}", methods: { speak: "$return[${says}]" } }`
    const shop = `module.exports = { name: "Shop", fields: { "static prices": require("./prices.json") } }`

    it("loads the folders again, with the files as they are now", async () => {
        const root = folderWith({ "cat.js": pet("Cat", "meow"), "dog.js": pet("Dog", "woof") })

        bot.ext.classes.load(root)
        bot.ext.classes.add({ name: "Added" })
        await output("$class[Declared;$field[x]]")

        writeFileSync(join(root, "cat.js"), pet("Cat", "purr"))
        writeFileSync(join(root, "fish.js"), pet("Fish", "blub"))
        rmSync(join(root, "dog.js"))
        bot.ext.classes.reload()

        assert.deepEqual(bot.ext.classes.names.sort(), ["Added", "Cat", "Declared", "Fish"])
        assert.equal(await output("$new[c;Cat]$new[f;Fish]$callMethod[c;speak] $callMethod[f;speak]"), "purr blub")
    })

    it("reads the files again each time", async () => {
        const root = folderWith({ "cat.js": pet("Cat", "meow") })
        bot.ext.classes.load(root)

        for (const says of ["purr", "hiss"]) {
            writeFileSync(join(root, "cat.js"), pet("Cat", says))
            bot.ext.classes.reload()
            assert.equal(await output("$new[c;Cat]$callMethod[c;speak]"), says)
        }
    })

    it("reads the JSON files that class files require again too", async () => {
        const root = folderWith({ "prices.json": `{ "sword": 1 }`, "shop.js": shop })
        bot.ext.classes.load(root)

        writeFileSync(join(root, "prices.json"), `{ "sword": 2 }`)
        bot.ext.classes.reload()
        assert.deepEqual(await json("$getStatic[Shop;prices]"), { sword: 2 })
    })

    it("reads the files behind links again", async () => {
        const root = folderWith({ "prices.json": `{ "sword": 1 }`, "shop.js": shop })
        const other = folderWith({ "cat.js": pet("Cat", "meow") })
        const link = join(folderWith({}), "classes")

        symlinkSync(other, join(root, "pets"), "junction")
        symlinkSync(root, link, "junction")
        bot.ext.classes.load(link)

        writeFileSync(join(root, "prices.json"), `{ "sword": 2 }`)
        writeFileSync(join(other, "cat.js"), pet("Cat", "purr"))
        bot.ext.classes.reload()

        assert.deepEqual(await json("$getStatic[Shop;prices]"), { sword: 2 })
        assert.equal(await output("$new[c;Cat]$callMethod[c;speak]"), "purr")
    })

    it("runs from $reloadClasses", async () => {
        const root = folderWith({ "cat.js": pet("Cat", "meow") })
        bot.ext.classes.load(root)

        writeFileSync(join(root, "cat.js"), pet("Cat", "purr"))
        assert.equal(await output("$reloadClasses|$new[c;Cat]$callMethod[c;speak]"), "|purr")
    })

    it("logs the error of a class that can't be used in $reloadClasses", async () => {
        const root = folderWith({ "cat.js": pet("Cat", "meow") })
        bot.ext.classes.load(root)

        writeFileSync(join(root, "cat.js"), `module.exports = { name: "Cat", extends: "Nope" }`)
        const run = await bot.run("$reloadClasses|$new[c;Cat]$callMethod[c;speak]")

        assert.equal(run.output, "|meow")
        assert.deepEqual(run.errors, [`Error: [ForgeClass] Class "Cat" extends unknown class "Nope"`])
    })

    it("takes several folders in the order they were loaded", async () => {
        const base = folderWith({ "pet.js": pet("Pet", "...") })
        const more = folderWith({
            "cat.js": `module.exports = { name: "Cat", extends: "Pet" }`,
            "pet.js": pet("Pet", "hm"),
        })

        bot.ext.classes.load(base)
        bot.ext.classes.load(more)

        for (let i = 0; i < 2; i++) {
            bot.ext.classes.reload()
            assert.equal(await output("$new[c;Cat]$callMethod[c;speak]"), "hm")
        }
    })

    it("checks the classes of several folders once all of them are loaded", async () => {
        const base = folderWith({ "pet.js": `module.exports = { name: "Pet", fields: { "private toy": "" } }` })
        const more = folderWith({ "pet.js": pet("Pet", "hm") })

        bot.ext.classes.load(base)
        bot.ext.classes.load(more)
        await output("$class[Cat;$extends[Pet]$field[toy;ball]]")

        bot.ext.classes.reload()
        assert.equal(await output("$new[c;Cat]$callMethod[c;speak] $getField[c;toy]"), "hm ball")
    })

    it("reads the files of a later folder again before an earlier one requires them", async () => {
        const more = folderWith({ "dog.js": pet("Dog", "woof") })
        const base = folderWith({
            "puppy.js": `const { methods } = require(${JSON.stringify(join(more, "dog.js"))})
                module.exports = { name: "Puppy", methods }`,
        })

        bot.ext.classes.load(base)
        bot.ext.classes.load(more)

        writeFileSync(join(more, "dog.js"), pet("Dog", "wuff"))
        bot.ext.classes.reload()
        assert.equal(await output("$new[p;Puppy]$new[d;Dog]$callMethod[p;speak] $callMethod[d;speak]"), "wuff wuff")
    })

    it("throws on a file that requires a deleted one, and changes nothing", async () => {
        const root = folderWith({
            "dog.js": pet("Dog", "woof"),
            "puppy.js": `module.exports = { ...require("./dog.js"), name: "Puppy" }`,
        })
        bot.ext.classes.load(root)

        rmSync(join(root, "dog.js"))
        assert.throws(() => bot.ext.classes.reload(), /dog\.js/)
        assert.equal(await output("$new[d;Dog]$new[p;Puppy]$callMethod[d;speak] $callMethod[p;speak]"), "woof woof")
    })

    it("keeps a class that was declared again in another way", async () => {
        const root = folderWith({ "cat.js": pet("Cat", "meow"), "dog.js": pet("Dog", "woof") })

        bot.ext.classes.load(root)
        bot.ext.classes.add({ name: "Cat", methods: { speak: "$return[hiss]" } })
        await output("$class[Dog;$method[speak;$return[growl]]]")

        for (let i = 0; i < 2; i++) {
            bot.ext.classes.reload()
            assert.equal(await output("$new[c;Cat]$new[d;Dog]$callMethod[c;speak] $callMethod[d;speak]"), "hiss growl")
        }
    })

    for (const [what, content, reason] of [
        [
            "a class that can't be used",
            `module.exports = { name: "Dog", extends: "Nope" }`,
            /Class "Dog" extends unknown class "Nope"/,
        ],
        [
            "a class declared twice in a folder",
            `module.exports = [{ name: "Dog" }, { name: "Dog" }]`,
            /Cannot declare class "Dog" twice/,
        ],
        ["a file that doesn't run", `module.exports = {`, /Unexpected end of input|Unexpected token/],
        [
            "a class gone from under another",
            `module.exports = { name: "Wolf" }`,
            /Class "Puppy" extends unknown class "Dog"/,
        ],
        [
            "a member made private that another class declares again",
            `module.exports = { name: "Dog", fields: { "private toy": "" } }`,
            /Class "Puppy" cannot declare member "toy" because it is private in class "Dog"/,
        ],
    ] as const) {
        it(`throws on ${what}, and changes nothing`, async () => {
            const root = folderWith({ "cat.js": pet("Cat", "meow"), "dog.js": pet("Dog", "woof") })
            bot.ext.classes.load(root)
            await output("$class[Puppy;$extends[Dog]$field[toy]]")

            writeFileSync(join(root, "cat.js"), pet("Cat", "purr"))
            writeFileSync(join(root, "dog.js"), content)

            assert.throws(() => bot.ext.classes.reload(), reason)
            assert.equal(await output("$new[p;Puppy]$new[c;Cat]$callMethod[p;speak] $callMethod[c;speak]"), "woof meow")

            writeFileSync(join(root, "dog.js"), pet("Dog", "wuff"))
            bot.ext.classes.reload()
            assert.equal(await output("$new[p;Puppy]$new[c;Cat]$callMethod[p;speak] $callMethod[c;speak]"), "wuff purr")
        })
    }
})

describe("CustomClass", () => {
    it("takes the same data as a plain object", async () => {
        bot.ext.classes.add(new CustomClass({ name: "Counter", fields: { count: 0 } }))
        assert.equal(await output("$new[c;Counter]$getField[c;count]"), "0")
    })

    it("is taken next to plain objects, alone or in arrays", async () => {
        bot.ext.classes.add([new CustomClass({ name: "Dog", extends: "Animal", fields: { sound: "woof" } })], {
            name: "Animal",
            fields: { sound: "..." },
            methods: { speak: "$return[$getField[this;sound]]" },
        })

        assert.equal(await output("$new[d;Dog]$callMethod[d;speak]"), "woof")
    })

    it("is loaded from a class file", async () => {
        const index = JSON.stringify(join(__dirname, "..", "index.js"))
        const root = folderWith({
            "pets.js":
                `const { CustomClass } = require(${index})\n` +
                `module.exports = [new CustomClass({ name: "Cat", fields: { lives: 9 } }), { name: "Fish" }]`,
        })

        bot.ext.classes.load(root)

        assert.equal(await output("$new[c;Cat]$getField[c;lives]|$classExists[Fish]"), "9|true")
    })

    it("wraps a plain object when resolved, and keeps a CustomClass as it is", () => {
        const custom = new CustomClass({ name: "A" })

        assert.equal(bot.ext.classes.resolve(custom), custom)
        assert.ok(bot.ext.classes.resolve({ name: "B" }) instanceof CustomClass)
    })

    it("is still exported under its previous name", () => {
        assert.equal(ForgeClassBuilder, CustomClass)
    })
})
