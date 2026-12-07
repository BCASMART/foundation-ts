import { $email, $isdate, $isodate, $string, $toint, $tounsigned, $url, $UUID } from "./commons";
import { $ok, $strlen, $value } from "./core";
import { FoundationFindAllWhitespacesRegex, FoundationFindStrictWhitespacesRegex, FoundationHTMLEncoding, FoundationHTMLStructureEncoding, FoundationNewLineStringCodeSet, FoundationStrictWhiteSpacesStringCodeSet, FoundationWhiteSpacesNumberCodeSet, FoundationWhiteSpacesStringCodeSet } from "./string_tables";
import { $transliterate } from "./transliteration";
import { TSCountry } from "./tscountry";
import { TSDate } from "./tsdate";
import { TSPhoneNumber } from "./tsphonenumber";
import { TSObject } from "./tsobject";
import { Ascending, Comparison, Descending, int, Nullable, Same, uint } from "./types";
import { $declareMethods } from "./object";
import * as __core from "./core";

// module-local aliases of core helpers used in this file: direct bindings instead of
// `(0, exports.$x)(…)` loads through the re-exports below (hot paths)
const _ftrim = __core.$ftrim ;
const _tounsigned = __core.$tounsigned ;

// $ascii() and $strictascii() functions performs state of the art transliterations
// conforms to bca-foundation-rs code
export function $ascii(source: Nullable<string>): string {
    return $strlen(source) ? $transliterate(source!, false)! : '';
}

export function $strictascii(source: Nullable<string>): string | null {
    return $ok(source) ? $transliterate(source!, true)! : null ;
}

// warning: use this function only on path component, never on paths !
export function $asciifs(source: Nullable<string>, posix: boolean = false): string {
    source = _ftrim(source);
    if (!source.length) { return '' };
    source = $ascii(source).replace(/[^ -\uFFFF]/g, ''); // removes control characters (U+0000 to U+001F)
    if (!source.length) { return '' };
    return posix ? source.replace(/[^\w.-]/g, '_') : source.replace(/[<>:"/\\*?|]/g, '_') ;
}

/**
 *   We don't use standard trim because it does not trim all unicode whitespaces!
 *   These do a single index-scan + at most one slice() ; the original string is
 *   returned untouched when there is nothing to trim (the common case).
 */
// left-trim
export function $ltrim(s: Nullable<string>): string {
    if (!$strlen(s)) { return ''; }
    const str = s! ; const n = str.length ;
    let i = 0 ;
    while (i < n && FoundationWhiteSpacesNumberCodeSet.has(str.codePointAt(i)!)) { i++ ; }
    return i === 0 ? str : str.slice(i) ;
}

// right-trim
export function $rtrim(s: Nullable<string>): string {
    if (!$strlen(s)) { return ''; }
    const str = s! ; const n = str.length ;
    let j = n ;
    while (j > 0 && FoundationWhiteSpacesNumberCodeSet.has(str.codePointAt(j - 1)!)) { j-- ; }
    return j === n ? str : str.slice(0, j) ;
}

// full-trim (implemented in core.ts)
export const $ftrim: typeof __core.$ftrim = __core.$ftrim ;
export { $ftrim as $trim }

// $left() and $right() count characters (code points): an astral character (like an emoji) is not cut
// in two anymore (they used to count UTF-16 code units, giving lone surrogates)
export function $left(source: Nullable<string>, leftPart?: Nullable<number>): string {
    const l = $strlen(source);
    let n = _tounsigned(leftPart); if (!n) (n = 1 as uint) // negative, NaN, null, undefined or 0 => 1
    if (!l) { return '' ; }
    const s = source! ;
    let i = 0 ;
    for (; n > 0 && i < l ; n--) { i += s.codePointAt(i)! > 0xFFFF ? 2 : 1 ; }
    return i >= l ? s : s.slice(0, i) ;
}

export function $right(source: Nullable<string>, rightPart?: Nullable<number>): string {
    const l = $strlen(source);
    let n = _tounsigned(rightPart); if (!n) (n = 1 as uint)
    if (l === 0) { return '' ; }
    const s = source! ;
    let i = l ;
    // codePointAt(i-2) > 0xFFFF <=> s[i-2] is a high surrogate followed by a low surrogate (lone surrogates count for 1)
    for (; n > 0 && i > 0 ; n--) { i -= i > 1 && s.codePointAt(i-2)! > 0xFFFF ? 2 : 1 ; }
    return i <= 0 ? s : s.slice(i) ;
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

export function $lines(s: Nullable<string>, useOnlyASCIISeparators: boolean = false): string[] {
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
export interface TSNormSpacesOptions {
    replacer?: string,
    strict?: boolean
}
/** @deprecated use TSNormSpacesOptions */
export type $normspacesOptions = TSNormSpacesOptions ;

export function $normspaces(s: Nullable<string>, opts?: Nullable<TSNormSpacesOptions>): string {
    if (!$ok(opts)) { opts = {}; }  
    return _ftrim(s).replace(
        opts.strict ? FoundationFindStrictWhitespacesRegex : FoundationFindAllWhitespacesRegex,
        $value(opts.replacer, " ")
    );
}

export function $firstcap(s: Nullable<string>): string { return _capitalize(s, 1); }
export function $capitalize(s: Nullable<string>): string { return _capitalize(s); }
// unlike $capitalize() (first letter of each word up, everything else left exactly
// as given, so an already-uppercase acronym or script survives untouched — see
// its own tests), $titleCase() forces every other letter down : "ACcepT mE" -> "Accept Me".
export function $titleCase(s: Nullable<string>): string { return _titleCase(s); }
// WARNING: the 4 following functions assume we have an ASCII identifier here, so they transform it in ASCII
export function $camelCase(s: Nullable<string>): string { return _camelCase(s, false); }
export function $pascalCase(s: Nullable<string>): string { return _camelCase(s, true); }
export function $snakeCase(s: Nullable<string>): string { return _separatedCase(s, '_'); }
export function $kebabCase(s: Nullable<string>): string { return _separatedCase(s, '-'); }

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

/**
 * An HTML text which the HTML fusion (TSHTMLTemplate) inserts as it is: its toHTML() method keeps
 * the HTML structure characters (<, >, &, ", ...) instead of escaping them like for any other value.
 * Created with `new HTMLContent(s)` or `s.toHTMLContent()`, immutable.
 *
 * HTMLContent does not extend String anymore: in V8 (Node, Chrome, Edge), making String.prototype
 * the prototype of another object switched it to the slow dictionary mode, and since strings are
 * nearly always used as primitives, it never became fast again (every string method was slower,
 * in the library and in the applications using it). See _ensureFastPrototype() in object.ts.
 * toString(), valueOf(), [Symbol.toPrimitive]() and toJSON() return the HTML text, so that
 * `'' + content`, `${content}` and JSON.stringify() still give it.
 */
export class HTMLContent implements TSObject {
    public readonly html: string;

    public constructor(source?: any) { this.html = $string(source); }

    public get length(): number { return this.html.length; }

    public toHTML(): string { return $HTML(this.html, FoundationHTMLStructureEncoding); }
    public valueOf(): string { return this.html; }
    public [Symbol.toPrimitive](): string { return this.html; }

    // ============ TSObject conformance ===============
    public toString(): string { return this.html; }
    public toJSON(): string { return this.html; }
    public toArray(): HTMLContent[] { return [this]; }
    public isEqual(other: any): boolean { return this === other || (other instanceof HTMLContent && this.html === other.html); }
    public compare(other: any): Comparison {
        if (this === other) { return Same; }
        if (!(other instanceof HTMLContent)) { return undefined; }
        if (this.html === other.html) { return Same; }
        return this.html < other.html ? Ascending : Descending;
    }
}


declare global {
    export interface String {
        ascii: (this: string) => string;
        asciifs: (this: string, posix: boolean) => string;
        camelCase: (this: string) => string;
        capitalize: (this: string) => string;
        doubleEscape: (this: string, char: string) => string;
        firstCap: (this: string) => string;
        ftrim: (this: string) => string;
        left: (this: string, leftPart?: Nullable<number>) => string;
        isDate: (this: string) => boolean;
        isEmail: (this: string) => boolean;
        isNewLine: (this: string) => boolean;
        isStrictWhiteSpace: (this: string) => boolean;
        isUrl: (this: string) => boolean;
        isUUID: (this: string) => boolean;
        isWhiteSpace: (this: string) => boolean;
        kebabCase: (this: string) => string;
        lines: (this: string, useOnlyASCIISeparators?: boolean) => string[];
        ltrim: (this: string) => string;
        normalizeSpaces: (this: string, opts?: TSNormSpacesOptions) => string;
        pascalCase: (this: string) => string;
        right: (this: string, rightPart?: Nullable<number>) => string;
        rtrim: (this: string) => string;
        singular: (this: string) => boolean;
        snakeCase: (this: string) => string;
        strictAscii: (this: string) => string | null;
        titleCase: (this: string) => string;
        toDate: (this: string) => Date | null;
        toHTML: (this: string) => string;
        toHTMLContent: (this: string) => HTMLContent;
        toInt: (this: string, defaultValue?: int) => int;
        toPhoneNumber: (this: string, defaultCountry?: Nullable<TSCountry>) => TSPhoneNumber | null;
        toTSDate: (this: string) => TSDate | null;
        toUnsigned: (this: string, defaultValue?: uint) => uint;
    }
}
$declareMethods(String, {
    ascii(this: string): string { return this.length ? $transliterate(this, false)! : ''; },
    strictAscii(this: string): string | null { return this.length ? $transliterate(this, true) : null; },
    asciifs(this: string, posix?: boolean): string { return $asciifs(this, posix); },
    camelCase(this: string): string { return _camelCase(this, false); },
    capitalize(this: string): string { return $capitalize(this); },
    doubleEscape(this: string, c: string) { return _doubleEscape(this, c); },
    firstCap(this: string): string { return $firstcap(this); },
    ftrim(this: string): string { return _ftrim(this); },
    isDate(this: string): boolean { return $ok($isodate(this)); },
    isEmail(this: string): boolean { return $ok($email(this)); },
    isNewLine(this: string): boolean { return FoundationNewLineStringCodeSet.has(this) },
    isStrictWhiteSpace(this: string): boolean { return FoundationStrictWhiteSpacesStringCodeSet.has(this); },
    isUrl(this: string): boolean { return $ok($url(this)); },
    isUUID(this: string): boolean { return $ok($UUID(this)); },
    isWhiteSpace(this: string): boolean { return FoundationWhiteSpacesStringCodeSet.has(this); },
    kebabCase(this: string): string { return _separatedCase(this, '-'); },
    left(this: string, leftPart?: Nullable<number>): string { return $left(this, leftPart); },
    lines(this: string, useOnlyASCIISeparators?: boolean): string[] { return $lines(this, useOnlyASCIISeparators); },
    ltrim(this: string): string { return $ltrim(this); },
    normalizeSpaces(this: string, opts?: TSNormSpacesOptions): string { return $normspaces(this, opts); },
    pascalCase(this: string): string { return _camelCase(this, true); },
    right(this: string, rightPart?: Nullable<number>): string { return $right(this, rightPart); },
    rtrim(this: string): string { return $rtrim(this); },
    singular(this: string) { return this.toUnsigned() === 1; },
    snakeCase(this: string): string { return _separatedCase(this, '_'); },
    titleCase(this: string): string { return _titleCase(this); },
    toDate(this: string): Date | null { return $isdate(this) ? new Date(this) : null; },
    toHTML(this: any): string { return $HTML(this); },
    toHTMLContent(this: string): HTMLContent { return new HTMLContent(this); },
    toInt(this: string, defaultValue?: int): int { return $toint(this, defaultValue); },
    toTSDate(this: string): TSDate | null { return TSDate.fromIsoString(this); },
    toPhoneNumber(this: string, defaultCountry?: Nullable<TSCountry>): TSPhoneNumber | null { return TSPhoneNumber.fromString(this, defaultCountry); },
    toUnsigned(this: string, defaultValue?: uint): uint { return $tounsigned(this, defaultValue); },
}) ;

// ================================== private functions ==============================
function _doubleEscape(source: string, esc: string): string {
    let ret = '';
    const esc2 = esc + esc;
    for (let c of source) { ret += c === esc ? esc2 : c; }
    return ret;
}

// identifier oriented: spaces are stripped, non-ASCII is transliterated, '_' and '-' are word separators
function _identifierSource(source: Nullable<string>): string {
    return $strlen(source) ? $transliterate($normspaces(source!, { strict: true, replacer: '' }))! : '';
}

// snake case (separator '_') and kebab case (separator '-'): lowercased words joined by
// the separator (repeated separators are collapsed, trailing separators are removed)
function _separatedCase(source: Nullable<string>, separator: string): string {
    const s = _identifierSource(source);
    let ret = '';
    let lastCharWasDash = false;

    for (const c of s) {
        if (c === '_' || c === '-') { lastCharWasDash = true; continue; }
        else if (lastCharWasDash) { ret += separator; }
        ret += c.toLowerCase();
        lastCharWasDash = false;
    }
    return ret;
}

// camel case (firstUp false: the first letter is kept as given) and pascal case
// (firstUp true: the first letter is uppercased): separators are removed and
// the letter following a separator is uppercased (trailing separators are removed)
function _camelCase(source: Nullable<string>, firstUp: boolean): string {
    const s = _identifierSource(source);
    let ret = '';
    let upNext = firstUp;

    for (const c of s) {
        if (c === '_' || c === '-') { upNext = true; continue; }
        ret += upNext && c >= 'a' && c <= 'z' ? c.toUpperCase() : c;
        upNext = false;
    }
    return ret;
}


// a code point is considered to start / continue a word (and thus to be
// "capitalizable") if it is a Unicode letter or a combining mark. The test is
// done on the original code point — not on its transliteration — so that the
// result does not depend on the quality/shape of the transliteration tables
// (e.g. 'ع' transliterates to "'" but still is a letter).
const FoundationLetterRegex = /[\p{L}\p{M}]/u ;

function _capitalize(s: Nullable<string>, max?:Nullable<number>): string {
    let ret = "";
    const len = $strlen(s) ; if (len === 0) { return ret ;}
    if (!max) { max = len ; };
    const str = s! ;
    let lastCharWasNotLetter = true;
    let n = 0;

    for (let i = 0 ; i < len ; ) {
        const code = str.codePointAt(i)! ;
        const c = String.fromCodePoint(code) ;
        const isLetter = FoundationLetterRegex.test(c) ;
        if (isLetter && lastCharWasNotLetter && n < max) {
            ret += c.toUpperCase() ;
            n++ ;
        }
        else {
            ret += c ;
        }
        lastCharWasNotLetter = !isLetter;
        i += code > 0xFFFF ? 2 : 1 ;
    }
    return ret ;
}

// same as _capitalize(), but every letter that is not a word's first 
// is forced down instead of being left as given
function _titleCase(s: Nullable<string>): string {
    let ret = "";
    const len = $strlen(s) ; if (len === 0) { return ret ;}
    const str = s! ;
    let lastCharWasNotLetter = true;

    for (let i = 0 ; i < len ; ) {
        const code = str.codePointAt(i)! ;
        const c = String.fromCodePoint(code) ;
        const isLetter = FoundationLetterRegex.test(c) ;
        if (isLetter) { ret += lastCharWasNotLetter ? c.toUpperCase() : c.toLowerCase() ; }
        else { ret += c ; }
        lastCharWasNotLetter = !isLetter;
        i += code > 0xFFFF ? 2 : 1 ;
    }
    return ret ;
}
