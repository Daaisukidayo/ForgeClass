import assert from "node:assert/strict"
import { beforeEach, describe, it } from "node:test"
import { setTimeout as sleep } from "node:timers/promises"
import { ForgeFunction } from "@tryforge/forgescript"
import { parseDeclaration } from "../functions/declaration"
import { bot, failure, json, output } from "./support/harness"

beforeEach(() => bot.ext.classes.clear())

describe("parseDeclaration", () => {
    it("reads the modifiers before the name", () => {
        assert.deepEqual(parseDeclaration("private readonly id", "field"), {
            ok: true,
            value: { name: "id", access: "private", static: false, readonly: true },
        })
        assert.deepEqual(parseDeclaration("static protected count", "field"), {
            ok: true,
            value: { name: "count", access: "protected", static: true, readonly: false },
        })
        assert.deepEqual(parseDeclaration("#token", "field"), {
            ok: true,
            value: { name: "#token", access: "private", static: false, readonly: false },
        })
    })

    for (const [text, kind, reason] of [
        ["", "field", /^The field is missing its name$/],
        [
            "privat hp",
            "field",
            /Unknown modifier "privat", must be one of: public, protected, private, static, readonly/,
        ],
        ["public private hp", "field", /Field "hp" cannot be both public and private/],
        ["private public run", "method", /Method "run" cannot be both private and public/],
        ["static static n", "field", /Modifier "static" is used twice/],
        ["protected #x", "field", /Field "#x" is private because of its # and cannot have access modifiers/],
        ["private #run", "method", /Method "#run" is private because of its # and cannot have access modifiers/],
        ["readonly run", "method", /Method "run" cannot be readonly/],
        ["static constructor", "method", /The constructor cannot have modifiers/],
    ] as const) {
        it(`refuses "${text}"`, () => {
            const parsed = parseDeclaration(text, kind)

            assert.equal(parsed.ok, false)
            if (!parsed.ok) assert.match(parsed.reason, reason)
        })
    }
})

const ACCOUNT =
    "$class[Account;" +
    "$field[private balance;0]" +
    "$field[protected owner]" +
    "$field[readonly id;7]" +
    "$constructor[$setField[this;owner;$env[owner]];owner]" +
    "$method[private log;$return[logged]]" +
    "$method[deposit;$setField[this;balance;$math[$getField[this;balance]+$env[n]]]$return[$getField[this;balance]];n]" +
    "$method[audit;$return[$callMethod[this;log]]]" +
    "$method[fields;$return[$instanceFields[this]]]" +
    "$method[rename;$setField[this;id;8]]" +
    "]"

describe("private and protected", () => {
    beforeEach(() => output(ACCOUNT))

    it("keep private members to their class", async () => {
        assert.equal(await output("$new[a;Account;Ann]$callMethod[a;deposit;5]|$callMethod[a;audit]"), "5|logged")

        assert.match(
            await failure("$new[a;Account;Ann]$getField[a;balance]"),
            /Cannot access private member "Account\.balance"/
        )
        assert.match(
            await failure("$new[a;Account;Ann]$setField[a;balance;9]"),
            /Cannot access private member "Account\.balance"/
        )
        assert.match(
            await failure("$new[a;Account;Ann]$callMethod[a;log]"),
            /Cannot access private member "Account\.log"/
        )
    })

    it("let a child reach protected members, but not private ones", async () => {
        await output(
            "$class[Savings;$extends[Account]$method[who;$return[$getField[this;owner]]]$method[peek;$return[$getField[this;balance]]]]"
        )

        assert.equal(await output("$new[s;Savings;Ann]$callMethod[s;who]"), "Ann")
        assert.match(
            await failure("$new[s;Savings;Ann]$callMethod[s;peek]"),
            /Cannot access private member "Account\.balance"/
        )
        assert.match(
            await failure("$new[a;Account;Ann]$getField[a;owner]"),
            /Cannot access protected member "Account\.owner"/
        )
    })

    it("let a parent use a protected member its child declares again", async () => {
        await output(
            "$class[Base;$field[protected hp;1]$method[protected step;base]" +
                "$method[run;$getField[this;hp] $callMethod[this;step]]]" +
                "$class[Child;$extends[Base]$field[protected hp;2]$method[protected step;child]]"
        )

        assert.equal(await output("$new[c;Child]$callMethod[c;run]"), "2 child")
        assert.match(await failure("$new[c;Child]$callMethod[c;step]"), /Cannot access protected member "Child\.step"/)
    })

    for (const [what, body, reason] of [
        [
            "a private field of its parent",
            "$field[private balance]",
            /Class "Savings" cannot declare member "balance" because it is private in class "Account"/,
        ],
        [
            "a private method of its parent",
            "$method[log;1]",
            /Class "Savings" cannot declare member "log" because it is private in class "Account"/,
        ],
        [
            "a public method as private",
            "$method[private audit;1]",
            /Member "Savings\.audit" cannot be private because it is public in class "Account"/,
        ],
        [
            "a protected field as private",
            "$field[private owner]",
            /Member "Savings\.owner" cannot be private because it is protected in class "Account"/,
        ],
    ] as const) {
        it(`don't let a child declare ${what}`, async () => {
            assert.match(await failure(`$class[Savings;$extends[Account]${body}]`), reason)
            assert.equal(await output("$classExists[Savings]"), "false")
        })
    }

    it("don't let a parent be replaced by one whose private member a child declares", async () => {
        await output("$class[Top;$field[x]]$class[Mid;$extends[Top]]$class[Low;$extends[Mid]$field[s]]")

        assert.match(
            await failure("$class[Top;$field[private s]]"),
            /Class "Low" cannot declare member "s" because it is private in class "Top"/
        )
        assert.deepEqual(await json("$classFields[Top]"), ["x"])

        bot.ext.classes.add({ name: "Top", fields: { "private s": "" } }, { name: "Low", extends: "Mid" })
        assert.deepEqual(await json("$classFields[Low]"), [])
    })

    it("let a child open a protected member", async () => {
        await output("$class[Open;$extends[Account]$field[owner]]")
        assert.equal(await output("$new[o;Open;Ann]$getField[o;owner]"), "Ann")
    })

    it("hide what can't be reached from the lists", async () => {
        assert.deepEqual(await json("$new[a;Account;Ann]$instanceFields[a]"), { id: 7 })
        assert.deepEqual(await json("$new[a;Account;Ann]$callMethod[a;fields]"), { balance: 0, owner: "Ann", id: 7 })
        assert.deepEqual(await json("$classFields[Account]"), ["id"])
        assert.deepEqual(await json("$classMethods[Account]"), ["deposit", "audit", "fields", "rename"])
        assert.equal(await output("$new[a;Account;Ann]$hasField[a;balance]|$hasField[a;id]"), "false|true")
        assert.equal(await output("$new[a;Account;Ann]$hasMethod[a;log]|$hasMethod[a;audit]"), "false|true")
    })
})

describe("code of a method that runs in a copied context", () => {
    beforeEach(() =>
        output(
            "$class[Base;$method[hi;hi]]" +
                "$class[Watch;$extends[Base]$field[private a;1]$field[protected b;2]$field[#c;3]$field[seen]" +
                "$method[private all;$getField[this;a]$getField[this;b]$getField[this;#c]$super[hi]]" +
                "$method[scoped;$return[$scope[$callMethod[this;all]$super[hi]]]]" +
                "$method[later;$setTimeout[$setField[this;seen;$callMethod[this;all]$super[hi]];1]]]"
        )
    )

    it("still reaches its class", async () => {
        const env: Record<string, unknown> = {}
        assert.equal(await output("$new[w;Watch]$callMethod[w;later]$callMethod[w;scoped]", env), "123hihi")

        await sleep(50)
        assert.equal((env.w as { seen: unknown }).seen, "123hihi")
    })

    it("isn't the code of a custom function the method calls", async () => {
        new ForgeFunction({
            name: "forgeClassPeek",
            params: ["variable"],
            code: "$return[$getField[$env[variable];a]]",
        }).populate()

        await output("$class[Peek;$field[private a;1]$method[run;$return[$forgeClassPeek[this]]]]")
        assert.match(await failure("$new[p;Peek]$callMethod[p;run]"), /Cannot access private member "Peek\.a"/)
    })
})

describe("readonly", () => {
    beforeEach(() => output(ACCOUNT))

    it("is set by a default or the constructor, and nowhere else", async () => {
        await output("$class[Tag;$field[readonly v]$constructor[$setField[this;v;$env[v]];v]]")

        assert.equal(await output("$new[t;Tag;x]$getField[t;v]"), "x")
        assert.match(await failure("$new[a;Account;Ann]$setField[a;id;8]"), /Field "Account\.id" is readonly`/)
        assert.match(await failure("$new[a;Account;Ann]$callMethod[a;rename]"), /Field "Account\.id" is readonly/)
    })

    it("keeps $super[constructor] to constructors", async () => {
        await output("$class[P;$constructor[1]]$class[C;$extends[P]$method[m;$super[constructor]]]")
        assert.match(await failure("$new[c;C]$callMethod[c;m]"), /\[constructor\] can only be used in a constructor/)
    })

    for (const later of [
        "$setTimeout[$try[$setField[this;v;2]];5]",
        "$async[$wait[5]$try[$setField[this;v;2]]]",
        "$async[$wait[5]$try[$super[constructor]]]",
    ]) {
        it(`isn't set by what the constructor leaves for later: ${later}`, async () => {
            await output(
                "$class[Base;$field[readonly v;1]$constructor[$setField[this;v;2]]]" +
                    `$class[Late;$extends[Base]$constructor[${later}]]` +
                    // Its constructor still runs when the one of Late is done
                    "$class[Slow;$extends[Late]$constructor[$super[constructor]$wait[20]]]"
            )

            for (const name of ["Late", "Slow"]) {
                const env: Record<string, unknown> = {}
                await output(`$new[l;${name}]`, env)

                await sleep(40)
                assert.equal((env.l as { v: unknown }).v, 1, name)
            }
        })
    }
})

describe("static", () => {
    beforeEach(() =>
        output(
            "$class[Counter;" +
                "$field[static count;0]" +
                "$field[static readonly MAX;3]" +
                "$field[private static secret;s]" +
                "$method[static bump;$setStatic[Counter;count;$math[$getStatic[Counter;count]+1]]$return[$getStatic[Counter;count]]]" +
                "$method[static peek;$return[$getStatic[Counter;secret]]]" +
                "$method[static who;$return[$isInstance[this]]]" +
                "$field[static self;$isInstance[this]]" +
                "$method[ask;$return[$callStatic[Counter;who] $getStatic[Counter;self]]]]"
        )
    )

    it("keeps one value for the class, across commands", async () => {
        assert.equal(await output("$callStatic[Counter;bump]|$callStatic[Counter;bump]"), "1|2")
        assert.equal(await output("$getStatic[Counter;count]"), "2")
    })

    it("refuses to change a readonly one, and keeps private ones in", async () => {
        assert.match(await failure("$setStatic[Counter;MAX;5]"), /Static field "Counter\.MAX" is readonly/)
        assert.equal(await output("$getStatic[Counter;MAX]"), "3")

        assert.match(await failure("$getStatic[Counter;secret]"), /Cannot access private member "Counter\.secret"/)
        assert.equal(await output("$callStatic[Counter;peek]"), "s")
    })

    it("has no this, and isn't mixed up with instance methods", async () => {
        await output(ACCOUNT)

        assert.equal(await output("$callStatic[Counter;who]"), "false")
        assert.equal(await output("$new[c;Counter]$callMethod[c;ask]"), "false false", "not the caller's either")
        assert.match(
            await failure("$new[c;Counter]$callMethod[c;bump]"),
            /Method "Counter\.bump" is static and must be called with \$callStatic/
        )
        assert.equal(await output("$new[c;Counter]$hasMethod[c;bump]"), "false")
        assert.match(
            await failure("$callStatic[Account;deposit;1]"),
            /Method "Account\.deposit" is not static and must be called on an instance with \$callMethod/
        )
        assert.match(
            await failure("$callStatic[Account;constructor;Ann]"),
            /The constructor can only be called with \$new, or with \$super in the constructor of a child class/
        )
    })

    it("is inherited, and $super reaches the parent's", async () => {
        await output(
            "$class[Base;$field[static n;1]$method[static hi;$return[base]]]" +
                "$class[Kid;$extends[Base]$method[static hi;$return[$super[hi] kid]]]"
        )

        assert.equal(await output("$callStatic[Kid;hi]|$getStatic[Kid;n]"), "base kid|1")
    })

    it("belongs to the class that declares it again when it is protected", async () => {
        await output(
            "$class[Base;$field[private static x;base]$method[protected static hi;base]]" +
                "$class[One;$extends[Base]$field[protected static x;one]$method[protected static hi;one]]" +
                ["Base", "One"]
                    .map(
                        (parent) =>
                            `$class[Of${parent};$extends[${parent}]$method[x;$getStatic[One;x]]$method[hi;$callStatic[One;hi]]]`
                    )
                    .join("")
        )

        assert.equal(await output("$new[k;OfOne]$callMethod[k;x] $callMethod[k;hi]"), "one one")
        assert.match(await failure("$new[k;OfBase]$callMethod[k;x]"), /Cannot access protected member "One\.x"/)
        assert.match(await failure("$new[k;OfBase]$callMethod[k;hi]"), /Cannot access protected member "One\.hi"/)
    })

    it("starts over when the class is declared again", async () => {
        await output("$setStatic[Counter;count;9]$class[Counter;$field[static count;0]]")
        assert.equal(await output("$getStatic[Counter;count]"), "0")
    })

    it("refuses a default that reads its own field", async () => {
        await output("$class[L;$field[static x;$getStatic[L;x]]]")
        assert.match(await failure("$getStatic[L;x]"), /Static field "L\.x" cannot be read in its own default/)
    })
})

describe("modifiers in class files", () => {
    it("are written before the name in the keys", async () => {
        bot.ext.classes.add({
            name: "F",
            fields: { "private hp": "1", "static readonly MAX": "2" },
            methods: { "static make": "$return[made]" },
        })

        assert.equal(await output("$getStatic[F;MAX]|$callStatic[F;make]"), "2|made")
        assert.match(await failure("$new[f;F]$getField[f;hp]"), /Cannot access private member "F\.hp"/)
    })
})
