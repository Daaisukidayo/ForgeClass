"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_fs_1 = require("node:fs");
const node_os_1 = require("node:os");
const node_path_1 = require("node:path");
const node_test_1 = require("node:test");
const __1 = require("..");
const harness_1 = require("./support/harness");
const folders = [];
/**
 * Writes files to a new temporary folder that is removed after the tests.
 * @param files The contents of the files by their paths.
 * @returns The path of the folder.
 */
function folderWith(files) {
    const root = (0, node_fs_1.mkdtempSync)((0, node_path_1.join)((0, node_os_1.tmpdir)(), "forgeclass-test-"));
    folders.push(root);
    for (const [file, content] of Object.entries(files)) {
        (0, node_fs_1.mkdirSync)((0, node_path_1.join)(root, file, ".."), { recursive: true });
        (0, node_fs_1.writeFileSync)((0, node_path_1.join)(root, file), content);
    }
    return root;
}
(0, node_test_1.beforeEach)(() => harness_1.bot.ext.classes.clear());
(0, node_test_1.after)(() => {
    for (const folder of folders)
        (0, node_fs_1.rmSync)(folder, { recursive: true, force: true });
});
(0, node_test_1.describe)("classes.add", () => {
    (0, node_test_1.it)("adds classes written as objects, a child before its parent", async () => {
        harness_1.bot.ext.classes.add([
            { name: "Dog", extends: "Animal", fields: { sound: "woof" } },
            {
                name: "Animal",
                fields: { name: "", sound: "..." },
                methods: {
                    constructor: { params: ["name"], code: "$setField[this;name;$env[name]]" },
                    speak: "$getField[this;name] says $getField[this;sound]",
                },
            },
        ]);
        strict_1.default.equal(await (0, harness_1.output)("$new[d;Dog;Rex]$callMethod[d;speak]"), "Rex says woof");
    });
    (0, node_test_1.it)("takes numbers as defaults", async () => {
        harness_1.bot.ext.classes.add({ name: "Counter", fields: { count: 0 } });
        strict_1.default.equal(await (0, harness_1.output)("$new[c;Counter]$getField[c;count]"), "0");
    });
    (0, node_test_1.it)("runs every string of a default as code, even inside arrays and objects", async () => {
        harness_1.bot.ext.classes.add({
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
        });
        strict_1.default.deepEqual(await (0, harness_1.json)("$new[r;Run]$instanceFields[r]"), {
            list: [],
            stats: { best: 1, by: 2, name: "Ann", id: "123456789012345678" },
            tags: ["a", 4],
            owner: null,
            level: 2,
            code: 2,
        });
        strict_1.default.equal(await (0, harness_1.output)("$getStatic[Run;runs]"), "[]");
    });
    (0, node_test_1.it)("reports a string inside a default that doesn't compile when it first runs", async () => {
        harness_1.bot.ext.classes.add({ name: "Broken", fields: { stats: { by: "$getField[this" } } });
        strict_1.default.match(await (0, harness_1.failure)("$new[b;Broken]"), /Could not compile the default of field "Broken\.stats"/);
    });
    (0, node_test_1.it)("gives every instance its own copy of a default", async () => {
        harness_1.bot.ext.classes.add({ name: "Bag", fields: { items: [] } });
        const { env } = await harness_1.bot.run("$new[a;Bag]$new[b;Bag]");
        strict_1.default.deepEqual(env.a, { __class: "Bag", items: [] });
        strict_1.default.notEqual(env.a.items, env.b.items);
    });
    (0, node_test_1.it)("throws on a default that holds anything else", () => {
        strict_1.default.throws(() => harness_1.bot.ext.classes.add({ name: "Bad", fields: { run: { f: (() => 1) } } }), /Field "Bad\.run" can only default to strings, numbers, booleans, null, arrays and objects/);
    });
    (0, node_test_1.it)("throws on a class that can't be used, and adds none of them", async () => {
        strict_1.default.throws(() => harness_1.bot.ext.classes.add({ name: "A" }, { name: "B", extends: "Nope" }), /^Error: \[ForgeClass\] Class "B" extends unknown class "Nope"$/);
        strict_1.default.equal(await (0, harness_1.output)("$classExists[A]"), "false");
        strict_1.default.throws(() => harness_1.bot.ext.classes.add({ name: "A" }, { name: "A" }), /Cannot declare class "A" twice/);
    });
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
    ]) {
        (0, node_test_1.it)(`throws on ${what}`, () => {
            strict_1.default.throws(() => harness_1.bot.ext.classes.add({ name: "A", ...data }), reason);
        });
    }
    (0, node_test_1.it)("throws on params that aren't in an array", () => {
        strict_1.default.throws(() => harness_1.bot.ext.classes.add({ name: "A", methods: { run: { params: "id", code: "1" } } }), /^Error: \[ForgeClass\] Could not declare method "A\.run": The params must be an array/);
    });
    (0, node_test_1.it)("reports code that doesn't compile when it first runs", async () => {
        harness_1.bot.ext.classes.add({ name: "Broken", methods: { run: "$getField[this" } });
        strict_1.default.match(await (0, harness_1.failure)("$new[b;Broken]$callMethod[b;run]"), /Could not compile method "Broken\.run"/);
    });
});
(0, node_test_1.describe)("classes.load", () => {
    (0, node_test_1.it)("loads the .js files of a folder and its subfolders", async () => {
        const root = folderWith({
            "player.js": `module.exports = ${JSON.stringify({
                name: "Player",
                fields: { hp: "100" },
                methods: { hit: { params: ["n"], code: "$setField[this;hp;$math[$getField[this;hp]-$env[n]]]" } },
            })}`,
            "pets/cats.js": `exports.default = [{ name: "Cat", fields: { lives: "9" } }]`,
            "helpers.js": `const unused = 1`,
            "dog.json": JSON.stringify({ name: "Dog" }),
        });
        harness_1.bot.ext.classes.load(root);
        strict_1.default.equal(await (0, harness_1.output)("$new[p;Player]$callMethod[p;hit;30]$getField[p;hp]"), "70");
        strict_1.default.equal(await (0, harness_1.output)("$new[c;Cat]$getField[c;lives]"), "9");
        strict_1.default.equal(await (0, harness_1.output)("$classExists[Dog]"), "false", "only .js files are loaded");
    });
    (0, node_test_1.it)("names the file of a class that can't be used", () => {
        const root = folderWith({ "bad.js": `module.exports = { name: "Bad", fields: { __class: "x" } }` });
        strict_1.default.throws(() => harness_1.bot.ext.classes.load(root), /^Error: \[ForgeClass\] bad\.js: Cannot use "__class" as a field name/);
    });
    (0, node_test_1.it)("names the file of code that doesn't compile", async () => {
        const root = folderWith({
            "broken.js": `module.exports = {
                name: "Broken",
                fields: { "static stats": { by: "$getField[this" } },
                methods: {
                    run: "ok\\n$getField[this",
                    typed: { params: [{ name: "n", default: "$getField[this" }], code: "ok" },
                },
            }`,
        });
        harness_1.bot.ext.classes.load(root);
        const missing = "Function $getField is missing brace closure at";
        const at = async (code) => (await (0, harness_1.failure)(code)).split("`")[1];
        strict_1.default.equal(await at("$new[b;Broken]$callMethod[b;run]"), `Could not compile method "Broken.run": ${missing} 2:14 (broken.js)`);
        strict_1.default.equal(await at("$getStatic[Broken;stats]"), `Could not compile the default of static field "Broken.stats": ${missing} 1:14 (broken.js)`);
        strict_1.default.equal(await at("$new[b;Broken]$callMethod[b;typed]"), `Could not compile the default of param "n" of method "Broken.typed": ${missing} 1:14 (broken.js)`);
    });
});
(0, node_test_1.describe)("classes.reload", () => {
    const pet = (name, says) => `module.exports = { name: "${name}", methods: { speak: "$return[${says}]" } }`;
    const shop = `module.exports = { name: "Shop", fields: { "static prices": require("./prices.json") } }`;
    (0, node_test_1.it)("loads the folders again, with the files as they are now", async () => {
        const root = folderWith({ "cat.js": pet("Cat", "meow"), "dog.js": pet("Dog", "woof") });
        harness_1.bot.ext.classes.load(root);
        harness_1.bot.ext.classes.add({ name: "Added" });
        await (0, harness_1.output)("$class[Declared;$field[x]]");
        (0, node_fs_1.writeFileSync)((0, node_path_1.join)(root, "cat.js"), pet("Cat", "purr"));
        (0, node_fs_1.writeFileSync)((0, node_path_1.join)(root, "fish.js"), pet("Fish", "blub"));
        (0, node_fs_1.rmSync)((0, node_path_1.join)(root, "dog.js"));
        harness_1.bot.ext.classes.reload();
        strict_1.default.deepEqual(harness_1.bot.ext.classes.names.sort(), ["Added", "Cat", "Declared", "Fish"]);
        strict_1.default.equal(await (0, harness_1.output)("$new[c;Cat]$new[f;Fish]$callMethod[c;speak] $callMethod[f;speak]"), "purr blub");
    });
    (0, node_test_1.it)("reads the files again each time", async () => {
        const root = folderWith({ "cat.js": pet("Cat", "meow") });
        harness_1.bot.ext.classes.load(root);
        for (const says of ["purr", "hiss"]) {
            (0, node_fs_1.writeFileSync)((0, node_path_1.join)(root, "cat.js"), pet("Cat", says));
            harness_1.bot.ext.classes.reload();
            strict_1.default.equal(await (0, harness_1.output)("$new[c;Cat]$callMethod[c;speak]"), says);
        }
    });
    (0, node_test_1.it)("reads the JSON files that class files require again too", async () => {
        const root = folderWith({ "prices.json": `{ "sword": 1 }`, "shop.js": shop });
        harness_1.bot.ext.classes.load(root);
        (0, node_fs_1.writeFileSync)((0, node_path_1.join)(root, "prices.json"), `{ "sword": 2 }`);
        harness_1.bot.ext.classes.reload();
        strict_1.default.deepEqual(await (0, harness_1.json)("$getStatic[Shop;prices]"), { sword: 2 });
    });
    (0, node_test_1.it)("reads the files behind links again", async () => {
        const root = folderWith({ "prices.json": `{ "sword": 1 }`, "shop.js": shop });
        const other = folderWith({ "cat.js": pet("Cat", "meow") });
        const link = (0, node_path_1.join)(folderWith({}), "classes");
        (0, node_fs_1.symlinkSync)(other, (0, node_path_1.join)(root, "pets"), "junction");
        (0, node_fs_1.symlinkSync)(root, link, "junction");
        harness_1.bot.ext.classes.load(link);
        (0, node_fs_1.writeFileSync)((0, node_path_1.join)(root, "prices.json"), `{ "sword": 2 }`);
        (0, node_fs_1.writeFileSync)((0, node_path_1.join)(other, "cat.js"), pet("Cat", "purr"));
        harness_1.bot.ext.classes.reload();
        strict_1.default.deepEqual(await (0, harness_1.json)("$getStatic[Shop;prices]"), { sword: 2 });
        strict_1.default.equal(await (0, harness_1.output)("$new[c;Cat]$callMethod[c;speak]"), "purr");
    });
    (0, node_test_1.it)("runs from $reloadClasses", async () => {
        const root = folderWith({ "cat.js": pet("Cat", "meow") });
        harness_1.bot.ext.classes.load(root);
        (0, node_fs_1.writeFileSync)((0, node_path_1.join)(root, "cat.js"), pet("Cat", "purr"));
        strict_1.default.equal(await (0, harness_1.output)("$reloadClasses|$new[c;Cat]$callMethod[c;speak]"), "|purr");
    });
    (0, node_test_1.it)("logs the error of a class that can't be used in $reloadClasses", async () => {
        const root = folderWith({ "cat.js": pet("Cat", "meow") });
        harness_1.bot.ext.classes.load(root);
        (0, node_fs_1.writeFileSync)((0, node_path_1.join)(root, "cat.js"), `module.exports = { name: "Cat", extends: "Nope" }`);
        const run = await harness_1.bot.run("$reloadClasses|$new[c;Cat]$callMethod[c;speak]");
        strict_1.default.equal(run.output, "|meow");
        strict_1.default.deepEqual(run.errors, [`Error: [ForgeClass] Class "Cat" extends unknown class "Nope"`]);
    });
    (0, node_test_1.it)("takes several folders in the order they were loaded", async () => {
        const base = folderWith({ "pet.js": pet("Pet", "...") });
        const more = folderWith({
            "cat.js": `module.exports = { name: "Cat", extends: "Pet" }`,
            "pet.js": pet("Pet", "hm"),
        });
        harness_1.bot.ext.classes.load(base);
        harness_1.bot.ext.classes.load(more);
        for (let i = 0; i < 2; i++) {
            harness_1.bot.ext.classes.reload();
            strict_1.default.equal(await (0, harness_1.output)("$new[c;Cat]$callMethod[c;speak]"), "hm");
        }
    });
    (0, node_test_1.it)("checks the classes of several folders once all of them are loaded", async () => {
        const base = folderWith({ "pet.js": `module.exports = { name: "Pet", fields: { "private toy": "" } }` });
        const more = folderWith({ "pet.js": pet("Pet", "hm") });
        harness_1.bot.ext.classes.load(base);
        harness_1.bot.ext.classes.load(more);
        await (0, harness_1.output)("$class[Cat;$extends[Pet]$field[toy;ball]]");
        harness_1.bot.ext.classes.reload();
        strict_1.default.equal(await (0, harness_1.output)("$new[c;Cat]$callMethod[c;speak] $getField[c;toy]"), "hm ball");
    });
    (0, node_test_1.it)("reads the files of a later folder again before an earlier one requires them", async () => {
        const more = folderWith({ "dog.js": pet("Dog", "woof") });
        const base = folderWith({
            "puppy.js": `const { methods } = require(${JSON.stringify((0, node_path_1.join)(more, "dog.js"))})
                module.exports = { name: "Puppy", methods }`,
        });
        harness_1.bot.ext.classes.load(base);
        harness_1.bot.ext.classes.load(more);
        (0, node_fs_1.writeFileSync)((0, node_path_1.join)(more, "dog.js"), pet("Dog", "wuff"));
        harness_1.bot.ext.classes.reload();
        strict_1.default.equal(await (0, harness_1.output)("$new[p;Puppy]$new[d;Dog]$callMethod[p;speak] $callMethod[d;speak]"), "wuff wuff");
    });
    (0, node_test_1.it)("throws on a file that requires a deleted one, and changes nothing", async () => {
        const root = folderWith({
            "dog.js": pet("Dog", "woof"),
            "puppy.js": `module.exports = { ...require("./dog.js"), name: "Puppy" }`,
        });
        harness_1.bot.ext.classes.load(root);
        (0, node_fs_1.rmSync)((0, node_path_1.join)(root, "dog.js"));
        strict_1.default.throws(() => harness_1.bot.ext.classes.reload(), /dog\.js/);
        strict_1.default.equal(await (0, harness_1.output)("$new[d;Dog]$new[p;Puppy]$callMethod[d;speak] $callMethod[p;speak]"), "woof woof");
    });
    (0, node_test_1.it)("keeps a class that was declared again in another way", async () => {
        const root = folderWith({ "cat.js": pet("Cat", "meow"), "dog.js": pet("Dog", "woof") });
        harness_1.bot.ext.classes.load(root);
        harness_1.bot.ext.classes.add({ name: "Cat", methods: { speak: "$return[hiss]" } });
        await (0, harness_1.output)("$class[Dog;$method[speak;$return[growl]]]");
        for (let i = 0; i < 2; i++) {
            harness_1.bot.ext.classes.reload();
            strict_1.default.equal(await (0, harness_1.output)("$new[c;Cat]$new[d;Dog]$callMethod[c;speak] $callMethod[d;speak]"), "hiss growl");
        }
    });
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
    ]) {
        (0, node_test_1.it)(`throws on ${what}, and changes nothing`, async () => {
            const root = folderWith({ "cat.js": pet("Cat", "meow"), "dog.js": pet("Dog", "woof") });
            harness_1.bot.ext.classes.load(root);
            await (0, harness_1.output)("$class[Puppy;$extends[Dog]$field[toy]]");
            (0, node_fs_1.writeFileSync)((0, node_path_1.join)(root, "cat.js"), pet("Cat", "purr"));
            (0, node_fs_1.writeFileSync)((0, node_path_1.join)(root, "dog.js"), content);
            strict_1.default.throws(() => harness_1.bot.ext.classes.reload(), reason);
            strict_1.default.equal(await (0, harness_1.output)("$new[p;Puppy]$new[c;Cat]$callMethod[p;speak] $callMethod[c;speak]"), "woof meow");
            (0, node_fs_1.writeFileSync)((0, node_path_1.join)(root, "dog.js"), pet("Dog", "wuff"));
            harness_1.bot.ext.classes.reload();
            strict_1.default.equal(await (0, harness_1.output)("$new[p;Puppy]$new[c;Cat]$callMethod[p;speak] $callMethod[c;speak]"), "wuff purr");
        });
    }
});
(0, node_test_1.describe)("CustomClass", () => {
    (0, node_test_1.it)("takes the same data as a plain object", async () => {
        harness_1.bot.ext.classes.add(new __1.CustomClass({ name: "Counter", fields: { count: 0 } }));
        strict_1.default.equal(await (0, harness_1.output)("$new[c;Counter]$getField[c;count]"), "0");
    });
    (0, node_test_1.it)("is taken next to plain objects, alone or in arrays", async () => {
        harness_1.bot.ext.classes.add([new __1.CustomClass({ name: "Dog", extends: "Animal", fields: { sound: "woof" } })], {
            name: "Animal",
            fields: { sound: "..." },
            methods: { speak: "$return[$getField[this;sound]]" },
        });
        strict_1.default.equal(await (0, harness_1.output)("$new[d;Dog]$callMethod[d;speak]"), "woof");
    });
    (0, node_test_1.it)("is loaded from a class file", async () => {
        const index = JSON.stringify((0, node_path_1.join)(__dirname, "..", "index.js"));
        const root = folderWith({
            "pets.js": `const { CustomClass } = require(${index})\n` +
                `module.exports = [new CustomClass({ name: "Cat", fields: { lives: 9 } }), { name: "Fish" }]`,
        });
        harness_1.bot.ext.classes.load(root);
        strict_1.default.equal(await (0, harness_1.output)("$new[c;Cat]$getField[c;lives]|$classExists[Fish]"), "9|true");
    });
    (0, node_test_1.it)("wraps a plain object when resolved, and keeps a CustomClass as it is", () => {
        const custom = new __1.CustomClass({ name: "A" });
        strict_1.default.equal(harness_1.bot.ext.classes.resolve(custom), custom);
        strict_1.default.ok(harness_1.bot.ext.classes.resolve({ name: "B" }) instanceof __1.CustomClass);
    });
    (0, node_test_1.it)("is still exported under its previous name", () => {
        strict_1.default.equal(__1.ForgeClassBuilder, __1.CustomClass);
    });
});
//# sourceMappingURL=files.test.js.map