// npm run verify-cores (also run first by npm test)
//
// Checks that every src/*core.ts module (core.ts included) is a leaf module: at runtime, it may
// only import types.ts, string_tables.ts, tserrors.ts, transliteration.ts and other *core.ts modules,
// and there must be no import cycle between these modules. tserrors.ts and transliteration.ts, which
// the *core modules may import, are checked the same way (they must be leaf modules too).
//
// Method: each file is transpiled to CommonJS with the TypeScript compiler of the project
// (ts.transpileModule()), like tsc does it. The imports only used as types (`import type`,
// `{ type X }`, or names only used in type positions) are erased by the compiler, so the
// require('./x') calls of the output are exactly the runtime dependencies. No build is needed:
// the current sources are read.
//
// It also computes the import cycles (strongly connected components of the runtime imports) of all the
// src/*.ts modules and fails if a cycle appears outside the allowed ones below, or if an allowed cycle
// grows or merges with another one. An allowed cycle which shrinks or disappears is fine: a message
// then suggests to update ALLOWED_CYCLES.
import { existsSync, readdirSync, readFileSync } from 'node:fs' ;
import { join, dirname } from 'node:path' ;
import { fileURLToPath } from 'node:url' ;
import { createRequire } from 'node:module' ;

const require = createRequire(import.meta.url) ;

// The import cycles which remain by design in foundation-ts 1.8.16 (they used to be [23, 2, 2] in 1.8.15):
// the bytes, the dates and their comparison, the countries and the locale defaults
const ALLOWED_CYCLES = [
    ['crypto', 'data', 'tscharset', 'tsdata'],
    ['compare', 'tsdate', 'tsdatecomp'],
    ['tscountry', 'tsdefaults'],
] ;
const ts = require('typescript') ;

// module names are compared with a fixed locale, so that the output never depends on the machine
const __byName = (a, b) => a.localeCompare(b, 'en') ;

const srcDir = process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), '..', 'src') ;
const tables = new Set(['types', 'string_tables']) ;
const cores = readdirSync(srcDir).filter(f => f.endsWith('core.ts')).map(f => f.slice(0, -3)).sort(__byName) ;
const allowedLeaves = ['tserrors', 'transliteration'].filter(m => existsSync(join(srcDir, `${m}.ts`))) ;
const checked = [...cores, ...allowedLeaves] ;
const isLeaf = (m) => tables.has(m) || checked.includes(m) ;

function runtimeImports(m) {
    const source = readFileSync(join(srcDir, `${m}.ts`), 'utf8') ;
    const { outputText } = ts.transpileModule(source, {
        fileName: `${m}.ts`,
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
    }) ;
    return [...new Set([...outputText.matchAll(/require\(\s*["']([^"']+)["']\s*\)/g)].map(x => x[1]))] ;
}

const errors = [] ;
const graph = new Map() ;
for (const m of checked) {
    const deps = [] ;
    for (const spec of runtimeImports(m)) {
        const dep = spec.startsWith('./') ? spec.slice(2).replace(/\.(js|ts)$/, '') : undefined ;
        if (dep === undefined || !isLeaf(dep)) {
            errors.push(`${m}.ts imports '${spec}' at runtime: only ./types, ./string_tables, ./tserrors, ./transliteration and the other ./*core modules are allowed`) ;
        }
        else if (!tables.has(dep)) { deps.push(dep) ; }
    }
    graph.set(m, deps) ;
}

const state = new Map() ; // 1 = visiting, 2 = done
const visit = (m, path) => {
    if (state.get(m) === 2) { return ; }
    if (state.get(m) === 1) { errors.push(`import cycle between leaf modules: ${[...path.slice(path.indexOf(m)), m].join(' -> ')}`) ; return ; }
    state.set(m, 1) ;
    for (const d of graph.get(m) ?? []) { visit(d, [...path, m]) ; }
    state.set(m, 2) ;
} ;
for (const m of checked) { visit(m, []) ; }

// ===== import cycles of all the src/*.ts modules =====
const modules = readdirSync(srcDir).filter(f => f.endsWith('.ts') && !f.endsWith('.d.ts')).map(f => f.slice(0, -3)) ;
const moduleSet = new Set(modules) ;
const fullGraph = new Map(modules.map(m => [m, runtimeImports(m)
    .filter(spec => spec.startsWith('./'))
    .map(spec => spec.slice(2).replace(/\.(js|ts)$/, ''))
    .filter(d => d !== m && moduleSet.has(d))])) ;

// Tarjan's algorithm: the strongly connected components with more than one module
function importCycles(graph) {
    let index = 0 ;
    const indexes = new Map(), lows = new Map(), stack = [], onStack = new Set(), ret = [] ;
    const connect = (v) => {
        indexes.set(v, index) ; lows.set(v, index) ; index++ ;
        stack.push(v) ; onStack.add(v) ;
        for (const w of graph.get(v)) {
            if (!indexes.has(w)) { connect(w) ; lows.set(v, Math.min(lows.get(v), lows.get(w))) ; }
            else if (onStack.has(w)) { lows.set(v, Math.min(lows.get(v), indexes.get(w))) ; }
        }
        if (lows.get(v) === indexes.get(v)) {
            const component = [] ;
            let w ;
            do { w = stack.pop() ; onStack.delete(w) ; component.push(w) ; } while (w !== v) ;
            if (component.length > 1) { ret.push(component.toSorted(__byName)) ; }
        }
    } ;
    for (const v of graph.keys()) { if (!indexes.has(v)) { connect(v) ; } }
    return ret.sort((a, b) => b.length - a.length || a[0].localeCompare(b[0])) ;
}

const cycles = importCycles(fullGraph) ;
const infos = [] ;
for (const c of cycles) {
    const allowed = ALLOWED_CYCLES.find(a => c.every(m => a.includes(m))) ;
    if (!allowed) { errors.push(`import cycle not allowed (new, grown or merged): [${c.length}] {${c.join(', ')}}`) ; }
    else if (allowed.length !== c.length) { infos.push(`the allowed cycle {${allowed.join(', ')}} is now only {${c.join(', ')}}: update ALLOWED_CYCLES`) ; }
}
for (const a of ALLOWED_CYCLES) {
    if (!cycles.some(c => c.every(m => a.includes(m)))) { infos.push(`the allowed cycle {${a.join(', ')}} has disappeared: update ALLOWED_CYCLES`) ; }
}
const cyclesDescription = cycles.length ? cycles.map(c => `[${c.length}] {${c.join(', ')}}`).join(' ') : 'none' ;

if (errors.length) {
    for (const e of errors) { console.error(`✗ ${e}`) ; }
    console.error(`  import cycles: ${cyclesDescription}`) ;
    console.error(`verify-cores: FAILED, ${errors.length} error(s)`) ;
    process.exit(1) ;
}
console.log(`verify-cores: OK, ${cores.length} *core leaf modules (+ ${allowedLeaves.join(', ')}) ; import cycles: ${cyclesDescription} (allowed)`) ;
for (const m of checked) { console.log(`  ${(m + '.ts').padEnd(20)} -> ${graph.get(m).join(', ') || '(types and tables only)'}`) ; }
for (const i of infos) { console.log(`ℹ ${i}`) ; }
