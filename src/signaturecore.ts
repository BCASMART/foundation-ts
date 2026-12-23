// ===================== signature verification core ==============================
// The internals of $verifyRSASignature(), $verifyRSAPSSSignature(), $verifyECDSASignature(), $verifySignature() and $signatureAlgorithm()
// (see crypto.ts): a minimal DER reader, the SubjectPublicKeyInfo readers, the OID tables, the RSA (PKCS#1 v1.5 and
// PSS) and ECDSA (NIST curves) verifications on BigInt. A leaf module: the hash function is given by the caller

import type { HashMethod, TSRSAPSSOptions, TSSignatureAlgorithm } from "./crypto";
import type { Nullable } from "./types";

// core imports
import { $isstring, $isunsigned, $ok } from "./core";
import { __hexaValue, FoundationHexaBytesLower } from "./string_tables";

/** @internal — the digest bytes of source (crypto.ts gives the native or pure TypeScript hash functions) */
export type TSDigester = (source:Uint8Array, method:HashMethod) => Uint8Array ;

// ================= OID tables =================

// the hash methods: digest length and OID
const __TSHashes = new Map<unknown, { length:number, oid:string }>([
    ['SHA1',    { length:20, oid:'1.3.14.3.2.26' }],
    ['SHA224',  { length:28, oid:'2.16.840.1.101.3.4.2.4' }],
    ['SHA256',  { length:32, oid:'2.16.840.1.101.3.4.2.1' }],
    ['SHA384',  { length:48, oid:'2.16.840.1.101.3.4.2.2' }],
    ['SHA512',  { length:64, oid:'2.16.840.1.101.3.4.2.3' }],
    ['SHA3224', { length:28, oid:'2.16.840.1.101.3.4.2.7' }],
    ['SHA3256', { length:32, oid:'2.16.840.1.101.3.4.2.8' }],
    ['SHA3384', { length:48, oid:'2.16.840.1.101.3.4.2.9' }],
    ['SHA3512', { length:64, oid:'2.16.840.1.101.3.4.2.10' }]
]) ;
const __TSHashByOID = new Map<string, HashMethod>([...__TSHashes].map(([m, h]) => [h.oid, m as HashMethod])) ;

// the DigestInfo prefixes (RFC 8017 §9.2) as hexadecimal strings: [with NULL parameters, without parameters]
const __TSRSADigestInfos = new Map<unknown, [string, string]>([...__TSHashes].map(([m, h]) => {
    const oid = _oidBytes(h.oid) ;
    return [m, [_digestInfoPrefix(oid, h.length, true), _digestInfoPrefix(oid, h.length, false)]] ;
})) ;

const __TSRSAEncryptionOID = '1.2.840.113549.1.1.1' ;
const __TSRSAPSSOID = '1.2.840.113549.1.1.10' ;
const __TSMGF1OID = '1.2.840.113549.1.1.8' ;
const __TSECPublicKeyOID = '1.2.840.10045.2.1' ;

// the X.509 / CMS signature algorithms: scheme and hash method (none for rsaEncryption and id-RSASSA-PSS)
const __TSSignatureOIDs = new Map<string, TSSignatureAlgorithm>([
    ['1.2.840.113549.1.1.5',    { scheme:'RSA-PKCS1', method:'SHA1' }],
    ['1.2.840.113549.1.1.14',   { scheme:'RSA-PKCS1', method:'SHA224' }],
    ['1.2.840.113549.1.1.11',   { scheme:'RSA-PKCS1', method:'SHA256' }],
    ['1.2.840.113549.1.1.12',   { scheme:'RSA-PKCS1', method:'SHA384' }],
    ['1.2.840.113549.1.1.13',   { scheme:'RSA-PKCS1', method:'SHA512' }],
    ['2.16.840.1.101.3.4.3.13', { scheme:'RSA-PKCS1', method:'SHA3224' }],
    ['2.16.840.1.101.3.4.3.14', { scheme:'RSA-PKCS1', method:'SHA3256' }],
    ['2.16.840.1.101.3.4.3.15', { scheme:'RSA-PKCS1', method:'SHA3384' }],
    ['2.16.840.1.101.3.4.3.16', { scheme:'RSA-PKCS1', method:'SHA3512' }],
    [__TSRSAEncryptionOID,      { scheme:'RSA-PKCS1' }],
    [__TSRSAPSSOID,             { scheme:'RSA-PSS' }],
    ['1.2.840.10045.4.1',       { scheme:'ECDSA', method:'SHA1' }],
    ['1.2.840.10045.4.3.1',     { scheme:'ECDSA', method:'SHA224' }],
    ['1.2.840.10045.4.3.2',     { scheme:'ECDSA', method:'SHA256' }],
    ['1.2.840.10045.4.3.3',     { scheme:'ECDSA', method:'SHA384' }],
    ['1.2.840.10045.4.3.4',     { scheme:'ECDSA', method:'SHA512' }],
    ['2.16.840.1.101.3.4.3.9',  { scheme:'ECDSA', method:'SHA3224' }],
    ['2.16.840.1.101.3.4.3.10', { scheme:'ECDSA', method:'SHA3256' }],
    ['2.16.840.1.101.3.4.3.11', { scheme:'ECDSA', method:'SHA3384' }],
    ['2.16.840.1.101.3.4.3.12', { scheme:'ECDSA', method:'SHA3512' }]
]) ;

const __TSNotSPKI = 'the public key is not a DER SubjectPublicKeyInfo' ;
const __TSNotPSS = 'the signature is not an EMSA-PSS encoded message' ;
const __TSNoMatch = 'the signature does not match the data' ;
const __TSInvalidPSSParams = 'invalid RSASSA-PSS parameters' ;
const __TSNeither = 'the signature is neither a PKCS#1 v1.5 nor an EMSA-PSS encoded message' ;
const __TSPKCS1Start = `0001${'ff'.repeat(8)}` ; // the start of any PKCS#1 v1.5 encoded message (8 bytes of padding at least)

// ================= verifications =================
// each one returns null when the signature is valid, else the reason of the failure. The methods are known ones
// and mHash is the digest of the data by method (its length is checked by __digestLengthError())

/** @internal — the reason why a given digest cannot be one of method, or null */
export function __digestLengthError(mHash:Uint8Array, method:HashMethod):string|null {
    const length = __TSHashes.get(method)!.length ;
    return mHash.length === length ? null : `the digest length (${mHash.length} bytes) does not match ${method}` ;
}

/** @internal — RSASSA-PKCS1-v1_5 (RFC 8017 §8.2.2), see $verifyRSASignature() */
export function __verifyRSAPKCS1(spki:Uint8Array, sig:Uint8Array, mHash:Uint8Array, method:HashMethod):string|null {
    const key = _rsaPublicKey(spki, false) ;
    if ($isstring(key)) { return key ; }
    const value = _pkcs1SizeError(key, method) ?? _rsaPublicOperation(sig, key) ;
    return $isstring(value) ? value : _pkcs1Match(_rsaHex(value, key), mHash, method) ;
}

/** @internal — RSASSA-PSS (RFC 8017 §8.1.2), saltLength -1 for 'auto', see $verifyRSAPSSSignature(). The restrictions
 * of an id-RSASSA-PSS key with parameters (RFC 4055 §1.2: same hash and MGF1 hash, a salt at least as long) are enforced */
export function __verifyRSAPSS(spki:Uint8Array, sig:Uint8Array, mHash:Uint8Array, method:HashMethod, mgfMethod:HashMethod, saltLength:number, digest:TSDigester):string|null {
    const key = _rsaPublicKey(spki, true) ;
    return $isstring(key) ? key : _verifyRSAPSSKey(key, sig, mHash, method, mgfMethod, saltLength, digest) ;
}

/** @internal — ECDSA (FIPS 186-4 §6.4) on the NIST curves, DER or raw signature, see $verifyECDSASignature() */
export function __verifyECDSA(spki:Uint8Array, sig:Uint8Array, mHash:Uint8Array):string|null {
    const key = _ecPublicKey(spki) ;
    if ($isstring(key)) { return key ; }
    const rs = _ecdsaSignature(sig, key.curve.size) ;
    if ($isstring(rs)) { return rs ; }
    const [r, s] = rs, n = key.curve.n ;
    if (r < 1n || r >= n || s < 1n || s >= n) { return 'the signature values are out of range' ; }
    return _ecdsaVerify(key.curve, key.point, r, s, mHash) ? null : __TSNoMatch ;
}

/** @internal — the scheme deduced from the key, and from the signature for an rsaEncryption key, see $verifySignature().
 * method is a known one or null (SHA256, or the hash of an id-RSASSA-PSS key with parameters), hashOf gives the digest
 * of the data by a method, or the reason why it cannot (a given digest of another length) */
export function __verifyDeducedSignature(spki:Uint8Array, sig:Uint8Array, method:HashMethod|null, hashOf:(m:HashMethod) => Uint8Array|string, digest:TSDigester):string|null {
    const parts = _spkiParts(spki) ;
    if ($isstring(parts)) { return parts ; }
    if (parts.oid === __TSECPublicKeyOID) {
        const h = hashOf(method ?? 'SHA256') ;
        return $isstring(h) ? h : __verifyECDSA(spki, sig, h) ;
    }
    if (parts.oid !== __TSRSAEncryptionOID && parts.oid !== __TSRSAPSSOID) { return `unsupported public key (OID ${parts.oid})` ; }
    const key = _rsaPublicKey(spki, true) ;
    if ($isstring(key)) { return key ; }
    const r = key.restrictions ;
    if (r && $ok(method) && method !== r.method) { return _pssRestrictionMessage(`hash ${r.method}`) ; }
    const m = r?.method ?? method ?? 'SHA256' ;
    const mHash = hashOf(m) ;
    if ($isstring(mHash)) { return mHash ; }
    return parts.oid === __TSRSAPSSOID ? _verifyRSAPSSKey(key, sig, mHash, m, r?.mgfMethod ?? m, -1, digest) : _verifyDeducedRSA(key, sig, mHash, m, digest) ;
}

/** @internal — the signature algorithm of an OID string or of a DER AlgorithmIdentifier, else the reason why it is not known */
export function __signatureAlgorithm(algorithm:string|Uint8Array):TSSignatureAlgorithm|string {
    if ($isstring(algorithm)) { return _knownSignatureAlgorithm(algorithm.trim()) ; }
    const algo = _algorithmIdentifier(algorithm, 0, algorithm.length) ;
    if (!algo) { return 'the signature algorithm is not a DER AlgorithmIdentifier' ; }
    const known = _knownSignatureAlgorithm(algo.oid) ;
    if ($isstring(known) || algo.params[0] === algo.params[1]) { return known ; }
    if (known.scheme === 'RSA-PSS') { return _pssParams(algorithm, algo.params[0], algo.params[1]) ; }
    // NULL parameters (RSA), or absent ones. NULL is tolerated on purpose for ECDSA: RFC 5758 §3.2 says absent, but some producers write NULL
    return _isNull(algorithm, algo.params[0], algo.params[1]) ? known : `invalid parameters for the signature algorithm ${algo.oid}` ;
}

/** @internal — pushes `<fn>: message` in errors and returns false */
export function __signatureFailure(fn:string, errors:Nullable<string[]>, message:string):false {
    errors?.push(`${fn}: ${message}`) ;
    return false ;
}

/** @internal — true for a null reason, else __signatureFailure() */
export function __signatureResult(fn:string, errors:Nullable<string[]>, reason:string|null):boolean
{ return !$ok(reason) || __signatureFailure(fn, errors, reason) ; }

/** @internal — [method, mgfMethod, saltLength (-1 for 'auto')] of the PSS options, or the reason why they are invalid */
export function __pssArguments(opts:Nullable<TSRSAPSSOptions>):[HashMethod, HashMethod, number]|string {
    const method = $ok(opts?.method) ? opts.method : 'SHA256' ;
    const mgfMethod = $ok(opts?.mgfMethod) ? opts.mgfMethod : method ;
    const unknown = [method, mgfMethod].find(m => !__TSHashes.has(m)) ;
    if ($ok(unknown)) { return `unknown hash method '${unknown}'` ; }
    const saltLength = opts?.saltLength ?? 'auto' ;
    if (saltLength === 'auto') { return [method, mgfMethod, -1] ; }
    return $isunsigned(saltLength) ? [method, mgfMethod, saltLength] : `invalid salt length ${saltLength}` ;
}

// ================= private functions =================

// k is the byte length of n, bits its bit length, restrictions the RSASSA-PSS-params of an id-RSASSA-PSS key
interface TSRSAPublicKey { n:bigint, e:bigint, k:number, bits:number, restrictions?:TSSignatureAlgorithm }

function _knownSignatureAlgorithm(oid:string):TSSignatureAlgorithm|string {
    const known = __TSSignatureOIDs.get(oid) ;
    return known ? { ...known } : `unknown signature algorithm (OID ${oid})` ;
}

function _hex(bytes:Uint8Array):string {
    let ret = '' ;
    for (const b of bytes) { ret += FoundationHexaBytesLower[b] ; }
    return ret ;
}

// the bytes b[start…end[ as an unsigned big-endian integer
function _bigint(b:Uint8Array, start:number, end:number):bigint
{ return end > start ? BigInt(`0x${_hex(b.subarray(start, end))}`) : 0n ; }

// v as exactly length big-endian bytes, null if it does not fit
function _bytesFromBigInt(v:bigint, length:number):Uint8Array|null {
    const hex = v.toString(16).padStart(2 * length, '0') ;
    if (hex.length > 2 * length) { return null ; }
    const ret = new Uint8Array(length) ;
    for (let i = 0 ; i < length ; i++) { ret[i] = (__hexaValue(hex.charCodeAt(2 * i)) << 4) | __hexaValue(hex.charCodeAt(2 * i + 1)) ; }
    return ret ;
}

function _mod(a:bigint, m:bigint):bigint {
    const r = a % m ;
    return r < 0n ? r + m : r ;
}

// square-and-multiply modular exponentiation
function _modpow(base:bigint, exp:bigint, mod:bigint):bigint {
    let ret = 1n ;
    base %= mod ;
    while (exp > 0n) {
        if ((exp & 1n) === 1n) { ret = ret * base % mod ; }
        base = base * base % mod ;
        exp >>= 1n ;
    }
    return ret ;
}

// the inverse of a modulo m (extended Euclid, m prime and a not a multiple of m)
function _modinv(a:bigint, m:bigint):bigint {
    let [r0, r1, t0, t1] = [_mod(a, m), m, 1n, 0n] ;
    while (r1 !== 0n) {
        const q = r0 / r1 ;
        [r0, r1, t0, t1] = [r1, r0 - q * r1, t1, t0 - q * t1] ;
    }
    return _mod(t0, m) ;
}

// ================= DER reader =================

// the DER element of tag at index i of b and contained before end: [content start, content end], or null.
// Short and long length forms (up to 4 length bytes), no indefinite length
function _derElement(b:Uint8Array, i:number, end:number, tag:number):[number, number]|null {
    if (i + 2 > end || b[i] !== tag || b[i + 1] === 0x80) { return null ; }
    let len = b[i + 1], start = i + 2 ;
    if (len > 0x80) {
        const n = len - 0x80 ;
        if (n > 4 || start + n > end) { return null ; }
        len = 0 ;
        for (let j = 0 ; j < n ; j++) { len = len * 256 + b[start + j] ; }
        start += n ;
    }
    return start + len <= end ? [start, start + len] : null ;
}

// the dotted notation of the OID content b[start…end[
function _oidString(b:Uint8Array, start:number, end:number):string {
    const parts:number[] = [] ;
    let v = 0 ;
    for (let i = start ; i < end ; i++) {
        v = v * 128 + (b[i] & 0x7f) ;
        if (b[i] < 0x80) { parts.push(v) ; v = 0 ; }
    }
    if (!parts.length) { return '' ; }
    const first = Math.min(Math.floor(parts[0] / 40), 2) ;
    return [first, parts[0] - 40 * first, ...parts.slice(1)].join('.') ;
}

// the DER content of a dotted OID (base 128 arcs)
function _oidBytes(oid:string):number[] {
    const arcs = oid.split('.').map(Number) ;
    return [40 * arcs[0] + arcs[1], ...arcs.slice(2)].flatMap(arc => {
        const ret = [arc & 0x7f] ;
        for (let v = Math.floor(arc / 128) ; v > 0 ; v = Math.floor(v / 128)) { ret.unshift(0x80 | (v & 0x7f)) ; }
        return ret ;
    }) ;
}

// a DER INTEGER content as a bigint, -1n if it is negative or empty
function _derUnsigned(b:Uint8Array, start:number, end:number):bigint
{ return end > start && b[start] < 0x80 ? _bigint(b, start, end) : -1n ; }

// a NULL element filling b[start…end[
function _isNull(b:Uint8Array, start:number, end:number):boolean {
    const e = _derElement(b, start, end, 0x05) ;
    return e?.[1] === end && e[0] === end ;
}

// SEQUENCE { OID algorithm, parameters } filling b[start…end[: the OID and the [start, end] of the parameters (maybe empty)
function _algorithmIdentifier(b:Uint8Array, start:number, end:number):{ oid:string, params:[number, number] }|null {
    const seq = _derElement(b, start, end, 0x30) ;
    const oid = seq?.[1] === end ? _derElement(b, seq[0], seq[1], 0x06) : null ;
    return oid ? { oid:_oidString(b, oid[0], oid[1]), params:[oid[1], end] } : null ;
}

// the parts of a DER SubjectPublicKeyInfo SEQUENCE { AlgorithmIdentifier, BIT STRING key }: the algorithm OID,
// the [start, end] of its parameters (maybe empty) and of the key bytes (after the unused bits byte)
function _spkiParts(spki:Uint8Array):{ oid:string, params:[number, number], key:[number, number] }|string {
    const top = _derElement(spki, 0, spki.length, 0x30) ;
    const algo = top?.[1] === spki.length ? _derElement(spki, top[0], top[1], 0x30) : null ;
    const parts = algo ? _algorithmIdentifier(spki, top![0], algo[1]) : null ;
    const bits = parts ? _derElement(spki, algo![1], top![1], 0x03) : null ;
    if (!bits || bits[1] !== top![1] || bits[0] === bits[1] || spki[bits[0]] !== 0) { return __TSNotSPKI ; }
    return { oid:parts!.oid, params:parts!.params, key:[bits[0] + 1, bits[1]] } ;
}

// the hash method of a hash AlgorithmIdentifier (NULL or absent parameters) filling b[start…end[, or undefined
function _hashAlgorithm(b:Uint8Array, start:number, end:number):HashMethod|undefined {
    const algo = _algorithmIdentifier(b, start, end) ;
    const method = algo ? __TSHashByOID.get(algo.oid) : undefined ;
    return method && (algo!.params[0] === end || _isNull(b, algo!.params[0], end)) ? method : undefined ;
}

// RSASSA-PSS-params (RFC 8017 §A.2.3) filling b[start…end[: SEQUENCE { [0] hashAlgorithm DEFAULT sha1,
// [1] maskGenAlgorithm DEFAULT mgf1SHA1, [2] saltLength DEFAULT 20, [3] trailerField DEFAULT 1 }
function _pssParams(b:Uint8Array, start:number, end:number):TSSignatureAlgorithm|string {
    const seq = _derElement(b, start, end, 0x30) ;
    if (seq?.[1] !== end) { return __TSInvalidPSSParams ; }
    const ret:TSSignatureAlgorithm = { scheme:'RSA-PSS', method:'SHA1', mgfMethod:'SHA1', saltLength:20 } ;
    let i = seq[0] ;
    for (const tag of [0xa0, 0xa1, 0xa2, 0xa3]) {
        const field = _derElement(b, i, end, tag) ;
        if (field) {
            if (!_pssField(b, field[0], field[1], tag, ret)) { return __TSInvalidPSSParams ; }
            i = field[1] ;
        }
    }
    return i === end ? ret : __TSInvalidPSSParams ;
}

// reads in ret the RSASSA-PSS-params field of tag (its content is b[start…end[), false if it is not valid
function _pssField(b:Uint8Array, start:number, end:number, tag:number, ret:TSSignatureAlgorithm):boolean {
    if (tag === 0xa0) { ret.method = _hashAlgorithm(b, start, end) ; return $ok(ret.method) ; }
    if (tag === 0xa1) {
        const mgf = _algorithmIdentifier(b, start, end) ;
        ret.mgfMethod = mgf?.oid === __TSMGF1OID ? _hashAlgorithm(b, mgf.params[0], end) : undefined ;
        return $ok(ret.mgfMethod) ;
    }
    const integer = _derElement(b, start, end, 0x02) ;
    const value = integer?.[1] === end ? _derUnsigned(b, integer[0], end) : -1n ;
    if (tag === 0xa2) { ret.saltLength = Number(value) ; return value >= 0n && value < 0x10000n ; }
    return value === 1n ; // trailerField
}

// ================= RSA =================

function _digestInfoPrefix(oid:number[], hashLength:number, withNull:boolean):string {
    const algo = withNull ? [0x06, oid.length, ...oid, 0x05, 0x00] : [0x06, oid.length, ...oid] ;
    return _hex(Uint8Array.from([0x30, algo.length + 4 + hashLength, 0x30, algo.length, ...algo, 0x04, hashLength])) ;
}

// the RSA public key of a DER SubjectPublicKeyInfo:
// SEQUENCE { SEQUENCE { OID rsaEncryption, NULL or absent }, BIT STRING { SEQUENCE { INTEGER n, INTEGER e } } }
// or the reason why it cannot be read. With acceptsPSS, the OID may also be id-RSASSA-PSS, with absent parameters (no
// restriction) or RSASSA-PSS-params (the restrictions of the key, an empty SEQUENCE gives the default values)
function _rsaPublicKey(spki:Uint8Array, acceptsPSS:boolean):TSRSAPublicKey|string {
    const parts = _spkiParts(spki) ;
    if ($isstring(parts)) { return parts ; }
    const pss = acceptsPSS && parts.oid === __TSRSAPSSOID ;
    if (!pss && parts.oid !== __TSRSAEncryptionOID) { return `the public key is not an RSA key (OID ${parts.oid})` ; }
    const [start, end] = parts.params ;
    const paramsTag = pss ? 0x30 : 0x05 ; // RSASSA-PSS-params SEQUENCE or NULL
    const params = start < end ? _derElement(spki, start, end, paramsTag) : [end, end] ; // or absent
    const key = params?.[1] === end && (pss || params[0] === end) ? _derElement(spki, parts.key[0], parts.key[1], 0x30) : null ;
    if (key?.[1] !== parts.key[1]) { return __TSNotSPKI ; }
    const ret = _rsaIntegers(spki, key[0], key[1]) ;
    if (!pss || start === end || $isstring(ret)) { return ret ; }
    const restrictions = _pssParams(spki, start, end) ;
    return $isstring(restrictions) ? 'the RSA-PSS key parameters are invalid' : { ...ret, restrictions:restrictions } ;
}

// the violated restriction of an id-RSASSA-PSS key (saltLength -1 for 'auto': the recovered salt is checked later), or null
function _pssRestriction(r:TSSignatureAlgorithm|undefined, method:HashMethod, mgfMethod:HashMethod, saltLength:number):string|null {
    let required:string|null = null ;
    if (!r) { return null ; }
    if (r.method !== method) { required = `hash ${r.method}` ; }
    else if (r.mgfMethod !== mgfMethod) { required = `MGF1 hash ${r.mgfMethod}` ; }
    else if (saltLength >= 0 && saltLength < r.saltLength!) { required = `salt of at least ${r.saltLength} bytes` ; }
    return $ok(required) ? _pssRestrictionMessage(required) : null ;
}

function _pssRestrictionMessage(required:string):string
{ return `the signature parameters do not match the RSA-PSS key restrictions (${required} required)` ; }

function _rsaIntegers(b:Uint8Array, start:number, end:number):TSRSAPublicKey|string {
    const n = _derElement(b, start, end, 0x02) ;
    const e = n ? _derElement(b, n[1], end, 0x02) : null ;
    if (e?.[1] !== end) { return __TSNotSPKI ; }
    const modulus = _derUnsigned(b, n![0], n![1]) ;
    const exponent = _derUnsigned(b, e[0], e[1]) ;
    if (modulus <= 0n) { return 'invalid RSA modulus' ; }
    if (exponent < 3n || (exponent & 1n) === 0n) { return 'invalid RSA public exponent' ; }
    const hex = modulus.toString(16) ;
    return { n:modulus, e:exponent, k:(hex.length + 1) >> 1, bits:4 * hex.length - Math.clz32(Number.parseInt(hex[0], 16)) + 28 } ;
}

// the RSA public operation s^e mod n on the signature, or the reason why it cannot be done.
// A signature shorter than the modulus is accepted (some signers drop the leading zeros)
function _rsaPublicOperation(sig:Uint8Array, key:TSRSAPublicKey):bigint|string {
    if (sig.length > key.k) { return 'the signature is longer than the modulus' ; }
    const s = _bigint(sig, 0, sig.length) ;
    return s < key.n ? _modpow(s, key.e, key.n) : 'the signature value is not lower than the modulus' ;
}

// the result of the RSA public operation as k bytes in hexadecimal
function _rsaHex(value:bigint, key:TSRSAPublicKey):string
{ return value.toString(16).padStart(2 * key.k, '0') ; }

// the longest padding comes with the shortest DigestInfo, the one without NULL
function _pkcs1SizeError(key:TSRSAPublicKey, method:HashMethod):string|null
{ return key.k - 3 - __TSRSADigestInfos.get(method)![1].length / 2 - __TSHashes.get(method)!.length < 8 ? `the modulus is too small for a ${method} signature` : null ; }

// the k bytes block em (hexadecimal) compared to the PKCS#1 v1.5 encodings of mHash (DigestInfo with NULL or absent parameters)
function _pkcs1Match(em:string, mHash:Uint8Array, method:HashMethod):string|null {
    const hex = _hex(mHash), k = em.length / 2 ;
    return __TSRSADigestInfos.get(method)!.some(p => em === _pkcs1Encoding(p + hex, k)) ? null : __TSNoMatch ;
}

// emLen is k - 1 when key.bits is 8x + 1
function _pssSizeError(key:TSRSAPublicKey, method:HashMethod, saltLength:number):string|null
{ return Math.ceil((key.bits - 1) / 8) < __TSHashes.get(method)!.length + Math.max(saltLength, 0) + 2 ? `the modulus is too small for a ${method} signature` : null ; }

// RSASSA-PSS with a read key: restrictions, sizes, then the RSA public operation and its EMSA-PSS decoding
function _verifyRSAPSSKey(key:TSRSAPublicKey, sig:Uint8Array, mHash:Uint8Array, method:HashMethod, mgfMethod:HashMethod, saltLength:number, digest:TSDigester):string|null {
    const value = _pssRestriction(key.restrictions, method, mgfMethod, saltLength) ?? _pssSizeError(key, method, saltLength) ?? _rsaPublicOperation(sig, key) ;
    return $isstring(value) ? value : _pssMatch(value, key, mHash, method, mgfMethod, saltLength, digest) ;
}

// the EMSA-PSS decoding of the RSA public operation result, then the minimal salt length of the key
function _pssMatch(value:bigint, key:TSRSAPublicKey, mHash:Uint8Array, method:HashMethod, mgfMethod:HashMethod, saltLength:number, digest:TSDigester):string|null {
    const emBits = key.bits - 1 ;
    const em = _bytesFromBigInt(value, Math.ceil(emBits / 8)) ;
    const salt = em ? _emsaPSSVerify(em, emBits, mHash, method, mgfMethod, saltLength, digest) : __TSNotPSS ;
    if ($isstring(salt)) { return salt ; }
    const minimum = key.restrictions?.saltLength ?? 0 ;
    return salt < minimum ? _pssRestrictionMessage(`salt of at least ${minimum} bytes`) : null ;
}

// an rsaEncryption key: one RSA public operation, a PKCS#1 v1.5 block (00 01 FF…) is compared, any other one is EMSA-PSS
// decoded (MGF1 with method, salt length recovered)
function _verifyDeducedRSA(key:TSRSAPublicKey, sig:Uint8Array, mHash:Uint8Array, method:HashMethod, digest:TSDigester):string|null {
    const value = _rsaPublicOperation(sig, key) ;
    if ($isstring(value)) { return value ; }
    const em = _rsaHex(value, key) ;
    if (em.startsWith(__TSPKCS1Start)) { return _pkcs1SizeError(key, method) ?? _pkcs1Match(em, mHash, method) ; }
    const reason = _pssSizeError(key, method, -1) ?? _pssMatch(value, key, mHash, method, method, -1, digest) ;
    return reason === __TSNotPSS ? __TSNeither : reason ;
}

// the k bytes encoded message 00 01 FF…FF 00 ‖ t as an hexadecimal string, null if the padding is shorter than 8 bytes
function _pkcs1Encoding(t:string, k:number):string|null {
    const ps = k - 3 - t.length / 2 ;
    return ps < 8 ? null : `0001${'ff'.repeat(ps)}00${t}` ;
}

// MGF1 (RFC 8017 §B.2.1): the length first bytes of Hash(seed ‖ 0) ‖ Hash(seed ‖ 1) ‖ … (4 bytes big-endian counter)
function _mgf1(seed:Uint8Array, length:number, method:HashMethod, digest:TSDigester):Uint8Array {
    const ret = new Uint8Array(length) ;
    const input = new Uint8Array(seed.length + 4) ;
    const counterView = new DataView(input.buffer) ;
    input.set(seed) ;
    for (let counter = 0, done = 0 ; done < length ; counter++, done += __TSHashes.get(method)!.length) {
        counterView.setUint32(seed.length, counter) ;
        ret.set(digest(input, method).subarray(0, length - done), done) ;
    }
    return ret ;
}

// RFC 8017 §9.1.2 EMSA-PSS-VERIFY steps 4 to 14 (em is emLen bytes, saltLength -1 for 'auto'): the salt length of a valid
// signature, else the reason of the failure
function _emsaPSSVerify(em:Uint8Array, emBits:number, mHash:Uint8Array, method:HashMethod, mgfMethod:HashMethod, saltLength:number, digest:TSDigester):number|string {
    const hLen = mHash.length, dbLen = em.length - hLen - 1 ;
    const zeroBits = 8 * em.length - emBits ; // 0 to 7 leftmost bits which must be zero
    if (em.at(-1) !== 0xbc || (em[0] >> (8 - zeroBits)) !== 0) { return __TSNotPSS ; }
    const h = em.subarray(dbLen, dbLen + hLen) ;
    const db = _mgf1(h, dbLen, mgfMethod, digest) ;
    for (let i = 0 ; i < dbLen ; i++) { db[i] ^= em[i] ; }
    db[0] &= 0xff >> zeroBits ;
    const separator = saltLength < 0 ? db.findIndex(b => b !== 0) : dbLen - saltLength - 1 ;
    if (separator < 0 || db[separator] !== 1 || db.subarray(0, separator).some(b => b !== 0)) { return __TSNotPSS ; }
    const mPrime = new Uint8Array(8 + hLen + dbLen - separator - 1) ;
    mPrime.set(mHash, 8) ;
    mPrime.set(db.subarray(separator + 1), 8 + hLen) ;
    return _hex(digest(mPrime, method)) === _hex(h) ? dbLen - separator - 1 : __TSNoMatch ;
}

// ================= ECDSA signature verification =================

interface TSECCurve { name:string, p:bigint, b:bigint, gx:bigint, gy:bigint, n:bigint, size:number, nbits:number } // size of p in bytes
type TSECJacobian = [bigint, bigint, bigint] ; // X, Y, Z: the affine point is (X/Z², Y/Z³), Z = 0 for the infinity
const __TSECInfinity:TSECJacobian = [1n, 1n, 0n] ;

// NIST curves with a = -3 (FIPS 186-4 §D.1.2, SEC 2 §2.4.2, §2.5.1, §2.6.1) by named curve OID: name, then p, b, Gx, Gy and n
// in hexadecimal. The BigInt values are made on the first use (see _ecCurve()). p ≡ 3 mod 4 for the compressed points
const __TSECCurveParameters = new Map<string, string[]>([
    ['1.2.840.10045.3.1.7', ['P-256',
        'ffffffff00000001000000000000000000000000ffffffffffffffffffffffff',
        '5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b',
        '6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296',
        '4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5',
        'ffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551']],
    ['1.3.132.0.34', ['P-384',
        'fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffeffffffff0000000000000000ffffffff',
        'b3312fa7e23ee7e4988e056be3f82d19181d9c6efe8141120314088f5013875ac656398d8a2ed19d2a85c8edd3ec2aef',
        'aa87ca22be8b05378eb1c71ef320ad746e1d3b628ba79b9859f741e082542a385502f25dbf55296c3a545e3872760ab7',
        '3617de4a96262c6f5d9e98bf9292dc29f8f41dbd289a147ce9da3113b5f0b8c00a60b1ce1d7e819d7a431d7c90ea0e5f',
        'ffffffffffffffffffffffffffffffffffffffffffffffffc7634d81f4372ddf581a0db248b0a77aecec196accc52973']],
    ['1.3.132.0.35', ['P-521',
        '1ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
        '51953eb9618e1c9a1f929a21a0b68540eea2da725b99b315f3b8b489918ef109e156193951ec7e937b1652c0bd3bb1bf073573df883d2c34f1ef451fd46b503f00',
        'c6858e06b70404e9cd9e3ecb662395b4429c648139053fb521f828af606b4d3dbaa14b5e77efe75928fe1dc127a2ffa8de3348b3c1856a429bf97e7e31c2e5bd66',
        '11839296a789a3bc0045c8a5fb42c7d1bd998f54449579b446817afbd17273e662c97ee72995ef42640c550b9013fad0761353c7086a272c24088be94769fd16650',
        '1fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffa51868783bf2f966b7fcc0148f709a5d03bb5c9b8899c47aebb6fb71e91386409']]
]) ;
const __TSECCurves = new Map<string, TSECCurve>() ;

function _ecCurve(oid:string):TSECCurve|undefined {
    let curve = __TSECCurves.get(oid) ;
    const hex = __TSECCurveParameters.get(oid) ;
    if (!curve && hex) {
        const [p, b, gx, gy, n] = hex.slice(1).map(h => BigInt(`0x${h}`)) ;
        curve = { name:hex[0], p:p, b:b, gx:gx, gy:gy, n:n, size:(hex[1].length + 1) >> 1, nbits:n.toString(2).length } ;
        __TSECCurves.set(oid, curve) ;
    }
    return curve ;
}

// the EC public key of a DER SubjectPublicKeyInfo: SEQUENCE { SEQUENCE { OID id-ecPublicKey, OID namedCurve }, BIT STRING point }
function _ecPublicKey(spki:Uint8Array):{ curve:TSECCurve, point:TSECJacobian }|string {
    const parts = _spkiParts(spki) ;
    if ($isstring(parts)) { return parts ; }
    if (parts.oid !== __TSECPublicKeyOID) { return `the public key is not an EC key (OID ${parts.oid})` ; }
    const named = _derElement(spki, parts.params[0], parts.params[1], 0x06) ;
    if (named?.[1] !== parts.params[1]) { return 'the EC public key has no named curve' ; }
    const oid = _oidString(spki, named[0], named[1]) ;
    const curve = _ecCurve(oid) ;
    if (!curve) { return `unsupported elliptic curve (OID ${oid})` ; }
    const point = _ecPoint(curve, spki.subarray(parts.key[0], parts.key[1])) ;
    return point ? { curve:curve, point:point } : 'invalid EC public point' ;
}

// an uncompressed (04 ‖ x ‖ y) or compressed (02 or 03 ‖ x) point of the curve, or null if it is not valid
// (the infinity cannot be encoded so, and with a cofactor 1 any point of the curve is of order n)
function _ecPoint(c:TSECCurve, b:Uint8Array):TSECJacobian|null {
    const x = _bigint(b, 1, 1 + c.size) ;
    let y = -1n ;
    if (b[0] === 0x04 && b.length === 1 + 2 * c.size) { y = _bigint(b, 1 + c.size, b.length) ; }
    else if ((b[0] === 0x02 || b[0] === 0x03) && b.length === 1 + c.size) { y = _ecY(c, x, b[0] & 1) ; }
    return x < c.p && y >= 0n && y < c.p && _mod(y * y - _ecRight(c, x), c.p) === 0n ? [x, y, 1n] : null ;
}

// x³ - 3x + b mod p
function _ecRight(c:TSECCurve, x:bigint):bigint
{ return _mod(x * x % c.p * x - 3n * x + c.b, c.p) ; }

// the y of parity of the point of x (p ≡ 3 mod 4: y = c^((p + 1) / 4)), the on curve check is done by _ecPoint()
function _ecY(c:TSECCurve, x:bigint, parity:number):bigint {
    const y = _modpow(_ecRight(c, x), (c.p + 1n) >> 2n, c.p) ;
    return (y & 1n) === BigInt(parity) ? y : c.p - y ;
}

// [r, s] of a DER ECDSA-Sig-Value (if the whole signature is one), else of a raw r ‖ s signature, or the reason why it cannot be read
function _ecdsaSignature(sig:Uint8Array, size:number):[bigint, bigint]|string {
    const der = _derSignature(sig) ;
    if (der) { return der ; }
    return sig.length === 2 * size ? [_bigint(sig, 0, size), _bigint(sig, size, 2 * size)] : 'the signature is neither a DER nor a raw ECDSA signature' ;
}

// SEQUENCE { INTEGER r, INTEGER s } and nothing after, the INTEGER contents read as unsigned values
function _derSignature(sig:Uint8Array):[bigint, bigint]|null {
    const seq = _derElement(sig, 0, sig.length, 0x30) ;
    const r = seq?.[1] === sig.length ? _derElement(sig, seq[0], seq[1], 0x02) : null ;
    const s = r ? _derElement(sig, r[1], seq![1], 0x02) : null ;
    return s?.[1] === seq?.[1] && r ? [_bigint(sig, r[0], r[1]), _bigint(sig, s![0], s![1])] : null ;
}

function _ecdsaVerify(c:TSECCurve, q:TSECJacobian, r:bigint, s:bigint, digest:Uint8Array):boolean {
    const excess = 8 * digest.length - c.nbits ; // the leftmost nbits bits of the digest
    const e = _bigint(digest, 0, digest.length) >> BigInt(Math.max(excess, 0)) ;
    const w = _modinv(s, c.n) ;
    const [x, , z] = _ecShamir(c, e * w % c.n, r * w % c.n, q) ;
    return z !== 0n && x * _modinv(z * z, c.p) % c.p % c.n === r ;
}

// u1·G + u2·Q with Shamir's trick
function _ecShamir(c:TSECCurve, u1:bigint, u2:bigint, q:TSECJacobian):TSECJacobian {
    const g:TSECJacobian = [c.gx, c.gy, 1n] ;
    const table = [__TSECInfinity, g, q, _ecAdd(g, q, c.p)] ; // by bit of u1 + 2 × bit of u2
    const len = Math.max(u1.toString(2).length, u2.toString(2).length) ;
    const b1 = u1.toString(2).padStart(len, '0'), b2 = u2.toString(2).padStart(len, '0') ;
    let ret = __TSECInfinity ;
    for (let i = 0 ; i < len ; i++) {
        ret = _ecAdd(_ecDouble(ret, c.p), table[Number(b1[i]) + 2 * Number(b2[i])], c.p) ;
    }
    return ret ;
}

// Jacobian doubling with a = -3 (dbl-2001-b)
function _ecDouble([x, y, z]:TSECJacobian, p:bigint):TSECJacobian {
    if (z === 0n || y === 0n) { return __TSECInfinity ; }
    const delta = z * z % p, gamma = y * y % p, beta = x * gamma % p ;
    const alpha = 3n * (x - delta) * (x + delta) % p ;
    const x3 = _mod(alpha * alpha - 8n * beta, p) ;
    return [x3, _mod(alpha * (4n * beta - x3) - 8n * gamma * gamma, p), _mod((y + z) * (y + z) - gamma - delta, p)] ;
}

// Jacobian addition (add-1998-cmo-2)
function _ecAdd(a:TSECJacobian, b:TSECJacobian, p:bigint):TSECJacobian {
    if (a[2] === 0n) { return b ; }
    if (b[2] === 0n) { return a ; }
    const z1z1 = a[2] * a[2] % p, z2z2 = b[2] * b[2] % p ;
    const u1 = a[0] * z2z2 % p, s1 = a[1] * b[2] % p * z2z2 % p ;
    const h = _mod(b[0] * z1z1 - u1, p), r = _mod(b[1] * a[2] % p * z1z1 - s1, p) ;
    if (h === 0n) { return r === 0n ? _ecDouble(a, p) : __TSECInfinity ; }
    const hh = h * h % p, hhh = h * hh % p, v = u1 * hh % p ;
    const x3 = _mod(r * r - hhh - 2n * v, p) ;
    return [x3, _mod(r * (v - x3) - s1 * hhh, p), a[2] * b[2] % p * h % p] ;
}
