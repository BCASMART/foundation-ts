
import * as nodeBuffer from 'buffer' ; // NOSONAR: no 'node:' prefix for webpack 5

import { Bytes, Nullable, StringEncoding, TSDataLike, UINT16_MAX, uint8 } from './types';

// core imports
import { $lse, $toint } from './numbercore';
import { $count, $encoding, $inbrowser, $isproperty, $ok, $strlen, $value } from './core';
import { __base64InvalidIndex, __bufferFromBytes, __checkBytes, __checkedByte, __decodeBase64 } from './bytescore';
import { FoundationEncodingsAliases } from './string_tables';
import { $freeze } from './object';
import { TSError } from './tserrors';

// other foundation imports
import { $arrayFromBytes, $bufferFromBytes, $encodeBase64URL, $uint8ArrayFromBytes, __hexaFirst, __hexaLast, __hexaToBuffer, __bytesFromDataLike, __uncheckedBytesFromDataLike } from './data';
import TSCharsetDefinitions from './tscharsets.json' ;
import { TSData } from './tsdata';

export type EncodingOrCharset = StringEncoding|TSCharset ;

// this function may throw an error if the input value is a number array
// with numbers which are not valid byte values (0-255)
export function $charset(value:Nullable<EncodingOrCharset|TSDataLike>, defaultCharset:TSCharset=TSCharset.utf8Charset()):TSCharset
{
    if (value instanceof TSCharset) { return value ; }
    if (typeof value === 'string') { return TSCharset.encoding(value as StringEncoding) ; }
    if (!$ok(value)) { return defaultCharset ; }
    const found = _charsetFromDataLike(value!) ;
    return $ok(found) ? found! : defaultCharset 
}

enum TSCachedCharset {
    ASCII = 0,
    Latin1,
    UTF8,
    UTF16,
    ANSI,
    MAC,
    UTF16BE
} ;

const customInspectSymbol = Symbol.for('nodejs.util.inspect.custom') ;

export abstract class TSCharset {
    private static __charsetsMap:Map<string, TSCharset>| undefined = undefined ;
    private static __cachedCharsets:TSCharset[] = [] ;

    
    public static asciiCharset()      { return TSCharset._cachedCharset(TSCachedCharset.ASCII,  'ascii') }
    public static latin1Charset()     { return TSCharset._cachedCharset(TSCachedCharset.Latin1, 'latin1') ; }
    public static binaryCharset()     { return TSCharset.latin1Charset() ; } // the same instance (a byte by character, up to U+00FF)
    public static utf8Charset()       { return TSCharset._cachedCharset(TSCachedCharset.UTF8,   'utf8') ; }
    // like in Node and in the WHATWG encoding standard, 'utf16', 'utf-16', 'unicode', 'ucs2'... are UTF-16 little endian
    public static unicodeCharset()    { return TSCharset._cachedCharset(TSCachedCharset.UTF16,  'utf16le') ; }
    public static utf16BECharset()    { return TSCharset._cachedCharset(TSCachedCharset.UTF16BE, 'utf16be') ; }
    public static ansiCharset()       { return TSCharset._cachedCharset(TSCachedCharset.ANSI,   'ansi') ; }
    public static macCharset()        { return TSCharset._cachedCharset(TSCachedCharset.MAC,    'mac') ; }

    // null for a null or undefined source (from JavaScript). Like everywhere in the framework,
    // a plain array holding an element which is not a byte throws a TSError
    public static charsetFromDataLike(rawData:TSDataLike):TSCharset|null {
        return $ok(rawData) ? _charsetFromDataLike(rawData) : null ;
    }

    // detects the charset of the data (uses defaultCharset if it cannot be detected) and decodes them.
    // This method remove the charset-detecting byte order mark if present.
    public static stringFromDetectedData(rawData:TSDataLike, defaultCharset:TSCharset = TSCharset.utf8Charset()):[string, TSCharset] {
        const bytes = __bytesFromDataLike('TSCharset.stringFromDetectedData()', rawData) ;
        const detected = _charsetFromBytes(bytes) ;
        if (!$ok(detected)) { return [defaultCharset.stringFromBytes(bytes), defaultCharset] ; }
        return [detected!.stringFromBytes(bytes, _bomLength(bytes, detected!)), detected!] ;
    }

    public static isUTF8Charset(rawData:TSDataLike):boolean {
        const bytes = __bytesFromDataLike('TSCharset.isUTF8Charset()', rawData) ;
        const len = $count(bytes) ;
        if (!len || (len > 2 && bytes[0] === 0xFF && bytes[1] === 0xFE)) { return false ; }
        return _isUTF8Charset(bytes, len) ; // ASCII is considered as a subset of UTF8
    }

    public readonly name:string ;
    public readonly aliases:ReadonlyArray<string> ;    // frozen (only read when the charsets map is built)

    protected constructor(name:string, aliases?:string[]) {
        if (!$strlen(name)) { TSError.throw('TSCharset.constructor(): trying to instanciate unamed RTF charset', { aliases:aliases }) ; }
        this.name = name ;
        this.aliases = $freeze($ok(aliases) ? [... aliases!] : []) ;
    }
    
    public static systemCharset():TSCharset {
        return $value(TSCharset.charset(_systemEncoding()), TSCharset.utf8Charset()) ;
    }

    // the charsets which are not Buffer encodings (UTF-16 big endian) are found by their names
    // a non string (from JavaScript) used to throw a TypeError: it gives now the UTF-8 charset, like $encoding()
    public static encoding(enc:StringEncoding) { return $value(this.charset(enc), this.charset($encoding(enc))!) ; }

    public static charset(name:string):TSCharset|undefined {
        if (typeof name !== 'string') { return undefined ; } // a non string (from JavaScript) used to throw a TypeError
        const map = TSCharset._charsetMap() ;
        return map.get(name.toLowerCase()) ;
    }
    
    private static _charsetMap():Map<string, TSCharset> {
        if (!$ok(TSCharset.__charsetsMap)) {
            TSCharset.__charsetsMap = new Map<string, TSCharset>() ;
            
            // ----------- charsets loaded from JSON -----------
            (TSCharsetDefinitions as CharsetDefinition[]).forEach(def => {
                let charset = new TSLoadedCharset(def) ;
                TSCharset.__charsetsMap!.set(def.name.toLowerCase(), charset) ;
                charset.aliases.forEach(a => { 
                    TSCharset.__charsetsMap!.set(a.toLowerCase(), charset)
                }) ;
            }) ;

            ['ANSI', 'MacRoman'].forEach(c => { 
                if (!$ok(TSCharset.__charsetsMap!.get(c.toLowerCase()))) {
                    TSError.throw(`TSCharset: charset '${c}' is missing from the loaded charset definitions.`, { name:c }) ;                }
            }) ;

            
            // ----------- system charsets -----------
            FoundationEncodingsAliases.forEach(def => {
                let set = new Set<string> ;
                const name = def.name.toLowerCase() ;
                set.add(name) ;
                def.aliases.forEach(a => set.add(a.toLowerCase())) ;
                set.delete(name) ;
                const aliases = Array.from(set) ;
                let charset = new TSSystemCharset(name, aliases) ;
                TSCharset.__charsetsMap!.set(name, charset) ;
                aliases.forEach(a => TSCharset.__charsetsMap!.set(a, charset))
            }) ;

            // ----------- UTF-16 big endian (not a Buffer encoding) -----------
            const be = new TSUTF16BECharset() ;
            [be.name, ...be.aliases].forEach(a => TSCharset.__charsetsMap!.set(a, be)) ;
        }
        return TSCharset.__charsetsMap! ;
    }

    public static allCharsetNames():string[] {
        const map = TSCharset._charsetMap() ;
        return [...map.keys()] ;
    }

    private static _cachedCharset(code:TSCachedCharset, name:string):TSCharset {
        if (!$ok(TSCharset.__cachedCharsets[code])) { TSCharset.__cachedCharsets[code] = TSCharset.charset(name) ! }
        return TSCharset.__cachedCharsets[code] ;
    }


    public toString(): string     { return `[TSCharset: ${this.name}]` ; }
    public leafInspect(): string  { return this.toString() ; }

    // @ts-ignore
    [customInspectSymbol]() { return this.leafInspect() ; }
    
    // string -> bytes (encoding). A character which cannot be written with the charset is dropped (ascii
    // and the loaded charsets like ANSI or Mac) or changed: binary / latin1 truncate a character beyond
    // U+00FF to its low byte (one byte by UTF-16 code unit: two for an astral character), utf8 writes
    // U+FFFD for a lone surrogate and utf16 writes it as is. strictStringToBytes() refuses such a
    // character and unencodableIndex() finds it. hex, base64 and base64url decode a text: an invalid
    // one throws a TSError (see $decodeBase64() for the accepted base64 texts, $bufferFromHexaString() for
    // the hexadecimal ones: white spaces are ignored at the start and at the end of the range)
    public abstract stringToBytes(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):Bytes ;
    // bytes -> string (decoding). A byte which does not represent a character is dropped or changed:
    // use strictStringFromBytes() to refuse it
    public abstract stringFromBytes(source:Bytes, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):string ;

    // ===== string -> bytes (encoding), strict versions
    // index in source (in UTF-16 code units) of the first character which cannot be written with this charset, or -1
    public abstract unencodableIndex(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):number ;

    // true if all the characters of source can be written with this charset
    public canEncode(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):boolean
    { return this.unencodableIndex(source, sourceStart, sourceEnd) < 0 ; }

    // like stringToBytes(), but null if a character cannot be written with this charset
    public strictStringToBytes(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):Bytes|null
    { return this.canEncode(source, sourceStart, sourceEnd) ? this.stringToBytes(source, sourceStart, sourceEnd) : null ; }

    // ===== bytes -> string (decoding), strict versions
    // index in source of the first byte which does not represent a character (or does not start a
    // valid byte sequence) in this charset, or -1.
    // A plain array element which is not a byte (eg. 256, -1, 2.7, '1') is not an undecodable byte but an
    // invalid argument: like in all the decoding methods (stringFromBytes()...), it throws a TSError
    public abstract undecodableIndex(source:Bytes, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):number ;

    // true if all the bytes of source represent characters of this charset
    public canDecode(source:Bytes, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):boolean
    { return _reportedAs('TSCharset.canDecode()', () => this.undecodableIndex(source, sourceStart, sourceEnd) < 0) ; }

    // like stringFromBytes(), but null if a byte does not represent a character of this charset
    public strictStringFromBytes(source:Bytes, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):string|null {
        return _reportedAs('TSCharset.strictStringFromBytes()', () => this.canDecode(source, sourceStart, sourceEnd) ? this.stringFromBytes(source, sourceStart, sourceEnd) : null) ;
    }

    // like stringFromData(), but null if a byte does not represent a character of this charset
    public strictStringFromData(source:TSDataLike, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):string|null {
        // a plain array is checked when its used part is read
        return _reportedAs('TSCharset.strictStringFromData()', () => this.strictStringFromBytes(__uncheckedBytesFromDataLike(source), sourceStart, sourceEnd)) ;
    }

    public stringFromData(source:TSDataLike, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):string {
        return _reportedAs('TSCharset.stringFromData()', () => this.stringFromBytes(__uncheckedBytesFromDataLike(source), sourceStart, sourceEnd)) ;
    }
    public bufferFromString(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):Buffer {
        return $bufferFromBytes(this.stringToBytes(source, sourceStart, sourceEnd)) ;
    }

    public uint8ArrayFromString(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):Uint8Array {
        return $uint8ArrayFromBytes(this.stringToBytes(source, sourceStart, sourceEnd)) ;
    }

    public bytesFromString(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):uint8[] {
        return $arrayFromBytes(this.stringToBytes(source, sourceStart, sourceEnd)) ;
    }

    // @ts-ignore
    public dataFromString(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):TSData {
        return new TSData(this.bufferFromString(source, sourceStart, sourceEnd), { dontCopySourceBuffer:true }) ;
    }
}

class TSLoadedCharset extends TSCharset {
    private static readonly UnicodeBufferSize = 256 ;
    private readonly _toUnicodeTable:string[] ;
    private readonly _fromUnicodeTable:Int16Array ; // -1 for a unicode character which is not in the charset
    private readonly _fromUnicodeMap:Map<number,uint8> ;
    
    public constructor(def:CharsetDefinition) {
        const n = TSLoadedCharset.UnicodeBufferSize ;
        super(def.name, def.aliases) ;
        if ($count(def.charset) !== 256) { 
            TSError.throw(`TSLoadedCharset.constructor(): charset ${def.name} has an invalid charset count (must be 256)`, { definition:def }) ; 
        }

        this._toUnicodeTable = [] ;
        this._fromUnicodeTable = new Int16Array(n).fill(-1) ; // it was filled with 0, so that a missing character gave a 0 byte
        this._fromUnicodeMap = new Map<number,uint8>() ;
        
        for (let i = 0 ; i < 256 ; i++) {
            const uc = $toint(def.charset[i]) ;
            if (uc < -1 || uc > UINT16_MAX) { 
                TSError.throw(`TSLoadedCharset.constructor(): charset '${def.name}': Bad unicode 16 character ar charset[${i}]`, { definition:def }) ; 
            }
            if (uc >= 0) {
                if (uc < n) { this._fromUnicodeTable[uc] = i ; } 
                else { this._fromUnicodeMap.set(uc, i as uint8) ;} 
                this._toUnicodeTable[i] = String.fromCodePoint(uc) ;
            }
        }
        // the shared instances are frozen (shallow: the tables stay unfrozen, they are read in the hot loops)
        $freeze(this) ;
    }

    // the byte of a unicode code point, or -1 if it is not in the charset
    private _byte(uc:number):number {
        return uc < TSLoadedCharset.UnicodeBufferSize ? this._fromUnicodeTable[uc] : (this._fromUnicodeMap.get(uc) ?? -1) ;
    }

    // a character which is not in the charset is dropped (between U+0000 and U+00FF, it used to give a 0 byte)
    public stringToBytes(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):Bytes
    { return this._toBytes(source, sourceStart, sourceEnd, false)! ; }

    public override strictStringToBytes(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):Bytes|null
    { return this._toBytes(source, sourceStart, sourceEnd, true) ; }

    public unencodableIndex(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):number {
        const [, start, end,] = $lse(source, sourceStart, sourceEnd) ;
        for (let i:number = start ; i < end ; ) {
            const uc = source.codePointAt(i)! ;
            if (this._byte(uc) < 0) { return i ; }
            i += uc > 0xFFFF ? 2 : 1 ;
        }
        return -1 ;
    }

    // one loop for both conversions: a missing character is dropped, or stops a strict conversion
    private _toBytes(source:string, sourceStart:Nullable<number>, sourceEnd:Nullable<number>, strict:boolean):Bytes|null {
        const [, start, end,] = $lse(source, sourceStart, sourceEnd) ;
        const ret:uint8[] = [] ;
        for (let i:number = start ; i < end ; ) {
            const uc = source.codePointAt(i)! ;
            const c = this._byte(uc) ;
            if (c >= 0) { ret.push(c as uint8) ; }
            else if (strict) { return null ; }
            i += uc > 0xFFFF ? 2 : 1 ; // the low surrogate of an astral character used to be looked for too
        }
        return ret ;
    }

    public undecodableIndex(source:Bytes, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):number {
        const [, start, end,] = $lse(source, sourceStart, sourceEnd) ;
        const typed = source instanceof Uint8Array ; // only the elements of a plain array need a check
        for (let i = start ; i < end ; i++) {
            if (!this._toUnicodeTable[typed ? source[i] : __checkedByte(_reportedName('TSCharset.undecodableIndex()'), source, i)]) { return i ; }
        }
        return -1 ;
    }

    public stringFromBytes(source:Bytes, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):string
    {
        const [, start, end,] = $lse(source, sourceStart, sourceEnd) ;
        const typed = source instanceof Uint8Array ; // only the elements of a plain array need a check
        let target = ''

        for (let i = start ; i < end ; i++) {
            const s = this._toUnicodeTable[typed ? source[i] : __checkedByte(_reportedName('TSCharset.stringFromBytes()'), source, i)] ;
            if (s) { target += s ; }
        }

        return target ;
    }

}

// UTF-16 big endian: the bytes are swapped around the UTF-16 little endian Buffer encoding.
// A last odd byte is ignored, like Buffer.toString('utf16le') does
class TSUTF16BECharset extends TSCharset {
    public constructor() { super('utf16be', ['utf-16be', 'utf_16be']) ; $freeze(this) ; }

    public unencodableIndex(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):number
    { return _loneSurrogateIndex(source, sourceStart, sourceEnd) ; }

    public undecodableIndex(source:Bytes, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):number {
        _checkUndecodableBytes(source, sourceStart, sourceEnd) ;
        return _utf16UndecodableIndex(source, sourceStart, sourceEnd, true) ;
    }

    public stringToBytes(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):Bytes {
        const [len, start, end,] = $lse(source, sourceStart, sourceEnd) ;
        if (start >= end) { return [] ; }
        return Buffer.from(start === 0 && end === len ? source : source.slice(start, end), 'utf16le').swap16() ;
    }

    public stringFromBytes(source:Bytes, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):string {
        const [, start, end,] = $lse(source, sourceStart, sourceEnd) ;
        const n = (end - start) & ~1 ; // an even number of bytes
        if (n <= 0) { return '' ; }
        // always a copy (the source must not be swapped), a plain array being checked while it is copied
        return __bufferFromBytes(_reportedName('TSCharset.stringFromBytes()'), source, { start:start, end:start + n, forceCopy:true }).swap16().toString('utf16le') ;
    }
}

class TSSystemCharset extends TSCharset {
    public constructor(name:string, aliases:string[]) { super(name, aliases) ; $freeze(this) ; }

    // ascii, latin1, utf8 and utf16le are text encodings. base64, base64url and hex are the other way
    // round: stringToBytes() decodes a text into bytes, and stringFromBytes() encodes bytes into a text
    public unencodableIndex(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):number {
        switch (this.name) {
            case 'ascii':     return _codePointAboveIndex(source, 0x7F, sourceStart, sourceEnd) ;
            case 'latin1':    return _latin1UnencodableIndex(source, sourceStart, sourceEnd) ;
            case 'base64':
            case 'base64url': return _base64UnencodableIndex(source, sourceStart, sourceEnd) ;
            case 'hex':       return _hexaUnencodableIndex(source, sourceStart, sourceEnd) ;
            default:          return _loneSurrogateIndex(source, sourceStart, sourceEnd) ; // utf8, utf16le
        }
    }

    public undecodableIndex(source:Bytes, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):number {
        _checkUndecodableBytes(source, sourceStart, sourceEnd) ;
        switch (this.name) {
            case 'ascii':   return _byteAboveIndex(source, 0x7F, sourceStart, sourceEnd) ;
            case 'utf8':    return _utf8UndecodableIndex(source, sourceStart, sourceEnd) ;
            case 'utf16le': return _utf16UndecodableIndex(source, sourceStart, sourceEnd, false) ;
            default:        return -1 ; // latin1 (all the bytes are characters), base64, base64url and hex (all the bytes can be written)
        }
    }
    public stringToBytes(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):Bytes
    {
        const [len, start, end,] = $lse(source, sourceStart, sourceEnd) ;
        if (start < end) {
            if (this.name === 'hex') { return _hexaBytes(source, start, end) ; }
            const s = start === 0 && end === len ? source : source.slice(start, end) ;
            // checked texts (Buffer skips the invalid characters), and the browsers Buffer (feross/buffer) does not know base64url
            if (this.name === 'base64' || this.name === 'base64url') { return __decodeBase64('TSCharset.stringToBytes()', s, start) ; }
            if (this.name === 'ascii') { return _asciiBytes(s) ; }
            return Buffer.from(s, $encoding(this.name as StringEncoding)) ; 
        }
        return [] ;
    }

    private _stringFromBuffer(source:Buffer, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):string {
        const [, start, end,] = $lse(source, sourceStart, sourceEnd) ;
        if (start < end) {
            // the Buffer of the browsers (feross/buffer) does not know base64url: $encodeBase64URL() does
            if (this.name === 'base64url') { return $encodeBase64URL(source.subarray(start, end)) ; }
            return source.toString($encoding(this.name as StringEncoding), start, end) ;
        }
        return '' ;
    }
    
    public stringFromBytes(source:Bytes, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):string {
        // only the used part is converted (and checked for a plain array)
        const [, start, end,] = $lse(source, sourceStart, sourceEnd) ;
        return this._stringFromBuffer(__bufferFromBytes(_reportedName('TSCharset.stringFromBytes()'), source, { start:start, end:end })) ;
    }

    public override stringFromData(src:TSDataLike, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):string {
        if (src instanceof Buffer) { return this._stringFromBuffer(src, sourceStart, sourceEnd) ; }
        else if (src instanceof TSData) { return this._stringFromBuffer(src.mutableBuffer, sourceStart, sourceEnd) ; }
        // an ArrayBuffer is a view here, and a plain array is checked by stringFromBytes()
        else { return _reportedAs('TSCharset.stringFromData()', () => this.stringFromBytes(__uncheckedBytesFromDataLike(src), sourceStart, sourceEnd)) ; }
    }
}

// ===== names reported for a plain array element which is not a byte
// the public methods which delegate to undecodableIndex() or stringFromBytes() (canDecode(), stringFromData()...)
// give their own name to the checks, so that the error names the method which was called. The outermost one
// wins (eg. strictStringFromData() calls strictStringFromBytes()). The calls are synchronous: the name is
// restored when the method returns or throws
let __reportedName:string|undefined ;

function _reportedAs<T>(name:string, f:() => T):T {
    if ($ok(__reportedName)) { return f() ; }
    __reportedName = name ;
    try { return f() ; }
    finally { __reportedName = undefined ; }
}

function _reportedName(ownName:string):string { return __reportedName ?? ownName ; }

// ===== strict conversions helpers

// the undecodableIndex() helpers read the bytes without copying them: the used part of a plain array is
// checked first (a non byte element is an invalid argument, a TSError, not an undecodable byte)
function _checkUndecodableBytes(source:Bytes, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):void {
    if (source instanceof Uint8Array) { return ; }
    const [, start, end,] = $lse(source, sourceStart, sourceEnd) ;
    __checkBytes(_reportedName('TSCharset.undecodableIndex()'), source, start, end) ;
}

function _isHighSurrogate(u:number):boolean { return u >= 0xD800 && u <= 0xDBFF ; }
function _isLowSurrogate(u:number):boolean  { return u >= 0xDC00 && u <= 0xDFFF ; }

// the characters beyond U+007F are dropped, like the loaded charsets drop their missing characters
// (Buffer gave their latin1 byte, or the low byte of their UTF-16 code units). In UTF-8, they (and the
// lone surrogates, which become U+FFFD) give at least two bytes, all beyond 0x7F: as many UTF-8 bytes
// as code units means pure ASCII. encodeInto() writes into a buffer of one byte per code unit and stops
// before a character which does not fit: it reads the whole string only if it is pure ASCII, in one
// native pass (Buffer.from(s, 'utf8') makes two of them). TextEncoder is not everywhere (eg. QuickJS)
const _utf8Encoder:TextEncoder|undefined = typeof TextEncoder === 'function' ? new TextEncoder() : undefined ;

function _asciiBytes(s:string):Buffer {
    const len = s.length ;
    let buf:Buffer, n = 0, rest:Buffer ;
    if ($ok(_utf8Encoder)) {
        buf = Buffer.allocUnsafe(len) ;
        const { read, written } = _utf8Encoder!.encodeInto(s, buf) ;
        if (read === len) { return buf ; }
        // the bytes written are kept, those beyond 0x7F being dropped, and the rest of the string is encoded
        if (read === written) { n = written ; } // a pure ASCII beginning
        else { n = _keepASCIIBytes(buf, written, buf, 0) ; }
        rest = Buffer.from(s.slice(read), 'utf8') ;
    }
    else {
        buf = rest = Buffer.from(s, 'utf8') ;
        if (buf.length === len) { return buf ; }
    }
    // there are never more ASCII bytes than code units: the ones of the rest fit in buf
    return buf.subarray(0, _keepASCIIBytes(rest, rest.length, buf, n)) ;
}

// copies the bytes below 0x80 of source[0, end) to target from index n (0 when source is target)
// and returns the next index of target
function _keepASCIIBytes(source:Uint8Array, end:number, target:Uint8Array, n:number):number {
    // an indexed loop: a for...of loop on a Buffer is about ten times slower
    for (let i = 0 ; i < end ; i++) { const b = source[i] ; if (b < 0x80) { target[n++] = b ; } }
    return n ;
}

// index of the first character beyond max (a code point), or -1
function _codePointAboveIndex(source:string, max:number, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):number {
    const [, start, end,] = $lse(source, sourceStart, sourceEnd) ;
    for (let i:number = start ; i < end ; ) {
        const cp = source.codePointAt(i)! ;
        if (cp > max) { return i ; }
        i += cp > 0xFFFF ? 2 : 1 ;
    }
    return -1 ;
}

// a character beyond U+00FF. Its UTF-16 code unit is beyond 0xFF too (a surrogate for an astral
// character), so the first one found by the regular expression is the first character beyond U+00FF
const __TSNotLatin1Regex = /[\u0100-\uFFFF]/ ;
// a lone surrogate: with the u flag, the two surrogates of a pair are one character, which does not match
const __TSLoneSurrogateRegex = /[\uD800-\uDFFF]/u ;

// index (in source) of the first match of regex in the range, or -1 (at once if noMatch() says so).
// Much faster than a loop on the code points: V8 answers without reading a string it stores with one
// byte per character (the usual case), and scans the other ones natively
function _rangeSearch(source:string, regex:RegExp, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>, noMatch?:(s:string) => boolean):number {
    const [len, start, end,] = $lse(source, sourceStart, sourceEnd) ;
    if (start >= end) { return -1 ; }
    const s = start === 0 && end === len ? source : source.slice(start, end) ;
    if (noMatch?.(s)) { return -1 ; }
    const i = s.search(regex) ;
    return i < 0 ? -1 : start + i ;
}

// String.prototype.isWellFormed() (ES2024, missing in some engines) is about six times faster than
// the unicode regular expression on a text with characters beyond U+00FF
function _isWellFormed(s:string):boolean { return (s as { isWellFormed?: () => boolean }).isWellFormed?.() === true ; }

// same result as _codePointAboveIndex(source, 0xFF...)
function _latin1UnencodableIndex(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):number
{ return _rangeSearch(source, __TSNotLatin1Regex, sourceStart, sourceEnd) ; }

// index of the first lone surrogate (which UTF-8 replaces by U+FFFD), or -1. A pair cut by a bound
// of the range is a lone surrogate in this range (the range is searched as a string of its own)
function _loneSurrogateIndex(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):number
{ return _rangeSearch(source, __TSLoneSurrogateRegex, sourceStart, sourceEnd, _isWellFormed) ; }

function _byteAboveIndex(source:Bytes, max:number, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):number {
    const [, start, end,] = $lse(source, sourceStart, sourceEnd) ;
    for (let i = start ; i < end ; i++) { if (source[i] > max) { return i ; } }
    return -1 ;
}

// Node (18.14+) checks UTF-8 natively, many times faster than the loop below: it is used to accept a valid
// typed array at once. Not in the Buffer of the browsers (feross/buffer) nor in QuickJS: the loop does it all
const _nativeIsUtf8:((b:Uint8Array) => boolean)|undefined = typeof nodeBuffer.isUtf8 === 'function' ? nodeBuffer.isUtf8 : undefined ;

// index of the first byte which does not start a valid UTF-8 sequence (no truncated or overlong
// sequence, no surrogate, nothing beyond U+10FFFF), or -1
function _utf8UndecodableIndex(source:Bytes, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):number {
    const [, start, end,] = $lse(source, sourceStart, sourceEnd) ;
    if (_nativeIsUtf8 && source instanceof Uint8Array && _nativeIsUtf8(source.subarray(start, end))) { return -1 ; }
    let i:number = start ;
    while (i < end) {
        const n = source[i] <= 0x7F ? 1 : _utf8SequenceLength(source, i, end) ;
        if (n === 0) { return i ; }
        i += n ;
    }
    return -1 ;
}

// index of the first byte of a lone surrogate or of an odd last byte, or -1
function _utf16UndecodableIndex(source:Bytes, sourceStart:Nullable<number>, sourceEnd:Nullable<number>, bigEndian:boolean):number {
    const [, start, end,] = $lse(source, sourceStart, sourceEnd) ;
    const unit = (i:number) => bigEndian ? (source[i] << 8) | source[i + 1] : source[i] | (source[i + 1] << 8) ;
    let i:number = start ;
    for ( ; i + 1 < end ; i += 2) {
        const u = unit(i) ;
        if (_isHighSurrogate(u) && i + 3 < end && _isLowSurrogate(unit(i + 2))) { i += 2 ; }
        else if (_isHighSurrogate(u) || _isLowSurrogate(u)) { return i ; }
    }
    return i < end ? i : -1 ; // an odd last byte
}

// index of the first character which is not part of a valid base64 (or base64url) text, or -1 (see $decodeBase64())
function _base64UnencodableIndex(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):number {
    const [, start, end,] = $lse(source, sourceStart, sourceEnd) ;
    return __base64InvalidIndex(source, start, end) ;
}

// index of the first character which is not part of an even number of hexadecimal digits, or -1. The
// white spaces at the start and at the end of the range are ignored (see $bufferFromHexaString())
function _hexaUnencodableIndex(source:string, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):number {
    const [, rangeStart, rangeEnd,] = $lse(source, sourceStart, sourceEnd) ;
    const start = __hexaFirst(source, rangeStart, rangeEnd), end = __hexaLast(source, start, rangeEnd) ;
    for (let i = start ; i < end ; i++) { if (!/[0-9A-Fa-f]/.test(source[i])) { return i ; } }
    return (end - start) % 2 ? end - 1 : -1 ;
}

// the bytes of an even number of hexadecimal digits between optional white spaces, a TSError for any other text
function _hexaBytes(source:string, start:number, end:number):Bytes {
    const bytes = __hexaToBuffer(source, start, end) ;
    if (bytes) { return bytes ; }
    const i = _hexaUnencodableIndex(source, start, end) ;
    const c = String.fromCodePoint(source.codePointAt(i)!) ;
    if (/[0-9A-Fa-f]/.test(c)) { TSError.throw('TSCharset.stringToBytes(): odd number of hexadecimal digits', { index:i }) ; }
    TSError.throw(`TSCharset.stringToBytes(): invalid hexadecimal character '${c}' at index ${i}`, { index:i }) ;
}

interface CharsetDefinition  {
    name:string,
    aliases?:string[],
    charset:number[]
} ;

function _systemEncoding():string {
    if ($inbrowser()) { return typeof document !== 'undefined' ? document?.characterSet ?? 'utf-8' : 'utf-8' ; } // no document in a worker or in QuickJS
    const p = $isproperty(process, 'platform') ? process?.platform : 'linux' ;
    switch (p) {
        case 'darwin': return 'MacRoman' ;
        case 'win32': case 'cygwin': return 'ANSI' ;
        default: return 'latin1'
    }
}

const __ANSIWeights = [
//         0  1  2  3  4  5  6  7  8  9  A  B  C  D  E  F
/* 0x80 */ 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0,
/* 0x90 */ 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0,
/* 0xA0 */ 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
/* 0xB0 */ 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
/* 0xC0 */ 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
/* 0xD0 */ 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1,
/* 0xE0 */ 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 1, 1, 1, 1, 1, 1,
/* 0xF0 */ 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1
] ;
const __MacWeights = [
//         0  1  2  3  4  5  6  7  8  9  A  B  C  D  E  F
/* 0x80 */ 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 2, 2,
/* 0x90 */ 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1,
/* 0xA0 */ 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1,
/* 0xB0 */ 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1,
/* 0xC0 */ 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1,
/* 0xD0 */ 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1,
/* 0xE0 */ 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
/* 0xF0 */ 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
] ;

export function $charsetFromBytes(bytes:Bytes):TSCharset|null {
    if ($ok(bytes)) { __checkBytes('$charsetFromBytes()', bytes, 0, bytes.length) ; } // the detection may not read all the bytes
    return _charsetFromBytes(bytes) ;
}

// throws a TSError for a plain array holding a non byte element
function _charsetFromDataLike(rawData:TSDataLike):TSCharset|null 
{ return _charsetFromBytes(__bytesFromDataLike('TSCharset.charsetFromDataLike()', rawData)) ; }

// the bytes are already checked
function _charsetFromBytes(bytes:Bytes):TSCharset|null {
    const len = $count(bytes) ;
    if (!len) { return null ; }

    // UTF-16 (little endian) BOM, even alone (2 bytes used to be ignored)
    if (len >= 2 && bytes[0] === 0xFF && bytes[1] === 0xFE) { return TSCharset.unicodeCharset() ; }
    // UTF-16 big endian BOM (it used to be detected as a single byte charset: 'þÿ...')
    if (len >= 2 && bytes[0] === 0xFE && bytes[1] === 0xFF) { return TSCharset.utf16BECharset() ; }
    if (_isASCII(bytes, len)) { return TSCharset.asciiCharset() ; }
    if (_isUTF8Charset(bytes, len)) { return TSCharset.utf8Charset() ; }
    return _singleByteCharset(bytes, len) ;
}

// the length of the byte order mark which gave the charset of the data, or 0
function _bomLength(bytes:Bytes, charset:TSCharset):number {
    const len = $count(bytes) ;
    if (charset === TSCharset.utf8Charset()) { return len >= 3 && bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF ? 3 : 0 ; }
    if (charset === TSCharset.unicodeCharset()) { return len >= 2 && bytes[0] === 0xFF && bytes[1] === 0xFE ? 2 : 0 ; }
    if (charset === TSCharset.utf16BECharset()) { return len >= 2 && bytes[0] === 0xFE && bytes[1] === 0xFF ? 2 : 0 ; }
    return 0 ;
}

function _isASCII(bytes:Bytes, len:number):boolean {
    for (let i = 0 ; i < len ; i++) {
        if (bytes[i] > 0x7f) { return false ; }
    }
    return true ;
}

interface SingleByteCharsets { latin1:TSCharset, mac:TSCharset, ansi:TSCharset } 
interface SingleByteWeights { mac:number, ansi:number }

// latin1, mac or ansi: the bytes eliminate some charsets, and the weights decide between mac and ansi
function _singleByteCharset(bytes:Bytes, len:number):TSCharset|null {
    const cs:SingleByteCharsets = { latin1:TSCharset.latin1Charset(), mac:TSCharset.macCharset(), ansi:TSCharset.ansiCharset() } ;
    const weights:SingleByteWeights = { mac:0, ansi:0 } ;
    const charsets = new Set<TSCharset>([cs.latin1, cs.mac, cs.ansi]) ;
    for (let i = 0 ; i < len && charsets.size > 0 ; i++) { _eliminateCharsets(bytes[i], charsets, cs, weights) ; }
    switch (charsets.size) {
        case 0: return null ;
        case 1: return charsets.values().next().value!
        default:
            // MacRoman needs more evidence than ANSI. Otherwise, latin1 (or ANSI if latin1 was eliminated) is
            // chosen, like when MacRoman was eliminated (equal weights used to give null, so that $charset()
            // decoded these non UTF-8 data as UTF-8)
            if (charsets.has(cs.mac) && weights.mac > weights.ansi) { return cs.mac ; }
            return charsets.has(cs.latin1) ? cs.latin1 : cs.ansi ;
    }
}

function _eliminateCharsets(c:number, charsets:Set<TSCharset>, cs:SingleByteCharsets, weights:SingleByteWeights) {
    if (c === 0) { return ; } // 0 always accepted as potential string terminator
    if (c === 0x7f) { charsets.delete(cs.mac) ; }
    else if (c >= 0x80) { 
        if (c <= 0x9f) {
            charsets.delete(cs.latin1) ; 
            if (c === 0x81 || c === 0x8d || c === 0x8f || c === 0x90 || c === 0x9d) { charsets.delete(cs.ansi) ; }
        }
        weights.ansi += __ANSIWeights[c - 0x80] ;
        weights.mac += __MacWeights[c - 0x80] ;
    }
    else if (c < 0x20 && c !== 0x09 && c !== 0x0a && c !== 0x0d) { charsets.delete(cs.mac) ; }
}

function _isUTF8Charset(bytes: Bytes, len: number): boolean {
    let i = 0;
    while (i < len) {
        // ASCII (should normally no longer occur here since we know the data is not 100% ASCII, 
        // but a single ASCII byte in the middle of a valid UTF-8 string remains... valid)
        const sequenceLength = bytes[i] <= 0x7F ? 1 : _utf8SequenceLength(bytes, i, len) ;
        if (!sequenceLength) { return false ; }
        i += sequenceLength ;
    }
    return true;
}

// [extra bytes, minimal code point (to detect "overlong" sequences), code point bits mask] of a leading byte
function _utf8Lead(b0:number):[number, number, number]|null {
    if ((b0 & 0xE0) === 0xC0) { return [1, 0x80, 0x1F] ; }     // 110xxxxx -> 2 bytes
    if ((b0 & 0xF0) === 0xE0) { return [2, 0x800, 0x0F] ; }    // 1110xxxx -> 3 bytes
    if ((b0 & 0xF8) === 0xF0) { return [3, 0x10000, 0x07] ; }  // 11110xxx -> 4 bytes
    return null ;                                               // 10xxxxxx alone or 11111xxx : invalid in UTF-8
}

// returns the length of the valid non-ASCII UTF-8 sequence at index i, or 0
function _utf8SequenceLength(bytes:Bytes, i:number, len:number):number {
    const lead = _utf8Lead(bytes[i]) ;
    if (!lead) { return 0 ; }
    const [extraBytes, minCodePoint, mask] = lead ;
    if (i + extraBytes >= len) { return 0 ; } // truncated sequence

    let codePoint = bytes[i] & mask ;
    for (let j = 1; j <= extraBytes; j++) {
        const b = bytes[i + j];
        if ((b & 0xC0) !== 0x80) { return 0 ; } // not a 10xxxxxx continuation byte 
        codePoint = (codePoint << 6) | (b & 0x3F);
    }
    if (codePoint < minCodePoint) { return 0 ; }                       // "overlong" sequence
    if (codePoint > 0x10FFFF) { return 0 ; }                           // out of Unicode range
    if (codePoint >= 0xD800 && codePoint <= 0xDFFF) { return 0 ; }    // invalid UTF-8 surrogate 
    return extraBytes + 1 ;
}
