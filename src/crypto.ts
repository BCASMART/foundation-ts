import { createReadStream } from 'fs'; // NOSONAR: no 'node:' prefix for webpack 5
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'crypto'; // NOSONAR: no 'node:' prefix for webpack 5
import * as __nodeCrypto from 'crypto'; // NOSONAR: timingSafeEqual() is not in the crypto polyfills of the browsers bundles


import { NonNullFields, Nullable, StringDictionary, TSDataLike, TSDictionary, uint, uint8, uint16, uint32, UINT32_MAX, UINT_MAX, UUID, UUIDv1, UUIDv4, UUIDVersion } from './types';

// core imports
import { $tounsigned, $unsigned } from './numbercore';
import { $lines, __uuidV1Regex, __uuidV4Regex } from './stringcore';
import { $ftrim, $isnumber, $isstring, $isunsigned, $length, $ok, $strlen, $value } from './core';
import { __hex1 } from './string_tables';
import { TSError } from './tserrors';
import { $declareMethods, $freeze } from './object';

// other foundation imports
import { $bufferFromBytes, $bufferFromHexaString, $encodeBase64, $uint8ArrayFromBytes, __bufferFromDataLike, __decodeBase64OrNull, __hexaFirst, __hexaLast, __uint8ArrayFromDataLike, __uint8ArrayFromStringOrDataLike } from './data';
import { $charset, EncodingOrCharset, TSCharset } from './tscharset';
import { TSData } from './tsdata';
import { TSCrypto } from './tscrypto';
import { __digestLengthError, __pssArguments, __signatureAlgorithm, __signatureFailure, __signatureResult, __verifyDeducedSignature, __verifyECDSA, __verifyRSAPKCS1, __verifyRSAPSS } from './signaturecore';

export type  HashMethod = 'SHA224' | 'SHA256' | 'SHA384' | 'SHA512' | 'SHA1' | 'SHA3224' | 'SHA3256' | 'SHA3384' | 'SHA3512' ;
export const SHA224:HashMethod = 'SHA224' ;
export const SHA256:HashMethod = 'SHA256' ;
export const SHA384:HashMethod = 'SHA384' ;
export const SHA512:HashMethod = 'SHA512' ;
export const SHA1:HashMethod   = 'SHA1' ;
export const SHA3224:HashMethod = 'SHA3224' ;
export const SHA3256:HashMethod = 'SHA3256' ;
export const SHA3384:HashMethod = 'SHA3384' ;
export const SHA3512:HashMethod = 'SHA3512' ;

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
//
// createHash() receives the node algorithm name of the HashMethod: 'sha1', 'sha224', 'sha256',
// 'sha384', 'sha512', 'sha3-224', 'sha3-256', 'sha3-384' or 'sha3-512'. When it throws (eg. a
// polyfill without the SHA-3 family), $hash() falls back on the pure TypeScript $slowhash().
// createHmac() receives the same algorithm names and the key bytes. When it throws, $hmac() falls
// back on the pure TypeScript $slowhmac().

export interface TSHasher {
    update(data: Uint8Array | string): unknown ;
    digest(encoding: 'hex'): string ;
}
export interface TSCipher {
    update(data: Uint8Array): Uint8Array ;
    final(): Uint8Array ;
}
export interface TSCryptoProvider {
    randomBytes?:      ((size: number) => Uint8Array) | null ;
    getRandomValues?:  ((view: Uint8Array<ArrayBuffer>) => unknown) | null ; // ArrayBuffer, not …Like: matches Crypto.getRandomValues
    randomUUID?:       (() => string) | null ;
    createHash?:       ((algorithm: string) => TSHasher) | null ;
    createHmac?:       ((algorithm: string, key: Uint8Array) => TSHasher) | null ;
    createCipheriv?:   ((algorithm: string, key: Uint8Array, iv: Uint8Array) => TSCipher) | null ;
    createDecipheriv?: ((algorithm: string, key: Uint8Array, iv: Uint8Array) => TSCipher) | null ;
}

let __cryptoProvider: Readonly<NonNullFields<TSCryptoProvider>> = $freeze({}) ;
let __randomPool:Uint8Array|null = null ; // see _random7Bytes()
let __randomPoolOffset = 0 ;

export function $setCryptoProvider(provider: Nullable<TSCryptoProvider>): void
{
    const functions:NonNullFields<TSCryptoProvider> = {} ;
    if ($ok(provider)) {
        for (const k of Object.keys(provider) as (keyof TSCryptoProvider)[]) {
            if (typeof provider[k] === 'function') { (functions as any)[k] = provider[k] ; }
        }
    }
    __cryptoProvider = $freeze(functions) ;
    __randomPool = null ;
}

// the returned object is a frozen copy: use $setCryptoProvider() to change the provider
export function $cryptoProvider(): Readonly<NonNullFields<TSCryptoProvider>> { return __cryptoProvider ; }

function _providerFn<K extends keyof TSCryptoProvider>(k:K): NonNullable<TSCryptoProvider[K]> | undefined {
    const fn = __cryptoProvider[k] ;
    return typeof fn === 'function' ? fn as NonNullable<TSCryptoProvider[K]> : undefined ;
}

/* we only generate UUID v4. Note that when internal implementation is unknown, we use our own */
export function $uuid(internalImplementation: Nullable<boolean> = false): UUID {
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

export function $slowuuid(convertToLowerCase:Nullable<boolean> = false): UUID {
    let uuid = "";
    const rbytes = _randomBytes(32) ;

    for (let i = 0; i < 32; i++) {
        if (i === 12) { uuid += '-4' ; }
        else {
            if (i === 8 || i === 16 || i === 20) { uuid += '-' ; }
            // each random byte gives 4 random bits (shifting a byte by 8 or more bits would always give 0)
            const rand = rbytes[i] & 0x0F ;
            uuid += __hex1(i == 16 ? (rand & 3 | 8) : rand, convertToLowerCase) ; 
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

// A string text (or key) is written strictly with encoding (or keyEncoding), binary by default (one byte per
// character, up to U+00FF): pass encoding:'utf8' for any text. A character which it cannot write is a TSError.
// $decrypt() returns null when the decrypted bytes are not a valid text in the requested encoding.
// AES-CBC does not authenticate the data: altered data may decrypt without error, use $hmac() on the encrypted text to check it
export interface TSEncryptOptions {
    encoding?: EncodingOrCharset|null ;     // text encoding, default is binary ('utf8' for any text)
    keyEncoding?: EncodingOrCharset|null ;  // string key encoding, default is binary
    algorithm?: EncryptionAlgorithm | null ;
    noInitializationVector?: boolean | null ;
    dataOutput?: boolean | null ;
}
/** @deprecated use TSEncryptOptions */
export type $encryptOptions = TSEncryptOptions ;

// default encryption mode is AES256-CBC with a random generated initialization vector
// default output is an hexa string. A string source or key character which opts.encoding / opts.keyEncoding
// (binary by default, 'utf8' for any text) cannot write is a TSError. Returns null for an empty source,
// a key of a wrong length or an encryption failure (see TSEncryptOptions)
// outside Node.js, a crypto provider giving createCipheriv() / createDecipheriv() is needed ($setCryptoProvider())
export function $encrypt(src: string | TSDataLike, skey: string | TSDataLike, opts?: Nullable<TSEncryptOptions>):  TSData | string | null {
    if (!_cipherAvailable()) {
        _throwNoCipher('$encrypt()', false, { source:src, options:opts }) ;
    }

    const [charset, key, algo] = _charsetKeyAndAlgo('$encrypt()', skey, opts);
    if (!charset) { return null; }
    
    // out of the try: an unwritable character is a TSError, not an encryption failure
    const source = _strictBytes('$encrypt()', src, charset) ;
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

// default returned value is a string to be conform to "standard" encrypt/decryp functions, decoded with
// opts.encoding (binary by default: give the encoding used by $encrypt()). Returns null on any decryption
// failure (bad source, key of a wrong length, wrong key...) and when the decrypted bytes are not a valid text
// in this encoding. A string key character which opts.keyEncoding cannot write is a TSError (see TSEncryptOptions)
// AES-CBC does not detect a modified source: use $sealedEncrypt() / $sealedDecrypt() to check its integrity
export function $decrypt(source: string|TSDataLike, skey: string | TSDataLike, opts?: Nullable<TSDecryptOptions>): TSData | string | null {
    if (!_decipherAvailable()) {
        _throwNoCipher('$decrypt()', true, { source:source, options:opts }) ;
    }

    const hasVector = !opts?.noInitializationVector ;
    const isString = $isstring(source) ;
    const src = isString ? _trimmedHexa(source as string) : source ; // white spaces around an hexadecimal source are ignored
    const len = $length(src) ;
    
    // AES encryption generate data whith multiple of 16 bytes (32 hexa chars) length. 
    // The minimal encrypted data length, without any IV is 16 bytes (32 if hexa string). 
    // With an IV, it's 32 bytes (64 if hexa string)
    const blockLength = isString ? 32 : 16 ;
    const minimalLength = hasVector ? 2 * blockLength : blockLength ;
    if (len % blockLength !== 0 || len < minimalLength) { return null ; }
    
    const [charset, key, algo] = _charsetKeyAndAlgo('$decrypt()', skey, opts);
    if (!charset) { return null ; }

    // out of the try: a non byte element is a TSError, not a decryption failure
    const parts = _encryptedParts(src, hasVector) ;
    if (!parts) { return null ; }
    try {
        const decipher = _createCipher(true, algo, key, parts.iv) ;
        const decrypted = new TSData(decipher.update(parts.data)) ;
        decrypted.appendBytes(decipher.final()) ;
        return opts?.dataOutput ? decrypted : charset.strictStringFromData(decrypted) ;
    }
    catch {
        return null ;
    }
}

// an hexadecimal string without its leading and trailing white spaces (no copy without white space)
function _trimmedHexa(s:string):string {
    const start = __hexaFirst(s, 0, s.length), end = __hexaLast(s, start, s.length) ;
    return start === 0 && end === s.length ? s : s.slice(start, end) ;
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

// ================= authenticated encryption (encrypt-then-MAC) =================
//
// $sealedEncrypt() encrypts like $encrypt() (AES-CBC with a random initialization vector) then authenticates
// the result with HMAC-SHA256. $sealedDecrypt() checks this tag (in constant time) before any decryption:
// the data is confidential, and any modification of the message (one bit), or a wrong key, gives null.
//
// Two independent keys are derived from the given key, which must have the length of the algorithm like
// with $encrypt() (16 bytes for AES128, 32 bytes for AES256), with these fixed ASCII labels:
//     encKey = HMAC-SHA256(key, "foundation-ts sealed v1 enc") truncated to the key length of the algorithm
//     macKey = HMAC-SHA256(key, "foundation-ts sealed v1 mac") (32 bytes)
//
// Sealed message (bytes), 33 bytes longer than the $encrypt() one:
//     version (1 byte: 0x01) | IV (16 random bytes) | AES-CBC encrypted data (PKCS#7 padding, n x 16 bytes) | tag (32 bytes)
//     tag = HMAC-SHA256(macKey, version | IV | encrypted data)
// The algorithm is not written in the message: it is given by opts.algorithm on both sides, like with
// $decrypt(), so a message can never choose it (and its key length must match the given key anyway).
// The options are the ones of $encrypt() / $decrypt() without noInitializationVector (the IV is always random)
export type TSSealedEncryptOptions = Omit<TSEncryptOptions, 'noInitializationVector'> ;
export type TSSealedDecryptOptions = Omit<TSDecryptOptions, 'noInitializationVector'> ;
type TSSealedOutput = TSData | string | null ;

// default output is an uppercase hexa string (a TSData with opts.dataOutput). A string source or key character
// which opts.encoding / opts.keyEncoding (binary by default, 'utf8' for any text) cannot write is a TSError.
// Returns null for an empty source, a key of a wrong length or an encryption failure
// outside Node.js, a crypto provider giving createCipheriv() / createDecipheriv() is needed ($setCryptoProvider())
export function $sealedEncrypt(src: string | TSDataLike, skey: string | TSDataLike, opts?: Nullable<TSSealedEncryptOptions>): TSSealedOutput {
    if (!_cipherAvailable()) {
        _throwNoCipher('$sealedEncrypt()', false, { source:src, options:opts }) ;
    }
    const [charset, key, algo] = _charsetKeyAndAlgo('$sealedEncrypt()', skey, opts) ;
    if (!charset) { return null ; }

    // out of the try: an unwritable character is a TSError, not an encryption failure
    const source = _strictBytes('$sealedEncrypt()', src, charset) ;
    if (!$length(source)) { return null ; }
    try {
        const [encKey, macKey] = _sealedKeys(key) ;
        const iv = _randomBytes(16) ;
        const cipher = _createCipher(false, algo, encKey, iv) ;
        const sealed = new TSData() ;
        sealed.appendByte(__TSSealedVersion) ;
        sealed.appendBytes(iv) ;
        sealed.appendBytes(cipher.update(source)) ;
        sealed.appendBytes(cipher.final()) ;
        sealed.appendBytes(_hmacSHA256(sealed.mutableBuffer, macKey)) ;
        return opts?.dataOutput ? sealed : sealed.hexaString() ;
    }
    catch {
        return null ;
    }
}

// opens a $sealedEncrypt() message (an hexa string, white spaces around it are ignored, or bytes) with the same key
// and options. The returned text is decoded with opts.encoding (binary by default), a TSData with opts.dataOutput.
// Returns null on any failure, without telling which one: unknown version, bad length, wrong key, modified
// message, key of a wrong length, decrypted bytes which are not a valid text in this encoding... A string key
// character which opts.keyEncoding cannot write is a TSError
export function $sealedDecrypt(source: string | TSDataLike, skey: string | TSDataLike, opts?: Nullable<TSSealedDecryptOptions>): TSSealedOutput {
    if (!_decipherAvailable()) {
        _throwNoCipher('$sealedDecrypt()', true, { source:source, options:opts }) ;
    }
    const [charset, key, algo] = _charsetKeyAndAlgo('$sealedDecrypt()', skey, opts) ;

    // out of the try: a non byte element is a TSError, not a decryption failure
    const sealed = _sealedBytes(source) ;
    if (!charset || !sealed) { return null ; }
    try {
        const decrypted = _openSealed(sealed, key, algo) ;
        if (!decrypted) { return null ; }
        return opts?.dataOutput ? decrypted : charset.strictStringFromData(decrypted) ;
    }
    catch {
        return null ;
    }
}

// Strings given to the hash, HMAC and CRC functions below: their default encoding is 'binary' (one byte
// per character, up to U+00FF), pass encoding:'utf8' for any text. A character which the encoding cannot
// write is a TSError (it used to be truncated or dropped, giving the same result to different strings)

// CRC-16/ARC algorithm
export function $crc16(source: string | TSDataLike, encoding?: Nullable<EncodingOrCharset>): uint16
{  return TSCrypto.crc16(_strictBytes('$crc16()', source, encoding)) ; }

// CRC-32 algorithm
export function $crc32(source: string | TSDataLike, encoding?: Nullable<EncodingOrCharset>): uint32
{  return TSCrypto.crc32(_strictBytes('$crc32()', source, encoding)) ; }

// in this implementation we always tries $slowhash() if internal methods fails. Both calls are exception protected.
// in browser, you may prefer to directly call $slowhash()
export function $hash(buf: string | TSDataLike, method?: Nullable<HashMethod>, encoding?: Nullable<EncodingOrCharset>): string | null {
    // the data are converted once for both implementations, out of their try: a non byte element or
    // a character which the encoding cannot write is a TSError, not a hash failure
    const source = _strictBytes('$hash()', buf, encoding) ;
    let ret = _hashAvailable() ? _nativeHash(source, method) : null ;
    if ($ok(ret)) { return ret ; }
    try { 
        ret = $slowhash(source, { method:method }) as string ; 
    }
    catch { ret = null ; } // silent: the caller only gets null
    return ret;
}

export function $nativeHash(buf: string | TSDataLike, method?: Nullable<HashMethod>, encoding?: Nullable<EncodingOrCharset>): string | null {
    // if we have an internal implementation, we use it. The data are converted out of its try: a non
    // byte element or a character which the encoding cannot write is a TSError, not a hash failure
    return _hashAvailable() ? _nativeHash(_strictBytes('$nativeHash()', buf, encoding), method) : null ;
}

export interface TSHashOptions {
    encoding?: EncodingOrCharset | null ; // charset of a string, default is binary (see $crc16())
    method?: HashMethod | null ;
    dataOutput?: boolean | null ;
}

/** @deprecated use TSHashOptions */
export type $hashOptions = TSHashOptions ;

// $slowhash() pure TypeScript implementations, by hash method. A Map (and not a dictionary)
// so only the exact method strings match: no prototype keys ('toString', '__proto__'…)
// and no String objects or other values converted to a method name
// The block is the HMAC block size in bytes (the rate of the SHA-3 functions, see FIPS 202)
const __TSSlowHashFunctions = new Map<unknown, { string:(data:Uint8Array) => string, data:(data:Uint8Array) => Uint8Array, block:number }>([
    [SHA256,  { string:TSCrypto.sha256String,  data:TSCrypto.sha256,  block:64  }],
    [SHA512,  { string:TSCrypto.sha512String,  data:TSCrypto.sha512,  block:128 }],
    [SHA1,    { string:TSCrypto.sha1String,    data:TSCrypto.sha1,    block:64  }],
    [SHA224,  { string:TSCrypto.sha224String,  data:TSCrypto.sha224,  block:64  }],
    [SHA384,  { string:TSCrypto.sha384String,  data:TSCrypto.sha384,  block:128 }],
    [SHA3224, { string:TSCrypto.sha3224String, data:TSCrypto.sha3224, block:144 }],
    [SHA3256, { string:TSCrypto.sha3256String, data:TSCrypto.sha3256, block:136 }],
    [SHA3384, { string:TSCrypto.sha3384String, data:TSCrypto.sha3384, block:104 }],
    [SHA3512, { string:TSCrypto.sha3512String, data:TSCrypto.sha3512, block:72  }]
]) ;

// $slowhash() is 5 to 7 times slower than node.js implementation
// which, considering, is not so bad, since node.js implementation is written in C
export function $slowhash(source: string | TSDataLike, options?:Nullable<TSHashOptions>):string|Uint8Array {
    if (!$ok(options)) { options = {}; }
    const buf = _strictBytes('$slowhash()', source, options.encoding) ;
    const outstring = !options.dataOutput ;
    const method = options.method ;
    const hashers = __TSSlowHashFunctions.get($ok(method) ? method : SHA256) ;
    if (!hashers) {
        TSError.throw(`$slowHash() : ${method} hashing method is unknown`, { source:source, options:options }) ;
    }
    return outstring ? hashers.string(buf) : hashers.data(buf) ;
}

export interface TSHmacOptions {
    encoding?: EncodingOrCharset | null ;     // charset of a string data, default is binary (see $crc16())
    keyEncoding?: EncodingOrCharset | null ;  // charset of a string key, default is binary (see $crc16())
    dataOutput?: boolean | null ;             // returns the HMAC bytes instead of their lowercase hexadecimal string
}

// HMAC (RFC 2104) of data with key: the native implementation is used when it is available, with a silent
// fall back on the pure TypeScript one ($slowhmac()). The default method is SHA256, an unknown method is a TSError
export function $hmac(data:string|TSDataLike, key:string|TSDataLike, method?:Nullable<HashMethod>, opts?:Nullable<TSHmacOptions>):string|Uint8Array {
    const [source, k, m] = _hmacArguments('$hmac()', data, key, method, opts) ;
    const hex = _nativeHmac(source, k, m) ;
    if (!$ok(hex)) { return _slowhmac(source, k, m, opts) ; }
    return opts?.dataOutput ? new Uint8Array($bufferFromHexaString(hex)!) : hex ;
}

// pure TypeScript HMAC (RFC 2104), see $hmac(). 
// Approximatively from 2 times to 10 times slower than the native implementation
// (depending of tha data length)
export function $slowhmac(data:string|TSDataLike, key:string|TSDataLike, method?:Nullable<HashMethod>, opts?:Nullable<TSHmacOptions>):string|Uint8Array {
    const [source, k, m] = _hmacArguments('$slowhmac()', data, key, method, opts) ;
    return _slowhmac(source, k, m, opts) ;
}

// constant time comparison of two data (strings are compared as UTF-8 bytes), eg. for HMAC signatures. 
// Data of different lengths are not equal (all the bytes of the longest one are compared anyway)
// Unlike the hash, hmac, crc and encrypt functions (strict since 1.8.15), strings are converted permissively:
// a lone surrogate (eg. '\uD800') is written as U+FFFD, so strings only differing by lone surrogates are equal
// (accepted since the compared values are normally hexadecimal or base64 signatures)
export function $timingSafeEqual(a:string|TSDataLike, b:string|TSDataLike):boolean {
    const ba = __uint8ArrayFromStringOrDataLike('$timingSafeEqual()', a, TSCharset.utf8Charset()) ;
    const bb = __uint8ArrayFromStringOrDataLike('$timingSafeEqual()', b, TSCharset.utf8Charset()) ;
    const nativeEqual = _nodeCryptoFunction<(a:Uint8Array, b:Uint8Array) => boolean>('timingSafeEqual') ;
    if (ba.length === bb.length && $ok(nativeEqual)) {
        try { return !!nativeEqual(ba, bb) ; }
        catch { /* the pure TypeScript comparison is used */ }
    }
    return TSCrypto.timingSafeEqual(ba, bb) ;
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
    usesLowercase?: boolean | null,
    usesUppercase?: boolean | null,
    usesDigits?:    boolean | null,
    usesSpecials?:  boolean | null,
    excludesAmbiguous?: boolean | null, // no l, I, o, O, 0 or 1 (easily confused when read or copied by hand)
}
/** @deprecated use TSPasswordOptions */
export type $passwordOptions = TSPasswordOptions ;

// this function is not made to generate arbitrary random buffers, so the
// generated password length is limited to 64 characters
export const TS_MAX_PASSWORD_LENGTH = 64 ;

// the alphabets of the 4 kinds of characters of $password(): lowercase, uppercase, digits and specials
const _PASSWORD_ALPHABETS:readonly string[] = [
    'abcdefghijklmnopqrstuvwxyz',
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    '0123456789',
    '!#$-_&*@()+/=[]{}^:;,.' // no <,>,", \, | or '
] ;
// the same without the characters easily confused when read or copied by hand (excludesAmbiguous option), built once
const _PASSWORD_UNAMBIGUOUS_ALPHABETS:readonly string[] = _PASSWORD_ALPHABETS.map(b => b.replaceAll(/[lIoO01]/g, '')) ;

export function $password(len:number, opts?: Nullable<TSPasswordOptions>):string 
{
    if (!$ok(opts)) { opts = {}; }
    if (!opts.usesLowercase && !opts.usesDigits && !opts.usesSpecials && !opts.usesUppercase) {
        opts = { ...opts, usesLowercase:true } ; // the caller options are left unchanged (they used to be modified)
    }

    const kinds = _passwordKinds(opts) ;
    const minLen = Math.max(kinds.length, 3) ;
    if (!$isunsigned(len)) {
        TSError.throw(`$password(): asked length should be an unsigned integer (${len})`, { length:len, min:minLen, max:TS_MAX_PASSWORD_LENGTH, ... opts})
    }
    else if (len < minLen) {
        TSError.throw(`$password(): asked length is too short (${len}<${minLen}) for your generation options`, { length:len, min:minLen, max:TS_MAX_PASSWORD_LENGTH, ... opts})
    }
    else if (len > TS_MAX_PASSWORD_LENGTH) {
        TSError.throw(`$password(): asked length is too long (${len}>${TS_MAX_PASSWORD_LENGTH})`, { length:len, min:minLen, max:TS_MAX_PASSWORD_LENGTH, ... opts})
    }

    // at least one character of each requested kind, the others are drawn uniformly among all the requested characters
    const pwd = kinds.map(b => _randomchar(b)) ;
    const chars = kinds.join('') ;
    while (pwd.length < len) { pwd.push(_randomchar(chars)) ; }

    return $shuffle(pwd).join('') ;
}

// the alphabets of the requested kinds of characters, in the order lowercase, uppercase, digits, specials
function _passwordKinds(opts:TSPasswordOptions):string[] {
    const alphabets = opts.excludesAmbiguous ? _PASSWORD_UNAMBIGUOUS_ALPHABETS : _PASSWORD_ALPHABETS ;
    const kinds:string[] = [] ;
    if (opts.usesLowercase) { kinds.push(alphabets[0]) ; }
    if (opts.usesUppercase) { kinds.push(alphabets[1]) ; }
    if (opts.usesDigits)    { kinds.push(alphabets[2]) ; }
    if (opts.usesSpecials)  { kinds.push(alphabets[3]) ; }
    return kinds ;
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

// SHA-3 family (FIPS 202), pure TypeScript implementations (browsers included)
export function $sha3224(source:Nullable<TSDataLike>, dataoutput?:Nullable<boolean>):string|Uint8Array {
    const buf = $ok(source) ? __uint8ArrayFromDataLike('$sha3224()', source) : undefined ;
    return !dataoutput ? TSCrypto.sha3224String(buf) : TSCrypto.sha3224(buf) ;
}

export function $sha3256(source:Nullable<TSDataLike>, dataoutput?:Nullable<boolean>):string|Uint8Array {
    const buf = $ok(source) ? __uint8ArrayFromDataLike('$sha3256()', source) : undefined ;
    return !dataoutput ? TSCrypto.sha3256String(buf) : TSCrypto.sha3256(buf) ;
}

export function $sha3384(source:Nullable<TSDataLike>, dataoutput?:Nullable<boolean>):string|Uint8Array {
    const buf = $ok(source) ? __uint8ArrayFromDataLike('$sha3384()', source) : undefined ;
    return !dataoutput ? TSCrypto.sha3384String(buf) : TSCrypto.sha3384(buf) ;
}

export function $sha3512(source:Nullable<TSDataLike>, dataoutput?:Nullable<boolean>):string|Uint8Array {
    const buf = $ok(source) ? __uint8ArrayFromDataLike('$sha3512()', source) : undefined ;
    return !dataoutput ? TSCrypto.sha3512String(buf) : TSCrypto.sha3512(buf) ;
}

// RSASSA-PKCS1-v1_5 verification (RFC 8017 §8.2.2) in pure TypeScript. 
// The expected encoded message 00 01 FF…FF 00 ‖ DigestInfo ‖ hash is rebuilt and compared, with the DigestInfo parameters NULL or absent.
// publicKeyInfo is a DER SubjectPublicKeyInfo (rsaEncryption). 
// Default method is SHA256. 
// An unknown method or any malformed or non matching input gives false, with one short reason pushed in errors.
// A plain array with a non byte element throws a TSError
export function $verifyRSASignature(publicKeyInfo:TSDataLike, signature:TSDataLike, data:TSDataLike, method?:Nullable<HashMethod>, errors?:Nullable<string[]>):boolean {
    return _verifyRSAPKCS1(_signatureInput('$verifyRSASignature()', publicKeyInfo, signature, data, false), method, errors) ;
}

export interface TSRSAPSSOptions {
    method?:HashMethod | null ;            // default SHA256
    mgfMethod?:HashMethod | null ;         // MGF1 hash method, default: method
    saltLength?:number | 'auto' | null ;   // default 'auto': the salt length is recovered from the signature
    errors?:string[] | null ;              // one short reason pushed when the verification fails
}

// RSASSA-PSS verification (RFC 8017 §8.1.2, EMSA-PSS-VERIFY with MGF1) in pure TypeScript. 
// publicKeyInfo is a DER SubjectPublicKeyInfo of an rsaEncryption or id-RSASSA-PSS key (the RSASSA-PSS-params of the key are ignored).
// An invalid option or any malformed or non matching input gives false with one short reasonpushed in opts.errors.
// A plain array with a non byte element throws a TSError
export function $verifyRSAPSSSignature(publicKeyInfo:TSDataLike, signature:TSDataLike, data:TSDataLike, opts?:Nullable<TSRSAPSSOptions>):boolean {
    return _verifyRSAPSS(_signatureInput('$verifyRSAPSSSignature()', publicKeyInfo, signature, data, false), opts) ;
}

// ECDSA verification (FIPS 186-4 §6.4, SEC 1 §4.1.4) in pure TypeScript, on the NIST curves P-256, P-384 and P-521. 
// publicKeyInfo is a DER SubjectPublicKeyInfo (id-ecPublicKey with a named curve, uncompressed or compressed point, always validated). 
// The signature is a DER ECDSA-Sig-Value if the whole signature is one, else a raw r ‖ s (IEEE P1363).
// High S values are accepted. The default method is SHA256, an unknown method or any malformed or non matching input gives false 
// with one short reason pushed in errors
// A plain array with a non byte element throws a TSError
export function $verifyECDSASignature(publicKeyInfo:TSDataLike, signature:TSDataLike, data:TSDataLike, method?:Nullable<HashMethod>, errors?:Nullable<string[]>):boolean {
    return _verifyECDSA(_signatureInput('$verifyECDSASignature()', publicKeyInfo, signature, data, false), method, errors) ;
}

export type TSSignatureScheme = 'RSA-PKCS1' | 'RSA-PSS' | 'ECDSA' ;
export interface TSSignatureAlgorithm { 
    scheme:TSSignatureScheme ; 
    method?:HashMethod ; 
    mgfMethod?:HashMethod ; 
    saltLength?:number ; 
}

// the signature algorithm of an X.509 / CMS OID string (eg. '1.2.840.113549.1.1.11') or DER AlgorithmIdentifier (OID and
// parameters: the RSASSA-PSS-params are read, an empty SEQUENCE gives SHA-1, MGF1 with SHA-1 and 20). null if it is unknown or malformed
export function $signatureAlgorithm(algorithm:string|TSDataLike):TSSignatureAlgorithm|null {
    const ret = __signatureAlgorithm($isstring(algorithm) ? algorithm : __uint8ArrayFromDataLike('$signatureAlgorithm()', algorithm)) ;
    return $isstring(ret) ? null : ret ;
}

// verification when the signature algorithm is unknown: the scheme is deduced from the key (EC, id-RSASSA-PSS with its parameters)
// and from the signature for an rsaEncryption key (PKCS#1 v1.5, else PSS with MGF1 by method and a recovered salt), method is SHA256 by default.
// When the algorithm is known (CMS, X.509), use $signatureAlgorithm() and the dedicated functions (they take the RSA-PSS parameters into account)
export function $verifySignature(publicKeyInfo:TSDataLike, signature:TSDataLike, data:TSDataLike, method?:Nullable<HashMethod>, errors?:Nullable<string[]>):boolean {
    return _verifyDeduced(_signatureInput('$verifySignature()', publicKeyInfo, signature, data, false), method, errors) ;
}

// The same verifications for an already computed digest (eg. by a smart card or a QSCD signing an external hash):
// the digest length must be the one of the method (else false with a reason pushed in errors), the rest is unchanged
export function $verifyRSADigestSignature(publicKeyInfo:TSDataLike, signature:TSDataLike, digest:TSDataLike, method?:Nullable<HashMethod>, errors?:Nullable<string[]>):boolean
{ return _verifyRSAPKCS1(_signatureInput('$verifyRSADigestSignature()', publicKeyInfo, signature, digest, true), method, errors) ; }

export function $verifyRSAPSSDigestSignature(publicKeyInfo:TSDataLike, signature:TSDataLike, digest:TSDataLike, opts?:Nullable<TSRSAPSSOptions>):boolean
{ return _verifyRSAPSS(_signatureInput('$verifyRSAPSSDigestSignature()', publicKeyInfo, signature, digest, true), opts) ; }

export function $verifyECDSADigestSignature(publicKeyInfo:TSDataLike, signature:TSDataLike, digest:TSDataLike, method?:Nullable<HashMethod>, errors?:Nullable<string[]>):boolean
{ return _verifyECDSA(_signatureInput('$verifyECDSADigestSignature()', publicKeyInfo, signature, digest, true), method, errors) ; }

export function $verifyDigestSignature(publicKeyInfo:TSDataLike, signature:TSDataLike, digest:TSDataLike, method?:Nullable<HashMethod>, errors?:Nullable<string[]>):boolean
{ return _verifyDeduced(_signatureInput('$verifyDigestSignature()', publicKeyInfo, signature, digest, true), method, errors) ; }

// DER bytes => PEM text (RFC 7468): '-----BEGIN <label>-----', base64 lines of 64 characters, '-----END <label>-----', each
// line ended by '\n' (like OpenSSL and Node.js). The label (eg. 'CERTIFICATE', 'PUBLIC KEY', 'PRIVATE KEY', 'CMS', 'X509 CRL') is
// printable ASCII with a single '-' or space between two other characters (RFC 7468): an invalid label is a TSError.
// An empty der gives an empty body
export function $der2pem(label:string, der:TSDataLike):string {
    const bytes = __uint8ArrayFromDataLike('$der2pem()', der) ;
    if (!_isPEMLabel(label)) { TSError.throw(`$der2pem(): invalid PEM label '${label}'`, { label:label }) ; }
    const base64 = $encodeBase64(bytes) ;
    const lines = [`-----BEGIN ${label}-----`] ;
    for (let i = 0 ; i < base64.length ; i += 64) { lines.push(base64.slice(i, i + 64)) ; }
    lines.push(`-----END ${label}-----`, '') ;
    return lines.join('\n') ;
}

// PEM text => DER bytes of the first block (with this label if given, the other blocks are skipped), or null. Lax parsing
// (RFC 7468 §3): the text before the BEGIN line and after the END line is ignored, CR, LF or CRLF line endings, spaces, tabs
// and line breaks anywhere in the base64; the END label must be the BEGIN one. The base64 is strictly decoded (an invalid
// character or a bad padding gives null). 
// The RFC 1421 headers of the encrypted keys) are not supported and null is returned.
export function $pem2der(pem:string, label?:Nullable<string>):Uint8Array|null {
    label = $ftrim(label) ;
    const wanted = label.length > 0 ? label : null ;
    const lines = $lines(pem, true) ; // CR, LF or CRLF
    let i = 0 ;
    while (i < lines.length) {
        const begin = _pemBoundary(lines[i], 'BEGIN') ;
        if (!$ok(begin)) { i++ ; continue ; }
        const end = _pemEnd(lines, i + 1) ;
        if (end < 0 || _pemBoundary(lines[end], 'END') !== begin) { return null ; }
        if (!$ok(wanted) || begin === wanted) { return _pemBody(lines.slice(i + 1, end)) ; }
        i = end + 1 ;
    }
    return null ;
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

// $sealedEncrypt() message format and key derivation labels (see $sealedEncrypt())
const __TSSealedVersion = 0x01 as uint8 ;
const __TSSealedHeaderLength = 17 ;     // version + IV
const __TSSealedTagLength = 32 ;        // HMAC-SHA256
const __TSSealedEncLabel = Uint8Array.from('foundation-ts sealed v1 enc', c => c.codePointAt(0)!) ;
const __TSSealedMacLabel = Uint8Array.from('foundation-ts sealed v1 mac', c => c.codePointAt(0)!) ;

const __TSHashMethodRef:StringDictionary = {
    'SHA224': 'sha224',
    'SHA256': 'sha256',
    'SHA384': 'sha384',
    'SHA512': 'sha512',
    'SHA1':   'sha1',
    'SHA3224': 'sha3-224',
    'SHA3256': 'sha3-256',
    'SHA3384': 'sha3-384',
    'SHA3512': 'sha3-512'
} ;

// a string is converted strictly: a character which the charset cannot write is a TSError
function _strictBytes(fn:string, source:string|TSDataLike, encoding: Nullable<EncodingOrCharset>):Uint8Array {
    if (!$isstring(source)) { return __uint8ArrayFromDataLike(fn, source) ; }
    const charset = $charset(encoding, TSCharset.binaryCharset())! ;
    const bytes = charset.strictStringToBytes(source) ;
    if (!$ok(bytes)) {
        const i = charset.unencodableIndex(source) ;
        const u = source.codePointAt(i)!.toString(16).toUpperCase().padStart(4, '0') ;
        const hint = charset.name.startsWith('utf') ? '' : " (use encoding:'utf8' for any text)" ;
        TSError.throw(`${fn}: character U+${u} at index ${i} cannot be encoded in ${charset.name}${hint}`, { index:i, charset:charset.name }) ;
    }
    return $uint8ArrayFromBytes(bytes) ;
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

// a function of node crypto which may be missing (eg. in a polyfill), looked for by name at run time
function _nodeCryptoFunction<T>(name:string):T|undefined {
    const fn = (__nodeCrypto as any)[name] ;
    return typeof fn === 'function' ? fn as T : undefined ;
}

function _hmacArguments(fn:string, data:string|TSDataLike, key:string|TSDataLike, method:Nullable<HashMethod>, opts:Nullable<TSHmacOptions>):[Uint8Array, Uint8Array, HashMethod] {
    const m = $ok(method) ? method : SHA256 ;
    if (!__TSSlowHashFunctions.has(m)) { TSError.throw(`${fn}: ${method} hashing method is unknown`, { method:method }) ; }
    return [_strictBytes(fn, data, opts?.encoding), _strictBytes(fn, key, opts?.keyEncoding), m] ;
}

// the hexadecimal native hash or null (silent: $hash() falls back to $slowhash())
function _nativeHash(source:Uint8Array, method:Nullable<HashMethod>):string|null {
    try {
        const hash = _createHash(method) ;
        hash.update(source) ;
        return hash.digest('hex') ;
    }
    catch { return null ; }
}

// the hexadecimal native HMAC or null (silent: $hmac() falls back to the pure TypeScript implementation)
function _nativeHmac(data:Uint8Array, key:Uint8Array, method:HashMethod):string|null {
    const provided = _providerFn('createHmac') ;
    if (!$ok(provided) && typeof createHmac !== 'function') { return null ; }
    try {
        const hmac = $ok(provided) ? provided(__TSHashMethodRef[method], key) : createHmac(__TSHashMethodRef[method], key) ;
        hmac.update(data) ;
        return hmac.digest('hex') ;
    }
    catch { return null ; }
}

function _slowhmac(data:Uint8Array, key:Uint8Array, method:HashMethod, opts:Nullable<TSHmacOptions>):string|Uint8Array {
    const hasher = __TSSlowHashFunctions.get(method)! ;
    const ret = TSCrypto.hmac(hasher.data, hasher.block, key, data) ;
    return opts?.dataOutput ? ret : TSCrypto.hexString(ret) ;
}

function _createCipher(decrypt:boolean, algo:string, key:Uint8Array, iv:Uint8Array):TSCipher {
    const provided = _providerFn(decrypt ? 'createDecipheriv' : 'createCipheriv') ;
    if (provided) { return provided(algo, key, iv) ; }
    return decrypt ? createDecipheriv(algo, key, iv) : createCipheriv(algo, key, iv) ;
}

function _cipherAvailable():boolean {
    return $ok(_providerFn('createCipheriv')) || typeof createCipheriv === 'function' ;
}

function _decipherAvailable():boolean {
    return $ok(_providerFn('createDecipheriv')) || typeof createDecipheriv === 'function' ;
}

// outside Node.js (eg. in a browser bundle where 'crypto' is empty), AES-CBC needs a crypto provider
function _throwNoCipher(fn:string, decrypt:boolean, info:TSDictionary):never {
    const needed = decrypt ? 'createDecipheriv' : 'createCipheriv' ;
    TSError.throw(`${fn}: AES-CBC needs a ${needed}() function. Outside Node.js, give it with $setCryptoProvider({ ${needed}:… }) (eg. from crypto-browserify).`, info) ;
}


function _charsetKeyAndAlgo(fn:string, skey: string | TSDataLike, opts?: Nullable<TSEncryptOptions>): [TSCharset | null, Uint8Array, string] {
    const defaultCharset = TSCharset.binaryCharset() ;
    const algo = _algo(opts?.algorithm) ;
    const key = _strictBytes(fn, skey, opts?.keyEncoding) ;
    if (key.length !== __TSEncryptKeyLength[algo]) { return [null, key, __TSEncryptAlgoRef[AES256]]; }
    return [$charset(opts?.encoding, defaultCharset), key, __TSEncryptAlgoRef[algo]]
}

// HMAC-SHA256 bytes, native when it is available (see $hmac())
function _hmacSHA256(data:Uint8Array, key:Uint8Array):Uint8Array {
    const hex = _nativeHmac(data, key, SHA256) ;
    return $ok(hex) ? new Uint8Array($bufferFromHexaString(hex)!) : _slowhmac(data, key, SHA256, { dataOutput:true }) as Uint8Array ;
}

// the [encryption key, MAC key] of a sealed message, from a key whose length matches the algorithm
function _sealedKeys(key:Uint8Array):[Uint8Array, Uint8Array] {
    return [_hmacSHA256(__TSSealedEncLabel, key).subarray(0, key.length), _hmacSHA256(__TSSealedMacLabel, key)] ;
}

// the bytes of a sealed message (white spaces around an hexadecimal string are ignored) when its version
// is known and its length is valid (at least one encrypted block), null otherwise
function _sealedBytes(source:string|TSDataLike):Buffer|null {
    const bytes = $isstring(source) ? $bufferFromHexaString(_trimmedHexa(source)) : __bufferFromDataLike('$sealedDecrypt()', source) ;
    const len = $length(bytes) - __TSSealedHeaderLength - __TSSealedTagLength ; // encrypted data length
    return len >= 16 && len % 16 === 0 && bytes![0] === __TSSealedVersion ? bytes! : null ;
}

// the decrypted bytes of a sealed message, null when its tag is wrong (checked before any decryption).
// The decryption errors (eg. a bad padding) are thrown
function _openSealed(sealed:Buffer, key:Uint8Array, algo:string):TSData|null {
    const [encKey, macKey] = _sealedKeys(key) ;
    const end = sealed.length - __TSSealedTagLength ;
    if (!$timingSafeEqual(_hmacSHA256(sealed.subarray(0, end), macKey), sealed.subarray(end))) { return null ; }
    const decipher = _createCipher(true, algo, encKey, sealed.subarray(1, __TSSealedHeaderLength)) ;
    const decrypted = new TSData(decipher.update(sealed.subarray(__TSSealedHeaderLength, end))) ;
    decrypted.appendBytes(decipher.final()) ;
    return decrypted ;
}

// ================= signature verification (see signaturecore.ts) =================

// the converted arguments of a verification: source is the data, or its digest when prehashed
interface TSSignatureInput { fn:string, spki:Uint8Array, sig:Uint8Array, source:Uint8Array, prehashed:boolean }

function _signatureInput(fn:string, publicKeyInfo:TSDataLike, signature:TSDataLike, source:TSDataLike, prehashed:boolean):TSSignatureInput {
    const [spki, sig] = [__uint8ArrayFromDataLike(fn, publicKeyInfo), __uint8ArrayFromDataLike(fn, signature)] ;
    return { fn:fn, spki:spki, sig:sig, source:__uint8ArrayFromDataLike(fn, source), prehashed:prehashed } ;
}

// the digest of the data by method (a known one), or the given digest if its length is the one of method, else the reason
function _messageHash(input:TSSignatureInput, method:HashMethod):Uint8Array|string {
    if (!input.prehashed) { return _digestBytes(input.source, method) ; }
    return __digestLengthError(input.source, method) ?? input.source ;
}

// the digest bytes (the TSDigester of signaturecore.ts): native when available, else pure TypeScript (method is a known one)
function _digestBytes(source:Uint8Array, method:HashMethod):Uint8Array {
    const hex = _hashAvailable() ? _nativeHash(source, method) : null ;
    return $ok(hex) ? $bufferFromHexaString(hex)! : __TSSlowHashFunctions.get(method)!.data(source) ;
}

function _verifyRSAPKCS1(input:TSSignatureInput, method:Nullable<HashMethod>, errors:Nullable<string[]>):boolean {
    const m = $ok(method) ? method : SHA256 ;
    if (!__TSSlowHashFunctions.has(m)) { return __signatureFailure(input.fn, errors, `unknown hash method '${m}'`) ; }
    const mHash = _messageHash(input, m) ;
    if ($isstring(mHash)) { return __signatureFailure(input.fn, errors, mHash) ; }
    return __signatureResult(input.fn, errors, __verifyRSAPKCS1(input.spki, input.sig, mHash, m)) ;
}

function _verifyRSAPSS(input:TSSignatureInput, opts:Nullable<TSRSAPSSOptions>):boolean {
    const args = __pssArguments(opts) ;
    if ($isstring(args)) { return __signatureFailure(input.fn, opts?.errors, args) ; }
    const mHash = _messageHash(input, args[0]) ;
    if ($isstring(mHash)) { return __signatureFailure(input.fn, opts?.errors, mHash) ; }
    return __signatureResult(input.fn, opts?.errors, __verifyRSAPSS(input.spki, input.sig, mHash, args[0], args[1], args[2], _digestBytes)) ;
}

function _verifyECDSA(input:TSSignatureInput, method:Nullable<HashMethod>, errors:Nullable<string[]>):boolean {
    const m = $ok(method) ? method : SHA256 ;
    if (!__TSSlowHashFunctions.has(m)) { return __signatureFailure(input.fn, errors, `unknown hash method '${m}'`) ; }
    const mHash = _messageHash(input, m) ;
    if ($isstring(mHash)) { return __signatureFailure(input.fn, errors, mHash) ; }
    return __signatureResult(input.fn, errors, __verifyECDSA(input.spki, input.sig, mHash)) ;
}

// $verifySignature() and $verifyDigestSignature(): the scheme is deduced from the key and the signature, a single hash is used
function _verifyDeduced(input:TSSignatureInput, method:Nullable<HashMethod>, errors:Nullable<string[]>):boolean {
    if ($ok(method) && !__TSSlowHashFunctions.has(method)) { return __signatureFailure(input.fn, errors, `unknown hash method '${method}'`) ; }
    return __signatureResult(input.fn, errors, __verifyDeducedSignature(input.spki, input.sig, method ?? null, m => _messageHash(input, m), _digestBytes)) ;
}

// ================= PEM =================

// RFC 7468 label: labelchar (printable ASCII but '-') with a single '-' or space between two of them
function _isPEMLabel(label:string):boolean {
    if (!$isstring(label) || !label.length) { return false ; }
    let separator = true ; // no separator first
    for (let i = 0 ; i < label.length ; i++) {
        const c = label.charCodeAt(i) ;
        const isSeparator = c === 0x20 || c === 0x2d ;
        if ((isSeparator && separator) || c < 0x20 || c > 0x7e) { return false ; }
        separator = isSeparator ;
    }
    return !separator ;
}

// the label of a '-----BEGIN <label>-----' (or END) line, spaces and tabs around (and a CR) ignored, or null
function _pemBoundary(line:string, kind:'BEGIN'|'END'):string|null {
    const t = line.trim() ;
    const prefix = `-----${kind} ` ;
    return t.startsWith(prefix) && t.endsWith('-----') && t.length >= prefix.length + 5 ? t.slice(prefix.length, -5) : null ;
}

// the index of the first END line from start, -1 if there is none
function _pemEnd(lines:string[], start:number):number {
    for (let i = start ; i < lines.length ; i++) { if ($ok(_pemBoundary(lines[i], 'END'))) { return i ; } }
    return -1 ;
}

// the DER bytes of the base64 lines of a PEM block, null for headers (':'), a base64url character or an invalid base64
function _pemBody(lines:string[]):Uint8Array|null {
    const base64 = lines.join('') ;
    return /[:_-]/.test(base64) ? null : __decodeBase64OrNull(base64) ;
}
