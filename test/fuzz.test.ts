// P3 #2 : TSParser.parse() fuzzing. Valid JSON texts are mutated, keys get the boundary values of
// test/boundaries.ts, random characters are assembled and deep structures are built. parse() must
// never throw anything else than a TSError, never hang, and what it accepts must be written back
// by stringify() and read again as the same value.

import { $equal } from "../src/compare";
import { TSColor } from "../src/tscolor";
import { TSData } from "../src/tsdata";
import { TSDate } from "../src/tsdate";
import { TSError } from "../src/tserrors";
import { TSParser } from "../src/tsparser";
import { TSTest } from "../src/tstester";
import { JSONEdgeValues, RANDOM_SEED, RandomGenerator, randomInt, randomPick, seededGenerator } from "./boundaries";

const __definition = {
    _mandatory:true, name:'string!', count:'int!', size:'unsigned', ratio:'number', flag:'boolean',
    when:'date', color:'color', data:'data', country:'country', tags:['string'], values:['int'],
    url:'url', email:'email', uuid:'uuid', phone:'phone', hexa:'hexa', jsdate:'jsdate', lang:'language', cur:'currency',
    dict:{ _keysType:'string', _valueItemsType:'int' }, obj:{ _keysCase:'lowercase', a:'int' }
} ;
const __value = {
    name:'x', count:1, size:2, ratio:1.5, flag:true, when:new TSDate(2024, 1, 2), color:TSColor.rgb(1, 2, 3),
    data:new TSData(Uint8Array.from([97, 98])), country:'FR', tags:['a'], values:[1], url:'https://a.com/', email:'a@b.fr',
    uuid:'0f8fad5b-d9cb-469f-a165-70867728950e', phone:'+33145247000', hexa:'abcd', jsdate:'2024-01-02', lang:'fr', cur:'EUR',
    dict:{ A:1 }, obj:{ A:2 }
} ;
const __junk = ['{', '}', '[', ']', '"', ':', ',', '0', '-', '1e999', 'null', 'true', '\\u0000', '\\ud800', '__proto__', 'é', '😀', ' ', '/*', '//', '\n', 'x'] ;
const __strings = ['x'.repeat(5000), '\u0000', '\uD800', '2024-13-45', '#zzz', 'not an url', 'https://', '+999', 'ZZ', '00', '=', 'Infinity', 'NaN', '1e400'] ;

// a source made in one of 4 ways
function _source(r:RandomGenerator, base:string, i:number):string {
    switch (i % 4) {
        case 0: {   // a few characters of a valid text are removed, inserted or replaced
            const chars = [...base] ;
            for (let j = randomInt(r, 1, 5) ; j > 0 ; j--) {
                const at = randomInt(r, 0, chars.length) ;
                const op = randomInt(r, 0, 2) ;
                if (op === 0) { chars.splice(at, 1) ; }
                else { chars.splice(at, op === 1 ? 0 : 1, randomPick(r, __junk)) ; }
            }
            return chars.join('') ;
        }
        case 1: {   // a key (or an unknown one) gets a boundary value
            const o = JSON.parse(base) ;
            o[randomPick(r, [...Object.keys(o), 'zz', '__proto__', 'constructor'])] = randomPick(r, [...JSONEdgeValues, ...__strings, [[[]]], { a:{ b:{} } }]) ;
            return JSON.stringify(o) ;
        }
        case 2: return Array.from({ length:randomInt(r, 0, 40) }, () => randomPick(r, __junk)).join('') ;
        default: {  // deep structures
            const d = randomInt(r, 1, 3000) ;
            return r() < 0.5 ? '['.repeat(d) + ']'.repeat(d) : '{"tags":' + '['.repeat(d) + ']'.repeat(d) + '}' ;
        }
    }
}

// [the source was accepted, the error found]
function _parsed(p:TSParser, s:string):[boolean, string|null] {
    try {
        const v = p.parse(s) ;
        if (v === null || v === undefined) { return [false, null] ; }
        // the fuzzing found that TSURL accepted an url with an empty hostname ('https://[.com/'), fixed in 1.8.14
        const s2 = p.stringify(v) ;
        return [true, !s2 || !$equal(p.parse(s2), v) ? `not read back: ${s}` : null] ;
    }
    catch (e) { return [false, e instanceof TSError ? null : `${e}: ${s.slice(0, 200)}`] ; }
}

export const fuzzGroups = TSTest.group("Fuzzing TSParser.parse()", async (group) => {
    group.unary("parse() of mutated, random and deep sources", async (t) => {
        const p = TSParser.define(__definition)! ;
        t.expect0(p).OK() ;
        const base = p.stringify(__value)! ;
        t.expect1(base).OK() ;
        const r = seededGenerator(RANDOM_SEED + 10) ;
        const errors:string[] = [] ;
        let accepted = 0 ;
        let slowest = 0 ;
        for (let i = 0 ; i < 4000 ; i++) {
            const s = _source(r, base, i) ;
            const start = Date.now() ;
            const [ok, error] = _parsed(p, s) ;
            if (ok) { accepted++ ; }
            if (error) { errors.push(`#${i} ${error}`) ; }
            slowest = Math.max(slowest, Date.now() - start) ;
        }
        t.expect2(errors).is([]) ;
        t.expect3(accepted > 100).true() ;     // the mutations do not refuse everything
        t.expect4(slowest < 1000).true() ;     // nothing hangs
    }) ;

    group.unary("parse() of sources which are not texts", async (t) => {
        const p = TSParser.define(__definition)! ;
        const errors:string[] = [] ;
        for (const v of JSONEdgeValues) {      // an array used to throw a TypeError
            try { p.parse(v as any) ; }
            catch (e) { if (!(e instanceof TSError)) { errors.push(`${String(v)}: ${e}`) ; } }
        }
        t.expect0(errors).is([]) ;
    }) ;
}) ;
