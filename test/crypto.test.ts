import { $isstring, $isuuid, $ok } from "../src/commons";
import { $crc16, $crc32, $decrypt, $encrypt, $hash, $random, $setCommonItializationVector, $commonInitializationVectorCopy, $slowhash, $uuid, $uuidVersion, AES128, SHA1, SHA256, SHA384, SHA512, SHA224, $password, $shuffle, $randomBytes, $slowuuid, $nativeHash, $sha1, $sha224, $sha256, $sha384, $sha512, $setCryptoProvider, $cryptoProvider, SHA3224, SHA3256, SHA3384, SHA3512, $sha3224, $sha3256, $sha3384, $sha3512, $hmac, $slowhmac, $timingSafeEqual, $sealedEncrypt, $sealedDecrypt, $verifyRSASignature, HashMethod, $verifyRSAPSSSignature, TSRSAPSSOptions, $verifyECDSASignature, $verifySignature, $signatureAlgorithm, $verifyRSADigestSignature, $verifyRSAPSSDigestSignature, $verifyECDSADigestSignature, $verifyDigestSignature, $der2pem, $pem2der } from "../src/crypto";
import { TSTest } from "../src/tstester";
import { TSDictionary, UUIDv1, UUIDv4 } from "../src/types";
import { TSData } from "../src/tsdata";
import { createCipheriv, createHash, createHmac } from 'crypto';
import { TSCrypto } from "../src/tscrypto"
import { TSCharset } from "../src/tscharset";
import { TSError } from "../src/tserrors";
import { $bytesequal } from "../src/compare";

const text = `Lorem Ipsum comes from a latin text written in 45BC by Roman statesman, lawyer, scholar, and philosopher, Marcus Tullius Cicero. The text is titled "de Finibus Bonorum et Malorum" which means "The Extremes of Good and Evil". The most common form of Lorem ipsum is the following:Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. The text is a corrupted version of the original and therefore does not mean anything in particular. The book however where it originates discusses the philosophical views of Epicureanism, Stoicism, and the Platonism of Antiochus of Ascalon. Lorem ipsum is widely in use since the 14th century and up to today as the default dummy "random" text of the typesetting and web development industry. In fact not only it has survived the test of time but it thrived and can be found in many software products, from Microsoft Word to WordPress.` ;

export const cryptoGroups = [
    TSTest.group("Standard hash functions", async (group) => {
        group.unary("$hash(SHA1) function", async(t) => {
            t.expect0($hash("123456789", SHA1)).is('f7c3bc1d808e04732adf679965ccc34ca7ae3441') ;
            t.expect1($hash('ABCDEFGHIJKLMNOPQRSTUVWXYZ', SHA1)).is('80256f39a9d308650ac90d9be9a72a9562454574') ;
            t.expect2($hash(text, SHA1)).is('10c63ddf4e24463770e9dbc14e98ee64be9a15c6') ;
            t.expect3(Buffer.from(text).hash(SHA1)).is('10c63ddf4e24463770e9dbc14e98ee64be9a15c6') ;
            t.expectA("123456789".hash(SHA1)).is('f7c3bc1d808e04732adf679965ccc34ca7ae3441') ;
            t.expectB('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.hash(SHA1)).is('80256f39a9d308650ac90d9be9a72a9562454574') ;
            t.expectC(text.hash(SHA1)).is('10c63ddf4e24463770e9dbc14e98ee64be9a15c6') ;
            t.expectD('@'.hash(SHA1)).is('9a78211436f6d425ec38f5c4e02270801f3524f8') ;
        }) ;

        group.unary("$hash(SHA224) function", async(t) => {
            t.expect0($hash("123456789", SHA224)).is('9b3e61bf29f17c75572fae2e86e17809a4513d07c8a18152acf34521') ;
            t.expect1($hash('ABCDEFGHIJKLMNOPQRSTUVWXYZ', SHA224)).is('174ee2931ce092fc30f4992332c6586cf2fedec88c6bf192549fee08') ;
            t.expect2($hash(text, SHA224)).is('ee9764513238d3147ed8633e79fc5ab7fb1a57e2211e6c453e63a577') ;
            t.expect3(Buffer.from(text).hash(SHA224)).is('ee9764513238d3147ed8633e79fc5ab7fb1a57e2211e6c453e63a577') ;
            t.expectA("123456789".hash(SHA224)).is('9b3e61bf29f17c75572fae2e86e17809a4513d07c8a18152acf34521') ;
            t.expectB('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.hash(SHA224)).is('174ee2931ce092fc30f4992332c6586cf2fedec88c6bf192549fee08') ;
            t.expectC(text.hash(SHA224)).is('ee9764513238d3147ed8633e79fc5ab7fb1a57e2211e6c453e63a577') ;
        }) ;

        group.unary("$hash(SHA256) function", async(t) => {
            t.expect0($hash("123456789")).is('15e2b0d3c33891ebb0f1ef609ec419420c20e320ce94c65fbc8c3312448eb225') ;
            t.expect1($hash('ABCDEFGHIJKLMNOPQRSTUVWXYZ')).is('d6ec6898de87ddac6e5b3611708a7aa1c2d298293349cc1a6c299a1db7149d38') ;
            t.expect2($hash(text)).is('67b793d0960b450ed81f8c4ff2bfcf45972251de15550a6cfaaf67d3ac38df7f') ;
            t.expect3(Buffer.from(text).hash()).is('67b793d0960b450ed81f8c4ff2bfcf45972251de15550a6cfaaf67d3ac38df7f') ;
            t.expectA("123456789".hash()).is('15e2b0d3c33891ebb0f1ef609ec419420c20e320ce94c65fbc8c3312448eb225') ;
            t.expectB('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.hash()).is('d6ec6898de87ddac6e5b3611708a7aa1c2d298293349cc1a6c299a1db7149d38') ;
            t.expectC(text.hash()).is('67b793d0960b450ed81f8c4ff2bfcf45972251de15550a6cfaaf67d3ac38df7f') ;
            t.expectD('@'.hash()).is('c3641f8544d7c02f3580b07c0f9887f0c6a27ff5ab1d4a3e29caf197cfc299ae') ;
            t.expectE('012345678901234567890123456789abcdefghijklmnopqrstuvwxy'.hash()).is('d8f3a2a11a90907715ed92c747bd774f869b47dbdca903438ae4e67301aa303d') ;
            t.expectF('012345678901234567890123456789abcdefghijklmnopqrstuvwxyz'.hash()).is('d39140ddd4e24cb6a19613825cb8a7ad0bf8abc37e799f41bd12cab6eb0becb2') ;
            t.expectG('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz'.hash()).is('cfeac71b0c4fa797b4fdf352dfc12ea603c6f2296530def888ec456395a96479') ;
            t.expectH('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-'.hash()).is('3f845794260a441ad040d8563d33b42da3d9796e3d3c7b2d322b0752e7f01271') ;
            t.expectI('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$'.hash()).is('256f413818c2eb2a7545e6a71f25cce0e9b767846e42773152c95f47635bb738') ;
            t.expectJ('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+'.hash()).is('7d87d60506479f9a5c4885a620957bb738b6654f0b91dd5139b99194611d737e') ;
            t.expectK('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+*'.hash()).is('2a53f319864592f0b9428e1bad7a9a492e77ff416139a59c797781084d899146') ;
            t.expectL('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+*/'.hash()).is('b282e9fca01c44063cc49e5454ced67d446b737babdc47d18cf7014b028dfe2c') ;
            t.expectM('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+*/#'.hash()).is('609bb723fc277bf53c3ec01b19773aa2f99659b1016cbb516398d57dee7d31ee') ;
            t.expectN('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+*/#%'.hash()).is('07ed8661095f53130abc354cd363568c16e277d83080284e90839b010673f018') ;
            // ascii cannot write é (1.8.14 hashed the latin1 byte 0xE9)
            t.expectO(() => $hash('é', SHA256, 'ascii')).throws((e:any) => e instanceof TSError && e.message === `$hash(): character U+00E9 at index 0 cannot be encoded in ascii (use encoding:'utf8' for any text)`) ;
        }) ;

        group.unary("$hash(SHA384) function", async(t) => {
            t.expect0($hash("123456789", SHA384)).is('eb455d56d2c1a69de64e832011f3393d45f3fa31d6842f21af92d2fe469c499da5e3179847334a18479c8d1dedea1be3') ;
            t.expect1($hash('ABCDEFGHIJKLMNOPQRSTUVWXYZ', SHA384)).is('be1ef2903d1e27460a352f5a69cce87ac31142810a2b52f84062fa6f939e357bf1c139dabc88666bc17e4fd879c65dfb') ;
            t.expect2($hash(text, SHA384)).is('b989595962cba380d78f18e298f83f29b4fe7f6b6eeb03cfaf9557e12960e827ed9fd6455b0ec8a4087f2c92a06efa7f') ;
            t.expect3(Buffer.from(text).hash(SHA384)).is('b989595962cba380d78f18e298f83f29b4fe7f6b6eeb03cfaf9557e12960e827ed9fd6455b0ec8a4087f2c92a06efa7f') ;
            t.expectA("123456789".hash(SHA384)).is('eb455d56d2c1a69de64e832011f3393d45f3fa31d6842f21af92d2fe469c499da5e3179847334a18479c8d1dedea1be3') ;
            t.expectB('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.hash(SHA384)).is('be1ef2903d1e27460a352f5a69cce87ac31142810a2b52f84062fa6f939e357bf1c139dabc88666bc17e4fd879c65dfb') ;
            t.expectC(text.hash(SHA384)).is('b989595962cba380d78f18e298f83f29b4fe7f6b6eeb03cfaf9557e12960e827ed9fd6455b0ec8a4087f2c92a06efa7f') ;
        }) ;

        group.unary("$hash(SHA512) function", async(t) => {
            t.expect0($hash("123456789", SHA512)).is('d9e6762dd1c8eaf6d61b3c6192fc408d4d6d5f1176d0c29169bc24e71c3f274ad27fcd5811b313d681f7e55ec02d73d499c95455b6b5bb503acf574fba8ffe85') ;
            t.expect1($hash('ABCDEFGHIJKLMNOPQRSTUVWXYZ', SHA512)).is('f9292a765b5826c3e5786d9cf361e677f58ec5e3b5cecfd7a8bf122f5407b157196753f062d109ac7c16b29b0f471f81da9787c8d314e873413edca956027799') ;
            t.expect2($hash(text, SHA512)).is('5c4519633f4251e6a6ba460407212dfd2cd48b8ae50a0d9072d562d33a5f68da6d8692e9eb7dfc5325a36be9234e7358ecaf8de21921ecaf9fcffa6ecb392366') ;
            t.expect3(Buffer.from(text).hash(SHA512)).is('5c4519633f4251e6a6ba460407212dfd2cd48b8ae50a0d9072d562d33a5f68da6d8692e9eb7dfc5325a36be9234e7358ecaf8de21921ecaf9fcffa6ecb392366') ;
            t.expectA("123456789".hash(SHA512)).is('d9e6762dd1c8eaf6d61b3c6192fc408d4d6d5f1176d0c29169bc24e71c3f274ad27fcd5811b313d681f7e55ec02d73d499c95455b6b5bb503acf574fba8ffe85') ;
            t.expectB('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.hash(SHA512)).is('f9292a765b5826c3e5786d9cf361e677f58ec5e3b5cecfd7a8bf122f5407b157196753f062d109ac7c16b29b0f471f81da9787c8d314e873413edca956027799') ;
            t.expectC(text.hash(SHA512)).is('5c4519633f4251e6a6ba460407212dfd2cd48b8ae50a0d9072d562d33a5f68da6d8692e9eb7dfc5325a36be9234e7358ecaf8de21921ecaf9fcffa6ecb392366') ;
            t.expectD('@'.hash(SHA512)).is('e97b9cc0c1e22c66bff31f6c457c2b95b9f9af955c8a098e043734df7439031fd1c6748a139d99077eb2db5f3d98a0e9d05b6606e3d4010ec107a52cd7e43359') ;
            t.expectE('012345678901234567890123456789abcdefghijklmnopqrstuvwxy'.hash(SHA512)).is('62fd6674e65d5a2cceb8ad94cac92d3b5b58674eb9b41dd6451218ddef42a0333ba13f30ee6aabcf1fb5269bf1b92d3efeb1f2c3482da1f81ecdeab78dcd4a94') ;
            t.expectF('012345678901234567890123456789abcdefghijklmnopqrstuvwxyz'.hash(SHA512)).is('d119a139ae3cc4c9fcddf70115da0d58870b9482542ed237e052f286c004c3eae8c9dadd5a8b85993e757164f75ec260a1cf4ac2296ce97bbb17d0221d9a3964') ;
            t.expectG('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz'.hash(SHA512)).is('0c78d1519c1eaad4fd224ca87ef72f5ed92cf882406a86a14d59539228d1259eb529ac823150d449e06d6490a5a8674a1e38d74f2d5b324108385c9144f1d1c9') ;
            t.expectH('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-'.hash(SHA512)).is('28712b90d5cdcf42d9a77e5bdfd63722f25db85babd2adda02fce54aaaaf3bd1bb19c2d23979ab07923204664fc2682f7cdb23b2ca7096dff5211345b4477fcd') ;
            t.expectI('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$'.hash(SHA512)).is('3679e4b33fb95cdd77db85b17e873aa1ebc65140d1baae1deed22a80ecb894a66e246a8b958d1af1c1cdcbf8a5d9565c84b20283eca79ddcb3436ad6fd3530b2') ;
            t.expectJ('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+'.hash(SHA512)).is('8a19e034065dd2eac19dee9da9b3eca9cf29e456bea7b7846d68967bcf2931fc2865b4f2ad95945d15ecd891ced889ef49f55ffa14b23e375fdee769e2577ba9') ;
            t.expectK('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+*'.hash(SHA512)).is('831fb9cb1955a42a3dca4d766512fa4d2dd88cea979083441b1b63034c02c767f882c2289a46ebb7bf13023cef08ecd168cd99a64f680ee3aba0e8552e3c4f1d') ;
            t.expectL('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+*/'.hash(SHA512)).is('0b4e885f05e062db4a4273ec6b0150cca48fbccdb9c054b3b7bf5e583214e6ad2c76c2e985876f43dce4246f4baa39cecb638466ebc0e39d030be5faa2ebdc61') ;
            t.expectM('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+*/#'.hash(SHA512)).is('5a6465b5e7223d39521d60b6953459a060952bab876144b96deb5170884db8771272a51889b82de511357e440459dd0081f7a6ceccea8d96cb77e1e96899fb7a') ;
            t.expectN('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+*/#%'.hash(SHA512)).is('e62cce3426ea49e03fc66ea9d8f9749cad13370232617c88088ecf24bc9fda4c571afbd125ebac468ad1bb6851bc0eaefdafa14a99bd26c15d68ef3c07f180f2') ;
        }) ;
    }),
    TSTest.group("TSCrypto methods", async (group) => {
        const source = TSCharset.binaryCharset().uint8ArrayFromString('ABCDEFGHIJKLMNOPQRSTUVWXYZ') ;
        const source2 = TSCharset.binaryCharset().uint8ArrayFromString('012345678901234567890123456789abcdefghijklmnopqrstuvwxy') ;
        const source3 = TSCharset.binaryCharset().uint8ArrayFromString(
           //0        1         2         3         4         5         6         7         8         9         10        11        12
           //123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789            
            'aB3cD5eF7gH9jK1lM3nO5pQ7rS9tU1vW3xY5zA7bC9dE1fG3hJ5kL7mN9pQ1rS3tU5vW7xY9zA2bC4dE6fG8hJ0kL2mN4pQ6rS8tU0vW2xY4zA6bC8dE0fG2hJ4kL6mN8'
        ) ;
        group.unary("TSCrypto.crc methods", async (t) => {
            t.expect0(TSCrypto.crc16(source)).is(0x18E7) ;
            t.expect1(TSCrypto.crc32(source)).is(0xabf77822) ;
        }) ;

        group.unary("TSCrypto.sha1()", async (t) => {
            t.expect0(TSCrypto.sha1String(source)).is('80256f39a9d308650ac90d9be9a72a9562454574') ;
            t.expect1(TSCrypto.sha1(source).hexaString(true))   .is('80256f39a9d308650ac90d9be9a72a9562454574') ;
            t.expect2(TSCrypto.sha1String(source2))             .is('f79ebaa18fe5cdffbb53777191185f3d88370a28') ;
            t.expect3(TSCrypto.sha1(source2).hexaString(true))  .is('f79ebaa18fe5cdffbb53777191185f3d88370a28') ;
            t.expect4(TSCrypto.sha1String(source3))             .is('7ffc73258b6b5697fa1d45b76884f639c487a001') ;
            t.expect5(TSCrypto.sha1(source3).hexaString(true))  .is('7ffc73258b6b5697fa1d45b76884f639c487a001') ;
        }) ;
        group.unary("TSCrypto.sha224()", async (t) => {
            t.expect0(TSCrypto.sha224String(source)).is('174ee2931ce092fc30f4992332c6586cf2fedec88c6bf192549fee08') ;
            t.expect1(TSCrypto.sha224(source).hexaString(true)).is('174ee2931ce092fc30f4992332c6586cf2fedec88c6bf192549fee08') ;
            t.expect4(TSCrypto.sha224String(source3)).is('ecf8aa6b6e6b54b599a7268faa2fef74fb86c20998d1379b73915861') ;
            t.expect5(TSCrypto.sha224(source3).hexaString(true)).is('ecf8aa6b6e6b54b599a7268faa2fef74fb86c20998d1379b73915861') ;
        }) ;
        group.unary("TSCrypto.sha256()", async (t) => {
            t.expect0(TSCrypto.sha256String(source)).is('d6ec6898de87ddac6e5b3611708a7aa1c2d298293349cc1a6c299a1db7149d38') ;
            t.expect1(TSCrypto.sha256(source).hexaString(true)).is('d6ec6898de87ddac6e5b3611708a7aa1c2d298293349cc1a6c299a1db7149d38') ;
            t.expect2(TSCrypto.sha256String(source2)).is('d8f3a2a11a90907715ed92c747bd774f869b47dbdca903438ae4e67301aa303d') ;
            t.expect3(TSCrypto.sha256(source2).hexaString(true)).is('d8f3a2a11a90907715ed92c747bd774f869b47dbdca903438ae4e67301aa303d') ;
            t.expect2(TSCrypto.sha256String(source3)).is('87a34fba755ac05e166caa6589785f10d81bb3973560a91bbc428809b4186dea') ;
            t.expect3(TSCrypto.sha256(source3).hexaString(true)).is('87a34fba755ac05e166caa6589785f10d81bb3973560a91bbc428809b4186dea') ;
        }) ;
        group.unary("TSCrypto.sha384()", async (t) => {
            t.expect0(TSCrypto.sha384String(source)).is('be1ef2903d1e27460a352f5a69cce87ac31142810a2b52f84062fa6f939e357bf1c139dabc88666bc17e4fd879c65dfb') ;
            t.expect1(TSCrypto.sha384(source).hexaString(true)).is('be1ef2903d1e27460a352f5a69cce87ac31142810a2b52f84062fa6f939e357bf1c139dabc88666bc17e4fd879c65dfb') ;
            t.expect4(TSCrypto.sha384String(source3)).is('1cb53e67c25af0d1603f54b6e9c0cde0c544b9a8cb30019db637a2e392e25935a0cba4e564f45116f6529d94485b84a1') ;
            t.expect5(TSCrypto.sha384(source3).hexaString(true)).is('1cb53e67c25af0d1603f54b6e9c0cde0c544b9a8cb30019db637a2e392e25935a0cba4e564f45116f6529d94485b84a1') ;
        }) ;
        group.unary("TSCrypto.sha512()", async (t) => {
            t.expect0(TSCrypto.sha512String(source))            .is('f9292a765b5826c3e5786d9cf361e677f58ec5e3b5cecfd7a8bf122f5407b157196753f062d109ac7c16b29b0f471f81da9787c8d314e873413edca956027799') ;
            t.expect1(TSCrypto.sha512(source).hexaString(true)) .is('f9292a765b5826c3e5786d9cf361e677f58ec5e3b5cecfd7a8bf122f5407b157196753f062d109ac7c16b29b0f471f81da9787c8d314e873413edca956027799') ;
            t.expect4(TSCrypto.sha512String(source3))           .is('7a8fe7ad4cbec1fc773fa81e466a9fd837bf875d53a3cfa8e51f6484a56b3f9bf2d8b76036b6fc4ee7b8d9b54929a81e3f9b2b736193293ef7ac7deb1f75c434') ;
            t.expect5(TSCrypto.sha512(source3).hexaString(true)).is('7a8fe7ad4cbec1fc773fa81e466a9fd837bf875d53a3cfa8e51f6484a56b3f9bf2d8b76036b6fc4ee7b8d9b54929a81e3f9b2b736193293ef7ac7deb1f75c434') ;
        }) ;
    }),
    TSTest.group("Internal hash functions", async (group) => {
        group.unary("$slowhash(SHA1) function", async(t) => {
            t.expect0($slowhash("123456789", { method:SHA1 })).is('f7c3bc1d808e04732adf679965ccc34ca7ae3441') ;
            t.expect1($slowhash('ABCDEFGHIJKLMNOPQRSTUVWXYZ', { method:SHA1 })).is('80256f39a9d308650ac90d9be9a72a9562454574') ;
            t.expect2($slowhash(text, { method:SHA1 })).is('10c63ddf4e24463770e9dbc14e98ee64be9a15c6') ;
            t.expect3(Buffer.from(text).slowhash({ method:SHA1 })).is('10c63ddf4e24463770e9dbc14e98ee64be9a15c6') ;
            t.expectA("123456789".slowhash({ method:SHA1 })).is('f7c3bc1d808e04732adf679965ccc34ca7ae3441') ;
            t.expectB('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slowhash({ method:SHA1 })).is('80256f39a9d308650ac90d9be9a72a9562454574') ;
            t.expectC(text.slowhash({ method:SHA1 })).is('10c63ddf4e24463770e9dbc14e98ee64be9a15c6') ;
            t.expectD('@'.slowhash({ method:SHA1 })).is('9a78211436f6d425ec38f5c4e02270801f3524f8') ;
        }) ;

        group.unary("$slowhash(SHA224) function", async(t) => {
            t.expect0($slowhash("123456789", { method:SHA224 })).is('9b3e61bf29f17c75572fae2e86e17809a4513d07c8a18152acf34521') ;
            t.expect1($slowhash('ABCDEFGHIJKLMNOPQRSTUVWXYZ', { method:SHA224 })).is('174ee2931ce092fc30f4992332c6586cf2fedec88c6bf192549fee08') ;
            t.expect2($slowhash(text, { method:SHA224 })).is('ee9764513238d3147ed8633e79fc5ab7fb1a57e2211e6c453e63a577') ;
            t.expect3(Buffer.from(text).slowhash({ method:SHA224 })).is('ee9764513238d3147ed8633e79fc5ab7fb1a57e2211e6c453e63a577') ;
            t.expectA("123456789".slowhash({ method:SHA224 })).is('9b3e61bf29f17c75572fae2e86e17809a4513d07c8a18152acf34521') ;
            t.expectB('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slowhash({ method:SHA224 })).is('174ee2931ce092fc30f4992332c6586cf2fedec88c6bf192549fee08') ;
            t.expectC(text.slowhash({ method:SHA224 })).is('ee9764513238d3147ed8633e79fc5ab7fb1a57e2211e6c453e63a577') ;
        }) ;

        group.unary("$slowhash(SHA256) function", async(t) => {
            t.expect0($slowhash("123456789")).is('15e2b0d3c33891ebb0f1ef609ec419420c20e320ce94c65fbc8c3312448eb225') ;
            t.expect1($slowhash('ABCDEFGHIJKLMNOPQRSTUVWXYZ')).is('d6ec6898de87ddac6e5b3611708a7aa1c2d298293349cc1a6c299a1db7149d38') ;
            t.expect2($slowhash(text)).is('67b793d0960b450ed81f8c4ff2bfcf45972251de15550a6cfaaf67d3ac38df7f') ;
            t.expect3(Buffer.from(text).slowhash()).is('67b793d0960b450ed81f8c4ff2bfcf45972251de15550a6cfaaf67d3ac38df7f') ;
            t.expectA("123456789".slowhash()).is('15e2b0d3c33891ebb0f1ef609ec419420c20e320ce94c65fbc8c3312448eb225') ;
            t.expectB('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slowhash()).is('d6ec6898de87ddac6e5b3611708a7aa1c2d298293349cc1a6c299a1db7149d38') ;
            t.expectC(text.slowhash()).is('67b793d0960b450ed81f8c4ff2bfcf45972251de15550a6cfaaf67d3ac38df7f') ;
            t.expectD('@'.slowhash()).is('c3641f8544d7c02f3580b07c0f9887f0c6a27ff5ab1d4a3e29caf197cfc299ae') ;
            t.expectE('012345678901234567890123456789abcdefghijklmnopqrstuvwxy'.slowhash()).is('d8f3a2a11a90907715ed92c747bd774f869b47dbdca903438ae4e67301aa303d') ;
            t.expectF('012345678901234567890123456789abcdefghijklmnopqrstuvwxyz'.slowhash()).is('d39140ddd4e24cb6a19613825cb8a7ad0bf8abc37e799f41bd12cab6eb0becb2') ;
            t.expectG('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz'.slowhash()).is('cfeac71b0c4fa797b4fdf352dfc12ea603c6f2296530def888ec456395a96479') ;
            t.expectH('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-'.slowhash()).is('3f845794260a441ad040d8563d33b42da3d9796e3d3c7b2d322b0752e7f01271') ;
            t.expectI('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$'.slowhash()).is('256f413818c2eb2a7545e6a71f25cce0e9b767846e42773152c95f47635bb738') ;
            t.expectJ('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+'.slowhash()).is('7d87d60506479f9a5c4885a620957bb738b6654f0b91dd5139b99194611d737e') ;
            t.expectK('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+*'.slowhash()).is('2a53f319864592f0b9428e1bad7a9a492e77ff416139a59c797781084d899146') ;
            t.expectL('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+*/'.slowhash()).is('b282e9fca01c44063cc49e5454ced67d446b737babdc47d18cf7014b028dfe2c') ;
            t.expectM('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+*/#'.slowhash()).is('609bb723fc277bf53c3ec01b19773aa2f99659b1016cbb516398d57dee7d31ee') ;
            t.expectN('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+*/#%'.slowhash()).is('07ed8661095f53130abc354cd363568c16e277d83080284e90839b010673f018') ;
        }) ;

        group.unary("$slowhash(SHA384) function", async(t) => {
            t.expect0($slowhash("123456789", { method:SHA384 })).is('eb455d56d2c1a69de64e832011f3393d45f3fa31d6842f21af92d2fe469c499da5e3179847334a18479c8d1dedea1be3') ;
            t.expect1($slowhash('ABCDEFGHIJKLMNOPQRSTUVWXYZ', { method:SHA384 })).is('be1ef2903d1e27460a352f5a69cce87ac31142810a2b52f84062fa6f939e357bf1c139dabc88666bc17e4fd879c65dfb') ;
            t.expect2($slowhash(text, { method:SHA384 })).is('b989595962cba380d78f18e298f83f29b4fe7f6b6eeb03cfaf9557e12960e827ed9fd6455b0ec8a4087f2c92a06efa7f') ;
            t.expect3(Buffer.from(text).slowhash({ method:SHA384 })).is('b989595962cba380d78f18e298f83f29b4fe7f6b6eeb03cfaf9557e12960e827ed9fd6455b0ec8a4087f2c92a06efa7f') ;
            t.expectA("123456789".slowhash({ method:SHA384 })).is('eb455d56d2c1a69de64e832011f3393d45f3fa31d6842f21af92d2fe469c499da5e3179847334a18479c8d1dedea1be3') ;
            t.expectB('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slowhash({ method:SHA384 })).is('be1ef2903d1e27460a352f5a69cce87ac31142810a2b52f84062fa6f939e357bf1c139dabc88666bc17e4fd879c65dfb') ;
            t.expectC(text.slowhash({ method:SHA384 })).is('b989595962cba380d78f18e298f83f29b4fe7f6b6eeb03cfaf9557e12960e827ed9fd6455b0ec8a4087f2c92a06efa7f') ;
        }) ;
        
        group.unary("$slowhash(SHA512) function", async(t) => {
            t.expect0($slowhash("123456789", { method:SHA512 })).is('d9e6762dd1c8eaf6d61b3c6192fc408d4d6d5f1176d0c29169bc24e71c3f274ad27fcd5811b313d681f7e55ec02d73d499c95455b6b5bb503acf574fba8ffe85') ;
            t.expect1($slowhash('ABCDEFGHIJKLMNOPQRSTUVWXYZ', { method:SHA512 })).is('f9292a765b5826c3e5786d9cf361e677f58ec5e3b5cecfd7a8bf122f5407b157196753f062d109ac7c16b29b0f471f81da9787c8d314e873413edca956027799') ;
            t.expect2($slowhash(text, { method:SHA512 })).is('5c4519633f4251e6a6ba460407212dfd2cd48b8ae50a0d9072d562d33a5f68da6d8692e9eb7dfc5325a36be9234e7358ecaf8de21921ecaf9fcffa6ecb392366') ;
            t.expect3(Buffer.from(text).slowhash({ method:SHA512 })).is('5c4519633f4251e6a6ba460407212dfd2cd48b8ae50a0d9072d562d33a5f68da6d8692e9eb7dfc5325a36be9234e7358ecaf8de21921ecaf9fcffa6ecb392366') ;
            t.expectA("123456789".slowhash({ method:SHA512 })).is('d9e6762dd1c8eaf6d61b3c6192fc408d4d6d5f1176d0c29169bc24e71c3f274ad27fcd5811b313d681f7e55ec02d73d499c95455b6b5bb503acf574fba8ffe85') ;
            t.expectB('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slowhash({ method:SHA512 })).is('f9292a765b5826c3e5786d9cf361e677f58ec5e3b5cecfd7a8bf122f5407b157196753f062d109ac7c16b29b0f471f81da9787c8d314e873413edca956027799') ;
            t.expectC(text.slowhash({ method:SHA512 })).is('5c4519633f4251e6a6ba460407212dfd2cd48b8ae50a0d9072d562d33a5f68da6d8692e9eb7dfc5325a36be9234e7358ecaf8de21921ecaf9fcffa6ecb392366') ;
            t.expectD('@'.slowhash({ method:SHA512 })).is('e97b9cc0c1e22c66bff31f6c457c2b95b9f9af955c8a098e043734df7439031fd1c6748a139d99077eb2db5f3d98a0e9d05b6606e3d4010ec107a52cd7e43359') ;
            t.expectE('012345678901234567890123456789abcdefghijklmnopqrstuvwxy'.slowhash({ method:SHA512 })).is('62fd6674e65d5a2cceb8ad94cac92d3b5b58674eb9b41dd6451218ddef42a0333ba13f30ee6aabcf1fb5269bf1b92d3efeb1f2c3482da1f81ecdeab78dcd4a94') ;
            t.expectF('012345678901234567890123456789abcdefghijklmnopqrstuvwxyz'.slowhash({ method:SHA512 })).is('d119a139ae3cc4c9fcddf70115da0d58870b9482542ed237e052f286c004c3eae8c9dadd5a8b85993e757164f75ec260a1cf4ac2296ce97bbb17d0221d9a3964') ;
            t.expectG('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz'.slowhash({ method:SHA512 })).is('0c78d1519c1eaad4fd224ca87ef72f5ed92cf882406a86a14d59539228d1259eb529ac823150d449e06d6490a5a8674a1e38d74f2d5b324108385c9144f1d1c9') ;
            t.expectH('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-'.slowhash({ method:SHA512 })).is('28712b90d5cdcf42d9a77e5bdfd63722f25db85babd2adda02fce54aaaaf3bd1bb19c2d23979ab07923204664fc2682f7cdb23b2ca7096dff5211345b4477fcd') ;
            t.expectI('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$'.slowhash({ method:SHA512 })).is('3679e4b33fb95cdd77db85b17e873aa1ebc65140d1baae1deed22a80ecb894a66e246a8b958d1af1c1cdcbf8a5d9565c84b20283eca79ddcb3436ad6fd3530b2') ;
            t.expectJ('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+'.slowhash({ method:SHA512 })).is('8a19e034065dd2eac19dee9da9b3eca9cf29e456bea7b7846d68967bcf2931fc2865b4f2ad95945d15ecd891ced889ef49f55ffa14b23e375fdee769e2577ba9') ;
            t.expectK('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+*'.slowhash({ method:SHA512 })).is('831fb9cb1955a42a3dca4d766512fa4d2dd88cea979083441b1b63034c02c767f882c2289a46ebb7bf13023cef08ecd168cd99a64f680ee3aba0e8552e3c4f1d') ;
            t.expectL('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+*/'.slowhash({ method:SHA512 })).is('0b4e885f05e062db4a4273ec6b0150cca48fbccdb9c054b3b7bf5e583214e6ad2c76c2e985876f43dce4246f4baa39cecb638466ebc0e39d030be5faa2ebdc61') ;
            t.expectM('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+*/#'.slowhash({ method:SHA512 })).is('5a6465b5e7223d39521d60b6953459a060952bab876144b96deb5170884db8771272a51889b82de511357e440459dd0081f7a6ceccea8d96cb77e1e96899fb7a') ;
            t.expectN('01234567890123456789@0123456789abcdefghijklmnopqrstuvwxyz-$+*/#%'.slowhash({ method:SHA512 })).is('e62cce3426ea49e03fc66ea9d8f9749cad13370232617c88088ecf24bc9fda4c571afbd125ebac468ad1bb6851bc0eaefdafa14a99bd26c15d68ef3c07f180f2') ;

        }) ;
    }),
    TSTest.group("Random hash comparison test", async (group) => {
        for (let i = 0 ; i < 500 ; i++) {
            const length = $random(8192) ;
            const source = $randomBytes(length) ;
            group.unary(`crypto test ${i+1}: ${length}`, async (t) => {
                let n = $nativeHash(source,'SHA1') ;
                let s = $sha1(source) ;
                t.expect0(s).is(n) ;

                n = $nativeHash(source,'SHA256') ;
                s = $sha256(source) ;
                t.expect1(s).is(n) ;

                n = $nativeHash(source,'SHA512') ;
                s = $sha512(source) ;
                t.expect2(s).is(n) ;

            }) ;
        }
    }),
    TSTest.group("Commons other cryptographic functions", async (group) => {
        group.unary("$encrypt()/$decrypt() functions", async(t) => {
            // AES 256 test
            //           12345678901234567890123456789012
            const key256 = "my32octetskeyforcryptingZPOL1na0" ;
            const encrypted256 = $encrypt(text, key256) ;
            if (t.expect(encrypted256, "enc+00").filled()) {
                const decrypted = $decrypt(encrypted256!, key256) ;
                t.expect(decrypted, "dec+00").is(text) ;    
            }

            // AES128 tests
            const optsp = {
                algorithm:AES128
            } ;
            const opts = { 
                ...optsp,
                noInitializationVector:true
            }
            const k = 'crypt16octetskey' ;
            const localVector = Buffer.from('ThisIsMyLocalIV!') ;

            for (let i = 1 ; i < 265 ; i++) {
                let s = '' ;
                for (let j = 0 ; j < i ; j++) { s += String.fromCharCode(($random(2)?65:97)+$random(26)) ; }
                t.register(`str[${i}]`, s) ;
                const enc = $encrypt(s, k, opts) ;
                const n = i.toString(16) ;
                const l = (Math.trunc(i/16)+1)*16 ;
                if (t.expect(enc, "enc-"+n).filled()) {
                    t.expect(enc!.length/2, 'len-'+n).is(l)
                    const dec = $decrypt(enc!, k, opts) ;
                    t.expect(dec, "dec-"+n).is(s) ;
                }

                $setCommonItializationVector(localVector) ;
                let encl = $encrypt(s, k, opts) ;
                if (t.expect(encl, "encl"+n).filled()) {
                    t.expect(encl!.length/2, 'lenl'+n).is(l)
                    const dec = $decrypt(encl!, k, opts) ;
                    t.expect(dec, "decl"+n).is(s) ;
                }
                $setCommonItializationVector() ;

                let encp = $encrypt(s, k, optsp) ;
                if (t.expect(encp, "enc+"+n).filled()) {
                    t.expect(encp!.length/2, 'len+'+n).is(l+16)
                    const dec = $decrypt(encp!, k, optsp) ;
                    t.expect(dec, "dec+"+n).is(s) ;
                }

            }

        }) ;
        
        group.unary("$uuid() and $uuidVersion() functions", async(t) => {
            const u1 = $uuid() ;
            t.register('uuid1', u1) ;
            t.expect0($isuuid(u1, UUIDv4)).true() ;
            t.expect1($uuidVersion(u1)).is(UUIDv4) ;

            const u2 = $uuid(true) ;
            t.register('uuid2', u2) ;
            t.expect2($isuuid(u2, UUIDv4)).true() ;
            t.expect3($uuidVersion(u2)).is(UUIDv4) ;

            t.expectA($uuidVersion('a14ceb40-ac4f-11ed-b648-67a97617e043')).is(UUIDv1) ;
            t.expectB($uuidVersion('3C244E6D-A03E-4D45-A87C-B1E1F967B362')).is(UUIDv4) ;
            t.expectC($uuidVersion('a14ceb40-ac4f-11hd-b648-67a97617e043')).undef() ;
            t.expectD($uuidVersion('3C244E6D-A03E-4D45-A87C-B1E1F967B36')).undef() ;

            // both the native path ($uuid(false)) and the forced internal $slowuuid path
            // ($uuid(true)) must yield well-formed, distinct v4 UUIDs
            const seen = new Set<string>() ;
            let allV4 = true ;
            for (let i = 0 ; i < 1000 ; i++) {
                const a = $uuid(true) ;
                const b = $uuid(false) ;
                if (!$isuuid(a, UUIDv4) || !$isuuid(b, UUIDv4)) { allV4 = false ; }
                seen.add(a) ; seen.add(b) ;
            }
            t.expectE(allV4).true() ;
            t.expectF(seen.size).is(2000) ;
        }) ;

        group.unary("$slowuuid() uses all its random bits", async(t) => {
            // a former version shifted random bytes by up to 23 bits, so 14 hexadecimal
            // digits were always 0 (eg. 9b664731-0000-4000-8000-00002314b031)
            const N = 200 ;
            const digits:Set<string>[] = Array.from({ length:32 }, () => new Set<string>()) ;
            const all = new Set<string>() ;
            for (let n = 0 ; n < N ; n++) {
                const u = $slowuuid(true) ;
                all.add(u) ;
                const hex = u.replaceAll('-', '') ;
                for (let i = 0 ; i < 32 ; i++) { digits[i].add(hex.charAt(i)) ; }
            }
            t.expect0(all.size).is(N) ;
            t.expect1([...digits[12]]).is(['4']) ;                                  // version digit
            t.expect2([...digits[16]].every(c => '89ab'.includes(c))).true() ;      // variant digit
            t.expect3(digits[16].size).gt(2) ;
            // with 200 draws, every other (random) hexadecimal digit must take many values
            t.expect4(digits.every((d, i) => i === 12 || i === 16 || d.size >= 8)).true() ;
            t.expect5(/^[\da-f-]{36}$/.test($slowuuid(true))).true() ;            // lowercase
            t.expect6(/^[\dA-F-]{36}$/.test($slowuuid())).true() ;                // uppercase by default
            t.expect7($uuidVersion($slowuuid())).is(UUIDv4) ;
        }) ;

        group.unary("$crc16() function", async(t) => {
            t.expect0($crc16('ABCDEFGHIJKLMNOPQRSTUVWXYZ')).is(0x18E7) ;
            t.expect1($crc16('123456789')).is(0xBB3D) ;
            t.expect2(Buffer.from('123456789').crc16()).is(0xBB3D) ;
            t.expect3($crc16(text)).is(0xB2B9) ;
        }) ;
        
        group.unary("$crc32() function", async(t) => {
            t.expect0($crc32('ABCDEFGHIJKLMNOPQRSTUVWXYZ')).is(0xabf77822) ;
            t.expect1($crc32('123456789')).is(0xCBF43926) ;
            t.expect2(Buffer.from('123456789').crc32()).is(0xCBF43926) ;
            t.expect3($crc32(text)).is(0x9359156b) ;
        }) ;
        
        group.unary("$password() function", async (t) => {
            const p1 = $password(16, { usesDigits:true, usesSpecials:true, usesLowercase:true })
            t.expect0(p1.length).is(16) ;
            let digits = 0, specials = 0, lowercases = 0 ;
            for (let i = 0 ; i < p1.length ; i++) {
                const c = p1.codePointAt(i)! ;
                if (c >= 0x61 && c <= 0x7A) { lowercases ++ ; }
                else if (c >= 0x30 && c <= 0x39) { digits ++ ; }
                else if ('!#$-_&*@()+/-=[]{}^:;,.'.includes(p1.charAt(i))) { specials ++ ; }
            }
            t.expect1(digits).gt(0) ;            
            t.expect2(specials).gt(0) ;            
            t.expect3(lowercases).gt(0) ;            
            t.expect4(digits+specials+lowercases).is(p1.length) ;
        }),
        group.unary("$password() draws its characters without bias", async (t) => {
            // a former version took a random byte modulo 26 : the letters a to v were
            // drawn 10 times out of 256 and the letters w to z only 9 times (ratio ~0.91)
            const counts = new Map<string, number>() ;
            for (let i = 0 ; i < 1000 ; i++) {
                for (const c of $password(64, { usesLowercase:true })) { counts.set(c, (counts.get(c) ?? 0) + 1) ; }
            }
            t.expect0(counts.size).is(26) ;
            const expected = 64000 * 4 / 26 ;
            const wxyz = ['w', 'x', 'y', 'z'].reduce((sum, c) => sum + (counts.get(c) ?? 0), 0) ;
            t.expect1(wxyz / expected).gt(0.96) ;     // more than 4 standard deviations from the biased ratio
            t.expect2(wxyz / expected).lt(1.04) ;

            // the specials string contained '-' twice (it was drawn twice as often as the other specials)
            const specials = new Map<string, number>() ;
            for (let i = 0 ; i < 1000 ; i++) {
                for (const c of $password(64, { usesSpecials:true })) { specials.set(c, (specials.get(c) ?? 0) + 1) ; }
            }
            t.expect3(specials.size).is(22) ;
            const dashRatio = (specials.get('-') ?? 0) / (64000 / 22) ;
            t.expect4(dashRatio).gt(0.9) ;    // more than 5 standard deviations, the biased ratio was ~1.9
            t.expect5(dashRatio).lt(1.1) ;

            // the free characters were drawn from a random kind (a digit was more than 2 times as likely as a letter)
            let digits = 0 ;
            for (let i = 0 ; i < 1000 ; i++) {
                for (const c of $password(64, { usesLowercase:true, usesUppercase:true, usesDigits:true, usesSpecials:true })) { if (c >= '0' && c <= '9') { digits++ ; } }
            }
            const digitsRatio = digits / (1000 * (1 + 60 * 10 / 84)) ;    // one guaranteed digit, then 10 digits among 84 characters
            t.expect6(digitsRatio).gt(0.95) ; // more than 5 standard deviations, the biased ratio was ~1.96
            t.expect7(digitsRatio).lt(1.05) ;
        })

        group.unary("$shuffle() function and Array.shuffle() method", async (t) => {
            let N = 63 ;
            const base:number[] = [] ;
    
            for (let i = 0 ; i < N ; i++) { base[i] = i ; }
    
            const res = $shuffle(base) ;

            t.expectA(res.length).is(N) ;
            
            const set = new Set<number>() ;
            for (let i = 0 ; i < N ; i++) { 
                t.expect(base.includes(res[i]), `b[${i}]`).true() ;
                set.add(res[i]) ; 
            }
            t.expectB(set.size).is(N) ;

            N = 16 ;
            const base2 = base.slice(0, N) ;
            const res2 = base2.toShuffled(N*2) ;
            
            t.expectC(res2.length).is(N) ;

            const set2 = new Set<number>() ;
            for (let i = 0 ; i < N ; i++) { 
                t.expect(base2.includes(res2[i]), `b2[${i}]`).true() ;
                set2.add(res2[i]) ; 
            }
            t.expectD(set2.size).is(N) ;

            // partial shuffle: max distinct elements taken from the source
            const res3 = $shuffle(base, 5) ;
            t.expectE(res3.length).is(5) ;
            t.expectF(new Set(res3).size).is(5) ;
            t.expectG(res3.every(v => base.includes(v))).true() ;
            t.expectH($shuffle(null)).is([]) ;
            t.expectI($shuffle([])).is([]) ;
            t.expectJ(base.length).is(63) ;                    // the source is never modified

            // the former splice() based implementation was O(n²) and took several seconds here
            const big = Array.from({ length:200_000 }, (_, i) => i) ;
            const start = performance.now() ;
            const shuffled = $shuffle(big) ;
            t.expectK(performance.now() - start).lt(3000) ;
            t.expectL(new Set(shuffled).size).is(200_000) ;

            // toShuffled() returns a copy, the deprecated shuffle() does the same
            const src = [1, 2, 3, 4, 5, 6, 7, 8] ;
            const copy = src.toShuffled() ;
            t.expectM(copy === src).false() ;
            t.expectN(src).is([1, 2, 3, 4, 5, 6, 7, 8]) ;
            t.expectO([...copy].sort()).is(src) ;
            t.expectP(src.toShuffled(3).length).is(3) ;
            const old = src.shuffle() ; // deprecated, still available
            t.expectQ(old === src).false() ;
            t.expectR([...old].sort()).is(src) ;
            t.expectS(Object.keys(Array.prototype).includes('toShuffled')).false() ; // not enumerable
        }) ;

    }),

    TSTest.group("Pluggable crypto provider ($setCryptoProvider)", async (group) => {

        group.unary("provider is empty by default", async (t) => {
            $setCryptoProvider(null) ;
            t.expect($cryptoProvider()).is({}) ;
        }) ;

        group.unary("randomBytes override drives $randomBytes / $random / internal $uuid", async (t) => {
            let calls = 0 ;
            $setCryptoProvider({ randomBytes:(n) => {
                calls++ ; const a = new Uint8Array(n) ;
                for (let i = 0 ; i < n ; i++) { a[i] = i & 0xff ; }
                return a ;
            }}) ;
            try {
                t.expect0(Array.from($randomBytes(5))).is([0, 1, 2, 3, 4]) ;
                t.expect1(calls > 0).true() ;
                t.expect2($random(1000)).is($random(1000)) ;         // deterministic source -> stable
                t.expect3($random(1000) < 1000).true() ;
                t.expect4($uuid(true)).is($uuid(true)) ;             // internal uuid draws from the same source
            }
            finally { $setCryptoProvider(null) ; }
        }) ;

        group.unary("randomUUID override drives $uuid()", async (t) => {
            const FAKE = "12345678-1234-4321-8abc-1234567890ab" ;
            $setCryptoProvider({ randomUUID:() => FAKE }) ;
            try {
                t.expect0($uuid()).is(FAKE as any) ;
                t.expect1($uuid(true) === FAKE).false() ;            // internal impl ignores the provider
            }
            finally { $setCryptoProvider(null) ; }
        }) ;

        group.unary("createHash override routes $nativeHash()", async (t) => {
            let seen = "" ;
            $setCryptoProvider({ createHash:(algo) => {
                seen = algo ;
                return { update() {}, digest() { return "deadbeef" ; } } ;
            }}) ;
            try {
                t.expect0($nativeHash("whatever", SHA256)).is("deadbeef") ;
                t.expect1(seen).is("sha256") ;
            }
            finally { $setCryptoProvider(null) ; }
        }) ;

        group.unary("createCipheriv / createDecipheriv overrides are consulted", async (t) => {
            const KEY = "0123456789abcdef0123456789abcdef" ;
            let encAlgo = "" ; let decCalled = false ;
            const identityCipher = () => ({ update:(d:Uint8Array) => d, final:() => new Uint8Array() }) ;
            $setCryptoProvider({
                createCipheriv:(algo) => { encAlgo = algo ; return identityCipher() ; },
                createDecipheriv:() => { decCalled = true ; return identityCipher() ; },
            }) ;
            try {
                $encrypt("0123456789abcdef", KEY) ;
                t.expect0(encAlgo).is("aes-256-cbc") ;
                $decrypt("0".repeat(64), KEY) ;
                t.expect1(decCalled).true() ;
            }
            finally { $setCryptoProvider(null) ; }
        }) ;

        group.unary("a provider giving only createCipheriv keeps the native createDecipheriv", async (t) => {
            const KEY = "0123456789abcdef0123456789abcdef" ;
            let encCalls = 0 ;
            $setCryptoProvider({ createCipheriv:(algo, key, iv) => { encCalls++ ; return createCipheriv(algo, key, iv) ; } }) ;
            try {
                const enc = $encrypt("secret message", KEY) as string ;
                t.expect0(encCalls).is(1) ;
                t.expect1($decrypt(enc, KEY)).is("secret message") ;
            }
            finally { $setCryptoProvider(null) ; }
        }) ;

        group.unary("clearing the provider restores the built-in encryption round-trip", async (t) => {
            $setCryptoProvider({}) ;
            t.expect0($cryptoProvider()).is({}) ;
            const KEY = "0123456789abcdef0123456789abcdef" ;
            const enc = $encrypt("secret message", KEY) as string ;
            t.expect1($ok(enc)).true() ;
            t.expect2($decrypt(enc, KEY)).is("secret message") ;
        }) ;
    }),
    TSTest.group("crypto.ts — IV copy, prototype wrappers, data-source decrypt", async (group) => {
        group.unary("$commonInitializationVectorCopy() returns an independent copy", async (t) => {
            const a = $commonInitializationVectorCopy() ;
            const b = $commonInitializationVectorCopy() ;
            t.expect0(a.length).is(16) ;
            t.expect1(a).is(b) ;
            a[0] = a[0] ^ 0xff ;
            t.expect2(a).isnot($commonInitializationVectorCopy()) ;   // mutating the copy left the source alone
        }) ;

        group.unary("String / non-Buffer Uint8Array crc & hash prototype wrappers", async (t) => {
            const u = new Uint8Array([49, 50, 51, 52, 53, 54, 55, 56, 57]) ;   // "123456789"
            t.expect0('123456789'.crc16()).is(0xBB3D) ;
            t.expect1('123456789'.crc32()).is(0xCBF43926) ;
            t.expect2(u.crc16()).is(0xBB3D) ;
            t.expect3(u.crc32()).is(0xCBF43926) ;
            t.expect4(u.hash(SHA256)).is('15e2b0d3c33891ebb0f1ef609ec419420c20e320ce94c65fbc8c3312448eb225') ;
            t.expect5(Buffer.from(u.slowhash({ method:SHA256, dataOutput:true }) as Uint8Array).toString('hex'))
                .is('15e2b0d3c33891ebb0f1ef609ec419420c20e320ce94c65fbc8c3312448eb225') ;
        }) ;

        group.unary("$sha224 / $sha384 direct string & data output", async (t) => {
            const abc = Buffer.from('abc') ;
            t.expect0($sha224(abc)).is('23097d223405d8228642a477bda255b32aadbce4bda0b3f7e36c9da7') ;
            t.expect1($sha384(abc)).is('cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7') ;
            t.expect2(Buffer.from($sha224(abc, true) as Uint8Array).toString('hex')).is('23097d223405d8228642a477bda255b32aadbce4bda0b3f7e36c9da7') ;
        }) ;

        group.unary("$slowhash unknown method throws", async (t) => {
            t.expect0(() => $slowhash('x', { method:'MD5' as any })).throws(/hashing method is unknown/) ;
        }) ;

        // golden values computed with the original if/else implementation of $slowhash(),
        // to protect the method dispatch, the options handling and the error message
        group.unary("$slowhash golden values (options, data output, encodings, errors)", async (t) => {
            const hex = (d:string|Uint8Array) => Buffer.from(d as Uint8Array).toString('hex') ;
            t.expect0($slowhash('', null)).is('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855') ;
            t.expect1($slowhash('héllo €😀', { encoding:'utf8' })).is('5350f147c6ff4293fd01390ef97e6cdb1cf3ad691d5c47f77246262f59dd1003') ;
            t.expect2($slowhash('héllo', { method:SHA1, encoding:'latin1' })).is('028db752c14604d624e8b1c121d600c427b8a3ba') ;
            t.expect3(hex($slowhash('abc', { method:SHA1, dataOutput:true }))).is('a9993e364706816aba3e25717850c26c9cd0d89d') ;
            t.expect4(hex($slowhash('abc', { method:SHA224, dataOutput:true }))).is('23097d223405d8228642a477bda255b32aadbce4bda0b3f7e36c9da7') ;
            t.expect5(hex($slowhash('abc', { method:SHA256, dataOutput:true }))).is('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad') ;
            t.expect6(hex($slowhash('abc', { method:SHA384, dataOutput:true }))).is('cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7') ;
            t.expect7(hex($slowhash('abc', { method:SHA512, dataOutput:true }))).is('ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f') ;
            t.expect8($slowhash(new Uint8Array([0, 255, 128]), { method:null, encoding:'utf8' })).is('f742b965f156c10374bc23aea96e3a8aff8facd6fc079defeaa30219ad86f211') ;
            // only the exact method strings are accepted: no prototype keys, no String objects, no lowercase
            t.expectA(() => $slowhash('x', { method:'toString' as any })).throws(/^\$slowHash\(\) : toString hashing method is unknown$/) ;
            t.expectB(() => $slowhash('x', { method:'__proto__' as any })).throws(/^\$slowHash\(\) : __proto__ hashing method is unknown$/) ;
            t.expectC(() => $slowhash('x', { method:new String('SHA1') as any })).throws(/^\$slowHash\(\) : SHA1 hashing method is unknown$/) ;
            t.expectD(() => $slowhash('x', { method:'sha256' as any })).throws(/^\$slowHash\(\) : sha256 hashing method is unknown$/) ;
        }) ;

        group.unary("$decrypt from a TSData source (not an hexa string)", async (t) => {
            const key256 = "my32octetskeyforcryptingZPOL1na0" ;
            const enc = $encrypt("secret message", key256, { dataOutput:true }) ;
            t.expect0(enc).filled() ;
            const dec = $decrypt(enc!, key256, { dataOutput:true }) ;
            t.expect1(`${dec}`).is("secret message") ;

            const enc2 = $encrypt("hello world", "crypt16octetskey", { algorithm:AES128, noInitializationVector:true, dataOutput:true }) ;
            const dec2 = $decrypt(enc2!, "crypt16octetskey", { algorithm:AES128, noInitializationVector:true }) ;
            t.expect2(dec2).is("hello world") ;
        }) ;

        group.unary("$decrypt() ignores the white spaces around an hexadecimal source (1.8.15)", async (t) => {
            const key = "my32octetskeyforcryptingZPOL1na0" ;
            const enc = $encrypt("  secret  ", key) as string ;
            t.expect0($decrypt(' \t' + enc + '\r\n', key)).is("  secret  ") ;                       // the text keeps its own spaces
            t.expect1($decrypt(enc.slice(0, 40) + ' ' + enc.slice(40), key)).null() ;            // not inside
            t.expect2($decrypt(' ' + $encrypt("abc", key, { noInitializationVector:true }) + '\n', key, { noInitializationVector:true })).is("abc") ;
        }) ;
        group.unary("$encrypt() / $decrypt() refuse bad sources and bad keys", async (t) => {
            const key = "my32octetskeyforcryptingZPOL1na0" ;
            const noIV = { noInitializationVector:true } ;
            const enc = $encrypt("secret message", key, noIV) as string ;
            t.expect0(enc.length).is(32) ;
            t.expect1($decrypt(enc, key, noIV)).is("secret message") ;

            t.expect2($decrypt("abc", key)).null() ;                       // not a multiple of the block length
            t.expect3($decrypt(enc, key)).null() ;                         // one block only: too short with an initialization vector
            t.expect4($decrypt(new Uint8Array(15), key, noIV)).null() ;    // 15 bytes
            t.expect5($decrypt("z".repeat(32), key, noIV)).null() ;        // not an hexa string
            t.expect6($decrypt(enc, "a too short key", noIV)).null() ;     // bad key length
            t.expect7($decrypt(enc, "my32octetskeyforcryptingZPOL1na1", noIV)).null() ;  // wrong key: bad padding
            const tampered = enc.slice(0, 30) + (enc.slice(30) === '00' ? '01' : '00') ;
            t.expect8($decrypt(tampered, key, noIV)).null() ;              // modified content: bad padding

            t.expect9($encrypt("secret message", "a too short key")).null() ;
            t.expectA($encrypt("", key)).null() ;
            t.expectB($encrypt(new Uint8Array(0), key)).null() ;
        }) ;

        group.unary("$password() length errors and options", async (t) => {
            t.expect0(() => $password(2)).toThrow('$password(): asked length is too short (2<3) for your generation options') ;
            t.expect1(() => $password(3, { usesLowercase:true, usesUppercase:true, usesDigits:true, usesSpecials:true })).toThrow(/too short \(3<4\)/) ;
            t.expect2(() => $password(65)).toThrow('$password(): asked length is too long (65>64)') ;
            t.expect3($password(64).length).is(64) ;
            const opts = {} ;
            t.expect4(/^[a-z]{8}$/.test($password(8, opts))).true() ;   // lowercase letters by default
            t.expect5(opts).is({}) ;                               // the given options used to be modified

            const unambiguous = { usesLowercase:true, usesUppercase:true, usesDigits:true, usesSpecials:true, excludesAmbiguous:true } ;
            let failures = 0 ;
            for (let i = 0 ; i < 1000 ; i++) {
                const len = 4 + i % 61, p = $password(len, unambiguous) ;
                if (p.length !== len || /[lIoO01]/.test(p) || !/[a-z]/.test(p) || !/[A-Z]/.test(p) || !/\d/.test(p) || !/[^a-zA-Z\d]/.test(p)) { failures++ ; }
            }
            t.expect6(failures).is(0) ;
        }) ;

        group.unary("$encrypt() failure returns null without logging", async (t) => {
            const originalLog = console.log ;
            let logged = 0 ;
            $setCryptoProvider({ createCipheriv:() => { throw new Error('cipher failure') ; } }) ;
            console.log = () => { logged++ ; } ;
            try {
                t.expect0($encrypt("secret message", "my32octetskeyforcryptingZPOL1na0")).null() ;
            }
            finally {
                console.log = originalLog ;
                $setCryptoProvider(null) ;
            }
            t.expect1(logged).is(0) ;   // the error used to be written in the console
        }) ;

        group.unary("native hash failure returns null or falls back without logging", async (t) => {
            const originalLog = console.log ;
            let logged = 0 ;
            const data = Uint8Array.from([0x68, 0x61, 0x73, 0x68, 0x20, 0x6d, 0x65]) ; // "hash me"
            $setCryptoProvider({ createHash:() => { throw new Error('no such hash') ; } }) ;
            console.log = () => { logged++ ; } ;
            try {
                t.expect0($nativeHash(data, SHA512)).null() ;
                t.expect1($hash(data, SHA512)).is(createHash('sha512').update(data).digest('hex')) ;   // $slowhash() fallback
                t.expect2($hash(data, SHA384)).is(createHash('sha384').update(data).digest('hex')) ;
            }
            finally {
                console.log = originalLog ;
                $setCryptoProvider(null) ;
            }
            t.expect3(logged).is(0) ;   // a warning used to be written in the console
        }) ;
    }),
    TSTest.group("$random() bytes pool", async (group) => {
        group.unary("draws from the pool are uniform and in range", async (t) => {
            $setCryptoProvider(null) ;
            const counts = new Array(10).fill(0) ;
            let outside = 0 ;
            for (let i = 0 ; i < 50000 ; i++) { const r = $random(10) ; if (r < 0 || r >= 10 || !Number.isInteger(r)) { outside++ ; } else { counts[r]++ ; } }
            t.expect0(outside).is(0) ;
            t.expect1(counts.every(c => c > 4500 && c < 5500)).true() ; // 5000 expected, the pool is refilled many times
            t.expect2($shuffle([1, 2, 3, 4, 5, 6]).sort()).is([1, 2, 3, 4, 5, 6]) ;
            t.expect3($random(1)).is(0) ;
        }) ;
        group.unary("a provider is used at once, 7 bytes by draw, even after pool draws", async (t) => {
            $setCryptoProvider(null) ;
            $random(100) ; // fills the pool
            const asked:number[] = [] ;
            $setCryptoProvider({ randomBytes:(n) => { asked.push(n) ; return new Uint8Array(n).fill(1) ; } }) ;
            try {
                const v = $random(1000) ;
                t.expect0(asked).is([7]) ;
                t.expect1(v).is((1 + 0x100 + 0x10000 + 0x1000000 + 0x100000000 + 0x10000000000 + 0x1000000000000) % 1000) ;
                $random(1000) ;
                t.expect2(asked).is([7, 7]) ;
            }
            finally { $setCryptoProvider(null) ; }
            let grv = 0 ;
            $setCryptoProvider({ getRandomValues:(a:any) => { grv += a.length ; return a ; } }) ;
            try { $random(1000) ; t.expect3(grv).is(7) ; }
            finally { $setCryptoProvider(null) ; }
            t.expect4($random(1000) < 1000).true() ;
        }) ;
    }),
    TSTest.group("crypto functions refuse a plain array holding a non byte element (1.8.13)", async (group) => {
        group.unary("hash, crc, sha, encrypt, decrypt and initialization vector", async (t) => {
            const nb = (fn:string, i:number, v:string) => (e:any) => e instanceof TSError && e.message === `${fn}: element #${i} (${v}) is not a byte (an integer from 0 to 255).` ;
            const bad = [1, 2, 256] as any ;
            const key = 'k'.repeat(32) ;
            t.expect0(() => $hash(bad)).throws(nb('$hash()', 2, '256')) ;
            t.expect1(() => $nativeHash(bad)).throws(nb('$nativeHash()', 2, '256')) ;
            t.expect2(() => $slowhash(bad)).throws(nb('$slowhash()', 2, '256')) ;
            t.expect3(() => $crc16(bad)).throws(nb('$crc16()', 2, '256')) ;
            t.expect4(() => $crc32(bad)).throws(nb('$crc32()', 2, '256')) ;
            t.expect5(() => $sha1(bad)).throws(nb('$sha1()', 2, '256')) ;
            t.expect6(() => $sha224(bad)).throws(nb('$sha224()', 2, '256')) ;
            t.expect7(() => $sha256(bad)).throws(nb('$sha256()', 2, '256')) ;
            t.expect8(() => $sha384(bad)).throws(nb('$sha384()', 2, '256')) ;
            t.expect9(() => $sha512(bad)).throws(nb('$sha512()', 2, '256')) ;
            t.expectA(() => $encrypt(bad, key)).throws(nb('$encrypt()', 2, '256')) ;
            t.expectB(() => $encrypt('text', [1, 256] as any)).throws(nb('$encrypt()', 1, '256')) ;
            const encrypted = new Array(32).fill(1) ;
            encrypted[20] = 256 ;
            t.expectC(() => $decrypt(encrypted as any, key)).throws(nb('$decrypt()', 20, '256')) ;
            encrypted[20] = 1 ; encrypted[5] = -1 ;
            t.expectD(() => $decrypt(encrypted as any, key)).throws(nb('$decrypt()', 5, '-1')) ;
            t.expectE(() => $setCommonItializationVector([...new Array(15).fill(0), 300] as any)).throws(nb('$setCommonItializationVector()', 15, '300')) ;
            // valid arrays give the same results as the typed arrays
            t.expectF($hash([1, 2, 3] as any)).is($hash(Buffer.from([1, 2, 3]))) ;
            t.expectG($crc32([1, 2, 3] as any)).is($crc32(Uint8Array.from([1, 2, 3]))) ;
            t.expectH($sha256([1, 2, 3] as any)).is($sha256(Buffer.from([1, 2, 3]))) ;
            t.expectI($slowhash([1, 2, 3] as any)).is($slowhash(Buffer.from([1, 2, 3]))) ;
        }) ;
    }),
    TSTest.group("crypto functions refuse a string character which the encoding cannot write (1.8.15)", async (group) => {
        const ue = (fn:string, u:string, i:number, cs:string, hint:boolean = true) => (e:any) => e instanceof TSError && e.message === `${fn}: character U+${u} at index ${i} cannot be encoded in ${cs}${hint ? " (use encoding:'utf8' for any text)" : ''}` ;
        group.unary("hash, hmac and crc of strings", async (t) => {
            // € and ¬ (U+20AC and U+00AC) used to give the same binary hash
            t.expect0(() => $hash('€')).throws(ue('$hash()', '20AC', 0, 'latin1')) ;
            t.expect1(() => 'a€'.hash()).throws(ue('$hash()', '20AC', 1, 'latin1')) ;
            t.expect2(() => $nativeHash('€')).throws(ue('$nativeHash()', '20AC', 0, 'latin1')) ; // not a silent null
            t.expect3($hash('€', SHA256, 'utf8')).is($hash(Buffer.from('€', 'utf8'))) ;
            t.expect4($hash('é')).is('de2e331d891ae267a7009cb45b4e8830f170e0c937288ea2731a1941c7a53b0d') ; // the byte 0xE9, as in 1.8.14
            t.expect5(() => $hmac('x', 'k€')).throws(ue('$hmac()', '20AC', 1, 'latin1')) ;
            t.expect6(() => $crc32('😀')).throws(ue('$crc32()', '1F600', 0, 'latin1')) ;
            t.expect7(() => $hash('a\uD800', SHA256, 'utf8')).throws(ue('$hash()', 'D800', 1, 'utf8', false)) ; // a lone surrogate
        }) ;
        group.unary("$encrypt() / $decrypt() texts and string keys", async (t) => {
            const key = 'k'.repeat(32), badKey = 'k'.repeat(31) + '€' ;
            const utf8 = { encoding:'utf8' as const } ;
            const enc = $encrypt('café €', key, utf8) as string ;
            t.expect0($decrypt(enc, key, utf8)).is('café €') ;
            t.expect1(() => $encrypt('€', key)).throws(ue('$encrypt()', '20AC', 0, 'latin1')) ;  // binary by default
            t.expect2(() => $encrypt('text', badKey, utf8)).throws(ue('$encrypt()', '20AC', 31, 'latin1')) ;
            t.expect3(() => $decrypt(enc, badKey, utf8)).throws(ue('$decrypt()', '20AC', 31, 'latin1')) ;
            t.expect4($decrypt(enc, key, { encoding:'ascii' })).null() ;   // the decrypted bytes are not an ASCII text
            const bytes = Uint8Array.from([0x41, 0xC3, 0x28]) ;            // not an UTF-8 text
            const encb = $encrypt(bytes, key) as string ;
            t.expect5($decrypt(encb, key, utf8)).null() ;
            t.expect6($decrypt(encb, key)).is(String.fromCharCode(0x41, 0xC3, 0x28)) ;
            t.expect7($decrypt(encb, key, { ...utf8, dataOutput:true })).is(new TSData(bytes)) ;
        }) ;
    }),
    TSTest.group("SHA-3 hash functions", async (group) => {
        // [empty message, 'abc', 200 bytes 0xA3 (1600 bits)] : FIPS 202 / NIST examples
        const vectors:TSDictionary<string[]> = {
            SHA3224: [
                '6b4e03423667dbb73b6e15454f0eb1abd4597f9a1b078e3f5b5a6bc7',
                'e642824c3f8cf24ad09234ee7d3c766fc9a3a5168d0c94ad73b46fdf',
                '9376816aba503f72f96ce7eb65ac095deee3be4bf9bbc2a1cb7e11e0'
            ],
            SHA3256: [
                'a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a',
                '3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532',
                '79f38adec5c20307a98ef76e8324afbfd46cfd81b22e3973c65fa1bd9de31787'
            ],
            SHA3384: [
                '0c63a75b845e4f7d01107d852e4c2485c51a50aaaa94fc61995e71bbee983a2ac3713831264adb47fb6bd1e058d5f004',
                'ec01498288516fc926459f58e2c6ad8df9b473cb0fc08c2596da7cf0e49be4b298d88cea927ac7f539f1edf228376d25',
                '1881de2ca7e41ef95dc4732b8f5f002b189cc1e42b74168ed1732649ce1dbcdd76197a31fd55ee989f2d7050dd473e8f'
            ],
            SHA3512: [
                'a69f73cca23a9ac5c8b567dc185a756e97c982164fe25859e0d1dcc1475c80a615b2123af1f5f94c11e3e9402c3ac558f500199d95b6d3e301758586281dcd26',
                'b751850b1a57168a5693cd924b6b096e08f621827444f70d884f5d0240d2712e10e116e9192af3c91a7ec57647e3934057340b4cf408d5a56592f8274eec53f0',
                'e76dfad22084a8b1467fcf2ffa58361bec7628edf5f3fdc0e4805dc48caeeca81b7c13c30adf52a3659584739a2df46be589c51ca1a4a8416df6545a1ce8ba00'
            ]
        } ;
        // SHA3-256 of the concatenated hexa digests of the lengths 0 to 300 (see below), computed with node createHash()
        const digestsOfDigests:TSDictionary<string> = {
            SHA3224: '1f2136a7fa209bcf3afa19f351a219c002d57e5f1b4e2fc389beec2752b5965d',
            SHA3256: 'dbe859164b52d7217a90c3a6407d53e2a20763b2cb8f76a0a9d7691df4e99697',
            SHA3384: 'cde8bf86c7c4d11a1e271853b26038400ef5a78d96e3385688e2fb3b09d68eb7',
            SHA3512: '71929251bc7eb51b193bf8bf8128fa87a692c252748e9844f0213b0a47886cbd'
        } ;

        group.unary("FIPS 202 vectors: empty message, 'abc', 200 x 0xA3", async (t) => {
            const abc = Buffer.from('abc') ;
            const a3 = new Uint8Array(200).fill(0xa3) ;
            for (const h of __sha3) {
                const v = vectors[h.method] ;
                t.expect([h.str(null), h.str(abc), h.str(a3)], `s${h.bits}`).is(v) ;
                t.expect([_hex(h.data(new Uint8Array(0))), _hex(h.data(abc)), _hex(h.data(a3))], `d${h.bits}`).is(v) ;
            }
        }) ;

        group.unary("lengths 0 to 300 at byte offsets 0 to 7 (all block boundaries)", async (t) => {
            const m = new Uint8Array(308) ;
            for (let i = 0 ; i < m.length ; i++) { m[i] = (i * 167 + 13) & 255 ; }
            for (const h of __sha3) {
                let all = '' ;
                for (let len = 0 ; len <= 300 ; len++) { all += h.str(m.subarray(len % 8, len % 8 + len)) ; }
                t.expect(TSCrypto.sha3256String(Buffer.from(all, 'latin1')), `l${h.bits}`).is(digestsOfDigests[h.method]) ;
            }
        }) ;

        group.unary("same digests as node createHash() on random unaligned data of lengths 0 to 300", async (t) => {
            if (!$ok(_nodeSHA3(256, new Uint8Array(0)))) { return ; } // the crypto polyfill of the browser bundles has no SHA-3
            const big = new Uint8Array(320) ;
            big.set($randomBytes(320)) ;
            for (const h of __sha3) {
                const failures:number[] = [] ;
                for (let len = 0 ; len <= 300 ; len++) {
                    const d = big.subarray(1 + len % 7, 1 + len % 7 + len) ; // byteOffset 1 to 7
                    const n = _nodeSHA3(h.bits, d) ;
                    if (h.str(d) !== n || _hex(h.data(d)) !== n || h.fn(d) !== n) { failures.push(len) ; }
                }
                t.expect(failures, `n${h.bits}`).is([]) ;
            }
        }) ;

        group.unary("$hash(), $slowhash(), $sha3xxx() and the prototype methods", async (t) => {
            const u = Buffer.from(text) ;
            for (const h of __sha3) {
                const s = h.str(u) ;
                const results = [
                    $hash(text, h.method), $hash(u, h.method), $slowhash(text, { method:h.method }), h.fn(u), _hex(h.fn(u, true)),
                    _hex($slowhash(u, { method:h.method, dataOutput:true }))
                ] ;
                t.expect(results, `h${h.bits}`).is(new Array(results.length).fill(s)) ;
            }
            const s256 = TSCrypto.sha3256String(u) ;
            const ab = new Uint8Array(u).buffer ;
            const td = new TSData(u) ;
            const protos = [
                text.hash(SHA3256), u.hash(SHA3256), new Uint8Array(u).hash(SHA3256), ab.hash(SHA3256), td.hash(SHA3256),
                text.slowhash({ method:SHA3256 }), ab.slowhash({ method:SHA3256 }), td.slowhash({ method:SHA3256 })
            ] ;
            t.expect0(protos).is(new Array(protos.length).fill(s256)) ;
        }) ;

        group.unary("a crypto provider receives the node SHA-3 algorithm names", async (t) => {
            const seen:string[] = [] ;
            $setCryptoProvider({ createHash:(algo) => {
                seen.push(algo) ;
                return { update() {}, digest() { return "beef" ; } } ;
            }}) ;
            try {
                for (const h of __sha3) { $nativeHash('x', h.method) ; }
                t.expect0(seen).is(['sha3-224', 'sha3-256', 'sha3-384', 'sha3-512']) ;
            }
            finally { $setCryptoProvider(null) ; }
        }) ;
    }),
    TSTest.group("HMAC and constant time comparison", async (group) => {
        group.unary("RFC 2202 (HMAC-SHA1), RFC 4231 (HMAC-SHA2) and HMAC-SHA3 vectors", async (t) => {
            for (const method of __hmacMethods) {
                const cases = method === SHA1 ? __rfc2202Cases : __rfc4231Cases ;
                const expected = __hmacVectors[method] ;
                t.expect(cases.map(([k, d]) => $hmac(d, k, method)), `n-${method}`).is(expected) ;
                t.expect(cases.map(([k, d]) => $slowhmac(d, k, method)), `s-${method}`).is(expected) ;
                t.expect(cases.map(([k, d]) => _hex($hmac(d, k, method, { dataOutput:true }))), `nd-${method}`).is(expected) ;
                t.expect(cases.map(([k, d]) => _hex($slowhmac(d, k, method, { dataOutput:true }))), `sd-${method}`).is(expected) ;
            }
            // NIST HMAC-SHA3-256 example: 32 bytes key 00..1f, 'Sample message for keylen<blocklen'
            const nistKey = Uint8Array.from({ length:32 }, (_, i) => i) ;
            t.expect0($slowhmac('Sample message for keylen<blocklen', nistKey, SHA3256)).is('4fe8e202c4f058e8dddc23d8c34e467343e23555e24fc2f025d598f558f67205') ;
            t.expect1($hmac('Sample message for keylen<blocklen', nistKey, SHA3256)).is('4fe8e202c4f058e8dddc23d8c34e467343e23555e24fc2f025d598f558f67205') ;
        }) ;

        group.unary("pure TypeScript HMAC equals the native one (keys around the block size, messages of 0 to 300 bytes)", async (t) => {
            const messages = Array.from({ length:44 }, (_, i) => $randomBytes(Math.min(i * 7, 300))) ;
            for (const method of __hmacMethods) {
                const block = __hmacBlocks[method] ;
                const failures:string[] = [] ;
                for (const klen of [0, 1, block - 1, block, block + 1, 2 * block + 3]) {
                    const key = $randomBytes(klen) ;
                    for (const m of messages) {
                        const expected = $ok(_nodeHmac(method, key, m)) ? _nodeHmac(method, key, m) : $hmac(m, key, method) ;
                        if ($slowhmac(m, key, method) !== expected) { failures.push(`${klen}/${m.length}`) ; }
                    }
                }
                t.expect(failures, `r-${method}`).is([]) ;
            }
        }) ;

        group.unary("$hmac() arguments: strings, encodings, default and unknown methods, crypto provider", async (t) => {
            t.expect0($hmac('what do ya want for nothing?', 'Jefe')).is(__hmacVectors.SHA256[1]) ; // SHA256 by default
            t.expect1($hmac('what do ya want for nothing?', 'Jefe', null)).is(__hmacVectors.SHA256[1]) ;
            t.expect2($hmac('été', 'clé')).is($hmac(Buffer.from('été', 'latin1'), Buffer.from('clé', 'latin1'))) ; // binary strings by default
            t.expect3($hmac('été', 'clé', SHA256, { encoding:'utf8', keyEncoding:'utf8' })).is($hmac(Buffer.from('été', 'utf8'), Buffer.from('clé', 'utf8'))) ;
            t.expect4($slowhmac('été', 'clé', SHA512, { encoding:'utf8', keyEncoding:'utf8' })).is($hmac(Buffer.from('été', 'utf8'), Buffer.from('clé', 'utf8'), SHA512)) ;
            t.expect5($hmac('', '')).is($slowhmac(new Uint8Array(0), new Uint8Array(0))) ;
            t.expect6($hmac(new TSData(Buffer.from('Hi There')), new Uint8Array(20).fill(0x0b), SHA384)).is(__hmacVectors.SHA384[0]) ;
            t.expect7($hmac('x', 'k', SHA256, { dataOutput:true }) instanceof Uint8Array).true() ;
            t.expect8(() => $hmac('x', 'k', 'MD5' as any)).toThrow() ;
            t.expect9(() => $slowhmac('x', 'k', 'toString' as any)).toThrow() ;
            t.expectA(() => $hmac([1, 256] as any, 'k')).toThrow() ;

            const seen:string[] = [] ;
            $setCryptoProvider({ createHmac:(algo, key) => {
                seen.push(`${algo}:${key.length}`) ;
                return { update() {}, digest() { return 'beef' ; } } ;
            }}) ;
            try {
                t.expectB($hmac('x', 'key', SHA3384)).is('beef') ;
                t.expectC(seen).is(['sha3-384:3']) ;
                $setCryptoProvider({ createHmac:() => { throw new Error('no hmac') ; } }) ;
                t.expectD($hmac('what do ya want for nothing?', 'Jefe', SHA224)).is(__hmacVectors.SHA224[1]) ; // silent fall back
            }
            finally { $setCryptoProvider(null) ; }
        }) ;

        group.unary("$timingSafeEqual() and TSCrypto.timingSafeEqual()", async (t) => {
            const a = Uint8Array.from([1, 2, 3, 4]) ;
            t.expect0($timingSafeEqual(a, Buffer.from([1, 2, 3, 4]))).true() ;
            t.expect1($timingSafeEqual(a, Uint8Array.from([1, 2, 3, 5]))).false() ;
            t.expect2($timingSafeEqual(a, Uint8Array.from([1, 2, 3]))).false() ;
            t.expect3($timingSafeEqual(a, Uint8Array.from([1, 2, 3, 4, 0]))).false() ;
            t.expect4($timingSafeEqual('', new Uint8Array(0))).true() ;
            t.expect5($timingSafeEqual('', 'a')).false() ;
            t.expect6($timingSafeEqual('é', Uint8Array.from([0xc3, 0xa9]))).true() ; // strings are UTF-8 bytes
            t.expect7($timingSafeEqual('abc', 'abd')).false() ;
            t.expect8($timingSafeEqual(__hmacVectors.SHA256[0], $hmac('Hi There', new Uint8Array(20).fill(0x0b)) as string)).true() ;
            t.expect9([
                TSCrypto.timingSafeEqual(a, Uint8Array.from([1, 2, 3, 4])), TSCrypto.timingSafeEqual(a, Uint8Array.from([1, 2, 3, 5])),
                TSCrypto.timingSafeEqual(a, Uint8Array.from([1, 2, 3])), TSCrypto.timingSafeEqual(Uint8Array.from([1, 2, 3]), a), 
                TSCrypto.timingSafeEqual(Uint8Array.from([0]), new Uint8Array(0)), TSCrypto.timingSafeEqual(new Uint8Array(0), new Uint8Array(0))
            ]).is([true, false, false, false, false, true]) ;
            t.expectA(() => $timingSafeEqual([1, 300] as any, 'a')).toThrow() ;
        }) ;
    }),
    TSTest.group("Authenticated encryption: $sealedEncrypt() / $sealedDecrypt() (1.8.16)", async (group) => {
        const key = "my32octetskeyforcryptingZPOL1na0", key16 = "crypt16octetskey", text = "  café €  " ;
        const utf8 = { encoding:'utf8' as const } ;
        const hexa = (b:Uint8Array) => Buffer.from(b).toString('hex').toUpperCase() ;

        group.unary("round trips: text and bytes, AES256 and AES128, hexa and TSData outputs", async (t) => {
            const sealed = $sealedEncrypt(text, key, utf8) as string ;
            t.expect0(sealed.length).is(2 * (1 + 16 + 16 + 32)) ;                // 13 UTF-8 bytes: one encrypted block
            t.expect1(sealed.slice(0, 2) + (sealed === sealed.toUpperCase())).is('01true') ;   // version, uppercase hexa
            t.expect2($sealedDecrypt(sealed, key, utf8)).is(text) ;
            t.expect3($sealedDecrypt(' \t' + sealed + '\r\n', key, utf8)).is(text) ;   // white spaces around an hexa source
            t.expect4($sealedEncrypt(text, key, utf8)).isnot(sealed) ;                 // random initialization vector

            const bytes = Uint8Array.from({ length:40 }, (_, i) => (i * 37) & 0xFF) ;
            const opts = { algorithm:AES128, dataOutput:true } ;
            const data = $sealedEncrypt(new TSData(bytes), Buffer.from(key16), opts) as TSData ;
            t.expect5(data instanceof TSData).true() ;
            t.expect6(data.length).is(($encrypt(bytes, key16, opts) as TSData).length + 33) ;
            t.expect7(hexa(($sealedDecrypt(data, key16, opts) as TSData).mutableBuffer)).is(hexa(bytes)) ;
            t.expect8(hexa(($sealedDecrypt(data.hexaString(true), key16, opts) as TSData).mutableBuffer)).is(hexa(bytes)) ;
        }) ;

        group.unary("fixed vectors (IV 00…0F) freeze the format and the key derivation", async (t) => {
            $setCryptoProvider({ randomBytes:(n) => Uint8Array.from({ length:n }, (_, i) => i) }) ;
            try {
                t.expect0($sealedEncrypt('foundation-ts', key)).is(__sealedVector256) ;
                t.expect1($sealedEncrypt('foundation-ts', key16, { algorithm:AES128 })).is(__sealedVector128) ;
            }
            finally { $setCryptoProvider(null) ; }
            t.expect2($sealedDecrypt(__sealedVector256, key)).is('foundation-ts') ;
            t.expect3($sealedDecrypt(__sealedVector128, key16, { algorithm:AES128 })).is('foundation-ts') ;
        }) ;

        group.unary("any modification, a wrong key or a bad message gives null", async (t) => {
            const sealed = Buffer.from($sealedEncrypt(text, key, utf8) as string, 'hex') ;
            const flipped = (i:number) => { const b = Buffer.from(sealed) ; b[i] ^= 0x10 ; return b ; } ;
            // version, IV, encrypted data, tag
            t.expect0([0, 5, 20, sealed.length - 1].map(i => $sealedDecrypt(flipped(i), key, utf8))).is([null, null, null, null]) ;
            t.expect1([
                sealed.subarray(0, sealed.length - 1), sealed.subarray(0, sealed.length - 16),   // truncated
                Buffer.concat([sealed, Buffer.alloc(1)]), Buffer.concat([sealed, Buffer.alloc(16)])  // lengthened
            ].map(b => $sealedDecrypt(b, key, utf8))).is([null, null, null, null]) ;
            t.expect2($sealedDecrypt(sealed, "my32octetskeyforcryptingZPOL1na1", utf8)).null() ;  // wrong key
            t.expect3($sealedDecrypt(sealed, key16, utf8)).null() ;                               // key of a wrong length
            t.expect4($sealedEncrypt(text, key, { ...utf8, algorithm:AES128 })).null() ;

            // an unknown version with a valid tag (MAC key derived as documented: resealing the original gives it back)
            const macKey = $hmac('foundation-ts sealed v1 mac', key, SHA256, { dataOutput:true }) as Uint8Array ;
            const retagged = (body:Uint8Array) => Buffer.concat([body, $hmac(body, macKey, SHA256, { dataOutput:true }) as Uint8Array]) ;
            const v2 = Buffer.from(sealed.subarray(0, -32)) ; v2[0] = 2 ;
            t.expect5(retagged(sealed.subarray(0, -32))).is(sealed) ;
            t.expect6($sealedDecrypt(retagged(v2), key, utf8)).null() ;

            t.expect7($sealedDecrypt($encrypt(text, key, utf8) as string, key, utf8)).null() ;    // not a sealed message
            t.expect8($sealedDecrypt(sealed, key, { encoding:'ascii' })).null() ;                // not an ASCII text
            t.expect9($sealedEncrypt('', key)).null() ;
        }) ;

        group.unary("a character which the encoding cannot write is a TSError", async (t) => {
            t.expect0(() => $sealedEncrypt(text, key)).toThrow(/^\$sealedEncrypt\(\): character U\+20AC/) ;
            t.expect1(() => $sealedDecrypt('00', '€'.repeat(32))).toThrow(/^\$sealedDecrypt\(\): character U\+20AC/) ;
        }) ;
    }) ,
    TSTest.group("Pure TS SHA-224/256 and SHA-3 at the block boundaries (1.8.16)", async (group) => {
        // (i * 31 + 7) & 255 bytes, digests computed with node createHash()
        const pattern = (n:number) => Uint8Array.from({ length:n }, (_, i) => (i * 31 + 7) & 255) ;

        group.unary("SHA-256 around the 64 bytes blocks and the 56 bytes padding limit", async (t) => {
            const v:TSDictionary<string> = {
                55:'8aa994584139d128848eeebc4e815639ba5ab6e6e39574195a63ac4f14f7c43b', 56:'ad574708f75c044c9b85de64cb568ee7711ff4f36448c6242f053ba8f6cc2b63',
                63:'280ed3e8ff1df845b2e7dfe6ac6cee817bef20e783cc65abc41b818b4d2fe076', 64:'c6ab9724ade5b6a7a1edfffb12f3aa9181351355af8fd08c919952ad211339dd',
                65:'788367c73c7ddf4c53f65e68cc0d943e6227ab55b0e78ba63ace822b1c6301c0', 119:'3d610547d68216dedf7435a4fb6260353911f6b3fd3f18805ddb8be285d726fe',
                120:'1f80156a804cb7862ad113e8200e9d74499723e7c7854d5f48776d3148e09656', 128:'cc548ca2dec1f6fe4f58b2e27aa9c7521607df1130d140b55a4dad0665302356'
            } ;
            for (const [n, d] of Object.entries(v)) {
                const m = pattern(Number(n)) ;
                t.expect(TSCrypto.sha256String(m), `s${n}`).is(d) ;
                t.expect(_hex(TSCrypto.sha256(m)), `d${n}`).is(d) ;
                t.expect($sha256(m), `f${n}`).is(d) ;
            }
        }) ;

        group.unary("SHA-224 and SHA-256: lengths 0 to 300 at byte offsets 0 to 7", async (t) => {
            const m = new Uint8Array(308) ;
            for (let i = 0 ; i < m.length ; i++) { m[i] = (i * 167 + 13) & 255 ; }
            let all224 = '', all256 = '' ;
            for (let len = 0 ; len <= 300 ; len++) {
                const sub = m.subarray(len % 8, len % 8 + len) ;
                all224 += TSCrypto.sha224String(sub) ;
                all256 += TSCrypto.sha256String(sub) ;
            }
            // SHA-256 of the concatenated hexa digests
            t.expect0(TSCrypto.sha256String(Buffer.from(all224))).is('48a765dfc73dbf76bab72193eb2da4f2251e20ca2a2c689659707b1a5bfbd4bb') ;
            t.expect1(TSCrypto.sha256String(Buffer.from(all256))).is('79de172029602ad7809d53b940efb0e2bea694d1421ae5a98c57deb3b35ff3d1') ;
        }) ;

        group.unary("SHA-3: lengths k x rate - 1, k x rate and k x rate + 1 (k = 1 to 3)", async (t) => {
            const v:TSDictionary<string[]> = {
                SHA3224: ['cebd5e21a7cf837343b82f921dcdb51b20e94a30fa97241cb59d859a','3ce60a8c0c0455d78859a85f69a988499f50f34404b7552fb72244f3','62eb48af0677968d04a8b23cfb27e516af1b3126c2cd9900f290c5e8','19a05ad7642ef7ab6787d727a1638f6f21e7d73fbe51e48bad80cec3','bd6b4ce442317a159c28b3b4cc481c040a9c8a4ca1e626fc1e41d7d9','cec72ecf021b16015e68e9f2d9d0802e96e10b9f0900dc38ca4e006c','2f2bb8cea1a290d852c755af308e79bed3c053151bd92b2fa28cebb8','4f132fed93eff74d7de3aeb73b0c1f4298da8cb85888f8fb1ef9d10d','88c2e63f651fcb40fcac5121cfe72b2814b2b0e4a05d94e6b87e8a3a'],
                SHA3256: ['27177c35076523ab12bf3c60c7e340ac833bee9017b0b9d273d25f1bc8759ce1','bf55dd8c0b4dd0f226d019f9b85d74e3d77cd13409e1306665a44cc688a93d6e','b88ad98270115d9a7d164a81476b4b1c999eac7a9b67cfe013c365496a599e11','0a4ee8fd7f5dc6285c6e3901fd80a20e0fed1d40e0bfb6e01b22b822e5b71009','b323515ec9ee619c2c497029753e8a92bb26ef831e9523799cc7b0bfe3f912aa','b6ab1e9b93e1e9fce42f918be7ba286f26c2c5513187a42a8eb666262fc97bed','9a340787800a2df0f6cd0135f28eb5cc84d9baadb4fa548704ac453670900c0f','b1afc0b37bf7992be9929595ac56f660f214f78f5484feaf01b03fb190184d8f','0f2cb57ed1d4d0f1cddd53228e0e80d90021f88b54a473a7ac9ad3ca0fcf3a2f'],
                SHA3384: ['89d3106193588af14d213f1c255f5c41d777c9343d93f761a1f3a62e6bf71e8e0487af222ab85777de9700043b5f9bbc','4f31c05e040f370e5a5fed88aade66aea3224117cdabc87510439766e595091c87ec72f91045d3a637f360ba957f14e9','e146b047ccae1f418cc3816d4ee139ce0a639b9f6d062e78b20fd0b00706e50cf1acd34b728c0729f804dd7a819a81b8','4610ff9e223c44853350b92192c971e50c3209ab94694acf426dfc996ff8b6713617c364d0eeac01b31219f50c3e0996','ce5577e140757f1a4248e4dd53615f6ba83cf061bfb6b5941cc9a58bc34f2bba8f75de4ebca5df1ef80401778e8b2939','003a500b72b97e9f47fc1727d512d096a1762cf7bd514ae24845354b87623554a645dd2ca40a65f54f54bb1da2407ec0','155f4362b77a3b28f4bb257e4945cd4586c88de5e67ef1be7d958c24e532baba08461db353c8f62d22c55f1c81d72f90','175c4c30fe15b44c6374d135a5dc208d72bb782ac03df806ba06e18806ea5d026949acd3db19656110b6d61e099f7e77','8a0580b92655aac390aa6b722b3972640939d185dd5046f8e73b3ef1ae3c91f5cbe1abb70891398e315351ae532b5519'],
                SHA3512: ['15e93a11d76e7f88387b7aff41ec4e220da38c1bfb86ae472321667489308ad1b8b1aa6e2c3413a9e6d558381f27e62177924b53af5c5bcbfaed6e3b42b4105c','9032e99e709fc9205b3f5f15f68f4f02f5afa4ffbed99628ad385247be2b492d82cf4e7871339535baf2424443100cff38587507401d0f241e5006a474788726','8d24425518611222be23bf73f200e9bb9985b21143ddc579c6884cdf6137122477e039b8c174fcfd9df773459c9b048edc855fcd5bccbee8c6533556113f7ecd','f5936fb3d32236ec8e833628620036519d05a5a5e018737d6fe601b665e88a183f1aaff742f017690a82c6e667c2b3232439967329a9f80646df439c97bbf8e1','325163bfe34550a34c220034f05427f523a2f9c23f8a1dda8c52543559b4a3977f6b1c4eae10e219cb0b6f82bd0f8625e44cd750db06e1a808f864a9777b097a','0b9d4c5626ad8d86d0b513b69f32a1e5fc441a5d641b96dab364fa748c555baffe90d3414c912c3a5b6f0b790a1d40f28f3c89167a9dbd5310ba5f55a8c7adb6','fb844b14258fa491fae041ebd7c2a93df47add7e2110b39403902dbff678da7e160593f809ad53d07a2b34df50f23fc4b61ea4c4ea1f3b6efdae94d7212998ca','278b1480c49e65d0e82d2b6fe20d1be6b098084de74c6e91a538f0240f5392d959b1b28f9944bc560cd52f1a445f12b6dd16e1cafda062629b3296140fefb1c6','629ea80e3014da0427c32f90c158b61ebb45cbc4066e292484a41ea2a737d9102d2a5ea4d3b098fd63d20e3031a16a13f2f17fc48a613b5b161c37f414bd7e9e']
            } ;
            const rates:TSDictionary<number> = { SHA3224:144, SHA3256:136, SHA3384:104, SHA3512:72 } ;
            for (const h of __sha3) {
                const r = rates[h.method] ;
                const lengths = [r - 1, r, r + 1, 2*r - 1, 2*r, 2*r + 1, 3*r - 1, 3*r, 3*r + 1] ;
                t.expect(lengths.map(n => h.str(pattern(n))), `s${h.bits}`).is(v[h.method]) ;
                t.expect(lengths.map(n => _hex(h.data(pattern(n)))), `d${h.bits}`).is(v[h.method]) ;
            }
        }) ;
    }) ,
    TSTest.group("$verifyRSASignature()", async (group) => {
        const data = Buffer.from(__rsaData, 'utf8') ;
        const rsaN = __rsaSPKI.slice(56, 314) ; // 00 ‖ n
        const errors:string[] = [] ;
        const failure = (spki:string, sig:string, d:Buffer = data, method?:any):string => {
            errors.length = 0 ;
            return $verifyRSASignature(Buffer.from(spki, 'hex'), Buffer.from(sig, 'hex'), d, method, errors) ? 'true' : errors.join('|') ;
        } ;
        const key = Buffer.from(__rsaSPKI, 'hex') ;
        group.unary("valid signatures: the 9 hash methods, DigestInfo without NULL, dropped leading zero, no NULL in the SPKI", async (t) => {
            for (const [method, sig] of Object.entries(__rsaSignatures)) {
                t.expect($verifyRSASignature(key, Buffer.from(sig, 'hex'), data, method as HashMethod, errors), method).true() ;
            }
            for (const [method, sig] of Object.entries(__rsaNoNullSignatures)) {
                t.expect($verifyRSASignature(key, Buffer.from(sig, 'hex'), data, method as HashMethod, errors), `nn-${method}`).true() ;
            }
            t.expect0(errors).is([]) ; // nothing pushed on success
            t.expect1($verifyRSASignature(key, Buffer.from(__rsaZeroSignature, 'hex'), Buffer.from(__rsaZeroData))).true() ;
            t.expect2($verifyRSASignature(key, Buffer.from(__rsaZeroSignature.slice(2), 'hex'), Buffer.from(__rsaZeroData))).true() ;
            t.expect3(_spki(rsaN, '010001', true)).is(__rsaSPKI) ;
            t.expect4($verifyRSASignature(Buffer.from(_spki(rsaN, '010001', false), 'hex'), Buffer.from(__rsaSignatures.SHA256, 'hex'), data)).true() ;
        }) ;
        group.unary("false for an altered data or signature, a wrong or unknown method, an invalid signature value", async (t) => {
            const altered = __rsaSignatures.SHA256.slice(0, 20) + (__rsaSignatures.SHA256[20] === '0' ? '1' : '0') + __rsaSignatures.SHA256.slice(21) ;
            const noMatch = '$verifyRSASignature(): the signature does not match the data' ;
            t.expect0(failure(__rsaSPKI, __rsaSignatures.SHA256, Buffer.from('signé par foundation-ts', 'utf8'))).is(noMatch) ;
            t.expect1(failure(__rsaSPKI, altered)).is(noMatch) ;
            t.expect2(failure(__rsaSPKI, __rsaSignatures.SHA256, data, SHA512)).is(noMatch) ;
            t.expect3(failure(__rsaSPKI, __rsaGarbageSignature)).is(noMatch) ;
            t.expect4(failure(__rsaSPKI, __rsaSignatures.SHA256, data, 'MD5')).is("$verifyRSASignature(): unknown hash method 'MD5'") ;
            t.expect5(failure(__rsaSPKI, '00' + __rsaSignatures.SHA256)).is('$verifyRSASignature(): the signature is longer than the modulus') ;
            t.expect6(failure(__rsaSPKI, rsaN.slice(2))).is('$verifyRSASignature(): the signature value is not lower than the modulus') ;
            t.expect7(failure(__rsaSPKI, '')).is(noMatch) ;
        }) ;
        group.unary("false for an EC, a malformed or an invalid RSA public key", async (t) => {
            const notSPKI = '$verifyRSASignature(): the public key is not a DER SubjectPublicKeyInfo' ;
            const sig = __rsaSignatures.SHA256 ;
            const patch = (i:number, hex:string) => __rsaSPKI.slice(0, i) + hex + __rsaSPKI.slice(i + hex.length) ;
            // truncated, trailing byte, indefinite or too long length, empty, OCTET STRING parameters, 1 unused bit, short key sequence, n not an INTEGER
            const malformed = [__rsaSPKI.slice(0, -2), __rsaSPKI + '00', '3080', '308500000001', '', patch(32, '04'), patch(42, '01'), patch(44, '308188'), patch(50, '03')] ;
            t.expect0(malformed.map(k => failure(k, sig))).is(malformed.map(() => notSPKI)) ;
            t.expect1(failure(__ecSPKI, sig)).is('$verifyRSASignature(): the public key is not an RSA key (OID 1.2.840.10045.2.1)') ;
            t.expect2(failure(_spki(rsaN, '010001', true, '2a864886f70d01010a'), sig)).is('$verifyRSASignature(): the public key is not an RSA key (OID 1.2.840.113549.1.1.10)') ;
            t.expect8(failure(_spki(rsaN, '010001', true, ''), sig)).is('$verifyRSASignature(): the public key is not an RSA key (OID )') ;
            t.expect3([_spki('00', '010001', true), _spki(rsaN.slice(2), '010001', true)].map(k => failure(k, sig))).is(['$verifyRSASignature(): invalid RSA modulus', '$verifyRSASignature(): invalid RSA modulus']) ;
            // with e = 1 the encoded message itself would be a valid signature
            const em = `0001${'ff'.repeat(128 - 3 - 51)}003031300d060960864801650304020105000420${$sha256(data)}` ;
            t.expect4([_spki(rsaN, '01', true), _spki(rsaN, '010000', true)].map(k => failure(k, em))).is(['$verifyRSASignature(): invalid RSA public exponent', '$verifyRSASignature(): invalid RSA public exponent']) ;
            // a real SHA512 signature with 2 bytes of padding, then a 92 bytes modulus (the encoding with NULL is 2 bytes too long)
            t.expect5(failure(__rsaShortSPKI, __rsaShortSignature, data, SHA512)).is('$verifyRSASignature(): the modulus is too small for a SHA512 signature') ;
            t.expect6(failure(_spki('00' + 'ff'.repeat(92), '010001', true), '01', data, SHA512)).is('$verifyRSASignature(): the signature does not match the data') ;
        }) ;
        group.unary("TSError for a plain array with a non byte element", async (t) => {
            t.expect(() => $verifyRSASignature(key, [1, 256] as any, data)).toThrow() ;
        }) ;
    }) ,
    TSTest.group("$verifyRSAPSSSignature()", async (group) => {
        const data = Buffer.from(__rsaData, 'utf8') ;
        const key = Buffer.from(__pssSPKI, 'hex') ;
        const sig = (name:string) => Buffer.from(__pssSignatures[name], 'hex') ;
        const errors:string[] = [] ;
        const failure = (spki:string|Buffer, signature:string|Buffer, opts:TSRSAPSSOptions = {}, d:Buffer = data):string => {
            errors.length = 0 ;
            const [k, s] = [spki, signature].map(x => $isstring(x) ? Buffer.from(x, 'hex') : x) ;
            return $verifyRSAPSSSignature(k, s, d, { ...opts, errors:errors }) ? 'true' : errors.join('|') ;
        } ;
        const notPSS = '$verifyRSAPSSSignature(): the signature is not an EMSA-PSS encoded message' ;
        const restricted = (r:string) => `$verifyRSAPSSSignature(): the signature parameters do not match the RSA-PSS key restrictions (${r} required)` ;
        group.unary("valid signatures: salt lengths, SHA3, MGF1 method, id-RSASSA-PSS key, emLen = k - 1", async (t) => {
            t.expect0(['salt0', 'salt20', 'salt32', 'saltMax'].map(n => $verifyRSAPSSSignature(key, sig(n), data, { errors:errors }))).is([true, true, true, true]) ;
            t.expect1($verifyRSAPSSSignature(key, sig('salt32'), data)).true() ; // all by default
            t.expect2($verifyRSAPSSSignature(key, sig('salt20'), data, { saltLength:20, errors:errors })).true() ;
            t.expect3($verifyRSAPSSSignature(key, sig('sha3256'), data, { method:SHA3256, errors:errors })).true() ;
            t.expect4($verifyRSAPSSSignature(Buffer.from(__pssKeySPKI, 'hex'), Buffer.from(__pssMgf1Signature, 'hex'), data, { mgfMethod:SHA1, errors:errors })).true() ;
            t.expect5($verifyRSAPSSSignature(Buffer.from(__pss1025SPKI, 'hex'), Buffer.from(__pss1025Signature, 'hex'), data, { errors:errors })).true() ;
            const pssNoParams = _spki(__pssSPKI.slice(56, 314), '010001', false, '2a864886f70d01010a') ;
            t.expect6($verifyRSAPSSSignature(Buffer.from(pssNoParams, 'hex'), sig('salt32'), data, { errors:errors })).true() ;
            t.expect7(errors).is([]) ; // nothing pushed on success
        }) ;
        group.unary("false for altered data or signature, a wrong salt length or MGF1 method, an invalid encoding", async (t) => {
            const altered = Buffer.from(sig('salt32')) ;
            altered[5] ^= 1 ;
            t.expect0(failure(key, sig('salt32'), {}, Buffer.from('signé par foundation-ts', 'utf8'))).is('$verifyRSAPSSSignature(): the signature does not match the data') ;
            t.expect1(failure(key, altered)).is(notPSS) ;
            t.expect2(failure(key, sig('salt20'), { saltLength:32 })).is(notPSS) ;
            t.expect3(failure(__pssKeySPKI, __pssMgf1Signature)).is(restricted('MGF1 hash SHA1')) ; // MGF1 with SHA256 by default
            // a PKCS#1 v1.5 signature, the last byte BD, a non zero PS byte, the leftmost bit set, m ≥ 2^(8·emLen)
            t.expect4(['pkcs1', 'trailerBD', 'nonZeroPS', 'leftmostBit'].map(n => failure(key, sig(n)))).is([notPSS, notPSS, notPSS, notPSS]) ;
            t.expect5(failure(__pss1025SPKI, '04')).is(notPSS) ;
        }) ;
        group.unary("false for invalid options or keys", async (t) => {
            const s = sig('salt32') ;
            t.expect0(failure(key, s, { method:'MD5' as any })).is("$verifyRSAPSSSignature(): unknown hash method 'MD5'") ;
            t.expect1(failure(key, s, { mgfMethod:'toString' as any })).is("$verifyRSAPSSSignature(): unknown hash method 'toString'") ;
            t.expect2([-1, 1.5].map(n => failure(key, s, { saltLength:n }))).is(['$verifyRSAPSSSignature(): invalid salt length -1', '$verifyRSAPSSSignature(): invalid salt length 1.5']) ;
            t.expect3(failure(key, s, { saltLength:95 })).is('$verifyRSAPSSSignature(): the modulus is too small for a SHA256 signature') ;
            t.expect4(failure(__ecSPKI, s)).is('$verifyRSAPSSSignature(): the public key is not an RSA key (OID 1.2.840.10045.2.1)') ;
            t.expect5(failure(__pssSPKI, '00' + __pssSignatures.salt32)).is('$verifyRSAPSSSignature(): the signature is longer than the modulus') ;
            t.expect6(() => $verifyRSAPSSSignature(key, [1, 256] as any, data)).toThrow() ;
        }) ;
        group.unary("restrictions of an id-RSASSA-PSS key with parameters (SHA256, MGF1 with SHA256, salt of at least 32 bytes)", async (t) => {
            const r = __pssRestrictedSignatures ;
            t.expect0(['salt32', 'salt40'].map(n => failure(__pssRestrictedSPKI, r[n]))).is(['true', 'true']) ;
            t.expect1(failure(__pssRestrictedSPKI, r.salt20)).is(restricted('salt of at least 32 bytes')) ; // recovered salt
            t.expect2(failure(__pssRestrictedSPKI, r.salt20, { saltLength:20 })).is(restricted('salt of at least 32 bytes')) ;
            t.expect3(failure(__pssRestrictedSPKI, r.sha384, { method:SHA384 })).is(restricted('hash SHA256')) ;
            t.expect4(failure(__pssRestrictedSPKI, r.mgfSHA1, { mgfMethod:SHA1 })).is(restricted('MGF1 hash SHA256')) ;
            // the same key with empty parameters (the default values: SHA1, MGF1 with SHA1, 20) or a trailerField 2
            const withParams = (params:string) => _der('30', _der('30', '06092a864886f70d01010a' + params) + __pssRestrictedSPKI.slice(140)) ;
            t.expect5(failure(withParams('3000'), r.salt32)).is(restricted('hash SHA1')) ;
            t.expect6(failure(withParams(_der('30', _der('a3', '020102'))), r.salt32)).is('$verifyRSAPSSSignature(): the RSA-PSS key parameters are invalid') ;
        }) ;
    }) ,
    TSTest.group("$verifyECDSASignature()", async (group) => {
        const data = Buffer.from(__rsaData, 'utf8') ;
        const p256 = __ecdsaVectors['P-256'] ;
        const errors:string[] = [] ;
        const hex = (x:string) => Buffer.from(x, 'hex') ;
        const failure = (spki:string, sig:string, method:any = null, d:Buffer = data):string => {
            errors.length = 0 ;
            return $verifyECDSASignature(hex(spki), hex(sig), d, method, errors) ? 'true' : errors.join('|') ;
        } ;
        const m = (s:string) => `$verifyECDSASignature(): ${s}` ;
        group.unary("valid signatures: 3 curves, 9 methods, DER and raw signatures, compressed point, high S", async (t) => {
            for (const [curve, v] of Object.entries(__ecdsaVectors)) {
                const methods = Object.keys(v.der) as HashMethod[] ;
                t.expect(methods.map(method => $verifyECDSASignature(hex(v.spki), hex(v.der[method]), data, method, errors)), `a-${curve}`).is(methods.map(() => true)) ;
                t.expect($verifyECDSASignature(hex(v.spki), hex(v.raw), data, methods[0], errors), `ra-${curve}`).true() ;
                // the same key with a compressed point (02 or 03 ‖ x: the 3 keys have both parities)
                const i = v.spki.indexOf('06072a8648ce3d0201') - 4, size = v.raw.length / 4 ;
                const algo = v.spki.slice(i, i + 4 + 2 * Number.parseInt(v.spki.slice(i + 2, i + 4), 16)) ;
                const prefix = Number.parseInt(v.spki.slice(-2), 16) & 1 ? '03' : '02' ;
                const compressed = _der('30', algo + _der('03', '00' + prefix + v.spki.slice(-4 * size, -2 * size))) ;
                t.expect($verifyECDSASignature(hex(compressed), hex(v.raw), data, methods[0], errors), `c-${curve}`).true() ;
            }
            // SHA256 by default, with Q = G and Q = -G (G + Q is computed by doubling, or is the infinity)
            t.expect0(__ecdsaGenerators.map(([k, s]) => $verifyECDSASignature(hex(k), hex(s), data, null, errors))).is([true, true]) ;
            t.expect1($verifyECDSASignature(hex(p256.spki), hex(__ecdsaRaw30Signature), Buffer.from(__ecdsaRaw30Data), null, errors)).true() ; // raw, not DER
            const n = BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551') ;
            const highS = p256.raw.slice(0, 64) + (n - BigInt('0x' + p256.raw.slice(64))).toString(16).padStart(64, '0') ;
            t.expect2($verifyECDSASignature(hex(p256.spki), hex(highS), data, null, errors)).true() ;
            t.expect3(errors).is([]) ; // nothing pushed on success
        }) ;
        group.unary("false for altered data or signature, invalid r or s, a malformed signature, an unknown method", async (t) => {
            const raw = p256.raw, n = 'ffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551' ;
            t.expect0(failure(p256.spki, p256.der.SHA256, null, Buffer.from('signé par foundation-ts', 'utf8'))).is(m('the signature does not match the data')) ;
            t.expect1(failure(p256.spki, raw.slice(0, -2) + (raw.endsWith('00') ? '01' : '00'))).is(m('the signature does not match the data')) ;
            t.expect2([`${'00'.repeat(32)}${raw.slice(64)}`, raw.slice(0, 64) + n].map(s => failure(p256.spki, s))).is([m('the signature values are out of range'), m('the signature values are out of range')]) ;
            t.expect3(failure(p256.spki, p256.der.SHA256 + '00')).is(m('the signature is neither a DER nor a raw ECDSA signature')) ; // DER with a trailing byte
            t.expect4(failure(p256.spki, raw, 'MD5')).is(m("unknown hash method 'MD5'")) ;
        }) ;
        group.unary("false for invalid or other keys", async (t) => {
            const raw = p256.raw, spki = p256.spki ;
            const notOnCurve = spki.slice(0, -2) + (spki.endsWith('00') ? '01' : '00') ;
            const hybrid = spki.slice(0, 52) + '06' + spki.slice(54) ;
            t.expect0([notOnCurve, hybrid].map(k => failure(k, raw))).is([m('invalid EC public point'), m('invalid EC public point')]) ;
            t.expect1(failure(__secp256k1SPKI, raw)).is(m('unsupported elliptic curve (OID 1.3.132.0.10)')) ;
            t.expect2(failure(_der('30', _der('30', '06072a8648ce3d0201' + '3000') + spki.slice(46)), raw)).is(m('the EC public key has no named curve')) ;
            t.expect3([__rsaSPKI, spki.slice(0, -2)].map(k => failure(k, raw))).is([m('the public key is not an EC key (OID 1.2.840.113549.1.1.1)'), m('the public key is not a DER SubjectPublicKeyInfo')]) ;
            t.expect4(() => $verifyECDSASignature(hex(spki), [1, 256] as any, data)).toThrow() ;
        }) ;
    }) ,
    TSTest.group("$verifySignature() and $signatureAlgorithm()", async (group) => {
        const data = Buffer.from(__rsaData, 'utf8') ;
        const hex = (x:string) => Buffer.from(x, 'hex') ;
        const errors:string[] = [] ;
        const failure = (spki:string, sig:string, method:any = null):string => {
            errors.length = 0 ;
            return $verifySignature(hex(spki), hex(sig), data, method, errors) ? 'true' : errors.join('|') ;
        } ;
        const m = (s:string) => `$verifySignature(): ${s}` ;
        const noMatch = m('the signature does not match the data') ;
        const sha256 = _der('30', '0609608648016503040201' + '0500') ;
        const pssAlgorithm = (salt:string) => _der('30', '06092a864886f70d01010a' + _der('30', _der('a0', sha256) + _der('a1', _der('30', '06092a864886f70d010108' + sha256)) + _der('a2', '0201' + salt))) ;
        const pss32 = pssAlgorithm('20') ;
        const pssKeyAlgorithm = __pssKeySPKI.slice(6, 70) ; // the AlgorithmIdentifier of the id-RSASSA-PSS key: SHA256, MGF1 with SHA1, salt 20
        const pssEmpty = _der('30', '06092a864886f70d01010a3000') ;
        const [p256, p384] = [__ecdsaVectors['P-256'], __ecdsaVectors['P-384']] ;
        group.unary("the scheme is deduced from the key and the signature, a single hash (SHA256 by default)", async (t) => {
            t.expect0(failure(p256.spki, p256.der.SHA256)).is('true') ;
            t.expect1([failure(p384.spki, p384.der.SHA384, SHA384), failure(p384.spki, p384.der.SHA384)]).is(['true', noMatch]) ;
            t.expect2([failure(__rsaSPKI, __rsaSignatures.SHA256), failure(__pssSPKI, __pssSignatures.pkcs1)]).is(['true', 'true']) ; // PKCS#1 v1.5
            t.expect3([failure(__rsaSPKI, __rsaSignatures.SHA1), failure(__rsaSPKI, __rsaSignatures.SHA1, SHA1)]).is([noMatch, 'true']) ; // the DigestInfo does not choose the hash
            t.expect4(failure(__pssSPKI, __pssSignatures.salt32)).is('true') ; // PSS on an rsaEncryption key: MGF1 with SHA256, salt recovered
            t.expect5(failure(__pssKeySPKI, __pssMgf1Signature)).is('true') ; // the parameters of the id-RSASSA-PSS key: SHA256, MGF1 with SHA1
            t.expect6($verifySignature(hex(__pssRestrictedSPKI), hex(__pssRestrictedSignatures.salt32), data, null, errors)).true() ;
            t.expect7(errors).is([]) ; // nothing pushed on success
        }) ;
        group.unary("false for a contradictory method, a block neither PKCS#1 v1.5 nor PSS, another MGF1 hash, an unsupported key", async (t) => {
            t.expect0(failure(__pssRestrictedSPKI, __pssRestrictedSignatures.sha384, SHA384)).is(m('the signature parameters do not match the RSA-PSS key restrictions (hash SHA256 required)')) ;
            t.expect1(failure(__pssSPKI, __pssSignatures.trailerBD)).is(m('the signature is neither a PKCS#1 v1.5 nor an EMSA-PSS encoded message')) ;
            // documented limit: MGF1 with SHA1 on a key without parameters needs $verifyRSAPSSSignature() and its mgfMethod option
            const pssNoParams = _spki(__pssKeySPKI.slice(-268, -10), '010001', false, '2a864886f70d01010a') ;
            t.expect2(failure(pssNoParams, __pssMgf1Signature)).is(m('the signature is not an EMSA-PSS encoded message')) ;
            t.expect3(failure('302a300506032b6570032100' + '11'.repeat(32), p256.raw)).is(m('unsupported public key (OID 1.3.101.112)')) ; // Ed25519
            t.expect4(failure(p256.spki, p256.raw, 'MD5')).is(m("unknown hash method 'MD5'")) ;
            t.expect5(() => $verifySignature(hex(p256.spki), [1, 256] as any, data)).toThrow() ;
        }) ;
        group.unary("$signatureAlgorithm()", async (t) => {
            t.expect0($signatureAlgorithm('1.2.840.113549.1.1.11')).is({ scheme:'RSA-PKCS1', method:SHA256 }) ;
            t.expect1($signatureAlgorithm('1.2.840.113549.1.1.10')).is({ scheme:'RSA-PSS' }) ;
            t.expect2([hex('300a06082a8648ce3d040301'), hex('300c06082a8648ce3d0403010500')].map(a => $signatureAlgorithm(a))).is([{ scheme:'ECDSA', method:SHA224 }, { scheme:'ECDSA', method:SHA224 }]) ; // absent or NULL parameters
            t.expect3($signatureAlgorithm(hex(pss32))).is({ scheme:'RSA-PSS', method:SHA256, mgfMethod:SHA256, saltLength:32 }) ;
            t.expect4($signatureAlgorithm(hex(pssKeyAlgorithm))).is({ scheme:'RSA-PSS', method:SHA256, mgfMethod:SHA1, saltLength:20 }) ;
            t.expect5($signatureAlgorithm(hex(pssEmpty))).is({ scheme:'RSA-PSS', method:SHA1, mgfMethod:SHA1, saltLength:20 }) ;
            // unknown OID, NULL expected (RSA), absent or NULL expected (ECDSA), a byte after the end, then RSASSA-PSS-params: not a SEQUENCE, trailerField 2, unknown hash,
            // malformed hash, not MGF1, salt not an INTEGER, unknown field
            const pss = (params:string) => _der('30', '06092a864886f70d01010a' + params) ;
            const invalid = ['1.2.3', _der('30', '06092a864886f70d01010b0400'), _der('30', '06082a8648ce3d0403020400'), pss32 + '00', pss('0500'), pss(_der('30', _der('a3', '020102'))),
                             pss(_der('30', _der('a0', _der('30', '06032a0304')))), pss(_der('30', _der('a0', '0500'))),
                             pss(_der('30', _der('a1', _der('30', '06092a864886f70d010109' + sha256)))), pss(_der('30', _der('a2', '0500'))), pss(_der('30', _der('a4', '')))] ;
            t.expect6(invalid.map((a, i) => $signatureAlgorithm(i ? hex(a) : a))).is(invalid.map(() => null)) ;
        }) ;
    }) ,
    TSTest.group("Signatures of an already computed digest", async (group) => {
        const data = Buffer.from(__rsaData, 'utf8') ;
        const hex = (x:string) => Buffer.from(x, 'hex') ;
        const digest = (method:HashMethod, d:Buffer = data) => hex($hash(d, method)!) ;
        const errors:string[] = [] ;
        const rsa = hex(__rsaSPKI) ;
        group.unary("the digest functions accept what the data functions accept", async (t) => {
            t.expect0([SHA256, SHA3256].map(m => $verifyRSADigestSignature(rsa, hex(__rsaSignatures[m]), digest(m), m, errors))).is([true, true]) ;
            t.expect1($verifyRSADigestSignature(rsa, hex(__rsaNoNullSignatures.SHA256), digest(SHA256), null, errors)).true() ; // DigestInfo without NULL
            t.expect2($verifyRSAPSSDigestSignature(hex(__pssSPKI), hex(__pssSignatures.saltMax), digest(SHA256), { errors:errors })).true() ;
            t.expect3($verifyRSAPSSDigestSignature(hex(__pssRestrictedSPKI), hex(__pssRestrictedSignatures.salt32), digest(SHA256), { errors:errors })).true() ;
            for (const [curve, v] of Object.entries(__ecdsaVectors)) {
                const m = Object.keys(v.der)[0] as HashMethod ;
                t.expect([v.der[m], v.raw].map(s => $verifyECDSADigestSignature(hex(v.spki), hex(s), digest(m), m, errors)), curve).is([true, true]) ;
            }
            const p256 = __ecdsaVectors['P-256'] ;
            t.expect4($verifyDigestSignature(rsa, hex(__rsaSignatures.SHA512), digest(SHA512), SHA512, errors)).true() ;
            t.expect5($verifyDigestSignature(hex(__pssSPKI), hex(__pssSignatures.salt32), digest(SHA256), null, errors)).true() ;
            t.expect6($verifyDigestSignature(hex(p256.spki), hex(p256.der.SHA256), digest(SHA256), null, errors)).true() ;
            t.expect7(errors).is([]) ;
        }) ;
        group.unary("false for a digest of another length, an altered digest, a restricted key, an unknown method", async (t) => {
            const failure = (f:(e:string[]) => boolean):string => { errors.length = 0 ; return f(errors) ? 'true' : errors.join('|') ; } ;
            const sha256 = digest(SHA256), altered = Buffer.from(sha256) ;
            altered[0] ^= 1 ;
            const p256 = __ecdsaVectors['P-256'] ;
            t.expect0(failure(e => $verifyRSADigestSignature(rsa, hex(__rsaSignatures.SHA512), sha256, SHA512, e))).is('$verifyRSADigestSignature(): the digest length (32 bytes) does not match SHA512') ;
            t.expect1(failure(e => $verifyRSAPSSDigestSignature(hex(__pssRestrictedSPKI), hex(__pssRestrictedSignatures.salt20), sha256, { errors:e })))
                .is('$verifyRSAPSSDigestSignature(): the signature parameters do not match the RSA-PSS key restrictions (salt of at least 32 bytes required)') ;
            t.expect2(failure(e => $verifyECDSADigestSignature(hex(p256.spki), hex(p256.der.SHA256), altered, SHA256, e))).is('$verifyECDSADigestSignature(): the signature does not match the data') ;
            t.expect3(failure(e => $verifyDigestSignature(rsa, hex(__rsaSignatures.SHA384), sha256, SHA384, e))).is('$verifyDigestSignature(): the digest length (32 bytes) does not match SHA384') ;
            t.expect4($verifyRSADigestSignature(rsa, hex(__rsaSignatures.SHA256), sha256, 'MD5' as any)).false() ;
            t.expect5(() => $verifyECDSADigestSignature(hex(p256.spki), hex(p256.raw), [1, 256] as any)).toThrow() ;
        }) ;
    }) ,
    TSTest.group("$der2pem() and $pem2der()", async (group) => {
        const spki = Buffer.from(__rsaSPKI, 'hex') ;
        group.unary("$der2pem(): lines of 64 characters, eol, the same text as Node.js", async (t) => {
            const lengths = [0, 1, 47, 48, 49] ;
            const pems = lengths.map(n => $der2pem('CMS', Uint8Array.from({ length:n }, (_, i) => i * 7))) ;
            t.expect0(pems.map(p => p.split('\n').slice(1, -2).map(l => l.length))).is([[], [4], [64], [64], [64, 4]]) ;
            t.expect1(pems.map((p, i) => $bytesequal($pem2der(p), Uint8Array.from({ length:lengths[i] }, (_, j) => j * 7)))).is([true, true, true, true, true]) ;
            t.expect2(pems[0]).is('-----BEGIN CMS-----\n-----END CMS-----\n') ;
            t.expect3($pem2der($der2pem('X509 CRL', Uint8Array.from([1, 2, 3])).replaceAll('\n', '\r'))).is(Uint8Array.from([1, 2, 3])) ; // CR only line endings
            t.expect4($der2pem('PUBLIC KEY', spki)).is(__rsaSPKIPEM) ; // createPublicKey().export({ type:'spki', format:'pem' })
            const labels = ['A-B', 'X-Y Z', '', ' X', 'X ', 'A  B', '-A', 'A-', 'A--B', 'A -B', 'CLÉ'] ;
            t.expect5(labels.map(l => { try { $der2pem(l, spki) ; return 'ok' ; } catch (e) { return e instanceof TSError ? 'TSError' : 'other' ; } }))
                .is(['ok', 'ok', ...labels.slice(2).map(() => 'TSError')]) ;
            t.expect6(() => $der2pem('X', [1, 256] as any)).toThrow() ;
        }) ;
        group.unary("$pem2der(): lax parsing, label selection, invalid blocks", async (t) => {
            const lines = __rsaSPKIPEM.split('\n') ;
            const lax = 'Subject: test\r\n\r\n' + lines.map(l => l.length === 64 ? ` ${l.slice(0, 20)}\t${l.slice(20)} ` : l).join('\r\n').trimEnd() ;
            t.expect0($bytesequal($pem2der(lax), spki)).true() ;
            const two = $der2pem('CERTIFICATE', Uint8Array.from([1, 2, 3])) + 'between\n' + __rsaSPKIPEM ;
            t.expect1([$pem2der(two), $pem2der(two, ' PUBLIC KEY ')].map((d, i) => $bytesequal(d, i ? spki : Uint8Array.from([1, 2, 3])))).is([true, true]) ;
            t.expect3([$pem2der(two, ''), $pem2der(two, '  ')].map(d => $bytesequal(d, Uint8Array.from([1, 2, 3])))).is([true, true]) ; // a blank label: the first block
            // label not found (case-sensitive), no BEGIN, no END, another END label, invalid character, bad padding, RFC 1421 header
            const body = '-----BEGIN X-----\nAQID\n-----END X-----\n' ;
            t.expect2([$pem2der(two, 'public key'), $pem2der('AQID'), $pem2der('-----BEGIN X-----\nAQID\n'), $pem2der(body.replace('END X', 'END Y')),
                       $pem2der(body.replace('AQID', 'AQ!D')), $pem2der(body.replace('AQID', 'AQ=D')), $pem2der(body.replace('AQID', 'Proc-Type: 4,ENCRYPTED\nAQID'))])
                .is([null, null, null, null, null, null, null]) ;
        }) ;
    }) ,
] ;

// $sealedEncrypt('foundation-ts') with the IV 000102…0F and the AES256 / AES128 keys of the group (computed with node crypto from the documented format)
const __sealedVector256 = '01000102030405060708090A0B0C0D0E0F66D8FDEC2B2110821688FDB1ED008BF5D78984A8E882F90BF46ECCE2F5D11C8695A34C90A5C05ED2AFFA0EA6035DDECF' ;
const __sealedVector128 = '01000102030405060708090A0B0C0D0E0F5ACAABF13338295200A6F1645EBD723C320FB1E84333739A76A8BDC4DFAF53EF7F62541244A489BFC8087E0C1BED4F2E' ;

// SHA-3 hash functions (1.8.15)
const __sha3 = [
    { method:SHA3224, bits:224, str:TSCrypto.sha3224String, data:TSCrypto.sha3224, fn:$sha3224 },
    { method:SHA3256, bits:256, str:TSCrypto.sha3256String, data:TSCrypto.sha3256, fn:$sha3256 },
    { method:SHA3384, bits:384, str:TSCrypto.sha3384String, data:TSCrypto.sha3384, fn:$sha3384 },
    { method:SHA3512, bits:512, str:TSCrypto.sha3512String, data:TSCrypto.sha3512, fn:$sha3512 }
] ;

const _hex = (v:string|Uint8Array):string => Buffer.from(v as Uint8Array).toString('hex') ;

// node createHash() digest, null where it does not know the SHA-3 family (crypto polyfill of the browser bundles)
function _nodeSHA3(bits:number, data:Uint8Array):string|null {
    try { return createHash(`sha3-${bits}`).update(data).digest('hex') ; }
    catch { return null ; }
}

// HMAC (1.8.15): RFC 4231 test cases 1 to 7 (the HMAC-SHA3 vectors use them too) and RFC 2202 test cases 1 to 7 for SHA1
const __hmacMethods = [SHA1, SHA224, SHA256, SHA384, SHA512, SHA3224, SHA3256, SHA3384, SHA3512] ;
const __hmacBlocks:TSDictionary<number> = { SHA1:64, SHA224:64, SHA256:64, SHA384:128, SHA512:128, SHA3224:144, SHA3256:136, SHA3384:104, SHA3512:72 } ;
const __bytes = (n:number, v:number) => new Uint8Array(n).fill(v) ;
const __sequence = Uint8Array.from({ length:25 }, (_, i) => i + 1) ;
const __rfc4231Cases:Array<[Uint8Array|string, Uint8Array|string]> = [
    [__bytes(20, 0x0b), 'Hi There'],
    ['Jefe', 'what do ya want for nothing?'],
    [__bytes(20, 0xaa), __bytes(50, 0xdd)],
    [__sequence, __bytes(50, 0xcd)],
    [__bytes(20, 0x0c), 'Test With Truncation'],
    [__bytes(131, 0xaa), 'Test Using Larger Than Block-Size Key - Hash Key First'],
    [__bytes(131, 0xaa), 'This is a test using a larger than block-size key and a larger than block-size data. The key needs to be hashed before being used by the HMAC algorithm.']
] ;
const __rfc2202Cases:Array<[Uint8Array|string, Uint8Array|string]> = [
    [__bytes(20, 0x0b), 'Hi There'],
    ['Jefe', 'what do ya want for nothing?'],
    [__bytes(20, 0xaa), __bytes(50, 0xdd)],
    [__sequence, __bytes(50, 0xcd)],
    [__bytes(20, 0x0c), 'Test With Truncation'],
    [__bytes(80, 0xaa), 'Test Using Larger Than Block-Size Key - Hash Key First'],
    [__bytes(80, 0xaa), 'Test Using Larger Than Block-Size Key and Larger Than One Block-Size Data']
] ;
const __hmacVectors:TSDictionary<string[]> = {
    SHA1: [
        'b617318655057264e28bc0b6fb378c8ef146be00',
        'effcdf6ae5eb2fa2d27416d5f184df9c259a7c79',
        '125d7342b9ac11cd91a39af48aa17b4f63f175d3',
        '4c9007f4026250c6bc8414f9bf50c86c2d7235da',
        '4c1a03424b55e07fe7f27be1d58bb9324a9a5a04',
        'aa4ae5e15272d00e95705637ce8a3b55ed402112',
        'e8e99d0f45237d786d6bbaa7965c7808bbff1a91'
    ],
    SHA224: [
        '896fb1128abbdf196832107cd49df33f47b4b1169912ba4f53684b22',
        'a30e01098bc6dbbf45690f3a7e9e6d0f8bbea2a39e6148008fd05e44',
        '7fb3cb3588c6c1f6ffa9694d7d6ad2649365b0c1f65d69d1ec8333ea',
        '6c11506874013cac6a2abc1bb382627cec6a90d86efc012de7afec5a',
        '0e2aea68a90c8d37c988bcdb9fca6fa8099cd857c7ec4a1815cac54c',
        '95e9a0db962095adaebe9b2d6f0dbce2d499f112f2d2b7273fa6870e',
        '3a854166ac5d9f023f54d517d0b39dbd946770db9c2b95c9f6f565d1'
    ],
    SHA256: [
        'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7',
        '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843',
        '773ea91e36800e46854db8ebd09181a72959098b3ef8c122d9635514ced565fe',
        '82558a389a443c0ea4cc819899f2083a85f0faa3e578f8077a2e3ff46729665b',
        'a3b6167473100ee06e0c796c2955552bfa6f7c0a6a8aef8b93f860aab0cd20c5',
        '60e431591ee0b67f0d8a26aacbf5b77f8e0bc6213728c5140546040f0ee37f54',
        '9b09ffa71b942fcb27635fbcd5b0e944bfdc63644f0713938a7f51535c3a35e2'
    ],
    SHA384: [
        'afd03944d84895626b0825f4ab46907f15f9dadbe4101ec682aa034c7cebc59cfaea9ea9076ede7f4af152e8b2fa9cb6',
        'af45d2e376484031617f78d2b58a6b1b9c7ef464f5a01b47e42ec3736322445e8e2240ca5e69e2c78b3239ecfab21649',
        '88062608d3e6ad8a0aa2ace014c8a86f0aa635d947ac9febe83ef4e55966144b2a5ab39dc13814b94e3ab6e101a34f27',
        '3e8a69b7783c25851933ab6290af6ca77a9981480850009cc5577c6e1f573b4e6801dd23c4a7d679ccf8a386c674cffb',
        '3abf34c3503b2a23a46efc619baef897f4c8e42c934ce55ccbae9740fcbc1af4ca62269e2a37cd88ba926341efe4aeea',
        '4ece084485813e9088d2c63a041bc5b44f9ef1012a2b588f3cd11f05033ac4c60c2ef6ab4030fe8296248df163f44952',
        '6617178e941f020d351e2f254e8fd32c602420feb0b8fb9adccebb82461e99c5a678cc31e799176d3860e6110c46523e'
    ],
    SHA512: [
        '87aa7cdea5ef619d4ff0b4241a1d6cb02379f4e2ce4ec2787ad0b30545e17cdedaa833b7d6b8a702038b274eaea3f4e4be9d914eeb61f1702e696c203a126854',
        '164b7a7bfcf819e2e395fbe73b56e0a387bd64222e831fd610270cd7ea2505549758bf75c05a994a6d034f65f8f0e6fdcaeab1a34d4a6b4b636e070a38bce737',
        'fa73b0089d56a284efb0f0756c890be9b1b5dbdd8ee81a3655f83e33b2279d39bf3e848279a722c806b485a47e67c807b946a337bee8942674278859e13292fb',
        'b0ba465637458c6990e5a8c5f61d4af7e576d97ff94b872de76f8050361ee3dba91ca5c11aa25eb4d679275cc5788063a5f19741120c4f2de2adebeb10a298dd',
        '415fad6271580a531d4179bc891d87a650188707922a4fbb36663a1eb16da008711c5b50ddd0fc235084eb9d3364a1454fb2ef67cd1d29fe6773068ea266e96b',
        '80b24263c7c1a3ebb71493c1dd7be8b49b46d1f41b4aeec1121b013783f8f3526b56d037e05f2598bd0fd2215d6a1e5295e64f73f63f0aec8b915a985d786598',
        'e37b6a775dc87dbaa4dfa9f96e5e3ffddebd71f8867289865df5a32d20cdc944b6022cac3c4982b10d5eeb55c3e4de15134676fb6de0446065c97440fa8c6a58'
    ],
    SHA3224: [
        '3b16546bbc7be2706a031dcafd56373d9884367641d8c59af3c860f7',
        '7fdb8dd88bd2f60d1b798634ad386811c2cfc85bfaf5d52bbace5e66',
        '676cfc7d16153638780390692be142d2df7ce924b909c0c08dbfdc1a',
        'a9d7685a19c4e0dbd9df2556cc8a7d2a7733b67625ce594c78270eeb',
        '49fdd3abd005ebb8ae63fea946d1883cc7f3be2f6b42cdce921110e0',
        'b4a1f04c00287a9b7f6075b313d279b833bc8f75124352d05fb9995f',
        '05d8cd6d00faea8d1eb68ade28730bbd3cbab6929f0a086b29cd62a0'
    ],
    SHA3256: [
        'ba85192310dffa96e2a3a40e69774351140bb7185e1202cdcc917589f95e16bb',
        'c7d4072e788877ae3596bbb0da73b887c9171f93095b294ae857fbe2645e1ba5',
        '84ec79124a27107865cedd8bd82da9965e5ed8c37b0ac98005a7f39ed58a4207',
        '57366a45e2305321a4bc5aa5fe2ef8a921f6af8273d7fe7be6cfedb3f0aea6d7',
        '6e02c64537fb118057abb7fb66a23b3c5d31bc4b9832edf9528474ce498bdd97',
        'ed73a374b96c005235f948032f09674a58c0ce555cfc1f223b02356560312c3b',
        '65c5b06d4c3de32a7aef8763261e49adb6e2293ec8e7c61e8de61701fc63e123'
    ],
    SHA3384: [
        '68d2dcf7fd4ddd0a2240c8a437305f61fb7334cfb5d0226e1bc27dc10a2e723a20d370b47743130e26ac7e3d532886bd',
        'f1101f8cbf9766fd6764d2ed61903f21ca9b18f57cf3e1a23ca13508a93243ce48c045dc007f26a21b3f5e0e9df4c20a',
        '275cd0e661bb8b151c64d288f1f782fb91a8abd56858d72babb2d476f0458373b41b6ab5bf174bec422e53fc3135ac6e',
        '3a5d7a879702c086bc96d1dd8aa15d9c46446b95521311c606fdc4e308f4b984da2d0f9449b3ba8425ec7fb8c31bc136',
        '47c51ace1ffacffd74947246826157838fe243be4734c51835e02aaebca45b272fdb8395389a25831645baf174697e0c',
        '0fc19513bf6bd878037016706a0e57bc528139836b9a42c3d419e498e0e1fb9616fd669138d33a1105e07c72b6953bcc',
        '026fdf6b50741e373899c9f7d5406d4eb09fc6665636fc1a530029ddf5cf3ca5a900edce01f5f61e2f408cdf2fd3e7e8'
    ],
    SHA3512: [
        'eb3fbd4b2eaab8f5c504bd3a41465aacec15770a7cabac531e482f860b5ec7ba47ccb2c6f2afce8f88d22b6dc61380f23a668fd3888bb80537c0a0b86407689e',
        '5a4bfeab6166427c7a3647b747292b8384537cdb89afb3bf5665e4c5e709350b287baec921fd7ca0ee7a0c31d022a95e1fc92ba9d77df883960275beb4e62024',
        '309e99f9ec075ec6c6d475eda1180687fcf1531195802a99b5677449a8625182851cb332afb6a89c411325fbcbcd42afcb7b6e5aab7ea42c660f97fd8584bf03',
        'b27eab1d6e8d87461c29f7f5739dd58e98aa35f8e823ad38c5492a2088fa0281993bbfff9a0e9c6bf121ae9ec9bb09d84a5ebac817182ea974673fb133ca0d1d',
        '0fa7475948f43f48ca0516671e18978c6e21415f4e7d4e47ab7659e73acffa9f0665eb712bfe8369ed2d3d0bda0a6d5dff68918662d639abfd1725187d85a665',
        '00f751a9e50695b090ed6911a4b65524951cdc15a73a5d58bb55215ea2cd839ac79d2b44a39bafab27e83fde9e11f6340b11d991b1b91bf2eee7fc872426c3a4',
        '38a456a004bd10d32c9ab8336684112862c3db61adcca31829355eaf46fd5c73d06a1f0d13fec9a652fb3811b577b1b1d1b9789f97ae5b83c6f44dfcf1d67eba'
    ]
} ;

// node createHmac() HMAC, null where it is not available (eg. SHA-3 in the crypto polyfill of the browser bundles)
function _nodeHmac(method:string, key:Uint8Array, data:Uint8Array):string|null {
    const algo = method.startsWith('SHA3') ? `sha3-${method.slice(4)}` : method.toLowerCase() ;
    try { return typeof createHmac === 'function' ? createHmac(algo, key).update(data).digest('hex') : null ; }
    catch { return null ; }
}

// $verifyRSASignature() fixed vectors, made once with Node.js crypto (1024 bits RSA key, e = 65537) over the UTF-8 bytes of __rsaData
const __rsaData = 'Signé par foundation-ts' ;
const __rsaSPKI =
    '30819f300d06092a864886f70d010101050003818d0030818902818100b52eacbac7abf2cdb58c20f91a7fec7266c2c6aa801895bbeafb14ec7cc86e19f89d99149fe62bb387b054b08e1ef2bd32517b48e28046ba5a9daea0c294ef5d8c37a4f6de45723376887f35d694199797d01e839d313b1042df31fa897b5c0cc96d23' +
    'db205a2e9a72e5b8e19073bfc63d4135aa7c92f01377637fef499f2b270203010001' ;
const __rsaSignatures:TSDictionary<string> = {
    SHA1:
        '47a7e97230d43896f66774f20c834e6f52830d2a21f034935d0bb7975df3aee57068e929c77ee9bf58dc82592203a1813ee2597129466e1c8f30a007091cd2bfe6c2cea600f9bae249352c6e2527306d61fea8503bb88d7c9fa38f3fef8e6b2903db3f5a3559452517de6722588dee9a5ff54cac8f249fdbcda34002313d888a',
    SHA224:
        '64add1ef6d84b5fc1d05f743df729178c5ac826d0efe0ead03ad1aab8457537ba3467c361aa5f6953555ce686c01568a258beb2fcfb3d7344ed7244428ba68dfc9ea9352ae3c40b31883d62d2024361b1ef6445680112d7b1d78fb1f0c1757454651199e04a431f3b1b9b609737a664595160b9737c7bfbf17f01cb2f441c117',
    SHA256:
        '51f2c8a12b201b1ae60a0297480c53e5f136f477eaa6182cca58bc886b9052ebc3edf2f489643a395cdf48e17232185397249ebbf68be51344b8f5a2e3ff5ecf59330e2c63fc975657847d11545ada92fcb17d1ab526ee777c64aa9fae92d42ccfc39c640950d0eefde9efc8e9627a4f0b0a0b0fe866038a7e75babf61a2d918',
    SHA384:
        '88126ef342acc9cf1c4da7ece259c480b57e79fa84d358ccebedd5cd4cd4667ab7c116551d2ec308f8e7e3f8b03a15df6f66c0e7dabadba9b32c6a68e3efc4e2c3800c78bee423dd72eb0f640619a7e646b27e99ef170d7ff57494fdd2cda771adb45b238dfb7a0495ccb74181d2df491c88dadec2a7da15aac91c01eb1da441',
    SHA512:
        '60570a711315254a70b89438aa8e2d5dfcddecfbfb2796e59e7121d711fc9ba2639bd241d2e989ee41fadaed36903a68bc6cf360d8f349d1d3d7f19ba6497c5c763cbc22c3fa0523f6b0adb012f69be2c8f8382fd317ee9da370438c1e4b8688745d778d214cc4cfa3e77e150d0c481cb7810ad9450da4c495535db3d55b21a1',
    SHA3224:
        'ab530fddabcfa8f770acf3f15126c515d1d0b9d12ac42647d34bb619c248caf0379527031643ea9e3f4cbaa44d2a8da4ae8bbe35e68c3cc6fdc6c9abb485f75515f153a2a1da87af3633e3c7dd24549a3a1af269c186a0c32c9fdd73a79d09c852499ac87969d750b84e0495e69f248d564840f13a7fb0d9a494458fa9b04fd5',
    SHA3256:
        '46d0a52aa5ed45a9eb2c25572b499f15bd62ded6750ad6b2756fe9d7700651d8320fa009101101a37553969f0d46b4f8930b74211f4bd30e8868dabaae207cdf85c23d42d631794d952d9d9b81da27bfc347d7503308f476c1094c0f2a43c23623c14fad29bf2653dfcf3087f93ff6591af2bf0cb85b44ed9a9e90e59cc02d58',
    SHA3384:
        'accf88beaf54c2e68563c0c6897ebed91440181ee33f772fb42547ee92663cca86e59dcfb5bfde742883fd840f52125133596a375170022075a1073a8214def8abfad9a19873c07a783178414af558c3a4e8f834b8b5d5776542d00a1b9f12a70c83b6bee3c6939507f49715659c875252234dc23fc9b48ee28fa22f25ef8804',
    SHA3512:
        '5da020188fe5dccd94480465728e630e7931434ac0750ab18ff88dabab677278697748d072b027a338c47ae02b9e42614296513ae5fd8d2c5d28f2c5100b654bf214f4e89ef06b899113f096d65cd3415d5f82415b17386d1190cf018b959ec3038362f7318d38b19aeacc1ae1f4b8a77ccd4bbfbeb5ccc73a58efed30a106f6'
} ;
const __rsaNoNullSignatures:TSDictionary<string> = { // DigestInfo without NULL parameters (privateEncrypt())
    SHA256:
        '0f9760df3ff1b882930b4a05c7b097c2c41b82e0a134aef62dff9008763d6155a4e15ed45bf7b74c548e7f22d779105fe893bec2f81cc3412682d93266c40f93e48f7bc7d1b343c7e07fa79644c0384fddad4e839b7bc3c89f6bbb000b39f81b3de8fcd33fc98b973132a0143d17cfabe65e22ed65d6da4c8d9af1e0e087c3db',
    SHA3256:
        '659161cb572e190351af4f2ce3e775328aba7351714afc8a157b7ce15c4d43ce0fc00ad6d4f68bf40e43045b5cb62e332c90a0b7988e3861bd1f4046d2ce114a21cd6c51c1731bad4ca49c24741056acc6364ce9f42e3d81753e223175c5e2badc0a8d27fdccf663c3921cfcdffdb36128f8120d3ed1c2cc479819e5a8e5e42e'
} ;
const __rsaGarbageSignature = // DigestInfo ‖ SHA256 ‖ 8 garbage bytes, with a padding 8 bytes shorter
    '4274d860ba9b58888e9fb8ea6ea3fa107b086b5e27df3f2f77542ab41e85a65980b86f0d7c994c1a57c070bf0634f0b1a0e03f83d8657db8ff7ecb935a1f1e3a024521122c8492d6bc0e2afa4c2f6c74a8032b4ea8d9826cfe48ef14ecc688d7789f1fae2adbfb2440d2b0b91206f31fc44612fe06116eb1870da023b64d4caf' ;
const __rsaZeroData = 'zero 173' ;
const __rsaZeroSignature = // SHA256, starts with a 00 byte
    '004631c2f1412bdb69e8de0c0c37255d6a0000e24342cb6dde1bc3223217a55974be11d484cee0eb3f7229d5bfa8e7eaf3b5b350866e96139c064db926993d0d050522f9a42a4882ceecd4877e3f99ba876c77ab25d5eab4a903205d5a5be8c0965f71c980fd1dded049158933aa73bc44d7271aeec16a74fd12fdf7dfe86276' ;
const __rsaShortSPKI = // 704 bits key
    '3074300d06092a864886f70d01010105000363003060025900d8ed56253ae19e58179ebac97db5d729af8b00d28c9c4a581459c0771fa30e77dbad4cb74e2bd007c54eedddd247dcfd6a8fb956aee6dae5de9f909971ec205f79324d9be455d8726819135a1ff6ed76eadd2d6fabde1c7f0203010001' ;
const __rsaShortSignature = // SHA512 with 2 bytes of FF padding (raw RSA)
    '35992891bbe81a8108721676ab0a87b4cbc217455a2262d65dba73b3317d5e7f9effa149fe95eec9713dd94a29b12fe1e39b116804e54aa11ad9939d9b9dcb18e55cc5d4615083b0ba344ed994421fa15fd16ef6cc7c6d44' ;
const __ecSPKI = // P-256
    '3059301306072a8648ce3d020106082a8648ce3d030107034200043bda09c4ddf54af092263296ca21791a11afa5979db8de938fac8c07fe0d9bd5bf2d243b4f7e2bd898561090e945ba110cd9d4502676cc75a6ea53c44fce4999' ;

// $verifyRSAPSSSignature() fixed vectors, made once with Node.js crypto over the UTF-8 bytes of __rsaData
const __pssSPKI = // 1024 bits RSA key
    '30819f300d06092a864886f70d010101050003818d0030818902818100c7d1c6737965ea5733f1a178bfb24b8bdc834f3e7a8368ac9aa4cde0091b74f1644da1c48de069663f3e6ae05b30d09b087bbb0c59ca011c79c7f6de4a9ec2976421f18ecfa890cb14f9178f81a16bc2a742c4ff46ad6a761092647a5becb4e8572f44' +
    '700b85c2f99ab70cabf8bff3da3261a8b9edbfe2ebd54b9436d9f557b50203010001' ;
const __pssSignatures:TSDictionary<string> = { // SHA256 (salt of 0, 20, 32 or max bytes), SHA3-256 (salt 32), PKCS#1 v1.5, crafted with a raw RSA operation (salt 20)
    salt0:
        '2ad6e48e5d38e9cb98d62c9bdf859a930ad41c3a0054cfa7e184f5d32acbf812ee1bbe08b3ee5d269ad4c537e81a42e8695eb3d003d73ea908f0774d96c43a20993059d25574172adfc5774b1b1a4214853210f8896b8e32c6801f7fd39100b80f7ce3b2a5d5489ece8cc742e1d039463ad93a21ca33bca44a6b3ae081eef334',
    salt20:
        '0e97919b1f641158848d2f27106a0d93fbbb121655d1e6b7ea15cabcfee943bfa5324ba9966b22f11ec71ee1ddf0660aa73b15bf8269e2a8bb3cda942cc101487344ebd40b4620c40d5ed7c89fe0b4c45701fdcaea321f1dbe36eb78f41c0b341062a60157f07023908cd46a422ff92984c15b5edd0e9c69e09e846f937f7cc4',
    salt32:
        '1026b7345054821ec5954c67f8806aaa7a4eb6de10a8d16539b949201160d8cb63ee15d4affaf37d4ee7c19c605e4be0bf2c1ccbc9f39bccf8d451aca89d71d650b1796ae1f87ff21a320fc7e768162b6c3c5085851ccf76617fdf7c3bf7e51a136d05904e216eba1779d2b4b6708e032fe2f7e9881e4d64afb6f4f3fd6b231c',
    saltMax:
        '281b79b71a692c3781a04742a1defdd867900d6eed9789bde49dea8b9adca3a163cd02686cecd0a4e18a3be35337678bf5ae3e05e11ad6b3a7e3a763746429ab189944534fd04ac2fe45c4ee6f87ee65c62787602aeaf9457fe05e53d7104e62e66496eaab2e7118b4ffaf5135fff6f7c59a8e57be4fb630e210d5e05a5c004f',
    sha3256:
        '115136213550a37132bbfb32fc9f23bd92b56f99a6f70bd2f53dc5c006a2145e947a283550994227b6f9cfca3a0be76237e28f5352e4fd65dbb3dff013c30d672060dc087139907d30aa6da10be6706603ba76e9d470521f39281f8b017c9713dd9eb5639ccb30675cd0650ed1f7ff0fff2c43897e74fadc786d5642f6a760fe',
    pkcs1:
        '7addb94930d7c37b5e3613867ca7e43a626c34522dce2af26043f7d43d06935ff44eda278f059beb84c6adc51df4864a8fb39ee93211452180f4149341d3afd20dad1ee47d56d5e4fe3d71be7669afeb0306c86db38e28d1e42b3ac552964c376e99b544a79118aa4028c427af756a73bf5572df4b7b155b2af1845d2cb41a02',
    trailerBD:
        '0e28cba385a7ef09c590b4f36e8f17487e67ada57bd915de3270ba898814856414cb33d9d545d5497b1d4f7f24f2e083f0b496d984d882dc65b141106164772d535fb1859dd28c1104530558dbe6a5bd19b0f8be2ec755ae1af165f7ad00cdc7f42d9a38086a0ef468203c95416322f474dcd07d474ef00a2fd646aed4128656',
    nonZeroPS:
        '311af5dba33dc3b7057173a7c1adb9c1a2f2b5b2e476b7e1b357622304da428ffc5c47b9f2cde29ffe3b9c74c89ce869e38299967ba01515b5573bfb23f709e65ee35dadef238fda26ae0f0a5d6b14dadb2a0b6ac713d7f8accdd32dff4d8784028e5db709bc38905b392a8b2f7aea512d6828d1bde53f4e5de68fbaf55f432f',
    leftmostBit:
        '9362eab8a208f2f60f76dda05834271c2c8c7fc3911d25020b9155159e4122ed2d935cce7a86008569a50f7a6af3a6862ce235d840f9006e342052074b5074c2fa094fc34f0a368244aeb70faf67bd0797d25e9567adfc6b5f5f126dd2c4f45652f5d1bcf0b2444be5a894bd66a9688291ca4564063b5366c75ad74881ba63df'
} ;
const __pssKeySPKI = // 1024 bits id-RSASSA-PSS key (SHA256, MGF1 with SHA1, salt 20)
    '3081b0301e06092a864886f70d01010a3011a00f300d0609608648016503040201050003818d0030818902818100b972ddc4593065580090822aa367462d239e6ab94d329fe0991152fef874c19ddb719bf947ff2b558a181d59984fce821c38d3d2f003464e121b0b22f114d9dc477a153d50eb0c685257e47c62fa6ac93595' +
    'e3ee513021f9151a1d57110483f4177f5d96b63b23e7f7e5d968de2f2fc10f247d11e80720cd30855fa5cb8a9de70203010001' ;
const __pssMgf1Signature =
    '32c6c5008c40e893063f3921341d8bbf117d37e83a1dd955e39c24f06bfb505eb3d2b3dfc02f9f544e9653d913729c5170b1066c23b18169f9d805610bfcbcaf2b2698f829dfd9d0d3c1359ab4fc4e752e055304ff858c43aed9b20199819797bcbdf185dbb154ece914b7c2038e30ab4f63592fe2ed5f764dc73f3b75ac5ac3' ;
const __pss1025SPKI = // 1025 bits RSA key: emLen is k - 1
    '30819f300d06092a864886f70d010101050003818d00308189028181019f818162d7029f97534b2d4c86a722a92935acda477938585782d4f977d682c40d8ed302dc95b7337291fee75f6b480278d75333c7fd0e1c4598b5457bea0a8420ac7f715611a9cfdb9d6e0b6a1c7241dbc8e253ebc7acf4755797b15cfd026104df88' +
    '6010132113ada8a6997f7a2a312f68040441d3dc3bc0356e8b0e055dad0203010001' ;
const __pss1025Signature = // SHA256, salt 32
    '00cba20d388900bd11acf1b017529b0baf6dc5da7a7462fd22f87c1ba45bb11180980c925ad2c77fa9c7e11e4244a1390d630eb1641fab7d93e6ffd29eb1edc1e0b5de4b44e2a4d4fbd8db719e39183082eba87ee37fdfb4822596ec1be08549b286cffeb215486aa04f092e0dc24c3697717fa9d5412bdc0bce600acd88f47e' +
    '21' ;
const __rsaSPKIPEM = '-----BEGIN PUBLIC KEY-----\nMIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC1Lqy6x6vyzbWMIPkaf+xyZsLG\nqoAYlbvq+xTsfMhuGfidmRSf5iuzh7BUsI4e8r0yUXtI4oBGulqdrqDClO9djDek\n' +
    '9t5FcjN2iH811pQZl5fQHoOdMTsQQt8x+ol7XAzJbSPbIFoumnLluOGQc7/GPUE1\nqnyS8BN3Y3/vSZ8rJwIDAQAB\n-----END PUBLIC KEY-----\n' ; // Node.js PEM of __rsaSPKI
const __pssRestrictedSPKI = // 1024 bits id-RSASSA-PSS key: SHA256, MGF1 with SHA256, salt of at least 32 bytes
    '3081d3304106092a864886f70d01010a3034a00f300d06096086480165030402010500a11c301a06092a864886f70d010108300d06096086480165030402010500a20302012003818d0030818902818100a87fcf658046e89f3ed087a47d6d5c7c8d7b1a6f8c145749875790841ae065f46ff9f38c15256f5292f43869dc0ad6' +
    'bd05d8af9e498fbbe762c52e1717917a52557c16a5fceb5b54c5bf1b6adc15330a97a8332289a66a5f261624a4d4ba1da3b0e97fed7a97d0f04a16c8aa16648ada0c9bb3f2f2dd99c2a9a342336d6fdc5b0203010001' ;
const __pssRestrictedSignatures:TSDictionary<string> = { // raw RSA operation on EMSA-PSS encodings: SHA256 and MGF1 with SHA256 (salt 32, 40, 20), SHA384 (salt 32), SHA256 with MGF1 SHA1 (salt 32)
    salt32:
        '23f03b8df103d0ba7eb76bb45c3b362c1eb3472c54f2cb6c754a1dcf3eb30e76bdab0a08b190821bf104d7b0216b3a33b6999c27fe8aa61dd9236a03b14929f2e503452f8496b5d56283f7c986ff75efbc69b195cc7550cbe72b8d2de76aa5b6cf8ef56b73d892c166ab2159c2a9975728ee9ecb929a728a0c6aad73a6571e26',
    salt40:
        '82b33ba2250ab2abf3248deb62d571927e50917ad6cae2a97827764b7ace629b10b29ed1bde5db42a96fa1a2e6929724b36b59e591ff976e13ed5b71dab1ce6b36174383bab79bd55e68ce3c636aebd3e91e9cd07108051938699f6d577840dd5fc41b52e182ae4c1269138e80102fdbbedf54498d1bb983cffeeb91be488272',
    salt20:
        '3afdb450749955d78336b8785ddf60e8547e48e3f46087f80e52853174fedd9104ecdf48dda1bbdc5ca6a6fed2ea5dbec0e5aa8bbf093108d63c352217d23d0e2126c4acbadbc874eeb9cad4afbd291095da83b268a996262ca62a14100e57554d2ea3dc21760a9997b93397c20ff00da920875352affe61a27ff4a649f1dc3b',
    sha384:
        '45f8ad4fdb513b644ea69589328251be0ba6891c7b1c0a7d4f6e682a16a5c2f176ab09ad6456e7fc378902b188cd23e62a90949fb67d06146f489f7d3ccabb9fcc7a6c0c63690cab9267f3786d4c378a365af6854d2a07218fcb96394798bd0efc08952ceab273eaee47294921c1852bdbf3151c0c19224a0957da4c5d35e992',
    mgfSHA1:
        '8743db8c398afed4f80971352e9a427af46ef97025ba2f5c8b63958c1e60a321e1dff7b5489eb44a82ad08dbce90319ca712976b7d8db683c430359966dddd638ade3c41f704da954a2a1413f2d1d738b8e9e85b8586eff3c9ee1fe4f1577d65cc8c2cb5fd975362d9193908340b2111940601dc4f2eac8503f00c7ef9be0776'
} ;

// $verifyECDSASignature() fixed vectors, made once with Node.js crypto over the UTF-8 bytes of __rsaData: a key by curve,
// DER signatures for 3 methods by curve (the 9 methods), a raw (IEEE P1363) signature of the first method
const __ecdsaVectors:TSDictionary<{ spki:string, der:TSDictionary<string>, raw:string }> = {
    'P-256': {
        spki:
            '3059301306072a8648ce3d020106082a8648ce3d030107034200046035d3301b37e0f80600485c024bd6b0fa9da0df7017d42b6374ff0ee0984cfff3e0b21e094a35fca362e2928df57ed71a7dd68af8415a4cc5d3d0df7816b736',
        der: {
            SHA256:
                '3046022100c827765364a286d9ad8fdf78f816c8071f9437981e035379ea8858e355e6551f0221008ac70e46d3734ff8b7e537b824261c861ec07b6686f874cac8f48c44afd06806',
            SHA1:
                '3045022100bd53b5ec89f1653d2d0b8d719dc4c448b25e56242ae8de45ac38768b406bbf4502201dd99f59fd51f6ea1ff47ab6b511b3dd960cc491e905110eeb9508c631f18bb8',
            SHA3256:
                '3045022100f01c96d6a8f40a73e7a5b69b49f44431fa8ec60797ee714b28a7017c795638d802202b57cc00f496dec90543ab5410b9aadf5889ff9e6f521b863d03450097f7b001'
        },
        raw:
            'f334090ca31730f692a5352cebfc0a3948235c83d374e8674d2c2c3664f03a1dfe864a258fe7a4de862df8bcef26a2e345f5b25f1f06fc4a99fe943f049b38f2'
    },
    'P-384': {
        spki:
            '3076301006072a8648ce3d020106052b8104002203620004bd6bf6f27348a95c9f1654ea89466d2fb3d7d1b933d193856fe057075e82c559bd44b3701a365c1c87e8ba0296f9ce08e50139a7a4e90a8737553b3566909317dea085bbaf19454a8004e4d767fa19182826c0edc11295a18c054970e920fd0c',
        der: {
            SHA384:
                '3065023100b28d689c4c5e223e23195d9282fce7cf8746b05d7f14cadea715d6074f3ced8cb8cb714a07850633082399eec25f3727023057ddd314efc02dd32fc5e578e691475824397dfd3e72117c520f1c8d91fa6c58b4a65f093184e37f108d689a60c5d8ee',
            SHA224:
                '3064023036c602a050ec4166d0f8aafe85cff894b8495b7f0fa80c518b89222c3a5398eb98fd2b1a899303d7d787571fe8026f8e02307f05f766ddac22638c275a51156e10dca48ad2182fbdb47b9db1ab02cad8b52681e83f3baf0241ccfe007f359210f43b',
            SHA3384:
                '3065023100a8e314588127c42b4e8fa07ad2836cb422ecdca9239d653ca73b1040a3fae491221bac334d2abf35804d269a95051651023047b04358f21dbb141e3b674555d931ac1565230b52d762cbea1fb266043e12c8ebb3b0ebe632aff0a725accc83a97d56'
        },
        raw:
            '02baefd0702002d3878034482e068e7b2e1b1600dc5798ab2872014f5ce849f6f7b1de52be54afe0203f06b76859ebbd5eeb41abc0a60cd8e16c272e34a47754566bed4c3fc9cd873a0bf6fb560948fff6e6b406aa4771dc4d07a6067125eb76'
    },
    'P-521': {
        spki:
            '30819b301006072a8648ce3d020106052b8104002303818600040177fa92fca2af9f5aaacc417b19e9dd9d41183b4fe4f7046f5431cf00621323dedbac477ca883eab1ccd150cd67b9a2b0c805647236523c61f1b5fbbf3b5c59679f00ac63424c2598e5dc5f1bdcecfeb28ee5fd09e9bf4a7d5c1d5a3b0122815f88636ac015' +
            'e732f638e2c935f7f6874899297e0d5e724aba6891409e74ae219d0adf75',
        der: {
            SHA512:
                '3081880242008872908479399aeb71ea33ada2c6d980deb36755b38f3283ce2034b50d2d67065bf56b8716b669908cc574246138722057750b51a8811f8b444bcc7ad0d3a75bf702420122a38e0fe788cd86b36ac3ee2f80d34b03629603758b2644a4c3427f2c2f24976d169ae2fb690a55708668f8e20f7267783ce4013d50' +
                'e55044dd883d4056cf9605',
            SHA3224:
                '308187024200d44718d284d6c2fa4b4868e27099a8c8da953be09f90b4bb3ab93b9f792eb20abc0cbd5f21399233a6cf20d548f35d02758a2301de992ae1e812fb78e343e2ca9302415ab6a563bb3e3a4cf1a0f124ffeddb4827ddd434c32f5f0136d65629608ba6a179a8f77be3134d38c1cbffd282919d6058eb7d14458746' +
                '9dea15d068a318d2d770',
            SHA3512:
                '308187024200946c24d38701f379ad14518fe178c2eb7b4412730013ba01cd6ff4473fe28d9c85f171cac9c3207cda57f6639885bf7f2557c4318c1067755c88f97adeae143e4202410f29b23a8e71d89d188854fb383770505432b879a264938e7b9d69584bb8d57593d6042bf2a1a68547e377d92b09b73926d788d3c899c1' +
                '2fd73d110cdaef167784'
        },
        raw:
            '0145fa27aa8a1968a5b9d0c0efc5ef3f7de47054a8865822f3c318373fc5ef0cbb10b2a0605dfb165de08bdac163c239f77816136074a1ca8743ce2d5715f342af0d00eadf7498e18b85140bed919d8cce4dda499df3e195bc2a75e32ed50776541a999f390bff5c3fa1cbe38fca14309757615823251a20c94ea7ad312b1b33' +
            '56fdf156'
    }
} ;
const __ecdsaGenerators:Array<[string, string]> = [ // P-256 keys of the private keys 1 (Q = G) and n - 1 (Q = -G), SHA256 raw signatures
    ['3059301306072a8648ce3d020106082a8648ce3d030107034200046b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c2964fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5',
     'eb1d30409fadcf3fa5ba678bb487d04b2a3e40e88ac729c2c562c6a08b7a9ccd1d6c01f87b831c3d57e036c5a542dc8e47a49e44cbeb943aa98f7c4c63430668'],
    ['3059301306072a8648ce3d020106082a8648ce3d030107034200046b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296b01cbd1c01e58065711814b583f061e9d431cca994cea1313449bf97c840ae0a',
     '4cfcafb016e305d0bdee67a101e96b398661839348eac4ba28187739c6bdbc1c45a68d33c0597fbf94f3ef1852ac5b9262a6bf782d6b7caafe6a00b20e2c26d5']
] ;
const __ecdsaRaw30Data = 'raw 30 65' ;
const __ecdsaRaw30Signature = // P-256, SHA256, raw, starts with 30
    '304fa74ba9c04a0f41ef287ba651da0da5eed551c2c8de89b8906a46956001dbd7b3ec47232e4089bd5744df6b8ca8acf7342066ca1a9000bd7e82a6b3beb78b' ;
const __secp256k1SPKI =
    '3056301006072a8648ce3d020106052b8104000a034200044b4fa6c98d24e25eaf6416b8a9b5d7573e8e999653405d633d6d63cf424db1a38eeed84895ad2a96d92bd28ae0ded04c47c2564da492e917051dbdab0ebb7df1' ;

// a DER element of tag (hexadecimal) with the content hex, then an RSA SubjectPublicKeyInfo of n and e (hexadecimal DER INTEGER contents)
function _der(tag:string, hex:string):string {
    const n = hex.length / 2, len = n.toString(16) ;
    if (n < 0x80) { return tag + len.padStart(2, '0') + hex ; }
    return n < 0x100 ? `${tag}81${len}${hex}` : `${tag}82${len.padStart(4, '0')}${hex}` ;
}
function _spki(n:string, e:string, withNull:boolean, oid = '2a864886f70d010101'):string {
    const algo = _der('30', _der('06', oid) + (withNull ? '0500' : '')) ;
    return _der('30', algo + _der('03', '00' + _der('30', _der('02', n) + _der('02', e)))) ;
}
