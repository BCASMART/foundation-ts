import { TSTest } from "../src/tstester";
import { $clearmemo, $memoized, TSBound, TSExclusive, TSLazy, TSMemoize, TSSingleFlight, TSTrace, TSTracer } from "../src/decorators"
import { $sleep } from "../src/utils"

class P {
    constructor(public firstName:string, public lastName:string) {}

    // @ts-ignore
    @TSTrace
    // @ts-ignore
    public completeName():string { return `${this.firstName.capitalize()} ${this.lastName.toLocaleUpperCase()}` ; }

    // @ts-ignore
    @TSTrace
    // @ts-ignore
    public computation(n:number) { for (let i = 0 ; i < n ; i++) {} }

    // @ts-ignore
    @TSTrace
    // @ts-ignore
    public square(n:number) { return n*n ; }

    // @ts-ignore
    @TSTrace
    // @ts-ignore
    public boom():void { throw new Error('kaboom') ; }

    // @ts-ignore
    @TSTrace()
    // @ts-ignore
    public static create(firstName:string):P { return new P(firstName, 'X') ; }

    // @ts-ignore
    @TSTrace
    // @ts-ignore
    public async later(n:number):Promise<number> { await new Promise(r => setTimeout(r, 5)) ; return n + 1 ; }

    // @ts-ignore
    @TSTrace
    // @ts-ignore
    public async laterBoom():Promise<number> { await new Promise(r => setTimeout(r, 5)) ; throw new Error('async kaboom') ; }
}

const ownLogs:string[] = [] ;
class Q {
    // @ts-ignore
    @TSTrace({ log:(s:string) => ownLogs.push(s), write:(s:string) => ownLogs.push(s), label:'Q.renamed' })
    // @ts-ignore
    public double(n:number) { return 2*n ; }
}

// ===== @TSLazy, @TSBound, @TSExclusive, @TSSingleFlight, @TSMemoize and @TSTrace({ slowerThan })
let lazyCalls = 0 ;
class L {
    constructor(public n:number) {}
    // @ts-ignore
    @TSLazy
    // @ts-ignore
    public get square():number { lazyCalls++ ; return this.n * this.n ; }

    // @ts-ignore
    @TSLazy
    // @ts-ignore
    public static get table():number[] { lazyCalls++ ; return [1, 2] ; }
}

class B {
    constructor(public name:string) {}
    // @ts-ignore
    @TSBound
    // @ts-ignore
    public hello():string { return `hello ${this.name}` ; }
}
class B2 extends B {
    public override hello():string { return `${super.hello()}!` ; }
}
class B3 extends B {}

const exclusiveLog:string[] = [] ;
class X {
    constructor(public name:string) {}
    // @ts-ignore
    @TSExclusive
    // @ts-ignore
    public async step(s:string):Promise<string> {
        exclusiveLog.push(`+${this.name}${s}`) ;
        await $sleep(5) ;
        exclusiveLog.push(`-${this.name}${s}`) ;
        return s ;
    }
}

class F {
    public calls = 0 ;
    // @ts-ignore
    @TSSingleFlight
    // @ts-ignore
    public async get(id:string):Promise<string> { const c = ++this.calls ; await $sleep(1) ; return `${id}${c}` ; }

    // @ts-ignore
    @TSSingleFlight({ key:(a:string, b:string) => `${a}/${b}` })
    // @ts-ignore
    public async pair(a:string, b:string):Promise<string> { const c = ++this.calls ; await $sleep(1) ; return `${a}${b}${c}` ; }
}

let memoCalls = 0 ;
class M {
    constructor(public k:number) {}
    // @ts-ignore
    @TSMemoize
    // @ts-ignore
    public times(n:number):number { memoCalls++ ; return n * this.k ; }

    // @ts-ignore
    @TSMemoize({ shared:true, ttl:60 })
    // @ts-ignore
    public plus(n:number):number { memoCalls++ ; return n + 1 ; }

    // @ts-ignore
    @TSMemoize()
    // @ts-ignore
    public async fails(_n:number):Promise<number> { memoCalls++ ; throw new Error('no') ; }

    // @ts-ignore
    @TSMemoize({ maxCount:10 })
    // @ts-ignore
    public static twice(n:number):number { memoCalls++ ; return 2 * n ; }
}

const slowLogs:string[] = [] ;
const slowOptions = { slowerThan:20, log:(s:string) => slowLogs.push(s), write:(s:string) => slowLogs.push(s) } ;
class T {
    // @ts-ignore
    @TSTrace(slowOptions)
    // @ts-ignore
    public wait(ms:number):number { const end = Date.now() + ms ; while (Date.now() < end) { /* busy */ } return ms ; }

    // @ts-ignore
    @TSTrace(slowOptions)
    // @ts-ignore
    public boom():void { throw new Error('slow kaboom') ; }

    // @ts-ignore
    @TSTrace(slowOptions)
    // @ts-ignore
    public async later(ms:number):Promise<number> { await $sleep(ms) ; return ms ; }
}

// the fast calls are checked with a high threshold: a pause of the machine cannot make them traced
const fastOptions = { ...slowOptions, slowerThan:5000 } ;
class TFast {
    // @ts-ignore
    @TSTrace(fastOptions)
    // @ts-ignore
    public wait(ms:number):number { const end = Date.now() + ms ; while (Date.now() < end) { /* busy */ } return ms ; }

    // @ts-ignore
    @TSTrace(fastOptions)
    // @ts-ignore
    public async later(ms:number):Promise<number> { await $sleep(ms) ; return ms ; }
}

// a fake context of a standard decorator, whose initializers are run by run()
function _context(kind:string, name:string, isStatic:boolean = false) {
    const initializers:Function[] = [] ;
    return {
        kind:kind, name:name, static:isStatic, private:false,
        addInitializer:(f:Function) => { initializers.push(f) ; },
        run:(receiver:any) => { for (const f of initializers) { f.call(receiver) ; } }
    } as any ;
}

// defines a method or a getter decorated by a standard decorator
function _define(o:any, name:string, f:any, getter:boolean = false) {
    Object.defineProperty(o, name, getter ? { get:f, configurable:true } : { value:f, writable:true, configurable:true }) ;
}

// collects the traces of the default outputs as lines
function _captureDefaultOutputs():string[] {
    const logs:string[] = [] ;
    let currentLog = '' ;
    TSTracer.setDefaults({
        log:(s:string) => { currentLog += s ; logs.push(currentLog) ; currentLog = '' ; },
        write:(s:string) => { currentLog += s ; }
    }) ;
    return logs ;
}

export const decoratorGroups = TSTest.group("Decorators", async (group) => {

    group.unary('@TSTrace', async (t) => {
        TSTracer.resetIndex() ;
        const logs = _captureDefaultOutputs() ;

        const p1 = new P('jean-philippe', 'Durand') ;
        const name = p1.completeName() ;
        p1.computation(100000) ;
        const s = p1.square(12) ;
        t.expect1(name).is('Jean-Philippe DURAND') ;
        t.expect2(s).is(144) ;
        const lines = logs.map(l => {
            return l.includes('---- executed') ? '---- done ----' : l ;
        }) ;

        t.expect3(lines).is([
            '&0',
            '&l---- trace &y0 &l----',
            "&oP&w.&pcompleteName&w(&c&w) = &j'Jean-Philippe DURAND'&0",
            '---- done ----',
            '&0',
            '&l---- trace &y1 &l----',
            '&oP&w.&pcomputation&w(&c100000&w) = &jundefined&0',
            '---- done ----',
            '&0',
            '&l---- trace &y2 &l----',
            '&oP&w.&psquare&w(&c12&w) = &j144&0',
            '---- done ----',
        ]) ;
        t.expect4(TSTracer.index).is(3) ;

        // a traced method that throws must log the error and rethrow it
        let threw = false ;
        try { p1.boom() ; } catch (e) { threw = (e as Error).message === 'kaboom' ; }
        t.expect5(threw).true() ;
        t.expect6(logs.some(l => l.includes('did encounter error'))).true() ;

        TSTracer.resetDefaults() ;
        t.expect7(TSTracer.defaultLog).is(TSTracer.originalLog) ;
        t.expect8(TSTracer.defaultWrite).is(TSTracer.originalWrite) ;

        // exercise the default sinks (originalLog / originalWrite)
        t.expect9(() => { TSTracer.originalLog('') ; TSTracer.originalWrite('') ; }).doesNotThrow() ;
    }) ;

    group.unary('@TSTrace on static methods', async (t) => {
        TSTracer.resetIndex() ;
        const logs = _captureDefaultOutputs() ;
        const p = P.create('ann') ;
        TSTracer.resetDefaults() ;
        t.expect0(p.firstName).is('ann') ;
        t.expect1(logs[2]).is("&oP&w.&pcreate&w(&c'ann'&w) = &jP { firstName: 'ann', lastName: 'X' }&0") ; // was "Function.create"
    }) ;

    group.unary('@TSTrace on asynchronous methods', async (t) => {
        TSTracer.resetIndex() ;
        const logs = _captureDefaultOutputs() ;
        const p = new P('a', 'b') ;
        const v = await p.later(1) ;
        let error = '' ;
        try { await p.laterBoom() ; } catch (e) { error = (e as Error).message ; }
        TSTracer.resetDefaults() ;
        t.expect0(v).is(2) ;
        t.expect1(error).is('async kaboom') ;
        t.expect2(logs[2]).is('&oP&w.&plater&w(&c1&w) = &jpromise&0') ;
        t.expect3(logs[3].startsWith('&l---- trace &y0&l resolved = &j2&l in &o')).true() ;  // the real result, when settled
        t.expect4(logs[6]).is('&oP&w.&platerBoom&w(&c&w) = &jpromise&0') ;
        t.expect5(logs[7]).is('&R&w trace 1 did encounter error Error: async kaboom &0') ; // the rejection is traced
    }) ;

    group.unary('@TSTrace() with options', async (t) => {
        TSTracer.resetIndex() ;
        const defaultLogs = _captureDefaultOutputs() ;
        const v = new Q().double(4) ;
        TSTracer.resetDefaults() ;
        t.expect0(v).is(8) ;
        t.expect1(defaultLogs).is([]) ;  // the specific outputs are used
        t.expect2(ownLogs.slice(0, 4)).is(['&0', '&l---- trace &y0 &l----', '&oQ&w.&prenamed&w(&c4&w) ', '= &j8&0']) ;
    }) ;

    group.unary('@TSTrace as a standard decorator', async (t) => {
        TSTracer.resetIndex() ;
        const logs:string[] = [] ;
        const context = { kind:'method', name:'triple', static:false, private:false } as any ;
        const triple = TSTrace({ log:(s:string) => logs.push(s), write:(s:string) => logs.push(s) })(function(this:any, n:number) { return 3*n ; }, context) ;
        class R { public triple = triple ; }
        t.expect0(new R().triple(2)).is(6) ;
        t.expect1(logs[2]).is('&oR&w.&ptriple&w(&c2&w) ') ;
        const plain = TSTrace(function(n:number) { return n ; }, context) ;
        t.expect2($isfunctionLike(plain)).true() ;
    }) ;

    group.unary('@TSTrace({ slowerThan })', async (t) => {
        TSTracer.resetIndex() ;
        slowLogs.length = 0 ;
        const fast = new TFast() ;
        fast.wait(0) ;
        await fast.later(0) ;
        t.expect0(slowLogs).is([]) ;            // fast calls: not traced
        t.expect1(TSTracer.index).is(0) ;       // and no index taken
        const o = new T() ;
        o.wait(25) ;
        t.expect2(slowLogs.slice(0, 4)).is(['&0', '&l---- trace &y0 &l----', '&oT&w.&pwait&w(&c25&w) ', '= &j25&0']) ;
        t.expect3(() => o.boom()).throws() ;    // an error is always traced
        t.expect4(slowLogs.slice(5, 9)).is(['&0', '&l---- trace &y1 &l----', '&oT&w.&pboom&w(&c&w) ', '&R&w did encounter error Error: slow kaboom &0']) ;
        await o.later(25) ;
        t.expect5(slowLogs[11]).is('&oT&w.&plater&w(&c25&w) ') ;
        t.expect6(slowLogs[13].startsWith('&l---- trace &y2&l resolved = &j25&l in &o')).true() ;

        // standard decorator
        const logs:string[] = [] ;
        const ctx = _context('method', 'f') ;
        const f = TSTrace({ slowerThan:1000, log:(s:string) => logs.push(s), write:(s:string) => logs.push(s) })(function(n:number) { if (n < 0) { throw new Error('neg') ; } return n ; }, ctx) ;
        t.expect7(f(1)).is(1) ;
        t.expect8(logs).is([]) ;
        t.expect9(() => f(-1)).throws() ;
        t.expectA(logs[3]).is('&R&w did encounter error Error: neg &0') ;
        t.expectB(() => TSTrace({ slowerThan:-1 })(function() {}, ctx)).throws() ;
    }) ;

    group.unary('@TSLazy', async (t) => {
        lazyCalls = 0 ;
        const l = new L(3) ;
        t.expect0([l.square, l.square, new L(2).square]).is([9, 9, 4]) ;
        t.expect1(lazyCalls).is(2) ;            // once per instance
        t.expect2(Object.getOwnPropertyDescriptor(l, 'square')).is({ value:9, writable:false, enumerable:false, configurable:true }) ;
        t.expect3([L.table, L.table]).is([[1, 2], [1, 2]]) ;
        t.expect4(lazyCalls).is(3) ;            // a static getter: once for the class
        t.expect5(() => TSLazy(function() {}, _context('method', 'm'))).throws() ;
        t.expect6(() => TSLazy({}, 'm', { value:() => 0 })).throws() ;

        // standard decorator
        let calls = 0 ;
        class S { constructor(public n:number) {} }
        _define(S.prototype, 'cube', TSLazy(function(this:S) { calls++ ; return this.n ** 3 ; }, _context('getter', 'cube')), true) ;
        const s = new S(2) as any ;
        t.expect7([s.cube, s.cube, (new S(3) as any).cube]).is([8, 8, 27]) ;
        t.expect8(calls).is(2) ;
    }) ;

    group.unary('@TSBound', async (t) => {
        const b = new B('ann') ;
        const hello = b.hello ;
        t.expect0(hello).toStrictlyBe(b.hello) ;       // always the same function
        t.expect1(hello()).is('hello ann') ;   // detached
        t.expect2(B.prototype.hello.call(new B('bob'))).is('hello bob') ; // not bound on the prototype
        const b2 = new B2('cat') ;
        const hello2 = b2.hello ;
        t.expect3([b2.hello(), hello2.call(b2)]).is(['hello cat!', 'hello cat!']) ; // the subclass method is kept
        t.expect4(Object.hasOwn(b2, 'hello')).false() ;
        const b3 = new B3('dan') ;
        const hello3 = b3.hello ;
        t.expect5(hello3()).is('hello dan') ;

        // standard decorator
        const ctx = _context('method', 'hi') ;
        const hi = TSBound(function(this:any) { return this.name ; }, ctx) ;
        class S { constructor(public name:string) { ctx.run(this) ; } }
        _define(S.prototype, 'hi', hi) ;
        const s = new S('eve') as any ;
        const f = s.hi ;
        t.expect6(f).toStrictlyBe(s.hi) ;
        t.expect7([f(), new S('fay') as any].map((x:any) => typeof x === 'string' ? x : x.hi())).is(['eve', 'fay']) ;
        t.expect8(() => TSBound(function() {}, _context('getter', 'g'))).throws() ;
    }) ;

    group.unary('@TSExclusive', async (t) => {
        exclusiveLog.length = 0 ;
        const x = new X('x'), y = new X('y') ;
        const r = await Promise.all([x.step('1'), x.step('2'), y.step('1')]) ;
        t.expect0(r).is(['1', '2', '1']) ;
        // the calls on x are sequential, y runs in parallel
        t.expect1(exclusiveLog.filter(s => s.includes('x'))).is(['+x1', '-x1', '+x2', '-x2']) ;
        t.expect2(exclusiveLog.indexOf('+y1') < exclusiveLog.indexOf('-x1')).true() ;

        // standard decorator on a static method: one queue for the class
        const log:string[] = [] ;
        const run = TSExclusive(async function(s:string) { log.push(`+${s}`) ; await $sleep(2) ; log.push(`-${s}`) ; }, _context('method', 'run', true)) ;
        await Promise.all([run.call({}, 'a'), run.call({}, 'b')]) ;
        t.expect3(log).is(['+a', '-a', '+b', '-b']) ;
    }) ;

    group.unary('@TSSingleFlight', async (t) => {
        const f = new F(), g = new F() ;
        const p = f.get('a') ;
        t.expect0(f.get('a')).toStrictlyBe(p) ;        // shared while pending
        t.expect1(f.get('b') === p || g.get('a') === p).false() ; // per key and per instance
        t.expect2(await p).is('a1') ;
        t.expect3(await f.get('a')).is('a3') ; // forgotten once settled
        const q = f.pair('a', 'b') ;
        t.expect4([f.pair('a', 'b') === q, f.pair('a', 'c') === q]).is([true, false]) ;

        // standard decorator with options
        let calls = 0 ;
        const load = TSSingleFlight({ key:(a:number, b:number) => a + b })(async function(a:number, b:number) { calls++ ; await $sleep(1) ; return a * b ; }, _context('method', 'load')) ;
        const o = {} ;
        const r = load.call(o, 1, 3) ;
        t.expect5(load.call(o, 2, 2)).toStrictlyBe(r) ;   // same key
        t.expect6([await r, calls]).is([3, 1]) ;
    }) ;

    group.unary('@TSMemoize, $memoized() and $clearmemo()', async (t) => {
        memoCalls = 0 ;
        const m1 = new M(2), m2 = new M(3) ;
        t.expect0([m1.times(5), m1.times(5), m2.times(5)]).is([10, 10, 15]) ;
        t.expect1(memoCalls).is(2) ;            // one cache per instance
        t.expect2($memoized(m1, 'times')?.size).is(1) ;
        t.expect3($memoized(new M(1), 'times')).null() ; // not created yet
        t.expect4([m1.plus(1), m2.plus(1), M.twice(4), M.twice(4)]).is([2, 2, 8, 8]) ;
        t.expect5(memoCalls).is(4) ;            // a shared cache and a static one
        t.expect6($memoized(m1, 'plus')).toStrictlyBe($memoized(m2, 'plus')) ;
        t.expect7($memoized(M, 'twice')?.size).is(1) ;
        await t.expect8(m1.fails(1)).rejects('no') ;
        await new Promise(r => setTimeout(r, 0)) ;
        t.expect9($memoized(m1, 'fails')?.has(1)).false() ; // a rejected promise is not kept
        t.expectA($clearmemo(m1)).is(2) ;     // times and fails
        t.expectB([$memoized(m1, 'times')?.size, $memoized(m2, 'times')?.size, $memoized(m1, 'nothing')]).is([0, 1, null]) ;

        // errors when decorating
        const fn = function(n:number) { return n ; } ;
        t.expectC(() => TSMemoize({ shared:true })(fn, _context('method', 'a'))).throws() ;
        t.expectD(() => TSMemoize(fn, _context('method', 'b', true))).throws() ;
        t.expectE(() => TSMemoize({ sweepInterval:10 })(fn, _context('method', 'c'))).throws() ;

        // standard decorators
        let calls = 0 ;
        class S {}
        _define(S.prototype, 'sq', TSMemoize(function(n:number) { calls++ ; return n * n ; }, _context('method', 'sq'))) ;
        _define(S, 'cube', TSMemoize({ ttl:10 })(function(n:number) { calls++ ; return n ** 3 ; }, _context('method', 'cube', true))) ;
        const s1 = new S() as any, s2 = new S() as any ;
        t.expectF([s1.sq(3), s1.sq(3), s2.sq(3), (S as any).cube(2), (S as any).cube(2)]).is([9, 9, 9, 8, 8]) ;
        t.expectG(calls).is(3) ;
        t.expectH([$memoized(s1, 'sq')?.size, $memoized(S, 'cube')?.size]).is([1, 1]) ;
    }) ;
}) ;

function $isfunctionLike(f:any):boolean { return typeof f === 'function' ; }
