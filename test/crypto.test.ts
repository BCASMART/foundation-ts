import { $isuuid, $ok } from "../src/commons";
import { $crc16, $crc32, $decrypt, $encrypt, $hash, $random, $setCommonItializationVector, $commonInitializationVectorCopy, $slowhash, $uuid, $uuidVersion, AES128, SHA1, SHA256, SHA384, SHA512, SHA224, $password, $shuffle, $randomBytes, $slowuuid, $nativeHash, $sha1, $sha224, $sha256, $sha384, $sha512, $setCryptoProvider, $cryptoProvider } from "../src/crypto";
import { TSTest } from "../src/tstester";
import { UUIDv1, UUIDv4 } from "../src/types";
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
    })
] ;
