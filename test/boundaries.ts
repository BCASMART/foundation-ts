// Shared boundary / edge-case fixtures and seeded random generators, for reuse across test files.
// See TestProposals.md P3 #1 and #4.

import { INT32_MAX, INT32_MIN, UINT32_MAX } from "../src/types";

// Integer boundaries (as plain numbers) that repeatedly break naive `| 0` / `>>> 0`
// style code. Each is paired with ±1 neighbours.
export const IntegerBoundaries:number[] = [
    0, 1, -1,
    INT32_MAX, INT32_MAX + 1, INT32_MAX - 1,
    INT32_MIN, INT32_MIN - 1, INT32_MIN + 1,
    UINT32_MAX, UINT32_MAX + 1, UINT32_MAX - 1,
    UINT32_MAX + 2,
    Number.MAX_SAFE_INTEGER, -Number.MAX_SAFE_INTEGER,
] ;

// Non-finite / non-integer numeric values.
export const NonFiniteNumbers:number[] = [
    Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, 1.5, -1.5, -0,
] ;

// Values that are "foreign" to almost every foundation-ts class: any TSObject
// asked to compare()/isEqual() against one of these must answer undefined / false,
// never throw.
export const ForeignValues:any[] = [
    null, undefined, 0, 1, Number.NaN, "", "a string", true, false,
    {}, { nope: 1 }, [], [1, 2, 3], () => 0, Symbol("s"), 10n,
] ;

// String edge cases: empty, whitespace-only, lone surrogate, NFC/NFD pair,
// astral code point, control characters.
export const StringEdges = {
    empty: "",
    blank: "   \t \n ",
    loneHighSurrogate: "\uD83D",
    loneLowSurrogate: "\uDE00",
    nfc: "é",              // é  (precomposed)
    nfd: "é",             // é  (decomposed)
    astral: "\u{1F600}",        // 😀
    controls: "ab",
} ;

// Empty / one / two element collections.
export const CollectionShapes = {
    emptyArray: [] as any[],
    oneArray: [1],
    twoArray: [1, 2],
    emptySet: new Set<any>(),
    emptyMap: new Map<any, any>(),
} ;

// ============ seeded random generators ============
// mulberry32: a small seeded generator, so that the drawn values are the same at each run
// (a failure can be replayed: the tests put the drawn value in their labels)
export type RandomGenerator = () => number ;
export const RANDOM_SEED = 1814 ;

export function seededGenerator(seed:number):RandomGenerator {
    let a = seed >>> 0 ;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0 ;
        let t = a ;
        t = Math.imul(t ^ (t >>> 15), t | 1) ;
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61) ;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296 ;
    } ;
}
export const randomInt = (r:RandomGenerator, min:number, max:number) => min + Math.floor(r() * (max - min + 1)) ; // [min, max]
export const randomPick = <T>(r:RandomGenerator, a:readonly T[]):T => a[Math.floor(r() * a.length)] ;
export const randomBytes = (r:RandomGenerator, n:number) => Uint8Array.from({ length:n }, () => randomInt(r, 0, 255)) ;
export const randomWord = (r:RandomGenerator, chars:string, min:number, max:number) => Array.from({ length:randomInt(r, min, max) }, () => randomPick(r, [...chars])).join('') ;

// all the fixtures above, in one list: the values a function must survive (it may refuse them, never crash)
export const AllEdgeValues:any[] = [
    ...IntegerBoundaries, ...NonFiniteNumbers, ...ForeignValues, ...Object.values(StringEdges), ...Object.values(CollectionShapes)
] ;
// an edge value, or a JSON compatible one (no undefined, function, symbol, bigint, NaN or infinite number)
export const randomEdgeValue = (r:RandomGenerator) => randomPick(r, AllEdgeValues) ;
export const JSONEdgeValues:any[] = AllEdgeValues.filter(v => v !== undefined && !['function', 'symbol', 'bigint'].includes(typeof v) && !(typeof v === 'number' && !Number.isFinite(v)) && !(v instanceof Set) && !(v instanceof Map)) ;
