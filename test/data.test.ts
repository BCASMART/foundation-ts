import { $length } from '../src/commons';
import { $randomBytes } from '../src/crypto';
import { $decodeBase64, $encodeBase64, $encodeBase64URL, __pureEncodeBase64, __pureDecodeBase64, $arrayBufferFromBlob, $arrayBufferFromBytes, $arrayFromBytes, $arrayFromDataLike, $arrayBufferFromDataLike, $arrayBufferFromHexaString, $blobFromDataLike, $bufferFromArrayBuffer, $bufferFromBytes, $bytesFromDataLike, $uint8ArrayFromBytes, $uint8ArrayFromBlob, $blobFromBytes, $bufferFromBlob, $decodeBase64URL, $decodeHexa, $dataXOR, $encodeHexa, $uint32ArrayFromDataLike, $uint32ArrayFromUint8Array, $encodeBytesToHexa, $bufferFromHexaString, $uint8ArrayFromHexaString } from '../src/data';
import { TSData } from '../src/tsdata';
import { $charsetFromBytes, TSCharset } from '../src/tscharset';
import { TSTest } from '../src/tstester';
import { TSError } from '../src/tserrors';
import { $bufferFromDataLike, $uint8ArrayFromDataLike, $uint8ArrayFromStringOrDataLike } from '../src/data';
import { TSEndianness } from '../src/types';

export const dataGroups = [
    TSTest.group("Testing simple level data manipulations functions", async (group) => {
        const a = new ArrayBuffer(4);
        const view = new Uint8Array(a);
        view[0] = 65; view[1] = 66; view[2] = 67; view[3] = 68;
        const c = Buffer.from("ABCD") ;
        const b64 = 'JVBERi0xLjQKJcKlwrEKCgoKMSAwIG9iagogIDw8IC9UeXBlIC9DYXRhbG9nCiAgICAgL1BhZ2VzIDIgMCBSCiAgPj4KZW5kb2JqCgoyIDAgb2JqCiAgPDwgL1R5cGUgL1BhZ2VzCiAgICAgL0tpZHMgWzMgMCBSXQogICAgIC9Db3VudCAxCiAgICAgL01lZGlhQm94IFswIDAgMzAwIDE0NF0KICA+PgplbmRvYmoKCjMgMCBvYmoKICA8PCAgL1R5cGUgL1BhZ2UKICAgICAgL1BhcmVudCAyIDAgUgogICAgICAvUmVzb3VyY2VzCiAgICAgICA8PCAvRm9udAogICAgICAgICAgIDw8IC9GMQogICAgICAgICAgICAgICA8PCAvVHlwZSAvRm9udAogICAgICAgICAgICAgICAgICAvU3VidHlwZSAvVHlwZTEKICAgICAgICAgICAgICAgICAgL0Jhc2VGb250IC9UaW1lcy1Sb21hbgogICAgICAgICAgICAgICA+PgogICAgICAgICAgID4+CiAgICAgICA+PgogICAgICAvQ29udGVudHMgNCAwIFIKICA+PgplbmRvYmoKCjQgMCBvYmoKICA8PCAvTGVuZ3RoIDU1ID4+CnN0cmVhbQogIEJUCiAgICAvRjEgMTggVGYKICAgIDAgMCBUZAogICAgKEhlbGxvIFdvcmxkKSBUagogIEVUCmVuZHN0cmVhbQplbmRvYmoKCnhyZWYKMCA1CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAxOCAwMDAwMCBuIAowMDAwMDAwMDc3IDAwMDAwIG4gCjAwMDAwMDAxNzggMDAwMDAgbiAKMDAwMDAwMDQ1NyAwMDAwMCBuIAp0cmFpbGVyCiAgPDwgIC9Sb290IDEgMCBSCiAgICAgIC9TaXplIDUKICA+PgpzdGFydHhyZWYKNTY1CiUlRU9GCg==' ;        
        const u8array = $decodeBase64(b64) ;

        group.unary('x.isGenuineUint8Array() method', async(t) => {
            t.expect0(view.isGenuineUint8Array()).true() ;
            t.expect1(c.isGenuineUint8Array()).false() ;
        }) ;
        group.unary('$bufferFromArrayBuffer() and $arrayBufferFromBytes() functions', async(t) => {
            const b = $bufferFromArrayBuffer(a) ;
            const d = $arrayBufferFromBytes(c) ;
            t.expect0(b).is(c) ;
            t.expect1(d).is(a) ;
        }) ;

        group.unary('$bufferFromBytes(), $uint8ArrayFromBytes(), $arrayFromBytes() functions', async(t) => {
            const buf = $bufferFromBytes(view) ;
            const u8a = $uint8ArrayFromBytes(view, { forceCopy:true }) ;
            const bytes = $arrayFromBytes(view) ;

            t.expect0(buf).is(a) ;
            t.expect1(u8a).is(a) ;
            t.expect2($arrayFromBytes(buf)).is(bytes) ;
            t.expect3($arrayFromBytes(u8a)).is(bytes) ;
            t.expect4(buf.isGenuineUint8Array()).false() ;
            t.expect5(u8a.isGenuineUint8Array()).true() ;
        }) ;

        group.unary("$decodeBase64() and $encodeBase64() functions", async(t) => {
            const utf8String = "âêîôûäëïöüÂÊÎÔÛÄËÏÖÜàèìòùÀÈÌÒÙñÑãÃõÕÁÉÍÓÚáéíóú" ;
            const utf8Str64 = "w6LDqsOuw7TDu8Okw6vDr8O2w7zDgsOKw47DlMObw4TDi8OPw5bDnMOgw6jDrMOyw7nDgMOIw4zDksOZw7HDkcOjw4PDtcOVw4HDicONw5PDmsOhw6nDrcOzw7o=" ;
            const utf8Str64URL = "w6LDqsOuw7TDu8Okw6vDr8O2w7zDgsOKw47DlMObw4TDi8OPw5bDnMOgw6jDrMOyw7nDgMOIw4zDksOZw7HDkcOjw4PDtcOVw4HDicONw5PDmsOhw6nDrcOzw7o" ;
            const uft8Array = TSCharset.utf8Charset().uint8ArrayFromString(utf8String) ;
            t.expect0(u8array).is(Buffer.from(b64, 'base64')) ;
            const b64_2 = $encodeBase64(u8array) ;
            t.expect1(b64_2).is(b64) ;
    
            const str = 'This is a string' ;
            const str64 = $encodeBase64(str) ;
            t.expect2(str64).is(Buffer.from(str, 'binary').toString('base64')) ;
            t.expect3(b64_2.decodeBase64()).is(u8array) ;
            t.expect4(b64_2.decodeBase64().base64String()).is(b64_2) ;
            t.expect5(u8array.base64String().decodeBase64()).is(u8array) ;

            let utf64 = utf8String.base64String() ;
            t.expect6(utf64).isnot(utf8Str64) ;
            utf64 = utf8String.base64String(TSCharset.utf8Charset()) ;
            t.expect7(utf64).is(utf8Str64) ;
            t.expect8($decodeBase64(utf64)).is(uft8Array) ;

            utf64 = utf8String.base64URL() ;
            t.expect9(utf64).isnot(utf8Str64URL) ;
            utf64 = utf8String.base64URL(TSCharset.utf8Charset()) ;
            t.expectA(utf64).is(utf8Str64URL) ;
            const durl64 = $decodeBase64URL(utf64) ;
            t.expectB(TSCharset.utf8Charset().stringFromData(durl64)).is(utf8String) ;
            t.expectC(durl64).is(uft8Array) ;

        }) ;

        group.unary('blob conversion functions', async t => {
            const blob = $blobFromBytes(u8array) ;
            const buf = await $bufferFromBlob(blob) ;
            if (t.expect0(buf).OK()) {
                t.expect1($length(buf)).is($length(blob)) ;
                const b64_2 = $encodeBase64(buf!) ;
                t.expect2(b64_2).is(b64) ; 
            }
        }) ;
        
        group.unary("$uint8ArrayFromHexaString() function", async t => {
            for (let l = 1 ; l < 100 ; l++) {
                const rb = $randomBytes(l) ;
                const su = $encodeBytesToHexa(rb, false) ;
                const sl = $encodeBytesToHexa(rb, true) ;
                const sbu = $uint8ArrayFromHexaString(su, false) ;
                const sbl = $uint8ArrayFromHexaString(sl, false) ;
                const fbu = $uint8ArrayFromHexaString(su, true) ;
                const fbl = $uint8ArrayFromHexaString(sl, true) ;
                t.expect(sbu, `AH${l.fpad2()}-0`).is(rb) ;
                t.expect(sbl, `AH${l.fpad2()}-1`).is(rb) ;
                t.expect(fbu, `AH${l.fpad2()}-2`).is(rb) ;
                t.expect(fbl, `AH${l.fpad2()}-3`).is(rb) ;
            }
        }) ;
        group.unary("$bufferFromHexaString() function", async t => {
            for (let l = 1 ; l < 100 ; l++) {
                const rb = $randomBytes(l) ;
                const su = $encodeBytesToHexa(rb, false) ;
                const sl = $encodeBytesToHexa(rb, true) ;
                const sbu = Buffer.from(su, 'hex') ;
                const sbl = Buffer.from(sl, 'hex') ;
                const fbu = $bufferFromHexaString(su) ;
                const fbl = $bufferFromHexaString(sl) ;
                t.expect(sbu, `BH${l.fpad2()}-0`).is(rb) ;
                t.expect(sbl, `BH${l.fpad2()}-1`).is(rb) ;
                t.expect(fbu, `BH${l.fpad2()}-2`).is(rb) ;
                t.expect(fbl, `BH${l.fpad2()}-3`).is(rb) ;
            }
        }) ;

        group.unary("$uint32ArrayFromUint8Array() function", async(t) => {
            const bytes = [64,65,66,67,31,38,39,37] ;
            const base = Buffer.from(bytes) ;
            const full = Buffer.from([...bytes, 1, 2, 3, 4])
            const bufs  = [base, Buffer.from([...bytes, 1]),          Buffer.from([...bytes, 1, 2]),       Buffer.from([...bytes, 1, 2, 3]),    full] ;
            const pbufs = [base, Buffer.from([...bytes, 1, 0, 0, 0]), Buffer.from([...bytes, 1, 2, 0, 0]), Buffer.from([...bytes, 1, 2, 3, 0]), full] ;
            
            const nb    = [base.readUint32BE(0), base.readUint32BE(4)] ; 
            const refb0 = [nb, nb, nb, nb, [...nb, 0x01020304]] ;
            const refb  = [nb, [...nb, 0x01000000], [...nb, 0x01020000], [...nb, 0x01020300], [...nb, 0x01020304]] ;
            const nl    = [base.readUint32LE(0), base.readUint32LE(4)] ; 
            const refl0 = [nl, nl, nl, nl, [...nl, 0x04030201]] ;
            const refl  = [nl, [...nl, 0x00000001], [...nl, 0x00000201], [...nl, 0x00030201], [...nl, 0x04030201]] ;

            for (let i = 0 ; i < 5 ; i++) {
                const A = $uint32ArrayFromUint8Array(bufs[i], TSEndianness.BE, true) ;
                const B =  $uint32ArrayFromUint8Array(pbufs[i], TSEndianness.BE, true) ;
                t.expect(A, `EBQ${i}`).is(B) ;
                t.expect(A, `RBQ${i}`).is(refb[i]) ;

                const C = $uint32ArrayFromUint8Array(bufs[i], TSEndianness.BE, false) ;
                const D = $uint32ArrayFromUint8Array(bufs[i]) ;
                t.expect(C, `BBQ${i}`).is(refb0[i]) ;
                t.expect(C, `CBQ${i}`).is(D) ;

                const X = $uint32ArrayFromUint8Array(bufs[i], TSEndianness.LE, true) ;
                const Y =  $uint32ArrayFromUint8Array(pbufs[i], TSEndianness.LE, true) ;
                t.expect(X, `ELQ${i}`).is(Y) ;
                t.expect(X, `RLQ${i}`).is(refl[i]) ;

                const Z = $uint32ArrayFromUint8Array(bufs[i], TSEndianness.LE, false) ;
                t.expect(Z, `BLQ${i}`).is(refl0[i]) ;
            }
        }) ;

        group.unary("hexa string parsing edge cases", async(t) => {
            t.expect0($bufferFromHexaString("DEADBEEF")).is(Buffer.from([0xDE, 0xAD, 0xBE, 0xEF])) ;
            t.expect1($bufferFromHexaString("deadbeef")).is(Buffer.from([0xDE, 0xAD, 0xBE, 0xEF])) ;
            t.expect2($bufferFromHexaString("")).is(Buffer.alloc(0)) ;    // empty string -> empty buffer
            t.expect3($bufferFromHexaString(undefined)).undef() ;
            t.expect4($bufferFromHexaString(null)).null() ;
            t.expect5($bufferFromHexaString("abc")).null() ;             // odd length
            t.expect6($bufferFromHexaString("xyzw")).null() ;           // non-hex chars
            t.expect7($bufferFromHexaString("0xDEAD")).null() ;         // no 0x prefix accepted
            t.expect8($bufferFromHexaString("DE AD")).null() ;          // no white space between the digits
            t.expect9($uint8ArrayFromHexaString("nothex")).null() ;
            t.expectA($arrayBufferFromHexaString("41424344")).is($arrayBufferFromBytes(Buffer.from("ABCD"))) ;
            t.expectB($arrayBufferFromHexaString("zz")).null() ;
            // $encodeHexa round-trips, case controlled by the flag
            t.expectC($encodeHexa(Buffer.from([0x0A, 0xFF, 0x10]))).is("0AFF10") ;
            t.expectD($encodeHexa(Buffer.from([0x0A, 0xFF, 0x10]), true)).is("0aff10") ;
            t.expectE($decodeHexa($encodeHexa(Buffer.from("round-trip me")))).is(Buffer.from("round-trip me")) ;
            t.expectF(() => $decodeHexa("nothex")).toThrow() ;
            // a valid beginning, a non ASCII digit (or a surrogate) or an odd length: null for each function
            t.expectG([$bufferFromHexaString("41zz42"), $bufferFromHexaString("41\u00E92"), $uint8ArrayFromHexaString("41\uD83D\uDE00", true), $arrayBufferFromHexaString("414")]).is([null, null, null, null]) ;
            t.expectH(() => $decodeHexa("414")).toThrow('$decodeHexa()') ;
            const long = '41'.repeat(100) ; // 200 digits: the native codec under Node, with a non latin1 character read as its low byte ('1')
            t.expectI([$bufferFromHexaString(long + 'zz'), $bufferFromHexaString(long + '4\u0131'), $bufferFromHexaString(long + '\u00E91'), $bufferFromHexaString(long + '4')]).is([null, null, null, null]) ;
            t.expectJ($bufferFromHexaString(long + 'aF')).is(Buffer.from(long + 'af', 'hex')) ;
            // the white spaces (space, tab, CR, LF) at the start and at the end are ignored, not the inner ones (1.8.15)
            const AB = Buffer.from('AB') ;
            for (const s of [' 4142', '4142 ', '\t4142\r\n']) {
                const all = [$bufferFromHexaString(s), $decodeHexa(s), $uint8ArrayFromHexaString(s), $uint8ArrayFromHexaString(s, true), $arrayBufferFromHexaString(s)] ;
                t.expect(all.map(b => Buffer.from(b as Uint8Array)), JSON.stringify(s)).is([AB, AB, AB, AB, AB]) ;
            }
            t.expectK([$uint8ArrayFromHexaString('41 42'), $arrayBufferFromHexaString('41\n42'), $bufferFromHexaString(long + ' 414')]).is([null, null, null]) ;
            t.expectL(() => $decodeHexa('41 42')).toThrow('$decodeHexa()') ;
            t.expectM([$bufferFromHexaString(' \t\r\n'), $decodeHexa('  '), Buffer.from($uint8ArrayFromHexaString('  ')!)]).is([Buffer.alloc(0), Buffer.alloc(0), Buffer.alloc(0)]) ; // like ''
            t.expectN($bufferFromHexaString('\n ' + long + 'aF\r\n')).is(Buffer.from(long + 'af', 'hex')) ; // native codec under Node
        }) ;

        group.unary("$dataXOR() function", async(t) => {
            const a = Buffer.from([0xFF, 0x0F, 0xAA, 0x55]) ;
            const key = Buffer.from([0x0F, 0xF0, 0xAA, 0x55]) ;
            t.expect0($dataXOR(a, key)).is(Buffer.from([0xF0, 0xFF, 0x00, 0x00])) ;
            // XOR is its own inverse
            t.expect1($dataXOR($dataXOR(a, key), key)).is(a) ;
            // mismatched lengths: result length is max(), the longer tail passes through unchanged
            t.expect2($dataXOR(Buffer.from([0xFF, 0xAA, 0x0F]), Buffer.from([0x0F]))).is(Buffer.from([0xF0, 0xAA, 0x0F])) ;
            t.expect3($dataXOR(Buffer.from([0x0F]), Buffer.from([0xFF, 0xAA, 0x0F]))).is(Buffer.from([0xF0, 0xAA, 0x0F])) ;
            t.expect4($dataXOR(Buffer.alloc(0), Buffer.alloc(0)).length).is(0) ;
            t.expect5($dataXOR(new Uint8Array([1, 2]), Buffer.from([3, 4]))).is(Buffer.from([2, 6])) ;
        }) ;

        group.unary("charset detection ($charsetFromBytes / TSCharset.isUTF8Charset / charsetFromDataLike)", async(t) => {
            const utf8   = TSCharset.utf8Charset() ;
            const asciiBytes = Buffer.from("plain ascii text") ;
            const utf8Bytes  = utf8.uint8ArrayFromString("café €uro — déjà") ;
            const latin1Bytes = Buffer.from([0x41, 0xE9, 0xE8, 0xEA]) ;      // "Aéèê" in latin1, invalid UTF-8
            const utf16leBytes = Buffer.from([0xFF, 0xFE, 0x41, 0x00, 0x42, 0x00]) ; // BOM + "AB"

            t.expect0($charsetFromBytes([])).null() ;
            t.expect1($charsetFromBytes(asciiBytes)).is(TSCharset.asciiCharset()) ;
            t.expect2($charsetFromBytes(utf8Bytes)).is(utf8) ;
            t.expect3($charsetFromBytes(latin1Bytes)).is(TSCharset.latin1Charset()) ;
            t.expect4($charsetFromBytes(utf16leBytes)).is(TSCharset.unicodeCharset()) ;

            t.expect5(TSCharset.isUTF8Charset(asciiBytes)).true() ;          // ASCII is a subset of UTF-8
            t.expect6(TSCharset.isUTF8Charset(utf8Bytes)).true() ;
            t.expect7(TSCharset.isUTF8Charset(latin1Bytes)).false() ;
            t.expect8(TSCharset.isUTF8Charset(Buffer.from([]))).false() ;
            t.expect9(TSCharset.isUTF8Charset(utf16leBytes)).false() ;       // UTF-16 LE BOM

            t.expectA(TSCharset.charsetFromDataLike(utf8Bytes)).is(utf8) ;
            t.expectB(TSCharset.charsetFromDataLike(utf16leBytes)).is(TSCharset.unicodeCharset()) ;
        }) ;
    }),
    TSTest.group("data.ts — DataLike conversions & prototype extensions", async (group) => {
        group.unary("$arrayFromDataLike / $arrayBufferFromDataLike / $uint32ArrayFromDataLike", async (t) => {
            t.expect0($arrayFromDataLike(new Uint8Array([1, 2, 3]).buffer)).is([1, 2, 3]) ;
            t.expect1($arrayFromDataLike(new TSData(Buffer.from([4, 5, 6])))).is([4, 5, 6]) ;
            const sliced = $arrayBufferFromDataLike($arrayBufferFromBytes(Buffer.from([9, 8, 7])), { start:1 }) ;
            t.expect2(Buffer.from(sliced).toString('hex')).is('0807') ;
            t.expect3($uint32ArrayFromDataLike(new Uint8Array([1, 0, 0, 0]), true)).is([1]) ;
        }) ;

        group.unary("$blobFromDataLike / $uint8ArrayFromBlob", async (t) => {
            t.expect0($blobFromDataLike(new Uint8Array([1, 2, 3])).size).is(3) ;
            t.expect1($blobFromDataLike(TSData.fromString('ab')).size).is(2) ;
            t.expect2($blobFromDataLike(new ArrayBuffer(4)).size).is(4) ;
            const back = await $uint8ArrayFromBlob($blobFromBytes(new Uint8Array([5, 6, 7]))) ;
            t.expect3(Buffer.from(back!).toString('hex')).is('050607') ;
        }) ;

        group.unary("$bufferFromBytes generic-array copy path", async (t) => {
            t.expect0(Buffer.from($bufferFromBytes([10, 20, 30, 40, 50] as any, { start:1, end:4 })).toString('hex')).is('141e28') ;
        }) ;

        group.unary("$arrayBufferFromDataLike(TSData) / $blobFromBytes(number[]) / $uint8ArrayFromBlob fallback", async (t) => {
            // $arrayBufferFromDataLike with a TSData source (mutableBuffer branch)
            const ab = $arrayBufferFromDataLike(new TSData(Buffer.from([1, 2, 3, 4]))) ;
            t.expect0(Buffer.from(ab).toString('hex')).is('01020304') ;

            // $blobFromBytes with a plain number[] (goes through _uint8ArrayFromArray)
            const blob = $blobFromBytes([10, 20, 30] as any) ;
            t.expect1(blob.size).is(3) ;
            t.expect2(Buffer.from(await blob.arrayBuffer()).toString('hex')).is('0a141e') ;

            // $uint8ArrayFromBlob on a Blob-like object without a bytes() method -> $bufferFromBlob path
            const fakeBlob = { arrayBuffer:async () => new Uint8Array([7, 8, 9]).buffer } as any as Blob ;
            const u8 = await $uint8ArrayFromBlob(fakeBlob) ;
            t.expect3(Buffer.from(u8!).toString('hex')).is('070809') ;
        }) ;

        group.unary("base64 — pure-JS path (used when no native codec)", async (t) => {
            // __pureEncodeBase64 / __pureDecodeBase64 are what runs in the browser
            // (the 'buffer' polyfill has no native base64) — exercise them directly
            for (let l = 0 ; l < 40 ; l++) {
                const bytes = new Uint8Array(l) ;
                for (let i = 0 ; i < l ; i++) { bytes[i] = (i * 37 + 11) & 0xff ; }

                const std = __pureEncodeBase64(bytes, false) ;
                const url = __pureEncodeBase64(bytes, true) ;
                // oracle : standard base64 from Buffer, base64url derived by hand so
                // this holds under the browser 'buffer' polyfill (no 'base64url')
                const oracleStd = Buffer.from(bytes).toString('base64') ;
                const oracleUrl = oracleStd.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') ;
                t.expect(std, `std-${l}`).is(oracleStd) ;
                t.expect(url, `url-${l}`).is(oracleUrl) ;
                t.expect(Array.from(__pureDecodeBase64(std)), `dec-std-${l}`).is(Array.from(bytes)) ;
                t.expect(Array.from(__pureDecodeBase64(url)), `dec-url-${l}`).is(Array.from(bytes)) ;
            }
            // the spaces and the invalid texts: see the next group
            t.expect1(__pureDecodeBase64('').length).is(0) ;

            t.expect4($encodeBytesToHexa([] as any)).is('') ;                    // empty non-Buffer -> ''
            t.expect5($encodeBytesToHexa([0xa, 0xbc] as any)).is('0ABC') ;       // plain number[] -> table path
        }) ;

        group.unary("base64 decoding accepts the spaces and the right padding, and throws on anything else (1.8.15)", async (t) => {
            // the same rule for the native decoder (Node), the pure JS one (browsers, QuickJS) and the charsets
            const decoders:[string, (s:string) => Uint8Array][] = [['$decodeBase64()', $decodeBase64], ['$decodeBase64URL()', $decodeBase64URL], ['$decodeBase64()', __pureDecodeBase64]] ;
            const valid:[string, number[]][] = [
                ['QUJD\r\nREVG\n', [65, 66, 67, 68, 69, 70]],   // MIME lines
                [' QQ = = ', [65]],
                ['-_8/+w', [0xFB, 0xFF, 0x3F, 0xFB]],              // both alphabets, even mixed
            ] ;
            const invalid:[string, string, number][] = [
                ['QUJD!!RA==', "invalid base64 character '!'", 4],
                ['QUJ\u0144', "invalid base64 character '\u0144'", 3],   // Buffer reads its low byte ('D')
                ['QU\u2028JD', "invalid base64 character '\u2028'", 2],
                ['QQ=', "misplaced base64 character '='", 2],            // a wrong padding
                ['QUJD==', "misplaced base64 character '='", 5],
                ['QQ==QQ==', "misplaced base64 character 'Q'", 4],       // nothing but '=' after the padding
                ['QUJDQ', "misplaced base64 character 'Q'", 4],          // 6 bits cannot give a byte
            ] ;
            const long = 'QUJD'.repeat(20) ; // a long text is decoded by the native codec under Node
            for (const [name, decode] of decoders) {
                for (const p of ['', long]) {
                    const before = Array.from(decode(p)) ;
                    for (const [s, bytes] of valid) { t.expect(Array.from(decode(p + s)), `${name} '${s}' ${p.length}`).is([...before, ...bytes]) ; }
                    for (const [s, what, i] of invalid) {
                        t.expect(() => decode(p + s), `${name} '${s}' ${p.length}`).toThrow((e:any) => e instanceof TSError && e.message === `${name}: ${what} at index ${i + p.length}`) ;
                    }
                }
            }
            // the static creators give null
            t.expect0([TSData.fromBase64String('QUJD!'), TSData.fromBase64URLString('QQ=')]).is([null, null]) ;
        }) ;

        group.unary("$uint8ArrayFromHexaString — system Uint8Array.fromHex wiring", async (t) => {
            const had = 'fromHex' in Uint8Array ;
            const saved = (Uint8Array as any).fromHex ;
            try {
                (Uint8Array as any).fromHex = (s:string) => new Uint8Array(Buffer.from(s, 'hex')) ;
                t.expect0(Buffer.from($uint8ArrayFromHexaString('41424344')!).toString()).is('ABCD') ;
                t.expect2(Buffer.from($uint8ArrayFromHexaString(' 41424344\n')!).toString()).is('ABCD') ; // white spaces removed before

                (Uint8Array as any).fromHex = () => { throw new Error('boom') ; } ;
                t.expect1($uint8ArrayFromHexaString('41424344')).null() ;   // system function throws -> null
            }
            finally {
                if (had) { (Uint8Array as any).fromHex = saved ; }
                else { delete (Uint8Array as any).fromHex ; }
            }
        }) ;

        group.unary("data.ts — remaining conversion branches", async (t) => {
            // $bufferFromArrayBuffer with a real ArrayBuffer (not a view) and with a view
            t.expect0($bufferFromArrayBuffer(new Uint8Array([1, 2, 3, 4]).buffer as ArrayBuffer).toString('hex')).is('01020304') ;
            t.expectF($bufferFromArrayBuffer(new Uint8Array([9, 8, 7]) as any).toString('hex')).is('090807') ;

            // leafInspect on a genuine Uint8Array
            t.expectG(typeof new Uint8Array([1, 2, 3]).leafInspect()).is('string') ;

            // $uint8ArrayFromBytes partial-range subarray branch
            t.expect1(Buffer.from($uint8ArrayFromBytes(new Uint8Array([1, 2, 3, 4]), { start:1, end:3 })).toString('hex')).is('0203') ;

            // $arrayFromBytes on a non-Uint8Array: whole vs sliced
            t.expect2($arrayFromBytes([9, 8, 7] as any)).is([9, 8, 7]) ;
            t.expect3($arrayFromBytes([9, 8, 7] as any, { start:1 })).is([8, 7]) ;

            // $bytesFromDataLike forceCopy branch
            t.expect4(Buffer.from($bytesFromDataLike(new Uint8Array([5, 6]), { forceCopy:true })).toString('hex')).is('0506') ;

            // $arrayBufferFromDataLike: direct passthrough vs forced copy
            const ab = new Uint8Array([1, 2, 3]).buffer as ArrayBuffer ;
            t.expect5($arrayBufferFromDataLike(ab) === ab).true() ;
            t.expect6($arrayBufferFromDataLike(ab, { forceCopy:true }) === ab).false() ;

            // $arrayBufferFromBlob / $bufferFromBlob / $uint8ArrayFromBlob error & null paths
            t.expect7(await $arrayBufferFromBlob(null as any)).null() ;
            t.expect8(await $arrayBufferFromBlob({ arrayBuffer:async () => { throw new Error('x') ; } } as any)).null() ;
            t.expect9(await $bufferFromBlob(null as any)).null() ;
            t.expectA(await $uint8ArrayFromBlob({ bytes:async () => { throw new Error('x') ; } } as any)).null() ;

            // base64 decode with 1- and 2-char trailing groups
            t.expectB(Buffer.from($decodeBase64('QQ')).toString()).is('A') ;      // 1 significant byte
            t.expectC(Buffer.from($decodeBase64('QUI')).toString()).is('AB') ;     // 2 significant bytes
            t.expectD($encodeBase64('A')).is('QQ==') ;
            t.expectI($encodeBase64URL('>> ~~')).is('Pj4gfn4') ;                  // no '+/' , no '=' padding

            // Buffer.leafInspect (constructor.name !== 'Uint8Array')
            t.expectE(typeof Buffer.from([1, 2, 3]).leafInspect()).is('string') ;
        }) ;

        group.unary("$encodeHexa / $decodeHexa branches", async (t) => {
            t.expect0($encodeHexa(new TSData(Buffer.from([0xab, 0xcd])))).is('ABCD') ;
            t.expect1($encodeHexa(new Uint8Array([0xab, 0xcd]).buffer as ArrayBuffer)).is('ABCD') ;
            // the lower case was forgotten for a TSData and an ArrayBuffer
            t.expect($encodeHexa(new TSData(Buffer.from([0xab, 0xcd])), true), 'lower TSData').is('abcd') ;
            t.expect($encodeHexa(new Uint8Array([0xab, 0xcd]).buffer as ArrayBuffer, true), 'lower ArrayBuffer').is('abcd') ;
            const big = new Uint8Array(64).fill(0xab) ; // the native codec path (32 bytes and more)
            t.expect($encodeHexa(new TSData(big), true), 'lower big TSData').is('ab'.repeat(64)) ;
            t.expect($encodeHexa(big.buffer as ArrayBuffer), 'upper big ArrayBuffer').is('AB'.repeat(64)) ;
            t.expect2(() => $decodeHexa('nothexa!!')).throws() ;
            t.expect3((new Uint8Array([1, 2]).buffer as ArrayBuffer).base64String()).is('AQI=') ;
        }) ;

        group.unary("String / Uint8Array / ArrayBuffer base64URL & hexa & XOR", async (t) => {
            t.expect0('>> ~~'.base64URL()).is('Pj4gfn4') ;
            t.expect1(Buffer.from('-vv8_Q'.decodeBase64URL()).toString('hex')).is('fafbfcfd') ;
            const u8 = new Uint8Array([250, 251, 252, 253]) ;
            t.expect2(u8.base64URL()).is('-vv8_Q') ;
            t.expect3(u8.hexaString()).is('FAFBFCFD') ;
            t.expect4(u8.hexaString(true)).is('fafbfcfd') ;
            t.expect5((u8.buffer as ArrayBuffer).base64URL()).is('-vv8_Q') ;
            t.expect6((u8.buffer as ArrayBuffer).hexaString()).is('FAFBFCFD') ;
            t.expect7(Buffer.from(new Uint8Array([0xff, 0x0f]).XOR(new Uint8Array([0x0f, 0xff])) as Uint8Array).toString('hex')).is('f0f0') ;
            t.expect8(Buffer.from((new Uint8Array([0xaa, 0xbb]).buffer as ArrayBuffer).XOR(new Uint8Array([0xff, 0xff])) as Uint8Array).toString('hex')).is('5544') ;
        }) ;

        group.unary("conversions refuse a plain array holding a non byte element (1.8.13)", async (t) => {
            const nb = (fn:string, i:number, v:string) => (e:any) => e instanceof TSError && e.message === `${fn}: element #${i} (${v}) is not a byte (an integer from 0 to 255).` ;
            t.expect0(() => $bufferFromBytes([0, 1, 258] as any)).throws(nb('$bufferFromBytes()', 2, '258')) ;
            t.expect1(() => $bufferFromBytes([256, 1, 2] as any)).throws(nb('$bufferFromBytes()', 0, '256')) ;
            t.expect2(() => $uint8ArrayFromBytes([-256, 1, 2] as any)).throws(nb('$uint8ArrayFromBytes()', 0, '-256')) ;
            t.expect3(() => $arrayFromBytes([0, 1, 2.7] as any)).throws(nb('$arrayFromBytes()', 2, '2.7')) ;
            t.expect4(() => $arrayBufferFromBytes(['0', 1, 2] as any)).throws(nb('$arrayBufferFromBytes()', 0, "'0'")) ;
            t.expect5(() => $bufferFromDataLike([1, null, 2] as any)).throws(nb('$bufferFromDataLike()', 1, 'null')) ;
            t.expect6(() => $uint8ArrayFromDataLike([1, Number.NaN] as any)).throws(nb('$uint8ArrayFromDataLike()', 1, 'NaN')) ;
            t.expect7(() => $arrayFromDataLike([1, -1] as any)).throws(nb('$arrayFromDataLike()', 1, '-1')) ;
            t.expect8(() => $arrayBufferFromDataLike([1, 256] as any)).throws(nb('$arrayBufferFromDataLike()', 1, '256')) ;
            t.expect9(() => $bytesFromDataLike([1, 256] as any)).throws(nb('$bytesFromDataLike()', 1, '256')) ;
            t.expectA(() => $bytesFromDataLike([1, 256] as any, { forceCopy:true })).throws(nb('$bytesFromDataLike()', 1, '256')) ;
            t.expectB(() => $blobFromBytes([1, 256] as any)).throws(nb('$blobFromBytes()', 1, '256')) ;
            t.expectC(() => $blobFromDataLike([1, 256] as any)).throws(nb('$blobFromDataLike()', 1, '256')) ;
            t.expectD(() => $uint32ArrayFromDataLike([1, 2, 3, 256] as any)).throws(nb('$uint32ArrayFromDataLike()', 3, '256')) ;
            t.expectE(() => $encodeBase64([1, 256] as any)).throws(nb('$encodeBase64()', 1, '256')) ;
            t.expectF(() => $encodeBase64URL([1, 256] as any)).throws(nb('$encodeBase64URL()', 1, '256')) ;
            t.expectG(() => $encodeHexa([1, 256] as any)).throws(nb('$encodeHexa()', 1, '256')) ;
            t.expectH(() => $encodeBytesToHexa([1, 256] as any)).throws(nb('$encodeBytesToHexa()', 1, '256')) ;
            t.expectI(() => $dataXOR([1, 2] as any, [1, 256] as any)).throws(nb('$dataXOR()', 1, '256')) ;
            t.expectJ(() => $dataXOR([1, 2, 300] as any, [1] as any)).throws(nb('$dataXOR()', 2, '300')) ; // beyond the other operand
            t.expectK(() => $bufferFromBytes([1, true] as any)).throws(nb('$bufferFromBytes()', 1, 'true')) ;
            t.expectL(() => $bufferFromBytes([1, undefined] as any)).throws(nb('$bufferFromBytes()', 1, 'undefined')) ;
            // values which cannot even be written in an Uint8Array still give a TSError
            t.expectM(() => $uint8ArrayFromBytes([1, Symbol('s')] as any)).throws(nb('$uint8ArrayFromBytes()', 1, 'Symbol(s)')) ;
            t.expectN(() => $arrayBufferFromBytes([1, 2, 10n] as any)).throws(nb('$arrayBufferFromBytes()', 2, '10')) ;
            t.expectO(() => $bufferFromBytes([Object.create(null)] as any)).throws(nb('$bufferFromBytes()', 0, 'object')) ;
            t.expectP(() => $bufferFromBytes([1, 2, 3, 256, 300] as any, { start:1 })).throws(nb('$bufferFromBytes()', 3, '256')) ; // the index in the source
        }) ;

        group.unary("conversions accept the valid arrays and the typed arrays, and only check the used part (1.8.13)", async (t) => {
            const bad = [1, 2, 3, 256] as any ;
            t.expect0(Array.from($bufferFromBytes(bad, { end:3 }))).is([1, 2, 3]) ;
            t.expect1(Array.from($uint8ArrayFromBytes([256, 4, 5] as any, { start:1 }))).is([4, 5]) ;
            t.expect2($arrayFromBytes(bad, { start:1, end:3 })).is([2, 3]) ;
            t.expect3(Array.from(new Uint8Array($arrayBufferFromBytes(bad, { end:2 })))).is([1, 2]) ;
            t.expect4(Array.from($bufferFromDataLike(bad, { end:3, forceCopy:true }))).is([1, 2, 3]) ;
            const good = [0, 1, 127, 255] as any ;
            t.expect5(Array.from($bufferFromBytes(good))).is(good) ;
            t.expect6(Array.from($uint8ArrayFromBytes(good))).is(good) ;
            t.expect7($arrayFromBytes(good) === good).true() ;          // still returned as it is
            t.expect8($bytesFromDataLike(good) === good).true() ;
            t.expect9($encodeHexa(good)).is('00017FFF') ;
            t.expectA($encodeBase64(good)).is('AAF//w==') ;
            t.expectB(Array.from($dataXOR(good, [255] as any))).is([255, 1, 127, 255]) ;
            t.expectC(Array.from($arrayFromBytes(good, { forceCopy:true }))).is(good) ;
            // typed arrays are always valid
            const u8 = Uint8Array.from([0, 200, 255]) ;
            const buf = Buffer.from([0, 200, 255]) ;
            t.expectD(Array.from($bufferFromBytes(u8, { forceCopy:true }))).is([0, 200, 255]) ;
            t.expectE($bufferFromBytes(buf) === buf).true() ;
            t.expectF($uint8ArrayFromBytes(u8) === u8).true() ;
            t.expectG($uint8ArrayFromBytes(buf, { forceCopy:true }).isGenuineUint8Array()).true() ;
            t.expectH(Array.from(new Uint8Array($arrayBufferFromBytes(buf, { start:1 })))).is([200, 255]) ;
            t.expectI($arrayFromBytes(u8)).is([0, 200, 255]) ;
            t.expectJ($encodeBytesToHexa(u8)).is('00C8FF') ;
            const c = $bufferFromBytes(buf, { forceCopy:true, start:1 }) ;
            c[0] = 0 ;
            t.expectK(buf[1]).is(200) ;                                 // a forced copy is a copy
            t.expectL(Array.from($uint8ArrayFromBytes(buf, { start:1, end:2, forceCopy:true }))).is([200]) ;
        }) ;

        group.unary("$uint8ArrayFromStringOrDataLike() function (1.8.16)", async (t) => {
            // a string is converted with the charset (binary by default)
            t.expect0(Array.from($uint8ArrayFromStringOrDataLike('é'))).is([0xe9]) ;
            t.expect1(Array.from($uint8ArrayFromStringOrDataLike('é', { encoding:null }))).is([0xe9]) ;
            t.expect2(Array.from($uint8ArrayFromStringOrDataLike('é', { encoding:'utf8' }))).is([0xc3, 0xa9]) ;
            t.expect3(Array.from($uint8ArrayFromStringOrDataLike('é', { encoding:TSCharset.utf8Charset() }))).is([0xc3, 0xa9]) ;
            // a data-like is not encoded
            const u8 = Uint8Array.from([0xc3, 0xa9]) ;
            const buf = Buffer.from(u8) ;
            t.expect4($uint8ArrayFromStringOrDataLike(u8, { encoding:'utf8' }) === u8).true() ;
            t.expect5($uint8ArrayFromStringOrDataLike(buf) === buf).true() ;
            t.expect6(Array.from($uint8ArrayFromStringOrDataLike(u8.buffer as ArrayBuffer))).is([0xc3, 0xa9]) ;
            t.expect7(Array.from($uint8ArrayFromStringOrDataLike(new TSData(buf)))).is([0xc3, 0xa9]) ;
            t.expect8(Array.from($uint8ArrayFromStringOrDataLike([0xc3, 0xa9] as any))).is([0xc3, 0xa9]) ;
            t.expect9(() => $uint8ArrayFromStringOrDataLike([1, 256] as any)).throws((e:any) => e instanceof TSError && e.message.startsWith('$uint8ArrayFromStringOrDataLike(): element #1 (256)')) ;
            // the interval and forceCopy work as in $uint8ArrayFromDataLike()
            const big = Uint8Array.from([1, 2, 3, 4]) ;
            const view = $uint8ArrayFromStringOrDataLike(big, { start:1, end:3 }) ;
            t.expectA(Array.from(view)).is([2, 3]) ;
            t.expectB(view.buffer === big.buffer).true() ;                  // a view
            const copy = $uint8ArrayFromStringOrDataLike(big, { forceCopy:true }) ;
            t.expectC(Array.from(copy)).is([1, 2, 3, 4]) ;
            t.expectD(copy.buffer === big.buffer).false() ;                 // a copy
            t.expectE(Array.from($uint8ArrayFromStringOrDataLike([1, 2, 3, 4] as any, { start:2 }))).is([3, 4]) ;
            // on a string, start and end are character indexes (not byte indexes)
            t.expectF(Array.from($uint8ArrayFromStringOrDataLike('aé', { encoding:'utf8', end:2 }))).is([0x61, 0xc3, 0xa9]) ;
            t.expectG(Array.from($uint8ArrayFromStringOrDataLike('aéb', { encoding:'utf8', start:2, end:3 }))).is([0x62]) ;
        }) ;
    })
] ;
