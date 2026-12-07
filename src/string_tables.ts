import { NormativeStringEncoding, Nullable, StringEncoding } from "./types";

/*
    Separation in white spaces and new lines are conform to unicode 4 specifications.
    Note the character VT (\u000b) is not condidered as a new line but as a whitespace
*/

/** @internal */
export const FoundationASCIINewLines = "\u000a\u000c\u000d" ;
/** @internal */
export const FoundationASCIIStrictWhiteSpaces = "\u0009\u000b\u0020" ;
/** @internal */
export const FoundationASCIIWhiteSpaces = FoundationASCIIStrictWhiteSpaces+FoundationASCIINewLines ;

/** @internal */
export const FoundationBinaryNewLines = FoundationASCIINewLines+"\u0085" ;
/** @internal */
export const FoundationBynaryStrictWhiteSpaces = FoundationASCIIStrictWhiteSpaces+"\u00A0" ;
/** @internal */
export const FoundationBinaryWhiteSpaces = FoundationBynaryStrictWhiteSpaces+FoundationBinaryNewLines ;

/** @internal */
export const FoundationNewLines = FoundationBinaryNewLines+"\u2028\u2029" ;
/** @internal */
export const FoundationStrictWhiteSpaces = FoundationBynaryStrictWhiteSpaces + "\u1680\u180E\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200A\u200B\u202F\u205F\u3000\uFEFF" ;
/** @internal */
export const FoundationWhiteSpaces = FoundationStrictWhiteSpaces+FoundationNewLines ;

/** @internal */
export const FoundationFindAllWhitespacesRegex = new RegExp(`[${FoundationWhiteSpaces}]+`, 'g') ;

/** @internal */
export const FoundationFindStrictWhitespacesRegex = new RegExp(`[${FoundationStrictWhiteSpaces}]+`, 'g') ;
/** @internal */
export const FoundationLeftTrimRegex = new RegExp(`^[${FoundationWhiteSpaces}]+`) ;
/** @internal */
export const FoundationRightTrimRegex = new RegExp(`[${FoundationWhiteSpaces}]+$`) ;

// NOTE: the following sets are typed ReadonlySet. A Set cannot be frozen:
//       they are shared by the whole library and must never be modified.
/** @internal */
export const FoundationWhiteSpacesNumberCodeSet:ReadonlySet<number> = _whiteSpacesAsNumberSet(FoundationWhiteSpaces) ;
/** @internal */
export const FoundationWhiteSpacesStringCodeSet:ReadonlySet<string> = _whiteSpaceAsStringSet(FoundationWhiteSpaces) ;
/** @internal */
export const FoundationNewLineNumberCodeSet:ReadonlySet<number> = _whiteSpacesAsNumberSet(FoundationNewLines) ;
/** @internal */
export const FoundationNewLineStringCodeSet:ReadonlySet<string> = _whiteSpaceAsStringSet(FoundationNewLines) ;
/** @internal */
export const FoundationStricWhiteSpacesNumberCodeSet:ReadonlySet<number> = _whiteSpacesAsNumberSet(FoundationStrictWhiteSpaces) ;
/** @internal */
export const FoundationStrictWhiteSpacesStringCodeSet:ReadonlySet<string> = _whiteSpaceAsStringSet(FoundationStrictWhiteSpaces) ;

function _whiteSpacesAsNumberSet(reference:string):Set<number> {
    let ret = new Set<number>() ;
    const len = reference.length ;
    for (let i = 0 ; i < len ; i++) {
        ret.add(reference.codePointAt(i)!) ;
    }
    return ret ;
}

function _whiteSpaceAsStringSet(reference:string):Set<string> {
    let ret = new Set<string>() ;
    const len = reference.length ;
    for (let i = 0 ; i < len ; i++) {
        ret.add(reference.charAt(i)) ;
    }
    return ret ;
}

// frozen (the array, its objects and their aliases arrays) at the end of this file
/** @internal */
export const FoundationEncodingsAliases:ReadonlyArray<{ readonly name:NormativeStringEncoding, readonly aliases:readonly StringEncoding[]}> = [
    { name: 'ascii', aliases:['ASCII', 'us-ascii', 'US-ASCII'] },
    { name: 'latin1', aliases:[
        'bin', 'BIN', 'binary', 'BINARY',
        'LATIN1', 'latin-1', 'LATIN-1', 'latin_1', 'LATIN_1',
        'iso-latin1', 'ISO-LATIN1', 'isolatin1', 'ISOLATIN1', 'ISOLatin1',
        'iso-8859-1', 'ISO-8859-1', '8859-1', 'ISO_8859-1', "ISO8859-1",
        'iso-ir-100',
        '819', 'cp819', 'CP819', 'IBM819',
        'l1',
        'csISOLatin1',
        'ansicpg819', '\\ansicpg819'    // NOSONAR: String.raw not assignable to type StringEncoding
    ]},
    { name: 'utf8', aliases:[ 'UTF8', 'utf-8', 'UTF-8', 'utf_8', 'UTF_8']},
    { name: 'utf16le', aliases:[
        'UTF16', 'utf16', 'utf-16', 'utf_16', 'UTF-16', 'UTF_16',
        'ucs2', 'ucs-2', 'ucs_2', 'UCS2', 'UCS-2', 'UCS_2',
        'unicode', 'UNICODE',
        'utf-16le', 'UTF-16LE', 'utf_16le', 'UTF_16LE', 'UTF16LE'        
    ]},
    { name: 'base64', aliases: ['BASE64'] },
    { name: 'base64url', aliases:[ 'BASE64URL', 'base64-url', 'BASE64-URL', 'base64_url', 'BASE64_URL']},
    { name: 'hex', aliases: [ 'HEX', 'hexa', 'HEXA', 'hexadecimal', 'HEXADECIMAL']}
]

function _foundationStringEncodings(definitions:ReadonlyArray<{ readonly name:NormativeStringEncoding, readonly aliases:readonly StringEncoding[]}> ):Map<StringEncoding, NormativeStringEncoding> {
    let ret = new Map<StringEncoding, NormativeStringEncoding> ;
    definitions.forEach( d => {
        ret.set(d.name, d.name) ;
        d.aliases.forEach(a => { ret.set(a, d.name) ; })
    }) ;
    return ret ;
}

// typed ReadonlyMap: a Map cannot be frozen, this one is shared and must never be modified
/** @internal */
export const FoundationStringEncodingsMap:ReadonlyMap<StringEncoding, NormativeStringEncoding> = _foundationStringEncodings(FoundationEncodingsAliases) ;


// internal HTML tables (read for each character by $HTML()) deliberately NOT frozen: V8 reads the elements
// of a frozen array noticeably slower. ReadonlyArray keeps TypeScript from writing in them
/** @internal */
export const FoundationHTMLEncoding:ReadonlyArray<string> = [
    /* 00 */	"", "", "", "", "", "", "", "",
    /* 08 */	"", "\u0009", "\u000a", "\u000b", "\u000c", "\u000d", "\u000e", "\u000f",
    /* 10 */	"", "", "", "", "", "", "", "",
    /* 18 */	"", "", "", "", "", "", "", "",
    /* 20 */	" ", "!", "&quot;", "#", "$", "%", "&amp;", "'",
    /* 28 */	"(", ")", "*", "+", ",", "-", ".", "/",
    /* 30 */	"0", "1", "2", "3", "4", "5", "6", "7",
    /* 38 */	"8", "9", ":", ";", "&lt;", "=", "&gt;", "?",
    /* 40 */	"@", "A", "B", "C", "D", "E", "F", "G",
    /* 48 */	"H", "I", "J", "K", "L", "M", "N", "O",
    /* 50 */	"P", "Q", "R", "S", "T", "U", "V", "W",
    /* 58 */	"X", "Y", "Z", "[", "\\", "]", "^", "_",
    /* 60 */	"`", "a", "b", "c", "d", "e", "f", "g",
    /* 68 */	"h", "i", "j", "k", "l", "m", "n", "o",
    /* 70 */	"p", "q", "r", "s", "t", "u", "v", "w",
    /* 78 */	"x", "y", "z", "{", "|", "}", "~", "",
    /* 80 */	"", "", "", "", "", "", "", "",
    /* 88 */	"", "", "", "", "", "", "", "",
    /* 90 */	"", "", "", "", "", "", "", "",
    /* 98 */	"", "", "", "", "", "", "", "",
    /* A0 */	"&nbsp;", "&iexcl;", "&cent;", "&pound;", "&curren;", "&yen;", "&brvbar;", "&sect;",
    /* A8 */	"&uml;", "&copy;", "&ordf;", "&laquo;", "&not;", "&shy;", "&reg;", "&macr;",
    /* B0 */	"&deg;", "&plusmn;", "&sup2;", "&sup3;", "&acute;", "&micro;", "&para;", "&middot;",
    /* B8 */	"&cedil;", "&sup1;", "&ordm;", "&raquo;", "&frac14;", "&frac12;", "&frac34;", "&iquest;",
    /* C0 */	"&Agrave;", "&Aacute;", "&Acirc;", "&Atilde;", "&Auml;", "&Aring;", "&AElig;", "&Ccedil;",
    /* C8 */ 	"&Egrave;", "&Eacute;", "&Ecirc;", "&Euml;", "&Igrave;", "&Iacute;", "&Icirc;", "&Iuml;",
    /* D0 */ 	"&ETH;", "&Ntilde;", "&Ograve;", "&Oacute;", "&Ocirc;", "&Otilde;", "&Ouml;", "&times;",
    /* D8 */ 	"&Oslash;", "&Ugrave;", "&Uacute;", "&Ucirc;", "&Uuml;", "&Yacute;", "&THORN;", "&szlig;",
    /* E0 */	"&agrave;", "&aacute;", "&acirc;", "&atilde;", "&auml;", "&aring;", "&aelig;", "&ccedil;",
    /* E8 */ 	"&egrave;", "&eacute;", "&ecirc;", "&euml;", "&igrave;", "&iacute;", "&icirc;", "&iuml;",
    /* F0 */ 	"&eth;", "&ntilde;", "&ograve;", "&oacute;", "&ocirc;", "&otilde;", "&ouml;", "&divide;",
    /* F8 */ 	"&oslash;", "&ugrave;", "&uacute;", "&ucirc;", "&uuml;", "&yacute;", "&thorn;", "&yuml;"
 ] ;

 const _htmlStructureEncoding = [...FoundationHTMLEncoding] ;
 _htmlStructureEncoding[0x22] = '"' ;
 _htmlStructureEncoding[0x26] = '&' ;
 _htmlStructureEncoding[0x3c] = '<' ;
 _htmlStructureEncoding[0x3e] = '>' ;
 /** @internal */
 export const FoundationHTMLStructureEncoding:ReadonlyArray<string> = _htmlStructureEncoding ;

 // shared encoding aliases are frozen (plain Object.freeze: this module must stay a leaf without any import of object.ts)
 FoundationEncodingsAliases.forEach(d => { Object.freeze(d.aliases) ; Object.freeze(d) ; }) ;
 Object.freeze(FoundationEncodingsAliases) ;

 

// ========== hexadecimal and code point helpers =====================
// They are here (this module has no runtime import) so that any module can use them, even when it is
// imported alone, without the Number prototype extensions installed by number.ts (which delegates to them)
const FoundationHexaChars = '0123456789ABCDEF' ;
const FoundationHexaLowerChars = '0123456789abcdef' ;

// byte -> 2 hex chars, precomputed once for both cases
const _hexaBytesUpper:string[] = new Array(256) ;
const _hexaBytesLower:string[] = new Array(256) ;
for (let i = 0 ; i < 256 ; i++) {
    _hexaBytesUpper[i] = FoundationHexaChars[i >> 4]      + FoundationHexaChars[i & 0xF] ;
    _hexaBytesLower[i] = FoundationHexaLowerChars[i >> 4] + FoundationHexaLowerChars[i & 0xF] ;
}
// internal tables (for the hot loop of data.ts) deliberately NOT frozen: V8 reads the elements
// of a frozen array noticeably slower. ReadonlyArray keeps TypeScript from writing in them
/** @internal */
export const FoundationHexaBytesUpper:ReadonlyArray<string> = _hexaBytesUpper ;
/** @internal */
export const FoundationHexaBytesLower:ReadonlyArray<string> = _hexaBytesLower ;

/** @internal */
export function __isNewLine(c:number):boolean { return FoundationNewLineNumberCodeSet.has(c) ; }
/** @internal */
export function __isWhiteSpace(c:number):boolean { return FoundationWhiteSpacesNumberCodeSet.has(c) ; }
/** @internal */
export function __isStrictWhiteSpace(c:number):boolean { return FoundationStricWhiteSpacesNumberCodeSet.has(c) ; }

// value of an hexadecimal digit code point, -1 if c is not one
/** @internal */
export function __hexaValue(c:number):number {
    if (c >= 48 && c < 58)  { return c - 48 ; }
    if (c >= 65 && c < 71)  { return c - 55 ; }
    if (c >= 97 && c < 103) { return c - 87 ; }
    return -1 ;
}

// __hexN() : n is coerced to uint32 with `>>> 0` (fast, and gives the two's-complement
// representation for negatives) instead of the full $tounsigned() check
/** @internal */
export function __hex1(n:number, toLowerCase?:Nullable<boolean>):string {
    return (toLowerCase ? FoundationHexaLowerChars : FoundationHexaChars)[(n >>> 0) & 0x0F] ;
}
/** @internal */
export function __hex2(n:number, toLowerCase?:Nullable<boolean>):string {
    return (toLowerCase ? _hexaBytesLower : _hexaBytesUpper)[(n >>> 0) & 0xFF] ;
}
/** @internal */
export function __hex4(n:number, toLowerCase?:Nullable<boolean>):string {
    const v = n >>> 0 ;
    const t = toLowerCase ? _hexaBytesLower : _hexaBytesUpper ;
    return t[(v >>> 8) & 0xFF] + t[v & 0xFF] ;
}
/** @internal */
export function __hex8(n:number, toLowerCase?:Nullable<boolean>):string {
    const v = n >>> 0 ;
    const t = toLowerCase ? _hexaBytesLower : _hexaBytesUpper ;
    return t[(v >>> 24) & 0xFF] + t[(v >>> 16) & 0xFF] + t[(v >>> 8) & 0xFF] + t[v & 0xFF] ;
}
