// Leaf module (see core.ts): it may only import, at runtime, types.ts, string_tables.ts, tserrors.ts and
// other *core.ts modules, without any cycle between them (checked by `npm run verify-cores`).
// Not exported from index.ts: every function here is re-exported, with the same name and the same
// function object, by its historical module.
import { Nullable, email, UUID, UUIDVersion, UINT_MAX, EMAIL_MIN_LENGTH, EMAIL_MAX_LENGTH, UUID_LENGTH } from "./types";

// core imports
import { $ftrim, $isarray, $ok, $strlen, $value } from "./core";
import { FoundationFindAllWhitespacesRegex, FoundationFindStrictWhitespacesRegex, FoundationHTMLEncoding, FoundationStricWhiteSpacesNumberCodeSet, FoundationWhiteSpacesNumberCodeSet } from "./string_tables";
import { $transliterate } from "./transliteration";

export interface TSStringOptions {
    objectToStringConversion: (v:any) => string ;
    nullRepresentation:string ;
    undefinedRepresentation:string ;
    trueValue: string ;
    falseValue: string ;
}
/** @deprecated use TSStringOptions */
export type $stringOptions = TSStringOptions ;

const __default$stringOptions: TSStringOptions = {
    // mirrors what `${v}` / String(v) actually do — ToPrimitive with hint
    // "string" — but never throws, and is stricter than the real algorithm
    // about what counts as a usable answer at each step, since none of these
    // methods are trusted to respect the contract their name implies :
    //   1. [Symbol.toPrimitive]('string') : only a string or a symbol counts.
    //      A symbol is routed back through $string()'s own symbol case rather
    //      than used directly, since `${aSymbol}` throws. Anything else
    //      (including a number — it did not honour the 'string' hint we gave
    //      it) is trashed : we don't trust a hint-ignoring answer.
    //   2. toString() : only a string counts — its entire contract is to
    //      return one, and every standard/native object that has a callable
    //      toString (own or inherited, right down to boxed Boolean/BigInt/
    //      Symbol) already does. Anything else is trashed.
    //   3. valueOf() : last resort ; a string or a number counts (the two
    //      shapes real wrapper objects hand back), anything else — including
    //      the default Object.prototype.valueOf, which just returns the
    //      object itself — is trashed.
    // A method that throws is treated exactly like one that returned nothing
    // usable : move on to the next. None of the three accepted result types
    // (string/symbol/number) ever depend on TSStringOptions to format, so the
    // bare recursive $string(p) below needs no options forwarded.
    objectToStringConversion: (v:any):string => {
        const p = _safecall(v, Symbol.toPrimitive, 'string') ;
        if (typeof p === 'string') { return p ; }
        if (typeof p === 'symbol') { return $symbol2string(p) ; }

        const s = _safecall(v, 'toString') ;
        if (typeof s === 'string') { return s ; }

        const n = _safecall(v, 'valueOf') ;
        if (typeof n === 'string') { return n ; }
        return typeof n === 'number' ? ''+n : '' ; // fastest number conversion (see $string() for details)
    },
    nullRepresentation: '',
    undefinedRepresentation: '',
    trueValue: 'true',
    falseValue: 'false'
} ;

export function $string(v:any, options?:TSStringOptions) : string {
    const opts = options ?? __default$stringOptions ;
    const t = typeof(v) ;
    switch (t) {
        case 'string': return v ;
        case 'symbol': return $symbol2string(v) ; // exports the symbol local or global key xxx instead of 'Symbol(xxx)
        case 'undefined': return opts.undefinedRepresentation ;
        case 'object':
            if (v === null) { return opts.nullRepresentation ; }
            // a boxed Boolean (`new Boolean(...)`/`Object(true)`) is the one wrapper
            // whose plain-object route (toString() -> "true"/"false") would silently
            // bypass trueValue/falseValue ; boxed Number/BigInt/String have no such
            // customizable representation to bypass, so only this one needs
            // intercepting before it ever reaches objectToStringConversion.
            if (v instanceof Boolean) { return v.valueOf() ? opts.trueValue : opts.falseValue ; } // NOSONAR: here we check an object, so instanceof is necessary
            return opts.objectToStringConversion(v) ;
        case 'boolean': return v ? opts.trueValue : opts.falseValue ;
        case 'number': return ''+v ; // fastest way to convert a number to string (twice as fast as calling v.toString() or String(v))
        default: return v.toString() ; // Function, BigInt and Number have a toString() method
    }
}

export function $symbol2string(v:symbol):string {
    const s = v.toString() ;
    if (s.startsWith('Symbol(') && s.endsWith(')')) {
        return s.slice(7, -1) ;
    }
    return $value(Symbol.keyFor(v), '') ;
}

// calls v[method](...args) and returns its result, or undefined if v has no such
// method or if the call throws (a method that throws is treated like one that
// returned nothing usable). The method itself is read outside of the try block.
function _safecall(v:any, method:string|symbol, ...args:any[]):any {
    const fn = v[method] ;
    if (typeof fn !== 'function') { return undefined ; }
    try { return fn.apply(v, args) ; }
    catch { return undefined ; }
}

// right-trim
export function $rtrim(s: Nullable<string>): string {
    if (!$strlen(s)) { return ''; }
    const str = s! ; const n = str.length ;
    let j = n ;
    while (j > 0 && FoundationWhiteSpacesNumberCodeSet.has(str.codePointAt(j - 1)!)) { j-- ; }
    return j === n ? str : str.slice(0, j) ;
}

/*
 * this function now tries to interpret LF (\n), other unicode line and paragraph separator and CR+LF as lines separators
 * it uses 'The Unicode Standard, Version 4.0, issued by the Unicode - Chapter 5.8 NewLine Guidelines' to assert lines separation policy
 * 
 * In this chapter, simple text lines separator could be CR, LF, CRLF, FF, NEL, LS or PS. The VT character (0x000B) is considered to
 * be used only in Microsoft Word and is not considered here as a line separator
 * 
 * If useOnlyASCIISeparators is set, only CR, LF and CRLF are used as line separators
 * 
 */
// CR, LF and, for the second one, FF, NEL, LS and PS
function _isASCIILineSeparator(c:number):boolean { return c === 0x0D || c === 0x0A ; }
function _isLineSeparator(c:number):boolean { return c === 0x0D || c === 0x0A || c === 0x2028 || c === 0x2029 || c === 0x85 || c === 0x0C ; }

export function $lines(s: Nullable<string>, useOnlyASCIISeparators: Nullable<boolean> = false): string[] {
    const len = $strlen(s) ;
    if (!len) { return $ok(s) ? [''] : [] ; }
    const isSeparator = useOnlyASCIISeparators ? _isASCIILineSeparator : _isLineSeparator ;
    const ret: string[] = [] ;
    let lastPosition = 0, pos = 0 ;
    while (pos < len) {
        const c = s!.codePointAt(pos)!;
        if (!isSeparator(c)) { pos++ ; continue ; }
        ret.push(s!.slice(lastPosition, pos)) ;
        // CR LF is a single separator
        pos += c === 0x0D && s!.codePointAt(pos + 1) === 0x0A ? 2 : 1 ;
        lastPosition = pos ;
    }
    ret.push(s!.slice(lastPosition)) ; // the last line is empty when the string ends with a separator
    return ret;
}

export function $strings(...values: Array<Nullable<string[] | string>>) : string[]
{
    // for now we try to avoid single parameter string[] or string copy
    switch (values.length) {
        case 0: 
            return [] ;
        case 1: 
            if (typeof values[0] === 'string') { return values as string[] ; }
            return $isarray(values[0]) ? values[0] : [] ;
        default:{
            const ret:string[] = [] ;
            values.forEach(v => {
                if (typeof v === 'string') { ret.push(v) ; }
                else if ($isarray(v)) { v.forEach(s => ret.push(s))}
            });
            return ret ;        
        }
    }
}

// the smallest email is a@b.xx where xx is the domain name, and the longest one
// has 254 characters (RFC 5321), which also bounds the validation time
export function $email(s:Nullable<string>) : email | null
{
    const v = $ftrim(s) ;
    if (v.length < EMAIL_MIN_LENGTH || v.length > EMAIL_MAX_LENGTH || !_isEmailString(v)) { return null ; }
    return v.toLowerCase() as email ;
}

export function $UUID(s:Nullable<string>, version?:Nullable<UUIDVersion> /* default version is UUIDv1 */) : UUID | null
{
    if (typeof s !== 'string') { return null ; }
    const regex = version === 4 ? __uuidV4Regex : __uuidV1Regex ;
    return _regexvalidatedstring<UUID>(regex, s, UUID_LENGTH, UUID_LENGTH) ;
}

/** @internal */
export const __uuidV1Regex:RegExp   = /^[A-F\d]{8}-[A-F\d]{4}-[A-F\d]{4}-[A-F\d]{4}-[A-F\d]{12}$/i ;

/** @internal */
export const __uuidV4Regex:RegExp = /^[A-F\d]{8}-[A-F\d]{4}-4[A-F\d]{3}-[89AB][A-F\d]{3}-[A-F\d]{12}$/i ;

// BUG fixed:
// ===========================================================================
// An email is split on its last '@' (the domain part cannot contain any '@'), and its two parts
// are checked separately. Both regular expressions are linear: each label is a run of non-dot
// characters which must be followed by an actual '.', so there is only one way to partition a
// given string. The domain is either a dot separated list of labels whose last one has at least
// 2 characters, or an IPv4 address. It used to end with an alternative [\d.]+ which overlapped the
// labels (eg. "a@" + "1.".repeat(n) + "!" had a quadratic backtracking : 1.3 s for n = 20000).
const __emailLocalPartRegex:RegExp = /^(?:[^<>()[\]\s@".,;:]+(?:\.[^<>()[\]\s@".,;:]+)*|".+")$/ ;
const __emailDomainRegex:RegExp = /^(?:(?:[^<>()\s@".,;]+\.)*[^<>()\s@".,;:]{2,}|\d{1,3}(?:\.\d{1,3}){3})$/ ;

function _isEmailString(v:string):boolean {
    const i = v.lastIndexOf('@') ;
    return i > 0 && __emailLocalPartRegex.test(v.slice(0, i)) && __emailDomainRegex.test(v.slice(i + 1)) ;
}

function _regexvalidatedstring<T>(regex:RegExp, s:Nullable<string>, minLength?:Nullable<number>, maxLength?:number) : T | null 
{
	const v = $ftrim(s) ;
    const min = $value(minLength, 1) ;
    const max = $value(maxLength, UINT_MAX) ;
	if (v.length < min || v.length > max || !regex.test(v)) { return null ; }
	return <T><unknown>v ;
}

// $ascii() and $strictascii() functions performs state of the art transliterations
// conforms to bca-foundation-rs code
export function $ascii(source: Nullable<string>): string {
    return $strlen(source) ? $transliterate(source!, false)! : '';
}

export function $strictascii(source: Nullable<string>): string | null {
    return $ok(source) ? $transliterate(source!, true)! : null ;
}

// warning: use this function only on path component, never on paths !
export function $asciifs(source: Nullable<string>, posix: Nullable<boolean> = false): string {
    source = $ftrim(source);
    if (!source.length) { return '' };
    source = $ascii(source).replace(/[^ -\uFFFF]/g, ''); // removes control characters (U+0000 to U+001F)
    if (!source.length) { return '' };
    return posix ? source.replace(/[^\w.-]/g, '_') : source.replace(/[<>:"/\\*?|]/g, '_') ;
}

export interface TSNormSpacesOptions {
    replacer?: string | null,
    strict?: boolean | null
}
/** @deprecated use TSNormSpacesOptions */
export type $normspacesOptions = TSNormSpacesOptions ;

export function $normspaces(s: Nullable<string>, opts?: Nullable<TSNormSpacesOptions>): string {
    if (!$ok(opts)) { opts = {}; }  
    const trimmed = $ftrim(s) ;
    const replacer = $value(opts.replacer, " ") ;
    // a string whose only whitespaces are isolated U+0020 is already normalized (the most frequent case)
    if (replacer === " " && _hasOnlySingleSpaces(trimmed, opts.strict ? FoundationStricWhiteSpacesNumberCodeSet : FoundationWhiteSpacesNumberCodeSet)) { return trimmed ; }
    return trimmed.replace(
        opts.strict ? FoundationFindStrictWhitespacesRegex : FoundationFindAllWhitespacesRegex,
        replacer
    );
}

// true if the only whitespaces of s (the UTF-16 code units of the given set, which are all in the BMP) are
// U+0020 not followed by another whitespace
function _hasOnlySingleSpaces(s:string, whitespaces:ReadonlySet<number>):boolean {
    let previousIsSpace = false ;
    for (let i = 0, n = s.length ; i < n ; i++) {
        const c = s.charCodeAt(i) ; // NOSONAR: UTF-16 code units on purpose (all the whitespaces are in the BMP, and the loop moves one code unit at a time)
        if (c === 0x20) {
            if (previousIsSpace) { return false ; }
            previousIsSpace = true ;
        }
        else if ((c < 0x20 || c > 0x7F) && whitespaces.has(c)) { return false ; } // no whitespace from 0x21 to 0x7F
        else { previousIsSpace = false ; }
    }
    return true ;
}

export function $HTML(s: Nullable<string>, reference: ReadonlyArray<string> = FoundationHTMLEncoding): string {
    const len = $strlen(s);
    let ret = "";
    let i = 0;
    while (i < len) {
        // a character outside the BMP (eg. an emoji) 
        // must give one numeric entity, not one per UTF-16 code unit
        const c = s!.codePointAt(i)!;
        ret += c <= 0xff ? reference[c] : `&#${c};`;
        i += c > 0xffff ? 2 : 1;
    }
    return ret;
}
