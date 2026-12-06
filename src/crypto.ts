import { createReadStream } from 'fs'; // NOSONAR: no 'node:' prefix for webpack 5
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto'; // NOSONAR: no 'node:' prefix for webpack 5


import { Nullable, StringDictionary, TSDataLike, TSDictionary, uint, uint16, uint32, UINT32_MAX, UINT_MAX, UUID, UUIDv1, UUIDv4, UUIDVersion } from './types';
import { $tounsigned, $unsigned, __uuidV1Regex, __uuidV4Regex } from './commons';
import { $ftrim, $isnumber, $isstring, $isunsigned, $length, $ok, $strlen, $value } from './core';
import { $bufferFromBytes, $bufferFromHexaString, __bufferFromDataLike, __uint8ArrayFromDataLike } from './data';
import { $declareMethods } from './object';
import { $charset, EncodingOrCharset, TSCharset } from './tscharset';
import { TSData } from './tsdata';
import { $logterm } from './utils';

import { TSError } from './tserrors';
import { TSCrypto } from './tscrypto';

export type  HashMethod = 'SHA224' | 'SHA256' | 'SHA384' | 'SHA512' | 'SHA1' ;
export const SHA224:HashMethod = 'SHA224' ;
export const SHA256:HashMethod = 'SHA256' ;
export const SHA384:HashMethod = 'SHA384' ;
export const SHA512:HashMethod = 'SHA512' ;
export const SHA1:HashMethod   = 'SHA1' ;

export type  EncryptionAlgorithm = 'AES128' | 'AES256' ;
export const AES128:EncryptionAlgorithm = 'AES128' ;
export const AES256:EncryptionAlgorithm = 'AES256' ;

const __wcENGINE = (): Crypto | undefined => (globalThis as any).crypto ?? undefined ;

// ================= pluggable crypto provider =================
//
// By default foundation-ts resolves each primitive as:
//   provider  ->  node:crypto (createHash/createCipheriv/randomBytes)
//             ->  globalThis.crypto (getRandomValues/randomUUID)
//             ->  pure JS (TSCrypto for hashing) ; random bytes without any
//                 secure source throw a TSError (no Math.random fallback)
//
// A consumer (typically a browser bundle whose crypto polyfill lacks some
// primitives, or a test needing a deterministic engine) can override any subset:
//
//   import { $setCryptoProvider } from 'foundation-ts/crypto' ;
//   $setCryptoProvider({ getRandomValues, randomUUID }) ;   // e.g. from globalThis.crypto
//
// Pass null / {} to clear all overrides and return to the built-in resolution.

export interface TSHasher {
    update(data: Uint8Array | string): unknown ;
    digest(encoding: 'hex'): string ;
}
export interface TSCipher {
    update(data: Uint8Array): Uint8Array ;
    final(): Uint8Array ;
}
export interface TSCryptoProvider {
    randomBytes?:      (size: number) => Uint8Array ;
    getRandomValues?:  (view: Uint8Array<ArrayBuffer>) => unknown ; // ArrayBuffer, not …Like: matches Crypto.getRandomValues
    randomUUID?:       () => string ;
    createHash?:       (algorithm: string) => TSHasher ;
    createCipheriv?:   (algorithm: string, key: Uint8Array, iv: Uint8Array) => TSCipher ;
    createDecipheriv?: (algorithm: string, key: Uint8Array, iv: Uint8Array) => TSCipher ;
}

let __cryptoProvider: TSCryptoProvider = {} ;
let __randomPool:Uint8Array|null = null ; // see _random7Bytes()
let __randomPoolOffset = 0 ;

export function $setCryptoProvider(provider: Nullable<TSCryptoProvider>): void
{ __cryptoProvider = $ok(provider) ? { ...provider } : {} ; __randomPool = null ; }

export function $cryptoProvider(): Readonly<TSCryptoProvider> { return __cryptoProvider ; }

function _providerFn<K extends keyof TSCryptoProvider>(k:K): NonNullable<TSCryptoProvider[K]> | undefined {
    const fn = __cryptoProvider[k] ;
    return typeof fn === 'function' ? fn as NonNullable<TSCryptoProvider[K]> : undefined ;
}

/* we only generate UUID v4. Note that when internal implementation is unknown, we use our own */
export function $uuid(internalImplementation: boolean = false): UUID {
    if (!internalImplementation) {
        const provided = _providerFn('randomUUID') ;
        const engine = __wcENGINE() ;
        const impl = provided ?? (typeof engine?.randomUUID === 'function' ? engine.randomUUID.bind(engine) : undefined) ;
        if ($ok(impl)) {
            try { const u = impl() ; if ($strlen(u) === 36) { return u as UUID ; } }
            catch {}
        }
    }
    return $slowuuid(true) ;
}

export function $slowuuid(convertToLowerCase:boolean = false): UUID {
    let uuid = "";
    const rbytes = _randomBytes(32) ;

    for (let i = 0; i < 32; i++) {
        if (i === 12) { uuid += '-4' ; }
        else {
            if (i === 8 || i === 16 || i === 20) { uuid += '-' ; }
            // each random byte gives 4 random bits (shifting a byte by 8 or more bits would always give 0)
            const rand = rbytes[i] & 0x0F ;
            uuid += (i == 16 ? (rand & 3 | 8) : rand).toHex1(convertToLowerCase) ; 
        }
    }
    return uuid as UUID ;
}

export function $uuidVersion(str:Nullable<string>):UUIDVersion | undefined {
    const s = $ftrim(str) ; 
    if (!s.length) { return undefined ; }
    if (__uuidV4Regex.test(s)) { return UUIDv4 ; }
    if (__uuidV1Regex.test(s)) { return UUIDv1 ; }
    return undefined ;
}

const __TSNoSpecificIV = Buffer.from([3,67,0,14,2,95,191,0,217,255,7,6,1,67,13,89]) ;
let __CommonInitializationVector: Buffer<ArrayBufferLike> = __TSNoSpecificIV ;

export function $setCommonItializationVector(d?:Nullable<TSDataLike>)
{ __CommonInitializationVector = $length(d) === 16 ? __bufferFromDataLike('$setCommonItializationVector()', d!, { forceCopy:true }) : __TSNoSpecificIV ; }

export function $commonInitializationVectorCopy():Buffer
{ return $bufferFromBytes(__CommonInitializationVector, { forceCopy:true }) ; }

export interface TSEncryptOptions {
    encoding?: EncodingOrCharset|null ;     // default charset is binary
    keyEncoding?: EncodingOrCharset|null ;  // default key charset is binary
    algorithm?: EncryptionAlgorithm | null ;
    noInitializationVector?: boolean | null ;
    dataOutput?: boolean | null ;
}
/** @deprecated use TSEncryptOptions */
export type $encryptOptions = TSEncryptOptions ;

// default encryption mode is AES256-CBC with a random generated initialization vector
// default output is an hexa string
export function $encrypt(src: string | TSDataLike, skey: string | TSDataLike, opts?: Nullable<TSEncryptOptions>):  TSData | string | null {
    if (!_cipherAvailable()) {
        TSError.throw(`$encrypt() : function createCipheriv() is not available in your system.`, { source:src, options:opts }) ;
    }

    const [charset, key, algo] = _charsetKeyAndAlgo('$encrypt()', skey, opts);
    if (!charset) { return null; }
    
    const source = $isstring(src) ? charset!.uint8ArrayFromString(src) : __uint8ArrayFromDataLike('$encrypt()', src);
    if (!$length(source)) { return null; }

    let returnValue = null ;
    try {
        const addIV = !opts?.noInitializationVector ;
        const iv = addIV ? _randomBytes(16) : __CommonInitializationVector ;

        const cipher = _createCipher(false, algo, key, iv);
        let encrypted = addIV ? new TSData(iv) : new TSData() ;
        encrypted.appendBytes(cipher.update(source)) ;
        encrypted.appendBytes(cipher.final()) ;
        returnValue = !opts?.dataOutput ? encrypted.hexaString() : encrypted; // output is a TSData OR an hexa string
    }
    catch {
        returnValue = null;
    }
    return returnValue;
}

export interface TSDecryptOptions extends TSEncryptOptions {}
/** @deprecated use TSDecryptOptions */
export type $decryptOptions = TSDecryptOptions ;

// default returned value is a string to be conform to "standard" encrypt/decryp functions
export function $decrypt(source: string|TSDataLike, skey: string | TSDataLike, opts?: Nullable<TSDecryptOptions>): TSData | string | null {
    if (!_decipherAvailable()) {
        TSError.throw(`$decrypt() : function createDecipheriv() is not available in your system.`, { source:source, options:opts }) ;
    }

    const hasVector = !opts?.noInitializationVector ;
    const isString = $isstring(source) ;
    const len = $length(source) ;
    
    // AES encryption generate data whith multiple of 16 bytes (32 hexa chars) length. 
    // The minimal encrypted data length, without any IV is 16 bytes (32 if hexa string). 
    // With an IV, it's 32 bytes (64 if hexa string)
    const blockLength = isString ? 32 : 16 ;
    const minimalLength = hasVector ? 2 * blockLength : blockLength ;
    if (len % blockLength !== 0 || len < minimalLength) { return null ; }
    
    const [charset, key, algo] = _charsetKeyAndAlgo('$decrypt()', skey, opts);
    if (!charset) { return null ; }

    // out of the try: a non byte element is a TSError, not a decryption failure
    const parts = _encryptedParts(source, hasVector) ;
    if (!parts) { return null ; }
    try {
        const decipher = _createCipher(true, algo, key, parts.iv) ;
        const decrypted = new TSData(decipher.update(parts.data)) ;
        decrypted.appendBytes(decipher.final()) ;
        return opts?.dataOutput ? decrypted : decrypted.toString(charset) ;
    }
    catch {
        return null ;
    }
}

// splits an encrypted source (an hexadecimal string or bytes) into its initialization
// vector and its encrypted data. Returns null if the hexadecimal string is malformed.
function _encryptedParts(source:string|TSDataLike, hasVector:boolean):{ iv:Buffer, data:Buffer } | null {
    if ($isstring(source)) {
        // the IV is always 16 bytes long, so 32 hexadecimal characters
        const data = $bufferFromHexaString(hasVector ? source.slice(32) : source) ;
        const iv = hasVector ? $bufferFromHexaString(source.slice(0, 32)) : __CommonInitializationVector ;
        return $ok(data) && $ok(iv) ? { iv:iv, data:data } : null ;
    }
    const data = __bufferFromDataLike('$decrypt()', source, { start:hasVector ? 16 : 0 }) ;
    const iv = hasVector ? __bufferFromDataLike('$decrypt()', source, { end:16 }) : __CommonInitializationVector ;
    return { iv:iv, data:data } ;
}

// CRC-16/ARC algorithm
export function $crc16(source: string | TSDataLike, encoding?: Nullable<EncodingOrCharset>): uint16
{  return TSCrypto.crc16(_uint8ArrayFromStringOrDataLike('$crc16()', source, encoding)) ; }

// CRC-32 algorithm
export function $crc32(source: string | TSDataLike, encoding?: Nullable<EncodingOrCharset>): uint32
{  return TSCrypto.crc32(_uint8ArrayFromStringOrDataLike('$crc32()', source, encoding)) ; }

// in this implementation we always tries $slowhash() if internal methods fails. Both calls are exception protected.
// in browser, you may prefer to directly call $slowhash()
export function $hash(buf: string | TSDataLike, method?: Nullable<HashMethod>, encoding?: Nullable<EncodingOrCharset>): string | null {
    // the data are converted once for both implementations, out of their try: a non byte element
    // is a TSError, not a hash failure (a string is still converted in the try, as before)
    const source = $isstring(buf) ? buf : __uint8ArrayFromDataLike('$hash()', buf) ;
    let ret = $nativeHash(source, method, encoding) ;
    if ($ok(ret)) { return ret ; }
    try { 
        ret = $slowhash(source, { method:method, encoding:encoding }) as string ; 
    }
    catch { 
        $logterm(`Warning: function $slowhash(buffer, { method:"${$strlen(method)?method:'SHA256'}" }) did fail`) ;    
        ret = null ; 
    }
    return ret;
}

export function $nativeHash(buf: string | TSDataLike, method?: Nullable<HashMethod>, encoding?: Nullable<EncodingOrCharset>): string | null {
    let ret: string | null = null;
    if (_hashAvailable()) {
        // if we have an internal implementation, we use it. The data are converted out of the try:
        // a non byte element is a TSError, not a hash failure
        const data = $isstring(buf) ? buf : __uint8ArrayFromDataLike('$nativeHash()', buf) ;
        try {
            const source = _uint8ArrayFromStringOrDataLike('$nativeHash()', data, encoding);
            let hash = _createHash(method) ;
            hash.update(source) ;
            ret = hash.digest('hex');
        }
        catch {
            $logterm(`Warning: native crypto hash functions did fail for method '${$strlen(method)?method:'SHA256'}'`) ;    
            ret = null ;
        }
    }
    return ret ;
}

export interface TSHashOptions {
    encoding?: EncodingOrCharset | null ; // default charset is binary
    method?: HashMethod | null ;
    dataOutput?: boolean | null ;
}

/** @deprecated use TSHashOptions */
export type $hashOptions = TSHashOptions ;

// $slowhash() pure TypeScript implementations, by hash method. A Map (and not a dictionary)
// so only the exact method strings match: no prototype keys ('toString', '__proto__'…)
// and no String objects or other values converted to a method name
const __TSSlowHashFunctions = new Map<unknown, { string:(data:Uint8Array) => string, data:(data:Uint8Array) => Uint8Array }>([
    [SHA256, { string:TSCrypto.sha256String, data:TSCrypto.sha256 }],
    [SHA512, { string:TSCrypto.sha512String, data:TSCrypto.sha512 }],
    [SHA1,   { string:TSCrypto.sha1String,   data:TSCrypto.sha1 }],
    [SHA224, { string:TSCrypto.sha224String, data:TSCrypto.sha224 }],
    [SHA384, { string:TSCrypto.sha384String, data:TSCrypto.sha384 }]
]) ;

// $slowhash() is 5 to 7 times slower than node.js implementation
// which, considering, is not so bad, since node.js implementation is written in C
export function $slowhash(source: string | TSDataLike, options?:Nullable<TSHashOptions>):string|Uint8Array {
    if (!$ok(options)) { options = {}; }
    const buf = _uint8ArrayFromStringOrDataLike('$slowhash()', source, options.encoding) ;
    const outstring = !options.dataOutput ;
    const method = options.method ;
    const hashers = __TSSlowHashFunctions.get($ok(method) ? method : SHA256) ;
    if (!hashers) {
        TSError.throw(`$slowHash() : ${method} hashing method is unknown`, { source:source, options:options }) ;
    }
    return outstring ? hashers.string(buf) : hashers.data(buf) ;
}

export async function $hashfile(filePath: Nullable<string>, method?: Nullable<HashMethod>): Promise<string | null> {
    TSError.assertNotInBrowser('$hashfile') ;
    if (!$strlen(filePath)) { return null ; }
    const hash = _createHash(method) ;
    return new Promise(resolve => {
        try {
            createReadStream(filePath!)
                .on('data', data => hash.update(data))
                .on('end', () => resolve(hash.digest('hex')))
                .on('error', () => resolve(null)) ;   // missing or unreadable file, directory...
        }
        catch {
            resolve(null) ;                           // invalid path argument (eg. containing a null byte)
        }
    }) ;
}

// $random(max) returns a uniformly-distributed unsigned integer in [0, max).
// Unbiased: a raw 53-bit value is drawn and rejection-sampled so that the kept
// range is an exact multiple of `max` before the final modulo. The byte source
// is _randomBytes() (provider / node crypto / globalThis.crypto, or a TSError).
export function $random(max?: Nullable<number>): uint {
    // a finite positive max is floored (2.5 behaves like 2, 0.5 like 1)
    let m:number = $isnumber(max) && max > 0 ? Math.max(1, Math.floor(max)) : $unsigned(max) ; if (!m) { m = UINT32_MAX ; }
    m = Math.min(m, UINT_MAX) ;
    if (m <= 1) { return 0 as uint ; }

    const SPAN = 9007199254740992 ;          // 2**53, exact as a double
    const limit = SPAN - (SPAN % m) ;        // largest exact multiple of m <= 2**53
    let v = limit ;
    for (let guard = 0 ; v >= limit && guard < 64 ; guard++) {
        const b = _random7Bytes() ;          // 56 bits, top byte masked to 5 -> 53 bits
        v = b[0] + b[1] * 0x100 + b[2] * 0x10000 + b[3] * 0x1000000 +
            b[4] * 0x100000000 + b[5] * 0x10000000000 + (b[6] & 0x1f) * 0x1000000000000 ;
    }
    return (v % m) as uint ;
}

export function $randomBytes(length:number):Uint8Array {
    length = $tounsigned(length) ;
    return length > 0 ? _randomBytes(length!) : new Uint8Array() ;
}

export function $shuffle<T = any>(values:Nullable<ArrayLike<T>|Iterable<T>>, max?:Nullable<number>): T[] {
    if (!$ok(values)) { return [] ; }
    const source = Array.from(values) ;
    const n = source.length ;
    const m = Math.min(n, $tounsigned(max, n as uint)) ;
    // partial Fisher-Yates shuffle: at each step, an element uniformly chosen among
    // the remaining ones is swapped into position i. This is O(m) where removing the
    // chosen elements with splice() was O(n*m)
    for (let i = 0 ; i < m ; i++) {
        const j = i + $random(n - i) ;
        const tmp = source[i] ; source[i] = source[j] ; source[j] = tmp ;
    }
    source.length = m ;
    return source ;
}

export interface TSPasswordOptions {
    usesLowercase?: boolean,
    usesUppercase?: boolean,
    usesDigits?:    boolean,
    usesSpecials?:  boolean,
};
/** @deprecated use TSPasswordOptions */
export type $passwordOptions = TSPasswordOptions ;

// QUESTION: do we need to add a max identical chars ?
// this function is not made to generate arbitrary random buffers, so the
// generated password length is limited to 64 characters
export const TS_MAX_PASSWORD_LENGTH = 64
export function $password(len:number, opts?: Nullable<TSPasswordOptions>):string 
{
    if (!$ok(opts)) { opts = {}; }
    if (!opts.usesLowercase && !opts.usesDigits && !opts.usesSpecials && !opts.usesUppercase) {
        opts = { ...opts, usesLowercase:true } ; // the caller options are left unchanged (they used to be modified)
    }

    const minLen = Math.max((!opts.usesLowercase?0:1)+(!opts.usesUppercase?0:1)+(!opts.usesDigits?0:1)+(!opts.usesSpecials?0:1), 3) ; 
    if (!$isunsigned(len)) {
        TSError.throw(`$password(): asked length should be an unsigned integer (${len})`, { length:len, min:minLen, max:TS_MAX_PASSWORD_LENGTH, ... opts})
    }
    else if (len < minLen) {
        TSError.throw(`$password(): asked length is too short (${len}<${minLen}) for your generation options`, { length:len, min:minLen, max:TS_MAX_PASSWORD_LENGTH, ... opts})
    }
    else if (len > TS_MAX_PASSWORD_LENGTH) {
        TSError.throw(`$password(): asked length is too long (${len}>${TS_MAX_PASSWORD_LENGTH})`, { length:len, min:minLen, max:TS_MAX_PASSWORD_LENGTH, ... opts})
    } 

    const pwd:string[] = [] ;
    const base:string[] = [] ;

    // at least one character of each requested kind, the others are taken from random kinds
    function _makeBase(b:string) {
        base.push(b) ;
        pwd.push(_randomchar(b)) ;
    }
    if (opts.usesLowercase) { _makeBase('abcdefghijklmnopqrstuvwxyz') ; }
    if (opts.usesUppercase) { _makeBase('ABCDEFGHIJKLMNOPQRSTUVWXYZ') ; }
    if (opts.usesDigits)    { _makeBase('01234567890123456789') ; }
    if (opts.usesSpecials)  { _makeBase('!#$-_&*@()+/-=[]{}^:;,.') ; } // no <,>,", \ or '
    
    while (pwd.length < len) { pwd.push(_randomchar(base[$random(base.length)])) ; }

    return $shuffle(pwd).join('') ;
}

// unbiased choice of a character (a random byte modulo b.length would favour the first characters of b)
function _randomchar(b:string) { return b.charAt($random(b.length)) ; }

declare global {
    export interface String {
        crc16:    (this: string, encoding?: Nullable<EncodingOrCharset>) => uint16;
        crc32:    (this: string, encoding?: Nullable<EncodingOrCharset>) => uint32;
        hash:     (this: string, method?: Nullable<HashMethod>, encoding?: Nullable<EncodingOrCharset>) => string|null;
        slowhash: (this: string, options?:TSHashOptions) => string | Uint8Array ;
    }
    export interface Uint8Array {
        crc16: (this: any) => uint16;
        crc32: (this: any) => uint32;
        hash:  (this: any, method?: Nullable<HashMethod>) => string|null ;
        slowhash: (this: any, options?:TSHashOptions) => string | Uint8Array ;
    }
    export interface ArrayBuffer {
        crc16:    (this: any) => uint16;
        crc32:    (this: any) => uint32;
        hash:     (this: any, method?: Nullable<HashMethod>) => string|null;
        slowhash: (this: any, options?:TSHashOptions) => string | Uint8Array ;
    }
    export interface Array<T> {
        /** @deprecated use toShuffled(): shuffle() returns a new array, where the Array methods named with a
         *  verb (sort(), reverse()...) modify the array itself and the methods returning a copy are named
         *  toXxx() (toSorted(), toReversed()...) */
        shuffle:        (this:T[], max?:number) => T[];
        toShuffled:     (this:T[], max?:number) => T[];
    }
}

$declareMethods(String, {
    crc16(this: string, encoding?: Nullable<EncodingOrCharset>): uint16 { return $crc16(this, encoding) ; },
    crc32(this: string, encoding?: Nullable<EncodingOrCharset>): uint32 { return $crc32(this, encoding) ; },
    hash(this: string, method?: Nullable<HashMethod>, encoding?: Nullable<EncodingOrCharset>): string|null { return $hash(this, method, encoding) ; },
    slowhash(this: any, options?:TSHashOptions): string|Uint8Array { return $slowhash(this, options) ; },
}) ;

$declareMethods(Uint8Array, {
    crc16(this: any): uint16 { return TSCrypto.crc16(this) ; },
    crc32(this: any): uint32 { return TSCrypto.crc32(this) ; },
    hash(this: any, method?: Nullable<HashMethod>): string|null { return $hash(this, method) ; },
    slowhash(this: any, options?:TSHashOptions): string|Uint8Array { return $slowhash(this, options) ; },
}) ;

$declareMethods(ArrayBuffer, {
    crc16(this: any): uint16 { return $crc16(this) ; },
    crc32(this: any): uint32 { return $crc32(this) ; },
    hash(this: any, method?: Nullable<HashMethod>): string|null { return $hash(this, method) ; },
    slowhash(this: any, options?:TSHashOptions): string|Uint8Array { return $slowhash(this, options) ; },
}) ;

/**
 * since some modules like pdfjs require to use for ... in on Array.prototype
 * we declare our new methods as non enumerable ones with $declareMethods()
 */
$declareMethods(Array, {
    shuffle<T>(this:T[], max?:Nullable<number>): T[] { return $shuffle(this, max) ; }, // deprecated, see the Array interface
    // returns a new array with the elements of the array in a random order (or max of them), like toSorted() returns a sorted copy
    toShuffled<T>(this:T[], max?:Nullable<number>): T[] { return $shuffle(this, max) ; },
}) ;

export function $sha1(source:Nullable<TSDataLike>, dataoutput?:Nullable<boolean>):string|Uint8Array {
    const buf = $ok(source) ? __uint8ArrayFromDataLike('$sha1()', source) : undefined ;
    return !dataoutput ? TSCrypto.sha1String(buf) : TSCrypto.sha1(buf) ;
}

export function $sha224(source:Nullable<TSDataLike>, dataoutput?:Nullable<boolean>):string|Uint8Array {
    const buf = $ok(source) ? __uint8ArrayFromDataLike('$sha224()', source) : undefined ;
    return !dataoutput ? TSCrypto.sha224String(buf) : TSCrypto.sha224(buf) ;
}

export function $sha256(source:Nullable<TSDataLike>, dataoutput?:Nullable<boolean>):string|Uint8Array {
    const buf = $ok(source) ? __uint8ArrayFromDataLike('$sha256()', source) : undefined ;
    return !dataoutput ? TSCrypto.sha256String(buf) : TSCrypto.sha256(buf) ;
}

export function $sha384(source:Nullable<TSDataLike>, dataoutput?:Nullable<boolean>):string|Uint8Array {
    const buf = $ok(source) ? __uint8ArrayFromDataLike('$sha384()', source) : undefined ;
    return !dataoutput ? TSCrypto.sha384String(buf) : TSCrypto.sha384(buf) ;
}

export function $sha512(source:Nullable<TSDataLike>, dataoutput?:Nullable<boolean>):string|Uint8Array {
    const buf = $ok(source) ? __uint8ArrayFromDataLike('$sha512()', source) : undefined ;
    return !dataoutput ? TSCrypto.sha512String(buf) : TSCrypto.sha512(buf) ;
}

// ================= private functions =================

const __TSEncryptKeyLength:TSDictionary<number> = {
    'AES128': 16,
    'AES256': 32
} ;
const __TSEncryptAlgoRef:StringDictionary = {
    'AES128': 'aes-128-cbc',
    'AES256': 'aes-256-cbc'
} ;

const __TSHashMethodRef:StringDictionary = {
    'SHA224': 'sha224',
    'SHA256': 'sha256',
    'SHA384': 'sha384',
    'SHA512': 'sha512',
    'SHA1':   'sha1'
} ;

function _uint8ArrayFromStringOrDataLike(fn:string, source:string|TSDataLike, encoding: Nullable<EncodingOrCharset>) {
    return $isstring(source) ?
           $charset(encoding, TSCharset.binaryCharset())!.uint8ArrayFromString(source) :
           __uint8ArrayFromDataLike(fn, source);
}

function _algo(algo:Nullable<string>):string
{
    const a = $ftrim(algo).toUpperCase() ;
    return $ok(__TSEncryptKeyLength[a]) ? a : AES256 ;
}

// $random() takes its bytes 7 by 7 in a pool, filled 4096 bytes at a time, when they come from node crypto
// or globalThis.crypto (like node crypto.randomInt() does). With a provider giving random bytes, each call
// asks it for 7 bytes as before, so that the bytes it gives are used in the same way
function _random7Bytes():Uint8Array {
    if (_providerFn('randomBytes') || _providerFn('getRandomValues')) { return _randomBytes(7) ; }
    if (!__randomPool || __randomPoolOffset + 7 > __randomPool.length) {
        try { __randomPool = _randomBytes(4096) ; }
        catch { __randomPool = null ; return _randomBytes(7) ; } // throws the same error as before
        __randomPoolOffset = 0 ;
    }
    const ret = __randomPool.subarray(__randomPoolOffset, __randomPoolOffset + 7) ;
    __randomPoolOffset += 7 ;
    return ret ;
}

function _randomBytes(length:number):Uint8Array {
    const providedBytes = _providerFn('randomBytes') ;
    if (providedBytes) { return providedBytes(length) ; }

    const providedGRV = _providerFn('getRandomValues') ;
    if (providedGRV) { return _fillRandom(providedGRV, length) ; }

    if (typeof randomBytes === 'function') { return randomBytes(length) ; }

    const engine = __wcENGINE() ;
    if ($ok(engine) && typeof engine.getRandomValues === 'function') {
        return _fillRandom(v => engine.getRandomValues(v), length) ;
    }

    // no cryptographically secure source : we refuse to silently generate predictable
    // bytes (used for passwords, encryption IVs, UUIDs...) with a Math.random() fallback
    TSError.throw(`_randomBytes() : no cryptographically secure random source is available in your system. Use $setCryptoProvider() to provide one.`, { length:length }) ;
}

// fills `length` bytes through a getRandomValues-like function, in <=64KiB
// chunks (the Web Crypto quota) so large requests do not throw. The view is
// always backed by a fresh ArrayBuffer (never SharedArrayBuffer), which is what
// Crypto.getRandomValues() now requires in its type signature.
function _fillRandom(grv:(view:Uint8Array<ArrayBuffer>) => unknown, length:number):Uint8Array {
    const array = new Uint8Array(length) ;
    for (let o = 0 ; o < length ; o += 65536) {
        grv(array.subarray(o, Math.min(o + 65536, length))) ;
    }
    return array ;
}

function _createHash(method?:Nullable<HashMethod>):TSHasher {
    const algo = $value(__TSHashMethodRef[$ftrim(method).toUpperCase()], 'sha256') ;
    const provided = _providerFn('createHash') ;
    return provided ? provided(algo) : createHash(algo) ;
}

function _hashAvailable():boolean
{ return $ok(_providerFn('createHash')) || createHash !== undefined ; }

function _createCipher(decrypt:boolean, algo:string, key:Uint8Array, iv:Uint8Array):TSCipher {
    const provided = _providerFn(decrypt ? 'createDecipheriv' : 'createCipheriv') ;
    if (provided) { return provided(algo, key, iv) ; }
    return decrypt ? createDecipheriv(algo, key, iv) : createCipheriv(algo, key, iv) ;
}

function _cipherAvailable():boolean {
    return $ok(_providerFn('createCipheriv')) || createCipheriv !== undefined ;
}

function _decipherAvailable():boolean {
    return $ok(_providerFn('createDecipheriv')) || createDecipheriv !== undefined ;
}


function _charsetKeyAndAlgo(fn:string, skey: string | TSDataLike, opts?: Nullable<TSEncryptOptions>): [TSCharset | null, Uint8Array, string] {
    const defaultCharset = TSCharset.binaryCharset() ;
    const keyCharset = $charset(opts?.keyEncoding, defaultCharset);
    const algo = _algo(opts?.algorithm) ;
    const key = $isstring(skey) ? keyCharset.uint8ArrayFromString(skey) : __uint8ArrayFromDataLike(fn, skey) ;
    if (key.length !== __TSEncryptKeyLength[algo]) { return [null, key, __TSEncryptAlgoRef[AES256]]; }
    return [$charset(opts?.encoding, defaultCharset), key, __TSEncryptAlgoRef[algo]]
}
