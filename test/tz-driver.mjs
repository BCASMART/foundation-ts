// @ts-nocheck
// =============================================================================
// Time zones driver for `npm run test:tz`.
//
// Runs the compiled node suite (tdist/test/index.test.js) once by time zone: the
// dates, the fusion templates and the formats depend on the local time zone, and
// the ½ and ¾ hour offsets (Asia/Kolkata, Pacific/Chatham) or a negative one
// (America/Los_Angeles) catch the code and the tests which assume a whole hour or
// a positive offset. FTS_TIMEZONES may give another comma separated list.
// Exits 0 if all the runs passed, 1 otherwise.
// =============================================================================
import { spawnSync } from 'node:child_process' ;
import { dirname, resolve } from 'node:path' ;
import { fileURLToPath } from 'node:url' ;

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..') ;
const suite = resolve(root, 'tdist/test/index.test.js') ;
const zones = (process.env.FTS_TIMEZONES ?? 'UTC,Europe/Paris,America/Los_Angeles,Asia/Kolkata,Pacific/Chatham').split(',').map(z => z.trim()).filter(z => z.length) ;

const failed = [] ;
for (const tz of zones) {
    console.log(`\x1b[36m==== TZ=${tz} ====\x1b[0m`) ;
    const r = spawnSync(process.execPath, ['--async-stack-traces', '--no-warnings', suite], { cwd:root, env:{ ...process.env, TZ:tz }, encoding:'utf8', maxBuffer:256 * 1024 * 1024 }) ;
    const out = `${r.stdout ?? ''}${r.stderr ?? ''}` ;
    if (r.status === 0) {
        // the whole output of a passing run is not needed: its summary is enough
        const summary = out.split('\n').filter(l => /tests were executed|ALL TESTS PASSED/.test(l)) ;
        console.log(summary.join('\n')) ;
    }
    else { process.stdout.write(out) ; failed.push(tz) ; }
}
if (failed.length) {
    console.error(`\x1b[41m\x1b[37m  TESTS FAILED WITH TZ=${failed.join(', ')}  \x1b[0m`) ;
    process.exit(1) ;
}
console.log(`\x1b[42m\x1b[37m  ALL TESTS PASSED IN ${zones.length} TIME ZONES  \x1b[0m`) ;
