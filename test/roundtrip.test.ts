// P3 #1 : round trips with random values. Each X -> string (or bytes) -> X conversion is checked on many
// values drawn by a seeded generator: a failure can be replayed (the seed and the value are in the label).

import { $decodeBase64, $decodeBase64URL, $decodeHexa, $encodeBase64, $encodeBase64URL, $encodeHexa } from "../src/data";
import { TSColor } from "../src/tscolor";
import { TSDate } from "../src/tsdate";
import { $components2string, $parsedatetime, TSDateComp, TSDateForm } from "../src/tsdatecomp";
import { TSData } from "../src/tsdata";
import { TSNode, TSParser } from "../src/tsparser";
import { TSTest } from "../src/tstester";
import { TSPhoneNumber } from "../src/tsphonenumber";
import { $ok } from "../src/commons";
import phoneTestBase from "./phonetestbase.json" ;
import { $normalizeurl, TSURL } from "../src/tsurl";
import { RANDOM_SEED, randomBytes, randomInt, randomPick, randomWord, seededGenerator } from "./boundaries";

const SEED = RANDOM_SEED ;
const _generator = seededGenerator ;
const _int = randomInt ;
const _pick = randomPick ;
const _bytes = randomBytes ;
const _word = randomWord ;

export const roundTripGroups = TSTest.group("Round trips with random values", async (group) => {

    group.unary("base64, base64url and hexadecimal of random bytes (all the lengths modulo 3)", async (t) => {
        const r = _generator(SEED) ;
        for (let i = 0 ; i < 300 ; i++) {
            const b = _bytes(r, i % 70) ;
            const label = `#${i} (${b.length} bytes)` ;
            t.expect(Array.from($decodeBase64($encodeBase64(b))), `base64 ${label}`).is(Array.from(b)) ;
            t.expect(Array.from($decodeBase64URL($encodeBase64URL(b))), `base64url ${label}`).is(Array.from(b)) ;
            t.expect(Array.from($decodeHexa($encodeHexa(b))), `HEXA ${label}`).is(Array.from(b)) ;
            t.expect(Array.from($decodeHexa($encodeHexa(b, true))), `hexa ${label}`).is(Array.from(b)) ;
            t.expect(TSData.fromBase64String(new TSData(Buffer.from(b)).base64String())?.isEqual(b), `TSData base64 ${label}`).true() ;
        }
    }) ;

    group.unary("TSColor in its string forms", async (t) => {
        const r = _generator(SEED + 1) ;
        for (let i = 0 ; i < 300 ; i++) {
            const [R, G, B] = [_int(r, 0, 255), _int(r, 0, 255), _int(r, 0, 255)] ;
            const c = TSColor.rgb(R, G, B) ;
            const label = `#${i} rgb(${R},${G},${B})` ;
            t.expect(TSColor.fromString(c.toString()), `${label} toString()`).is(c) ;
            t.expect(TSColor.fromString(c.toString({ uppercase:true })), `${label} uppercase`).is(c) ;
            t.expect(TSColor.fromString(c.toString({ shortestCSS:true })), `${label} shortestCSS`).is(c) ;
            const A = _int(r, 0, 255) ;
            const ca = TSColor.rgb(R, G, B, A) ;
            const back = TSColor.fromString(ca.toString({ rgbaCSSLike:true })) ;
            t.expect([back?.rgb(), back?.alpha], `${label} alpha ${A}`).is([ca.rgb(), ca.alpha]) ;
        }
    }) ;

    group.unary("TSDate in ISO 8601, and the date components in every form", async (t) => {
        const r = _generator(SEED + 2) ;
        const forms = [TSDateForm.Standard, TSDateForm.English, TSDateForm.Computer] ;
        for (let i = 0 ; i < 300 ; i++) {
            const d = new TSDate(_int(r, 1, 9999), _int(r, 1, 12), _int(r, 1, 28), _int(r, 0, 23), _int(r, 0, 59), _int(r, 0, 59)) ;
            const iso = d.toIsoString() ;
            t.expect(TSDate.fromIsoString(iso)?.timestamp, `#${i} ${iso}`).is(d.timestamp) ;
            const { year, month, day, hour, minute, second } = d.toComponents() ; // without dayOfWeek, which parsing does not give
            const c = { year, month, day, hour, minute, second } as TSDateComp ;
            for (const form of forms) {
                const s = $components2string(c, form) ;
                t.expect($parsedatetime(s, form), `#${i} ${s} (${form})`).is(c) ;
            }
        }
    }) ;

    group.unary("TSURL gives the same href as the URL class", async (t) => {
        const r = _generator(SEED + 3) ;
        const label = 'abcdefghijklmnopqrstuvwxyz0123456789' ;
        // TSURL keeps the '.' and '..' segments by default (removesDotSegments option) and escapes a '^' of the
        // path, as the current standard does (Node does not yet). Chrome also escapes a '|' of the path (not the
        // standard). So the hrefs are compared when the path has no '^' and no '|', the normalized hrefs
        // ($normalizeurl()) always
        const pathChars = 'abcXYZ019-_~!$&\'()*+,;=:@% é"<>`{}|^.' ;
        const queryChars = 'abcXYZ019-._~!$&\'()*+,;=:@/?% é"<>`{}|^' ;
        for (let i = 0 ; i < 500 ; i++) {
            const host = Array.from({ length:_int(r, 1, 3) }, () => _word(r, label, 1, 8)).join('.') + '.test' ;
            const port = r() < 0.3 ? `:${_int(r, 1, 65535)}` : '' ;
            const path = Array.from({ length:_int(r, 0, 4) }, () => '/' + _word(r, pathChars, 0, 6)).join('') ;
            const query = r() < 0.5 ? '?' + _word(r, queryChars, 0, 10) : '' ;
            const hash = r() < 0.3 ? '#' + _word(r, queryChars, 0, 8) : '' ;
            const s = `${_pick(r, ['http', 'https'])}://${host}${port}${path}${query}${hash}` ;
            const u = TSURL.url(s, { removesDotSegments:true }) ;
            const native = new URL(s) ;
            if (!path.includes('^') && !path.includes('|')) { t.expect(u?.href, s).is(native.href) ; }
            const n = native.normalizedHref() ;
            t.expect($normalizeurl(u), 'TSURL ' + s).is(n) ;
            t.expect($normalizeurl(TSURL.url(s)), 'TSURL with dots ' + s).is(n) ;
            t.expect($normalizeurl(s), 'string ' + s).is(n) ;
        }
    }) ;

    group.unary("TSPhoneNumber in its string forms (the phone test base, with random last digits)", async (t) => {
        const r = _generator(SEED + 5) ;
        let made = 0 ;
        for (const [i, e] of (phoneTestBase as { phone:string }[]).entries()) {
            const s = i % 2 ? e.phone : e.phone.slice(0, -2) + String(_int(r, 0, 99)).padStart(2, '0') ;
            const p = TSPhoneNumber.fromString(s) ;
            if (!$ok(p)) { continue ; } // the random digits may give a number which is not attributed
            made++ ;
            const forms:[string, string, boolean][] = [            // [form, string, the country is given]
                ['standard', p!.standardNumber, false], ['compact', p!.compactNumber, false], ['json', p!.toJSON(), false],
                ['primitive', `${p}`, false], ['country format', p!.toString(''), false], ['format', p!.toString('+%d %r'), false],
                ['national', p!.number, true],
            ] ;
            // these round trips found that toString() with a format removed only the first character of a trunk code
            // longer than one ('06' in HU), and that a national number shorter than 5 characters was refused ('2735' in LU)
            for (const [form, f, local] of forms) {
                const q = TSPhoneNumber.fromString(f, local ? p!.country : null) ;
                t.expect(!!q && q.isEqual(p) && q.country === p!.country && q.isMobileNumber === p!.isMobileNumber, `${s} ${form} '${f}'`).true() ;
            }
        }
        t.expect(made > 300, 'numbers made').true() ;
    }) ;

    group.unary("TSParser stringify() then parse() of random values", async (t) => {
        const def:TSNode = {
            _mandatory:true, name:'string!', count:'int!', size:'unsigned', ratio:'number', flag:'boolean',
            when:'date', color:'color', data:'data', country:'country', tags:['string'], values:['int']
        } ;
        const p = TSParser.define(def)! ;
        t.expect0(p).OK() ;
        const r = _generator(SEED + 4) ;
        const text = 'abc XYZ é€😀"\\\n\t' ;
        for (let i = 0 ; i < 200 ; i++) {
            const v:any = { name:_word(r, text, 0, 12), count:_int(r, -1e9, 1e9) } ;
            if (r() < 0.8) { v.size = _int(r, 0, 1e9) ; }
            if (r() < 0.8) { v.ratio = (r() - 0.5) * 1e6 ; }
            if (r() < 0.8) { v.flag = r() < 0.5 ; }
            if (r() < 0.8) { v.when = new TSDate(_int(r, 1, 9999), _int(r, 1, 12), _int(r, 1, 28), _int(r, 0, 23), _int(r, 0, 59), _int(r, 0, 59)) ; }
            if (r() < 0.8) { v.color = TSColor.rgb(_int(r, 0, 255), _int(r, 0, 255), _int(r, 0, 255), _int(r, 0, 255)) ; }
            if (r() < 0.8) { v.data = new TSData(Buffer.from(_bytes(r, _int(r, 0, 20)))) ; }
            if (r() < 0.8) { v.country = _pick(r, ['FR', 'DE', 'US', 'JP', 'BR']) ; }
            if (r() < 0.8) { v.tags = Array.from({ length:_int(r, 0, 4) }, () => _word(r, text, 0, 5)) ; }
            if (r() < 0.8) { v.values = Array.from({ length:_int(r, 0, 4) }, () => _int(r, -1000, 1000)) ; }
            const s = p.stringify(v) ;
            t.expect(s, `#${i} stringify()`).OK() ;
            t.expect(p.parse(s), `#${i} ${s}`).is(v) ;
        }
    }) ;
}) ;
