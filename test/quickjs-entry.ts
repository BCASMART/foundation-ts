// =============================================================================
// QuickJS (quickjs-ng) test entry point.
//
// Built by `test/quickjs-build.mjs` (esbuild, ESM) into tdist/test/quickjs.test.mjs
// (not named *.test.ts: the "tests list" unary of index.test.ts requires every
// tdist/test/*.test.js which is not a known runner to be imported by index.test.ts)
// and run by `test/quickjs-runner.mjs` (`qjs --std -m`), see `npm run test:quickjs`.
//
// Group selection is kept identical to `test/browser.test.ts` (and jsdom.test.ts).
// QuickJS is neither Node nor a browser: without `process.versions.node`,
// $inbrowser() is true (like in a web worker, no window nor document), so the
// groups which need the real filesystem / a live socket / process.argv self-skip
// exactly like in a browser.
// It runs on the QuickJS engine itself: no ICU/Intl, its own Date parsing, RegExp
// and number formatting, so it catches cross-engine assumptions V8/JSC/SpiderMonkey
// share.
// =============================================================================

import { TSTester, TSTesterResult } from '../src/tstester' ;
import { $browserOS, $inbrowser, TSBrowserOS } from '../src/utils' ;

// --- browser-safe groups (kept in sync with jsdom.test.ts) ------------------
import { commonsGroups } from './commons.test' ;
import { stringGroups } from './strings.test' ;
import { numberGroups } from './number.test' ;
import { arrayGroups } from './array.test' ;
import { compareGroups } from './compare.test' ;
import { countriesGroups } from './tscountry.test' ;
import { cryptoGroups } from './crypto.test' ;
import { dataGroups } from './data.test' ;
import { mutableDataGroups } from './tsdata.test' ;
import { dateGroups } from './tsdate.test' ;
import { dateCompGroups } from './tsdatecomp.test' ;
import { defaultsGroups } from './tsdefaults.test' ;
import { intervalGroups } from './tsinterval.test' ;
import { rangeGroups } from './tsrange.test' ;
import { rangeSetGroups } from './tsrangeset.test' ;
import { mapsetGroups } from './mapset.test' ;
import { utilsGroups } from './utils.test' ;
import { colorGroups } from './tscolor.test' ;
import { geometryGroups } from './tsgeometry.test' ;
import { qualifierGroups } from './tsqualifier.test' ;
import { errorsGroups } from './tserror.test' ;
import { decoratorGroups } from './decorators.test' ;
import { fusionGroups } from './fusion.test' ;
import { TSURLGroups } from './tsurl.test' ;
import { objectGroups } from './object.test' ;
import { coupleGroups } from './tscouple.test' ;
import { listGroups } from './tslist.test' ;
import { cacheGroups } from './tscache.test' ;
import { roundTripGroups } from './roundtrip.test' ;
import { fuzzGroups } from './fuzz.test' ;
import { edgeGroups } from './edges.test' ;
import { charsetGroups } from './tscharset.test' ;
import { contractGroups } from './contract.test' ;
import { yamlGroups } from './yaml.test' ;
import { requestGroups } from './tsrequest.test' ;
import { envGroups } from './env.test' ;
import { serverGroups } from './tsserver.test' ;
import { phoneGroups } from './tsphonenumber.test' ;
import { structureGroups } from './tsparser.test' ;
import { fsGroups } from './fs.test' ;

const tester = new TSTester("Foundation-ts unary tests (QuickJS)") ;

tester.addGroups(commonsGroups,     "commons") ;
tester.addGroups(stringGroups,      "strings") ;
tester.addGroups(numberGroups,      "numbers") ;
tester.addGroups(arrayGroups,       "arrays") ;
tester.addGroups(compareGroups,     "compare") ;
tester.addGroups(countriesGroups,   "countries") ;
tester.addGroups(cryptoGroups,      "crypto") ;
tester.addGroups(dataGroups,        "data") ;
tester.addGroups(mutableDataGroups, "data") ;
tester.addGroups(dateGroups,        "dates") ;
tester.addGroups(dateCompGroups,    "dates") ;
tester.addGroups(defaultsGroups,    "defaults") ;
tester.addGroups(intervalGroups,    "intervals") ;
tester.addGroups(rangeGroups,       "ranges") ;
tester.addGroups(rangeSetGroups,    "ranges") ;
tester.addGroups(mapsetGroups,      "mapset") ;
tester.addGroups(utilsGroups,       "utils") ;
tester.addGroups(colorGroups,       "colors") ;
tester.addGroups(geometryGroups,    "geometry") ;
tester.addGroups(qualifierGroups,   "qualifiers") ;
tester.addGroups(errorsGroups,      "errors") ;
tester.addGroups(decoratorGroups,   "decorators") ;
tester.addGroups(fusionGroups,      "fusion") ;
tester.addGroups(TSURLGroups,       "url") ;
tester.addGroups(objectGroups,      "objects") ;
tester.addGroups(coupleGroups,      "couples") ;
tester.addGroups(listGroups,        "lists") ;
tester.addGroups(cacheGroups,       "cache") ;
tester.addGroups(roundTripGroups,   "roundtrips") ;
tester.addGroups(fuzzGroups,        "fuzz") ;
tester.addGroups(edgeGroups,        "edges") ;
tester.addGroups(charsetGroups,     "charsets") ;
tester.addGroups(contractGroups,    "contract") ;
tester.addGroups(yamlGroups,        "yaml") ;
tester.addGroups(requestGroups,     "requests") ;
tester.addGroups(envGroups,         "env") ;
tester.addGroups(serverGroups,      "server") ;
tester.addGroups(phoneGroups,       "phones") ;
tester.addGroups(structureGroups,   "parser") ;
tester.addGroups(fsGroups,          "fs") ;

tester.addGroup("QuickJS environment sanity", async (group) => {
    group.unary("we are running in QuickJS", async (t) => {
        t.expect0(String((globalThis as any).navigator?.userAgent ?? '').toLowerCase().startsWith('quickjs')).true() ;
        t.expect1($inbrowser()).true() ;
        t.expect2(typeof (globalThis as any).process?.versions?.node).is("undefined") ;
        t.expect3(typeof (globalThis as any).window).is("undefined") ;   // no polyfill needed
        t.expect4(typeof (globalThis as any).document).is("undefined") ;
        t.expect5([TSBrowserOS.linux, TSBrowserOS.macOS, TSBrowserOS.windows].includes($browserOS())).true() ; // from os.platform
    }) ;
}, "quickjs") ;

export async function runQuickJSTests():Promise<TSTesterResult> {
    return await tester.run({ clearScreen:false }) ;
}
