import { $isuuid, $ok } from "../src/commons";
import { $crc16, $crc32, $decrypt, $encrypt, $hash, $random, $setCommonItializationVector, $commonInitializationVectorCopy, $slowhash, $uuid, $uuidVersion, AES128, SHA1, SHA256, SHA384, SHA512, SHA224, $password, $shuffle, $randomBytes, $slowuuid, $nativeHash, $sha1, $sha224, $sha256, $sha384, $sha512, $setCryptoProvider, $cryptoProvider, SHA3224, SHA3256, SHA3384, SHA3512, $sha3224, $sha3256, $sha3384, $sha3512, $hmac, $slowhmac, $timingSafeEqual, $sealedEncrypt, $sealedDecrypt } from "../src/crypto";
import { TSTest } from "../src/tstester";
import { TSDictionary, UUIDv1, UUIDv4 } from "../src/types";
import { TSData } from "../src/tsdata";
import { createHash, createHmac } from 'crypto';
import { TSCrypto } from "../src/tscrypto"
import { TSCharset } from "../src/tscharset";
import { TSError } from "../src/tserrors";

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
