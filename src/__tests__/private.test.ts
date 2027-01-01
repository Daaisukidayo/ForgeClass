import assert from "node:assert/strict"
import { beforeEach, describe, it } from "node:test"
import { setTimeout as sleep } from "node:timers/promises"
import { bot, failure, json, output } from "./support/harness"

const WALLET =
    "$class[Wallet;" +
    "$field[owner]" +
    "$field[#pin;1234]" +
    "$field[#tries;0]" +
    "$constructor[$setField[this;owner;$env[owner]];owner]" +
    "$method[#check;$if[$env[pin]==$getField[this;#pin];true;false];pin]" +
    "$method[unlock;$setField[this;#tries;$math[$getField[this;#tries]+1]]$callMethod[this;#check;$env[pin]];pin]" +
    "$method[tries;$getField[this;#tries]]" +
    "$method[hasPin;$hasField[this;#pin]]" +
    "]"

beforeEach(async () => {
    bot.ext.classes.clear()
    await output(WALLET)
})

describe("# members", () => {
    it("are kept off the instance and out of every list", async () => {
        const env: Record<string, unknown> = {}
        await output("$new[w;Wallet;Ann]", env)

        assert.deepEqual(env.w, { __class: "Wallet", owner: "Ann" })
        assert.deepEqual(await json("$new[w;Wallet;Ann]$instanceFields[w]"), { owner: "Ann" })
        assert.deepEqual(await json("$classFields[Wallet]"), ["owner"])
        assert.deepEqual(await json("$classMethods[Wallet]"), ["unlock", "tries", "hasPin"])
    })

    it("are reached from the methods of their class", async () => {
        assert.equal(
            await output("$new[w;Wallet;Ann]$callMethod[w;unlock;0] $callMethod[w;unlock;1234] $callMethod[w;tries]"),
            "false true 2"
        )
        assert.equal(await output("$new[w;Wallet;Ann]$callMethod[w;hasPin]"), "true")
    })

    for (const code of ["$getField[w;#pin]", "$setField[w;#pin;1]", "$callMethod[w;#check;1]"]) {
        it(`are refused outside the class: ${code}`, async () => {
            assert.match(
                await failure(`$new[w;Wallet;Ann]${code}`),
                /Member "#\w+" can only be used inside the methods of its class/
            )
        })
    }

    it("aren't there for $hasField and $hasMethod outside the class", async () => {
        assert.equal(await output("$new[w;Wallet;Ann]$hasField[w;#pin]|$hasMethod[w;#check]"), "false|false")
    })

    it("are seen by $hasMethod from the methods of their class", async () => {
        await output("$class[H;$method[#run;1]$method[has;$hasMethod[this;#run]|$hasMethod[this;#nope]]]")
        assert.equal(await output("$new[h;H]$callMethod[h;has]"), "true|false")
    })

    it("let a default read the # fields declared before it", async () => {
        await output("$class[C;$field[#a;2]$field[#b;$math[$getField[this;#a]*5]]$method[b;$getField[this;#b]]]")
        assert.equal(await output("$new[c;C]$callMethod[c;b]"), "10")
    })

    it("are read by the default of a field declared after them", async () => {
        await output(
            "$class[C;$field[#base;10]$field[hp;$math[$getField[this;#base]*2]]$field[#max;$getField[this;hp]]" +
                "$method[max;$getField[this;#max]]]"
        )
        assert.equal(await output("$new[c;C]$getField[c;hp]|$callMethod[c;max]"), "20|20")
    })

    it("are empty for a default that runs before theirs", async () => {
        await output("$class[C;$field[hp;<$getField[this;#base]>]$field[#base;10]]")
        assert.equal(await output("$new[c;C]$getField[c;hp]"), "<>")
    })

    it("may share a name with a public member", async () => {
        await output("$class[S;$field[x;pub]$field[#x;priv]$method[both;$getField[this;x]/$getField[this;#x]]]")
        assert.equal(await output("$new[s;S]$callMethod[s;both]"), "pub/priv")
    })

    it("aren't mixed up with a field that reads the same after the class name", async () => {
        await output(
            "$class[S;$field[S#x;pub]$field[#x;priv]$field[#T#x;own]" +
                "$method[all;$getField[this;S#x]/$getField[this;#x]/$getField[this;#T#x]]]" +
                "$class[S#T;$extends[S]$field[#x;child]$method[set;$setField[this;#x;changed]]]"
        )

        assert.equal(await output("$new[t;S#T]$callMethod[t;set]$callMethod[t;all]"), "pub/priv/own")
    })

    it("can't be read on an instance loaded from JSON before a method sets them", async () => {
        await output(
            "$class[Safe;$field[#pin;1234]$method[open;$if[$env[pin]==$getField[this;#pin];true;false];pin]" +
                "$method[reset;$setField[this;#pin;$env[pin]];pin]]"
        )

        const load = "$new[s;Safe]$jsonLoad[q;$env[s]]"

        for (const pin of ["", "1234"]) {
            assert.match(
                await failure(`${load}$callMethod[q;open;${pin}]`),
                /Field "Safe\.#pin" was not saved with the instance and must be set before it is read`/
            )
        }
        assert.equal(
            await output(`${load}$callMethod[q;reset;5]$callMethod[q;open;5]|$callMethod[q;open;6]`),
            "true|false"
        )
    })
})

describe("# members and inheritance", () => {
    it("give a parent and a child their own # field of the same name", async () => {
        await output(
            "$class[Base;$field[#x;base]$method[baseX;$getField[this;#x]]]" +
                "$class[Child;$extends[Base]$field[#x;child]$method[childX;$getField[this;#x]]]"
        )

        assert.equal(await output("$new[c;Child]$callMethod[c;baseX]|$callMethod[c;childX]"), "base|child")
    })

    it("keep a parent's # field from its child", async () => {
        await output("$class[Base;$field[#x;1]]$class[Child;$extends[Base]$method[peek;$getField[this;#x]]]")
        assert.match(await failure("$new[c;Child]$callMethod[c;peek]"), /Class "Child" has no field "#x"/)
    })

    it("keep a parent's # method from $super", async () => {
        await output("$class[P;$method[#m;p]]$class[K;$extends[P]$method[go;$super[#m]]]")
        assert.match(await failure("$new[k;K]$callMethod[k;go]"), /Class "P" has no method "#m"/)
    })

    it("keep a child's # field from a default of its parent that goes on in $async", async () => {
        const env: Record<string, unknown> = {}
        await output(
            "$class[Base;$field[seen;no]$field[later;$async[$wait[5]$setField[this;seen;$getField[this;#pin]]]]]" +
                "$class[Child;$extends[Base]$field[#pin;1234]]$new[c;Child]",
            env
        )

        await sleep(40)
        assert.equal((env.c as { seen: unknown }).seen, "no")
    })

    it("reach another instance of the class, and nothing else", async () => {
        await output("$class[A;$field[#v;1]$method[peek;$getField[$env[other];#v];other]]$class[B;$field[n]]")

        assert.equal(await output("$new[a;A]$new[a2;A]$callMethod[a;peek;a2]"), "1")
        assert.match(
            await failure("$new[a;A]$new[b;B]$callMethod[a;peek;b]"),
            /Member "#v" belongs to class "A", but the instance is of class "B"/
        )
    })
})

describe("# names", () => {
    it("need a name after the #, and can't be #constructor", async () => {
        assert.match(await failure("$class[A;$field[#]]"), /The field is missing its name after the #/)
        assert.match(await failure("$class[A;$method[#constructor;1]]"), /Cannot use "#constructor" as a name/)
    })

    it("work in class files", async () => {
        bot.ext.classes.add({
            name: "Token",
            fields: { "#secret": "abc" },
            methods: { reveal: "$getField[this;#secret]" },
        })

        assert.equal(await output("$new[t;Token]$callMethod[t;reveal]"), "abc")
        assert.deepEqual(await json("$classFields[Token]"), [])
    })
})
