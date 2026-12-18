import { Nullable, uint16, uint32 } from "./types";

// core imports
import { $length, $ok } from "./core";

/** @internal */
export class TSCrypto {

    static sha1(data:Nullable<Uint8Array>):Uint8Array { return _Uint8ArrayFromInt32s(TSCrypto._sha1(data)) ; }
    static sha1String(data:Nullable<Uint8Array>):string { return _hexFromInt32s(TSCrypto._sha1(data)) ; }

    static sha224(data:Nullable<Uint8Array>):Uint8Array { return _Uint8ArrayFromInt32s(TSCrypto._sha256(data, true)) ; }
    static sha224String(data:Nullable<Uint8Array>):string { return _hexFromInt32s(TSCrypto._sha256(data, true)) ; }

    static sha256(data:Nullable<Uint8Array>):Uint8Array { return _Uint8ArrayFromInt32s(TSCrypto._sha256(data, false)) ; }
    static sha256String(data:Nullable<Uint8Array>):string { return _hexFromInt32s(TSCrypto._sha256(data, false)) ; }

    static sha384(data:Nullable<Uint8Array>):Uint8Array { return _Uint8ArrayFromInt32s(TSCrypto._sha512(data, true)) ; }
    static sha384String(data:Nullable<Uint8Array>):string { return _stringFromInt32s(TSCrypto._sha512(data, true)) ; }

    static sha512(data:Nullable<Uint8Array>):Uint8Array { return _Uint8ArrayFromInt32s(TSCrypto._sha512(data, false)) ; }
    static sha512String(data:Nullable<Uint8Array>):string { return _stringFromInt32s(TSCrypto._sha512(data, false)) ; }

    // SHA-3 family (FIPS 202): Keccak-f[1600] sponge, see _keccak() below
    static sha3224(data:Nullable<Uint8Array>):Uint8Array { return _keccak(data, 144, 28) ; }
    static sha3224String(data:Nullable<Uint8Array>):string { return _hexFromBytes(_keccak(data, 144, 28)) ; }

    static sha3256(data:Nullable<Uint8Array>):Uint8Array { return _keccak(data, 136, 32) ; }
    static sha3256String(data:Nullable<Uint8Array>):string { return _hexFromBytes(_keccak(data, 136, 32)) ; }

    static sha3384(data:Nullable<Uint8Array>):Uint8Array { return _keccak(data, 104, 48) ; }
    static sha3384String(data:Nullable<Uint8Array>):string { return _hexFromBytes(_keccak(data, 104, 48)) ; }

    static sha3512(data:Nullable<Uint8Array>):Uint8Array { return _keccak(data, 72, 64) ; }
    static sha3512String(data:Nullable<Uint8Array>):string { return _hexFromBytes(_keccak(data, 72, 64)) ; }

    // HMAC (RFC 2104) with a hash function of the given block size in bytes. For the SHA-3 
    // functions, the block size is their rate (FIPS 202): 144, 136, 104 and 72 bytes
    static hmac(hash:(data:Uint8Array) => Uint8Array, blockSize:number, key:Uint8Array, data:Uint8Array):Uint8Array {
        const k = key.length > blockSize ? hash(key) : key ;
        const inner = new Uint8Array(blockSize + data.length) ;
        for (let i = 0 ; i < blockSize ; i++) { inner[i] = (k[i] ?? 0) ^ 0x36 ; } // k[i] is undefined after the key
        inner.set(data, blockSize) ;
        const innerHash = hash(inner) ;
        const outer = new Uint8Array(blockSize + innerHash.length) ;
        for (let i = 0 ; i < blockSize ; i++) { outer[i] = (k[i] ?? 0) ^ 0x5c ; }
        outer.set(innerHash, blockSize) ;
        return hash(outer) ;
    }

    // constant time comparison: all the bytes of the longest array are always compared (an absent
    // byte counts as 0), and arrays of different lengths are never equal
    static timingSafeEqual(a:Uint8Array, b:Uint8Array):boolean {
        const n = Math.max(a.length, b.length) ;
        let diff = a.length ^ b.length ;
        for (let i = 0 ; i < n ; i++) { diff |= (a[i] ?? 0) ^ (b[i] ?? 0) ; }
        return diff === 0 ;
    }

    static hexString(bytes:Uint8Array):string { return _hexFromBytes(bytes) ; }

    // CRC-16/ARC algorithm
    static crc16(source: Nullable<Uint8Array>): uint16
    { 
        return $ok(source) ? 
               TSCrypto._crc(source!, 0, _CRC16Table, 0xffff) >>> 0 as uint16 : 
               0 as uint16 ; 
    }

    // CRC-32 algorithm
    static crc32(source: Nullable<Uint8Array>): uint32
    { 
        return $ok(source) ? 
               (TSCrypto._crc(source!, 0 ^ -1, _CRC32Table, 0x00ffffff) ^ -1) >>> 0 as uint32 :
               0 as uint32 ; 
    }

    // the public tables are frozen (the hot loops only read them)
    static readonly TSCRC16ARCTable = Object.freeze([
        0x0000, 0xc0c1, 0xc181, 0x0140, 0xc301, 0x03c0, 0x0280, 0xc241, 
        0xc601, 0x06c0, 0x0780, 0xc741, 0x0500, 0xc5c1, 0xc481, 0x0440, 
        0xcc01, 0x0cc0, 0x0d80, 0xcd41, 0x0f00, 0xcfc1, 0xce81, 0x0e40,
        0x0a00, 0xcac1, 0xcb81, 0x0b40, 0xc901, 0x09c0, 0x0880, 0xc841, 
        0xd801, 0x18c0, 0x1980, 0xd941, 0x1b00, 0xdbc1, 0xda81, 0x1a40, 
        0x1e00, 0xdec1, 0xdf81, 0x1f40, 0xdd01, 0x1dc0, 0x1c80, 0xdc41,
        0x1400, 0xd4c1, 0xd581, 0x1540, 0xd701, 0x17c0, 0x1680, 0xd641, 
        0xd201, 0x12c0, 0x1380, 0xd341, 0x1100, 0xd1c1, 0xd081, 0x1040, 
        0xf001, 0x30c0, 0x3180, 0xf141, 0x3300, 0xf3c1, 0xf281, 0x3240,
        0x3600, 0xf6c1, 0xf781, 0x3740, 0xf501, 0x35c0, 0x3480, 0xf441, 
        0x3c00, 0xfcc1, 0xfd81, 0x3d40, 0xff01, 0x3fc0, 0x3e80, 0xfe41, 
        0xfa01, 0x3ac0, 0x3b80, 0xfb41, 0x3900, 0xf9c1, 0xf881, 0x3840,
        0x2800, 0xe8c1, 0xe981, 0x2940, 0xeb01, 0x2bc0, 0x2a80, 0xea41, 
        0xee01, 0x2ec0, 0x2f80, 0xef41, 0x2d00, 0xedc1, 0xec81, 0x2c40, 
        0xe401, 0x24c0, 0x2580, 0xe541, 0x2700, 0xe7c1, 0xe681, 0x2640,
        0x2200, 0xe2c1, 0xe381, 0x2340, 0xe101, 0x21c0, 0x2080, 0xe041, 
        0xa001, 0x60c0, 0x6180, 0xa141, 0x6300, 0xa3c1, 0xa281, 0x6240, 
        0x6600, 0xa6c1, 0xa781, 0x6740, 0xa501, 0x65c0, 0x6480, 0xa441,
        0x6c00, 0xacc1, 0xad81, 0x6d40, 0xaf01, 0x6fc0, 0x6e80, 0xae41, 
        0xaa01, 0x6ac0, 0x6b80, 0xab41, 0x6900, 0xa9c1, 0xa881, 0x6840, 
        0x7800, 0xb8c1, 0xb981, 0x7940, 0xbb01, 0x7bc0, 0x7a80, 0xba41,
        0xbe01, 0x7ec0, 0x7f80, 0xbf41, 0x7d00, 0xbdc1, 0xbc81, 0x7c40, 
        0xb401, 0x74c0, 0x7580, 0xb541, 0x7700, 0xb7c1, 0xb681, 0x7640, 
        0x7200, 0xb2c1, 0xb381, 0x7340, 0xb101, 0x71c0, 0x7080, 0xb041,
        0x5000, 0x90c1, 0x9181, 0x5140, 0x9301, 0x53c0, 0x5280, 0x9241, 
        0x9601, 0x56c0, 0x5780, 0x9741, 0x5500, 0x95c1, 0x9481, 0x5440, 
        0x9c01, 0x5cc0, 0x5d80, 0x9d41, 0x5f00, 0x9fc1, 0x9e81, 0x5e40,
        0x5a00, 0x9ac1, 0x9b81, 0x5b40, 0x9901, 0x59c0, 0x5880, 0x9841, 
        0x8801, 0x48c0, 0x4980, 0x8941, 0x4b00, 0x8bc1, 0x8a81, 0x4a40, 
        0x4e00, 0x8ec1, 0x8f81, 0x4f40, 0x8d01, 0x4dc0, 0x4c80, 0x8c41,
        0x4400, 0x84c1, 0x8581, 0x4540, 0x8701, 0x47c0, 0x4680, 0x8641, 
        0x8201, 0x42c0, 0x4380, 0x8341, 0x4100, 0x81c1, 0x8081, 0x4040
    ]) ;

    static readonly TSCRC32Table = Object.freeze([
        0x00000000, 0x77073096, 0xee0e612c, 0x990951ba, 0x076dc419, 0x706af48f, 0xe963a535, 0x9e6495a3,
        0x0edb8832, 0x79dcb8a4, 0xe0d5e91e, 0x97d2d988, 0x09b64c2b, 0x7eb17cbd, 0xe7b82d07, 0x90bf1d91,
        0x1db71064, 0x6ab020f2, 0xf3b97148, 0x84be41de, 0x1adad47d, 0x6ddde4eb, 0xf4d4b551, 0x83d385c7,
        0x136c9856, 0x646ba8c0, 0xfd62f97a, 0x8a65c9ec, 0x14015c4f, 0x63066cd9, 0xfa0f3d63, 0x8d080df5,
        0x3b6e20c8, 0x4c69105e, 0xd56041e4, 0xa2677172, 0x3c03e4d1, 0x4b04d447, 0xd20d85fd, 0xa50ab56b,
        0x35b5a8fa, 0x42b2986c, 0xdbbbc9d6, 0xacbcf940, 0x32d86ce3, 0x45df5c75, 0xdcd60dcf, 0xabd13d59,
        0x26d930ac, 0x51de003a, 0xc8d75180, 0xbfd06116, 0x21b4f4b5, 0x56b3c423, 0xcfba9599, 0xb8bda50f,
        0x2802b89e, 0x5f058808, 0xc60cd9b2, 0xb10be924, 0x2f6f7c87, 0x58684c11, 0xc1611dab, 0xb6662d3d,
        0x76dc4190, 0x01db7106, 0x98d220bc, 0xefd5102a, 0x71b18589, 0x06b6b51f, 0x9fbfe4a5, 0xe8b8d433,
        0x7807c9a2, 0x0f00f934, 0x9609a88e, 0xe10e9818, 0x7f6a0dbb, 0x086d3d2d, 0x91646c97, 0xe6635c01,
        0x6b6b51f4, 0x1c6c6162, 0x856530d8, 0xf262004e, 0x6c0695ed, 0x1b01a57b, 0x8208f4c1, 0xf50fc457,
        0x65b0d9c6, 0x12b7e950, 0x8bbeb8ea, 0xfcb9887c, 0x62dd1ddf, 0x15da2d49, 0x8cd37cf3, 0xfbd44c65,
        0x4db26158, 0x3ab551ce, 0xa3bc0074, 0xd4bb30e2, 0x4adfa541, 0x3dd895d7, 0xa4d1c46d, 0xd3d6f4fb,
        0x4369e96a, 0x346ed9fc, 0xad678846, 0xda60b8d0, 0x44042d73, 0x33031de5, 0xaa0a4c5f, 0xdd0d7cc9,
        0x5005713c, 0x270241aa, 0xbe0b1010, 0xc90c2086, 0x5768b525, 0x206f85b3, 0xb966d409, 0xce61e49f,
        0x5edef90e, 0x29d9c998, 0xb0d09822, 0xc7d7a8b4, 0x59b33d17, 0x2eb40d81, 0xb7bd5c3b, 0xc0ba6cad,
        0xedb88320, 0x9abfb3b6, 0x03b6e20c, 0x74b1d29a, 0xead54739, 0x9dd277af, 0x04db2615, 0x73dc1683,
        0xe3630b12, 0x94643b84, 0x0d6d6a3e, 0x7a6a5aa8, 0xe40ecf0b, 0x9309ff9d, 0x0a00ae27, 0x7d079eb1,
        0xf00f9344, 0x8708a3d2, 0x1e01f268, 0x6906c2fe, 0xf762575d, 0x806567cb, 0x196c3671, 0x6e6b06e7,
        0xfed41b76, 0x89d32be0, 0x10da7a5a, 0x67dd4acc, 0xf9b9df6f, 0x8ebeeff9, 0x17b7be43, 0x60b08ed5,
        0xd6d6a3e8, 0xa1d1937e, 0x38d8c2c4, 0x4fdff252, 0xd1bb67f1, 0xa6bc5767, 0x3fb506dd, 0x48b2364b,
        0xd80d2bda, 0xaf0a1b4c, 0x36034af6, 0x41047a60, 0xdf60efc3, 0xa867df55, 0x316e8eef, 0x4669be79,
        0xcb61b38c, 0xbc66831a, 0x256fd2a0, 0x5268e236, 0xcc0c7795, 0xbb0b4703, 0x220216b9, 0x5505262f,
        0xc5ba3bbe, 0xb2bd0b28, 0x2bb45a92, 0x5cb36a04, 0xc2d7ffa7, 0xb5d0cf31, 0x2cd99e8b, 0x5bdeae1d,
        0x9b64c2b0, 0xec63f226, 0x756aa39c, 0x026d930a, 0x9c0906a9, 0xeb0e363f, 0x72076785, 0x05005713,
        0x95bf4a82, 0xe2b87a14, 0x7bb12bae, 0x0cb61b38, 0x92d28e9b, 0xe5d5be0d, 0x7cdcefb7, 0x0bdbdf21,
        0x86d3d2d4, 0xf1d4e242, 0x68ddb3f8, 0x1fda836e, 0x81be16cd, 0xf6b9265b, 0x6fb077e1, 0x18b74777,
        0x88085ae6, 0xff0f6a70, 0x66063bca, 0x11010b5c, 0x8f659eff, 0xf862ae69, 0x616bffd3, 0x166ccf45,
        0xa00ae278, 0xd70dd2ee, 0x4e048354, 0x3903b3c2, 0xa7672661, 0xd06016f7, 0x4969474d, 0x3e6e77db,
        0xaed16a4a, 0xd9d65adc, 0x40df0b66, 0x37d83bf0, 0xa9bcae53, 0xdebb9ec5, 0x47b2cf7f, 0x30b5ffe9,
        0xbdbdf21c, 0xcabac28a, 0x53b39330, 0x24b4a3a6, 0xbad03605, 0xcdd70693, 0x54de5729, 0x23d967bf,
        0xb3667a2e, 0xc4614ab8, 0x5d681b02, 0x2a6f2b94, 0xb40bbe37, 0xc30c8ea1, 0x5a05df1b, 0x2d02ef8d
    ]) ;

    static readonly K256 = Object.freeze([
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ]) ;

    static readonly K512 = Object.freeze([
        0x428a2f98d728ae22n, 0x7137449123ef65cdn, 0xb5c0fbcfec4d3b2fn, 0xe9b5dba58189dbbcn,
        0x3956c25bf348b538n, 0x59f111f1b605d019n, 0x923f82a4af194f9bn, 0xab1c5ed5da6d8118n,
        0xd807aa98a3030242n, 0x12835b0145706fben, 0x243185be4ee4b28cn, 0x550c7dc3d5ffb4e2n,
        0x72be5d74f27b896fn, 0x80deb1fe3b1696b1n, 0x9bdc06a725c71235n, 0xc19bf174cf692694n,
        0xe49b69c19ef14ad2n, 0xefbe4786384f25e3n, 0x0fc19dc68b8cd5b5n, 0x240ca1cc77ac9c65n,
        0x2de92c6f592b0275n, 0x4a7484aa6ea6e483n, 0x5cb0a9dcbd41fbd4n, 0x76f988da831153b5n,
        0x983e5152ee66dfabn, 0xa831c66d2db43210n, 0xb00327c898fb213fn, 0xbf597fc7beef0ee4n,
        0xc6e00bf33da88fc2n, 0xd5a79147930aa725n, 0x06ca6351e003826fn, 0x142929670a0e6e70n,
        0x27b70a8546d22ffcn, 0x2e1b21385c26c926n, 0x4d2c6dfc5ac42aedn, 0x53380d139d95b3dfn,
        0x650a73548baf63den, 0x766a0abb3c77b2a8n, 0x81c2c92e47edaee6n, 0x92722c851482353bn,
        0xa2bfe8a14cf10364n, 0xa81a664bbc423001n, 0xc24b8b70d0f89791n, 0xc76c51a30654be30n,
        0xd192e819d6ef5218n, 0xd69906245565a910n, 0xf40e35855771202an, 0x106aa07032bbd1b8n,
        0x19a4c116b8d2d0c8n, 0x1e376c085141ab53n, 0x2748774cdf8eeb99n, 0x34b0bcb5e19b48a8n,
        0x391c0cb3c5c95a63n, 0x4ed8aa4ae3418acbn, 0x5b9cca4f7763e373n, 0x682e6ff3d6b2b8a3n,
        0x748f82ee5defb2fcn, 0x78a5636f43172f60n, 0x84c87814a1f0ab72n, 0x8cc702081a6439ecn,
        0x90befffa23631e28n, 0xa4506cebde82bde9n, 0xbef9a3f7b2c67915n, 0xc67178f2e372532bn,
        0xca273eceea26619cn, 0xd186b8c721c0c207n, 0xeada7dd6cde0eb1en, 0xf57d4f7fee6ed178n,
        0x06f067aa72176fban, 0x0a637dc5a2c898a6n, 0x113f9804bef90daen, 0x1b710b35131c471bn,
        0x28db77f523047d84n, 0x32caab7b40c72493n, 0x3c9ebe0a15c9bebcn, 0x431d67c49c100d4cn,
        0x4cc5d4becb3e42b6n, 0x597f299cfc657e2an, 0x5fcb6fab3ad6faecn, 0x6c44198c4a475817n
    ]) ;

    static readonly HSHA1 = Object.freeze([0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0]) ;
    static readonly HSHA224 = Object.freeze([0xc1059ed8, 0x367cd507, 0x3070dd17, 0xf70e5939, 0xffc00b31, 0x68581511, 0x64f98fa7, 0xbefa4fa4]) ;
    static readonly HSHA256 = Object.freeze([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]) ;
    static readonly HSHA384 = Object.freeze([0xcbbb9d5dc1059ed8n, 0x629a292a367cd507n, 0x9159015a3070dd17n, 0x152fecd8f70e5939n,
                               0x67332667ffc00b31n, 0x8eb44a8768581511n, 0xdb0c2e0d64f98fa7n, 0x47b5481dbefa4fa4n]) ; 
    static readonly HSHA512 = Object.freeze([0x6a09e667f3bcc908n, 0xbb67ae8584caa73bn, 0x3c6ef372fe94f82bn, 0xa54ff53a5f1d36f1n,
                               0x510e527fade682d1n, 0x9b05688c2b3e6c1fn, 0x1f83d9abfb41bd6bn, 0x5be0cd19137e2179n]) ;

    // fallback-only path (no native createHash available): the message is read in place, only its last
    // bytes are copied with the padding (0x80 byte, zeros and 64-bit big-endian bit length) in a 1 or 2
    // blocks buffer. Returns the hash as 5 big-endian 32-bit signed words.
    private static _sha1(data:Nullable<Uint8Array>):Int32Array {
        const h = _HSHA1.slice() ;
        const len = $length(data) ;
        const full = len - (len & 63) ;
        for (let o = 0 ; o < full ; o += 64) { _sha1Block(h, data!, o) ; }
        const end = _padLastBlocks(data, len, full) ;
        _sha1Block(h, _PAD, 0) ;
        if (end === 128) { _sha1Block(h, _PAD, 64) ; }
        return h ;
    }

    // fallback-only path (no native createHash available): the message is read in place, only its last
    // bytes are copied with the padding (0x80 byte, zeros and 64-bit big-endian bit length) in a 1 or 2
    // blocks buffer. Returns the hash as big-endian 32-bit signed words (7 for SHA-224, 8 for SHA-256).
    private static _sha256(data:Nullable<Uint8Array>, is224:boolean):Int32Array {
        const h = (is224 ? _HSHA224 : _HSHA256).slice() ;
        const len = $length(data) ;
        const full = len - (len & 63) ;
        for (let o = 0 ; o < full ; o += 64) { _sha256Block(h, data!, o) ; }

        const end = _padLastBlocks(data, len, full) ;
        _sha256Block(h, _PAD, 0) ;
        if (end === 128) { _sha256Block(h, _PAD, 64) ; }
        return is224 ? h.subarray(0, 7) : h ;
    }
    
    // fallback-only path (no native createHash available) : 64-bit words are
    // represented as pairs of signed 32-bit integers (hi, lo) and every
    // rotation/shift/addition is done inline with int32 Number ops (no BigInt,
    // no helper function, no module-level temporary). See _sha512Schedule()
    // and _sha512Block() below. Returns the hash as big-endian 32-bit words
    // (hi0, lo0, hi1, lo1...), 12 for SHA-384, 16 for SHA-512.
    private static _sha512(data:Nullable<Uint8Array>, is384:boolean):Int32Array {
        const state = (is384 ? HSHA384HL : HSHA512HL).slice() ;
        const message = _padSHA512(data) ;
        for (let i = 0 ; i < message.length ; i += 128) {
            _sha512Schedule(message, i) ;
            _sha512Block(state) ;
        }
        return is384 ? state.subarray(0, 12) : state ;
    }

    public static _crc(src: Uint8Array, crc:number, table:ArrayLike<number>, andValue:number):number
    {
        for (let i = 0, len = src.length; i < len; i++) {
            crc = ((crc >> 8) & andValue) ^ table[(crc ^ src[i]) & 0xff] ;
        }
        return crc ;
    }

}



// big-endian 32-bit words (signed or not) to an hexa string / bytes
function _stringFromInt32s(hash:Int32Array):string {
    let s = '' ;
    for (const v of hash) { s += (v >>> 0).toString(16).padStart(8, '0') ; }
    return s ;
}

function _Uint8ArrayFromInt32s(hash:Int32Array):Uint8Array {
    const array = new Uint8Array(hash.length*4) ;
    for (let i = 0, j = 0 ; i < hash.length ; i++) {
        const w = hash[i] ;
        array[j++] = w >>> 24 ;
        array[j++] = (w >>> 16) & 0xff ;
        array[j++] = (w >>> 8) & 0xff ;
        array[j++] = w & 0xff ;
    }
    return array ;
}


function _padSHA512(data:Nullable<Uint8Array>) {
    const len = $length(data) ;
    const bitLen = len * 8 ;
    const blockSize = 128;

    const totalBeforePadding = len + 1 + 16;
    const paddingLength = (blockSize - (totalBeforePadding % blockSize)) % blockSize;
    const finalLength = len + 1 + paddingLength + 16;

    const padded = new Uint8Array(finalLength) ;
    if (len && $ok(data)) { padded.set(data!, 0) ; }
    padded[len] = 0x80;

    // 128-bit big-endian bit length: the 64 high bits stay at 0 (new Uint8Array)
    const view = new DataView(padded.buffer) ;
    view.setUint32(finalLength - 8, Math.floor(bitLen / 0x100000000), false) ;
    view.setUint32(finalLength - 4, bitLen >>> 0, false) ;

    return padded ;
}

// the last bytes of data (from full to len) with the SHA-1 / SHA-256 padding (0x80 byte, zeros and 64-bit
// big-endian bit length) in the shared _PAD buffer. Returns the end of the padded blocks (64 or 128)
function _padLastBlocks(data:Nullable<Uint8Array>, len:number, full:number):number {
    const p = _PAD ;
    const rest = len - full ;
    p.fill(0) ;
    for (let i = 0 ; i < rest ; i++) { p[i] = data![full + i] ; }
    p[rest] = 0x80 ;
    const end = rest < 56 ? 64 : 128 ;
    const bitLen = len * 8 ;
    _setUint32BE(p, end - 8, Math.floor(bitLen / 0x100000000)) ;
    _setUint32BE(p, end - 4, bitLen) ;
    return end ;
}

// one SHA-1 block of m at offset o added to the state h. All the arithmetic is done on int32 values
// (| 0, never >>> 0, which would give doubles above 2^31), the working variables are locals, the
// rotations are written inline and the 80 rounds are 4 loops of 20 rounds (no test of the round number)
function _sha1Block(h:Int32Array, m:Uint8Array, o:number):void {
    const w = _W1 ;
    for (let j = 0 ; j < 16 ; j++, o += 4) { w[j] = (m[o] << 24) | (m[o+1] << 16) | (m[o+2] << 8) | m[o+3] ; }
    for (let j = 16 ; j < 80 ; j++) { const x = w[j-3] ^ w[j-8] ^ w[j-14] ^ w[j-16] ; w[j] = (x << 1) | (x >>> 31) ; }
    let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], t = 0 ;
    for (let j = 0 ; j < 20 ; j++) {   // Ch(b, c, d)
        t = (((a << 5) | (a >>> 27)) + (d ^ (b & (c ^ d))) + e + 0x5A827999 + w[j]) | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-1, not a truncation
        e = d ; d = c ; c = (b << 30) | (b >>> 2) ; b = a ; a = t ;
    }
    for (let j = 20 ; j < 40 ; j++) {   // Parity(b, c, d)
        t = (((a << 5) | (a >>> 27)) + (b ^ c ^ d) + e + 0x6ED9EBA1 + w[j]) | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-1, not a truncation
        e = d ; d = c ; c = (b << 30) | (b >>> 2) ; b = a ; a = t ;
    }
    for (let j = 40 ; j < 60 ; j++) {   // Maj(b, c, d)
        t = (((a << 5) | (a >>> 27)) + ((b & c) | (d & (b | c))) + e + _K1_3 + w[j]) | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-1, not a truncation
        e = d ; d = c ; c = (b << 30) | (b >>> 2) ; b = a ; a = t ;
    }
    for (let j = 60 ; j < 80 ; j++) {   // Parity(b, c, d)
        t = (((a << 5) | (a >>> 27)) + (b ^ c ^ d) + e + _K1_4 + w[j]) | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-1, not a truncation
        e = d ; d = c ; c = (b << 30) | (b >>> 2) ; b = a ; a = t ;
    }
    h[0] = (h[0] + a) | 0 ; h[1] = (h[1] + b) | 0 ; h[2] = (h[2] + c) | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-1, not a truncation
    h[3] = (h[3] + d) | 0 ; h[4] = (h[4] + e) | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-1, not a truncation
}

// one SHA-256 block of m at offset o added to the state h. All the arithmetic is done on int32 values
// (| 0, never >>> 0, which would give doubles above 2^31), the working variables are locals and the
// rotations are written inline
function _sha256Block(h:Int32Array, m:Uint8Array, o:number):void {
    const w = _W256, k = _K256 ;
    for (let j = 0 ; j < 16 ; j++, o += 4) { w[j] = (m[o] << 24) | (m[o+1] << 16) | (m[o+2] << 8) | m[o+3] ; }
    for (let j = 16 ; j < 64 ; j++) {
        const x = w[j-15], y = w[j-2] ;
        const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3) ;
        const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10) ;
        w[j] = (w[j-16] + s0 + w[j-7] + s1) | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-256, not a truncation
    }
    let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7] ;
    for (let j = 0 ; j < 64 ; j++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7)) ;
        const t1 = (hh + S1 + ((e & f) ^ (~e & g)) + k[j] + w[j]) | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-256, not a truncation
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10)) ;
        const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-256, not a truncation
        hh = g ; g = f ; f = e ; e = (d + t1) | 0 ; d = c ; c = b ; b = a ; a = (t1 + t2) | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-256, not a truncation
    }
    h[0] = (h[0] + a) | 0 ; h[1] = (h[1] + b) | 0 ; h[2] = (h[2] + c) | 0 ; h[3] = (h[3] + d) | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-256, not a truncation
    h[4] = (h[4] + e) | 0 ; h[5] = (h[5] + f) | 0 ; h[6] = (h[6] + g) | 0 ; h[7] = (h[7] + hh) | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-256, not a truncation
}

function _setUint32BE(p:Uint8Array, o:number, v:number):void {
    p[o] = v >>> 24 ; p[o+1] = v >>> 16 ; p[o+2] = v >>> 8 ; p[o+3] = v ;
}

// --- SHA-1 / SHA-256 fallback : message schedule buffers, module-scoped and
// reused across blocks and calls instead of reallocated per 64-byte block.
// Single-threaded, no reentrancy (each call runs to completion synchronously,
// and every index is overwritten before being read on each pass).
const _W1   = new Int32Array(80) ;
const _W256 = new Int32Array(64) ;
const _PAD  = new Uint8Array(128) ;  // the last 1 or 2 padded blocks of _sha1() and _sha256() (see _padLastBlocks())
// the round constants of SHA-1 above 2^31, as int32 values (the sums of _sha1Block() are taken modulo 2^32)
const _K1_3 = Math.trunc(0x8F1BBCDC) ;
const _K1_4 = Math.trunc(0xCA62C1D6) ;

// --- SHA-384 / SHA-512 fallback : 64-bit words as (hi, lo) pairs of signed
// 32-bit integers, all arithmetic done with int32 Number ops (no BigInt). K512/HSHA384/
// HSHA512 stay as the bigint literals above (human-checkable against the spec,
// split into hi/lo only once, here, at module load) ; the per-round hot path
// below never touches a BigInt.
// returns the interleaved (hi0, lo0, hi1, lo1...) 32-bit words
function _splitToHiLo(values:readonly bigint[]):Int32Array {
    const words = new Int32Array(values.length * 2) ;
    for (let i = 0 ; i < values.length ; i++) {
        words[2*i] = Number((values[i] >> 32n) & 0xffffffffn) ;
        words[2*i+1] = Number(values[i] & 0xffffffffn) ;
    }
    return words ;
}

const K512HL = _splitToHiLo(TSCrypto.K512) ;

// private unfrozen copies of the public frozen tables used by the hot loops: V8 stores the
// elements of a frozen array of doubles (values >= 2^31) as boxed numbers, which halves the speed
const _K256 = Int32Array.from(TSCrypto.K256) ;   // int32 words: the sums of _sha256Block() are taken modulo 2^32 (| 0)
const _CRC16Table = Uint32Array.from(TSCrypto.TSCRC16ARCTable) ;
const _CRC32Table = Uint32Array.from(TSCrypto.TSCRC32Table) ;
// initial hash values, copied with slice() (Array.from() or a spread of a frozen array would keep boxed elements)
const _HSHA1 = Int32Array.from(TSCrypto.HSHA1) ;   // int32 words (see _sha1Block())
const _HSHA224 = Int32Array.from(TSCrypto.HSHA224) ;  // int32 words (see _sha256Block())
const _HSHA256 = Int32Array.from(TSCrypto.HSHA256) ;
const HSHA384HL = _splitToHiLo(TSCrypto.HSHA384) ;
const HSHA512HL = _splitToHiLo(TSCrypto.HSHA512) ;

// message schedule for _sha512() : same reuse rationale as _W1/_W256 above,
// interleaved (hi, lo) 32-bit words.
const _W512 = new Int32Array(160) ;

// 2**32: the sum of up to five unsigned 32-bit lo halves is exact as a Number
// (< 2**35) and its carry is (sum / _2P32) | 0
const _2P32 = 0x100000000 ;

// the 64-bit rotations below are written for each fixed count n (< 32 on the
// halves, or 64-n swapped halves for n > 32), all in int32
function _sha512Schedule(m:Uint8Array, o:number):void {
    const w = _W512 ;
    for (let j = 0 ; j < 32 ; j++, o += 4) {
        w[j] = (m[o] << 24) | (m[o+1] << 16) | (m[o+2] << 8) | m[o+3] ;
    }
    for (let j = 32 ; j < 160 ; j += 2) {
        // s0 = rotr1 ^ rotr8 ^ shr7 of w[t-15]
        const xh = w[j-30], xl = w[j-29] ;
        const s0h = ((xh >>> 1) | (xl << 31)) ^ ((xh >>> 8) | (xl << 24)) ^ (xh >>> 7) ;
        const s0l = ((xl >>> 1) | (xh << 31)) ^ ((xl >>> 8) | (xh << 24)) ^ ((xl >>> 7) | (xh << 25)) ;
        // s1 = rotr19 ^ rotr61 ^ shr6 of w[t-2]
        const yh = w[j-4], yl = w[j-3] ;
        const s1h = ((yh >>> 19) | (yl << 13)) ^ ((yl >>> 29) | (yh << 3)) ^ (yh >>> 6) ;
        const s1l = ((yl >>> 19) | (yh << 13)) ^ ((yh >>> 29) | (yl << 3)) ^ ((yl >>> 6) | (yh << 26)) ;
        // w[t] = w[t-16] + s0 + w[t-7] + s1
        const l = (w[j-31] >>> 0) + (s0l >>> 0) + (w[j-13] >>> 0) + (s1l >>> 0) ;
        w[j] = (w[j-32] + s0h + w[j-14] + s1h + ((l / _2P32) | 0)) | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-512, not a truncation
        w[j+1] = l | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-512, not a truncation
    }
}

// the 80 rounds on one block, with the 8 64-bit state words as 16 int32 locals
function _sha512Block(st:Int32Array):void {
    const w = _W512, k = K512HL ;
    let ah = st[0], al = st[1], bh = st[2], bl = st[3], ch = st[4], cl = st[5], dh = st[6], dl = st[7],
        eh = st[8], el = st[9], fh = st[10], fl = st[11], gh = st[12], gl = st[13], hh = st[14], hl = st[15] ;
    for (let j = 0 ; j < 160 ; j += 2) {
        // S1 = rotr14 ^ rotr18 ^ rotr41 of e, ch = (e & f) ^ (~e & g)
        const S1h = ((eh >>> 14) | (el << 18)) ^ ((eh >>> 18) | (el << 14)) ^ ((el >>> 9) | (eh << 23)) ;
        const S1l = ((el >>> 14) | (eh << 18)) ^ ((el >>> 18) | (eh << 14)) ^ ((eh >>> 9) | (el << 23)) ;
        // T1 = h + S1 + ch + k[t] + w[t]
        const t1 = (hl >>> 0) + (S1l >>> 0) + (((el & fl) ^ (~el & gl)) >>> 0) + (k[j+1] >>> 0) + (w[j+1] >>> 0) ;
        const T1h = (hh + S1h + ((eh & fh) ^ (~eh & gh)) + k[j] + w[j] + ((t1 / _2P32) | 0)) | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-512, not a truncation
        const T1l = t1 | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-512, not a truncation
        // S0 = rotr28 ^ rotr34 ^ rotr39 of a, maj = (a & b) ^ (a & c) ^ (b & c), T2 = S0 + maj
        const S0h = ((ah >>> 28) | (al << 4)) ^ ((al >>> 2) | (ah << 30)) ^ ((al >>> 7) | (ah << 25)) ;
        const S0l = ((al >>> 28) | (ah << 4)) ^ ((ah >>> 2) | (al << 30)) ^ ((ah >>> 7) | (al << 25)) ;
        const t2 = (S0l >>> 0) + (((al & bl) ^ (al & cl) ^ (bl & cl)) >>> 0) ;
        const T2h = (S0h + ((ah & bh) ^ (ah & ch) ^ (bh & ch)) + ((t2 / _2P32) | 0)) | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-512, not a truncation
        hh = gh ; hl = gl ;
        gh = fh ; gl = fl ;
        fh = eh ; fl = el ;
        const e = (dl >>> 0) + (T1l >>> 0) ;   // e = d + T1
        eh = (dh + T1h + ((e / _2P32) | 0)) | 0 ; el = e | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-512, not a truncation
        dh = ch ; dl = cl ;
        ch = bh ; cl = bl ;
        bh = ah ; bl = al ;
        const a = (T1l >>> 0) + (t2 >>> 0) ;   // a = T1 + T2
        ah = (T1h + T2h + ((a / _2P32) | 0)) | 0 ; al = a | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-512, not a truncation
    }
    _sha512Add(st, 0, ah, al) ; _sha512Add(st, 2, bh, bl) ; _sha512Add(st, 4, ch, cl) ; _sha512Add(st, 6, dh, dl) ;
    _sha512Add(st, 8, eh, el) ; _sha512Add(st, 10, fh, fl) ; _sha512Add(st, 12, gh, gl) ; _sha512Add(st, 14, hh, hl) ;
}

// st[i..i+1] += (h, l) mod 2**64
function _sha512Add(st:Int32Array, i:number, h:number, l:number):void {
    const s = (st[i+1] >>> 0) + (l >>> 0) ;
    st[i] = (st[i] + h + ((s / _2P32) | 0)) | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-512, not a truncation
    st[i+1] = s | 0 ; // NOSONAR: '| 0' is the int32 wraparound (mod 2^32) of SHA-512, not a truncation
}

// --- SHA-3 (FIPS 202) : Keccak-f[1600] permutation and sponge. The state is
// made of 25 lanes of 64 bits, each one stored as 2 signed 32-bit words
// (low word at index 2*i, high word at 2*i+1: the lanes are little-endian),
// so that all the arithmetic is done with int32 Number ops (no BigInt, and no
// unsigned words, which V8 handles as doubles above 2^31). The lane of column x
// and row y is the lane x + 5*y. The state and the work buffers are module-scoped
// and reused across blocks and calls (same rationale as _W1/_W256/_W512 above).
const _KS = new Int32Array(50) ;    // sponge state
const _KT = new Int32Array(50) ;    // the state after the rho and pi steps
const _KB = new Uint8Array(200) ;   // last (padded) block

// round constants (iota), as low and high 32-bit words
const _KRCL = Int32Array.from([
    0x00000001, 0x00008082, 0x0000808a, 0x80008000, 0x0000808b, 0x80000001, 0x80008081, 0x00008009,
    0x0000008a, 0x00000088, 0x80008009, 0x8000000a, 0x8000808b, 0x0000008b, 0x00008089, 0x00008003,
    0x00008002, 0x00000080, 0x0000800a, 0x8000000a, 0x80008081, 0x00008080, 0x80000001, 0x80008008
]) ;
const _KRCH = Int32Array.from([
    0x00000000, 0x00000000, 0x80000000, 0x80000000, 0x00000000, 0x00000000, 0x80000000, 0x80000000,
    0x00000000, 0x00000000, 0x00000000, 0x00000000, 0x00000000, 0x80000000, 0x80000000, 0x80000000,
    0x80000000, 0x80000000, 0x00000000, 0x80000000, 0x80000000, 0x80000000, 0x00000000, 0x80000000
]) ;

// rho offsets of the lanes x + 5*y (FIPS 202, table 2)
const _KROT = Uint8Array.from([0, 1, 62, 28, 27, 36, 44, 6, 55, 20, 3, 10, 43, 25, 39, 41, 45, 15, 21, 8, 18, 2, 61, 56, 14]) ;
// pi: the lane (x, y) goes to (y, 2x + 3y): _KDST[x + 5*y] is the index of its first word in _KT
const _KDST = new Uint8Array(25) ;
for (let x = 0 ; x < 5 ; x++) { for (let y = 0 ; y < 5 ; y++) { _KDST[x + 5*y] = 2 * (y + 5 * ((2*x + 3*y) % 5)) ; } }

const _HEXBYTES = Array.from({ length:256 }, (_, i) => i.toString(16).padStart(2, '0')) ;

// big-endian 32-bit words (signed or not) to an hexa string, by table
function _hexFromInt32s(words:Int32Array):string {
    let ret = '' ;
    for (const v of words) {
        ret += _HEXBYTES[v >>> 24] + _HEXBYTES[(v >>> 16) & 0xff] + _HEXBYTES[(v >>> 8) & 0xff] + _HEXBYTES[v & 0xff] ;
    }
    return ret ;
}

function _hexFromBytes(bytes:Uint8Array):string {
    let ret = '' ;
    for (const b of bytes) { ret += _HEXBYTES[b] ; }
    return ret ;
}

// SHA-3 sponge: rate is the block size in bytes (144, 136, 104 or 72), outlen the digest length (<= rate)
function _keccak(data:Nullable<Uint8Array>, rate:number, outlen:number):Uint8Array {
    const s = _KS ;
    s.fill(0) ;
    const len = $length(data) ;
    const full = len - (len % rate) ;
    for (let o = 0 ; o < full ; o += rate) {
        _keccakAbsorb(s, data!, o, rate) ;
        _keccakF1600(s) ;
    }
    // SHA-3 padding: the domain bits 01, then the pad10*1 rule
    const last = _KB ;
    last.fill(0) ;
    if (len > full) { last.set(data!.subarray(full, len)) ; }
    last[len - full] ^= 0x06 ;
    last[rate - 1] ^= 0x80 ;
    _keccakAbsorb(s, last, 0, rate) ;
    _keccakF1600(s) ;
    return _keccakSqueeze(s, outlen) ;
}

function _keccakAbsorb(s:Int32Array, d:Uint8Array, offset:number, rate:number):void {
    const n = rate >> 2 ;
    for (let i = 0, o = offset ; i < n ; i++, o += 4) {
        s[i] ^= d[o] | (d[o+1] << 8) | (d[o+2] << 16) | (d[o+3] << 24) ;
    }
}

function _keccakSqueeze(s:Int32Array, outlen:number):Uint8Array {
    const ret = new Uint8Array(outlen) ;
    for (let i = 0 ; i < outlen ; i++) { ret[i] = s[i >> 2] >>> ((i & 3) << 3) ; }
    return ret ;
}

function _keccakF1600(s:Int32Array):void {
    const t = _KT ;
    for (let r = 0 ; r < 24 ; r++) {
        // theta: the parity C[x] of each column (low and high words), then A[x, y] ^= C[x-1] ^ rotl(C[x+1], 1)
        const c0 = s[0] ^ s[10] ^ s[20] ^ s[30] ^ s[40], c1 = s[1] ^ s[11] ^ s[21] ^ s[31] ^ s[41] ;
        const c2 = s[2] ^ s[12] ^ s[22] ^ s[32] ^ s[42], c3 = s[3] ^ s[13] ^ s[23] ^ s[33] ^ s[43] ;
        const c4 = s[4] ^ s[14] ^ s[24] ^ s[34] ^ s[44], c5 = s[5] ^ s[15] ^ s[25] ^ s[35] ^ s[45] ;
        const c6 = s[6] ^ s[16] ^ s[26] ^ s[36] ^ s[46], c7 = s[7] ^ s[17] ^ s[27] ^ s[37] ^ s[47] ;
        const c8 = s[8] ^ s[18] ^ s[28] ^ s[38] ^ s[48], c9 = s[9] ^ s[19] ^ s[29] ^ s[39] ^ s[49] ;
        // D[x] for each column x (words 2x and 2x+1), from C[x-1] and C[x+1] rotated left by 1 bit
        let dl = c8 ^ ((c2 << 1) | (c3 >>> 31)), dh = c9 ^ ((c3 << 1) | (c2 >>> 31)) ;
        s[0] ^= dl ; s[1] ^= dh ; s[10] ^= dl ; s[11] ^= dh ; s[20] ^= dl ; s[21] ^= dh ; s[30] ^= dl ; s[31] ^= dh ; s[40] ^= dl ; s[41] ^= dh ;
        dl = c0 ^ ((c4 << 1) | (c5 >>> 31)) ; dh = c1 ^ ((c5 << 1) | (c4 >>> 31)) ;
        s[2] ^= dl ; s[3] ^= dh ; s[12] ^= dl ; s[13] ^= dh ; s[22] ^= dl ; s[23] ^= dh ; s[32] ^= dl ; s[33] ^= dh ; s[42] ^= dl ; s[43] ^= dh ;
        dl = c2 ^ ((c6 << 1) | (c7 >>> 31)) ; dh = c3 ^ ((c7 << 1) | (c6 >>> 31)) ;
        s[4] ^= dl ; s[5] ^= dh ; s[14] ^= dl ; s[15] ^= dh ; s[24] ^= dl ; s[25] ^= dh ; s[34] ^= dl ; s[35] ^= dh ; s[44] ^= dl ; s[45] ^= dh ;
        dl = c4 ^ ((c8 << 1) | (c9 >>> 31)) ; dh = c5 ^ ((c9 << 1) | (c8 >>> 31)) ;
        s[6] ^= dl ; s[7] ^= dh ; s[16] ^= dl ; s[17] ^= dh ; s[26] ^= dl ; s[27] ^= dh ; s[36] ^= dl ; s[37] ^= dh ; s[46] ^= dl ; s[47] ^= dh ;
        dl = c6 ^ ((c0 << 1) | (c1 >>> 31)) ; dh = c7 ^ ((c1 << 1) | (c0 >>> 31)) ;
        s[8] ^= dl ; s[9] ^= dh ; s[18] ^= dl ; s[19] ^= dh ; s[28] ^= dl ; s[29] ^= dh ; s[38] ^= dl ; s[39] ^= dh ; s[48] ^= dl ; s[49] ^= dh ;

        // rho and pi: each lane rotated by its offset (0 for the lane 0, never 32) and moved to its new place
        for (let i = 0 ; i < 25 ; i++) {
            const l = s[2*i], h = s[2*i+1], n = _KROT[i], d = _KDST[i] ;
            if (n === 0) { t[d] = l ; t[d+1] = h ; }
            else if (n < 32) { t[d] = (l << n) | (h >>> (32 - n)) ; t[d+1] = (h << n) | (l >>> (32 - n)) ; }
            else { const m = n - 32 ; t[d] = (h << m) | (l >>> (32 - m)) ; t[d+1] = (l << m) | (h >>> (32 - m)) ; }
        }

        // chi, row by row: A[x, y] = B[x, y] ^ (~B[x+1, y] & B[x+2, y])
        for (let y = 0 ; y < 50 ; y += 10) {
            const b0 = t[y],   b1 = t[y+1], b2 = t[y+2], b3 = t[y+3], b4 = t[y+4] ;
            const b5 = t[y+5], b6 = t[y+6], b7 = t[y+7], b8 = t[y+8], b9 = t[y+9] ;
            s[y]   = b0 ^ (~b2 & b4) ; s[y+1] = b1 ^ (~b3 & b5) ;
            s[y+2] = b2 ^ (~b4 & b6) ; s[y+3] = b3 ^ (~b5 & b7) ;
            s[y+4] = b4 ^ (~b6 & b8) ; s[y+5] = b5 ^ (~b7 & b9) ;
            s[y+6] = b6 ^ (~b8 & b0) ; s[y+7] = b7 ^ (~b9 & b1) ;
            s[y+8] = b8 ^ (~b0 & b2) ; s[y+9] = b9 ^ (~b1 & b3) ;
        }

        // iota
        s[0] ^= _KRCL[r] ;
        s[1] ^= _KRCH[r] ;
    }
}
