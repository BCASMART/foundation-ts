import { TSError } from "../src/tserrors";
import { TSTest } from "../src/tstester";
import { $yaml } from "../src/yaml";

export const yamlGroups = TSTest.group("$yaml() function", async (group) => {

    group.unary("mappings, sequences and indentation", async(t) => {
        const doc = { 
            openapi:'3.1.0', info:{ title:'API', version:'1.0' }, 
            tags:[{ name:'users', description:'Users' }, { name:'x' }],
            list:[1, 'a', [true, null], []], empty:{} 
        } ;
        t.expect0($yaml(doc)).is(
            'openapi: "3.1.0"\ninfo:\n  title: API\n  version: "1.0"\ntags:\n  - name: users\n    description: Users\n  - name: x\n' +
            'list:\n  - 1\n  - a\n  - - true\n    - null\n  - []\nempty: {}\n'
        ) ;
        t.expect1($yaml({ a:{ b:[{ c:1, d:2 }] } }, { indent:4 })).is('a:\n    b:\n        -   c: 1\n            d: 2\n') ;
        t.expect2($yaml({ a:{ b:[{ c:1, d:2 }] } }, { indent:1 })).is('a:\n b:\n  - c: 1\n    d: 2\n') ;
        const shared = { x:1 } ; // shared but not cyclic
        t.expect3($yaml([shared, shared])).is('- x: 1\n- x: 1\n') ;
        t.expect4($yaml({ ['k'.repeat(1001)]:1 })).is(`? ${'k'.repeat(1001)}\n: 1\n`) ;
    }) ;

    group.unary("scalars and JSON.stringify() semantics", async(t) => {
        t.expect0($yaml([null, true, false, 0, -0, 1.5, -2e-7, Number.NaN, Infinity, undefined, () => 1])).is(
            '- null\n- true\n- false\n- 0\n- 0\n- 1.5\n- -2e-7\n- null\n- null\n- null\n- null\n'
        ) ;
        t.expect1($yaml('x')).is('x\n') ;
        t.expect2($yaml(42)).is('42\n') ;
        t.expect3($yaml(undefined)).is('null\n') ;
        const o = { date:new Date(Date.UTC(2024, 0, 2, 3, 4, 5)), u:undefined, f:() => 0, s:Symbol('s'), j:{ toJSON:() => [1] } } ;
        t.expect4($yaml(o)).is('date: "2024-01-02T03:04:05.000Z"\nj:\n  - 1\n') ;
    }) ;

    group.unary("quoted strings and keys", async(t) => {
        const o = { 
            yes:'yes', '200':'No', '':'', ' a':'a: b', '#x':'1e3', $ref:'#/components/schemas/X', 
            n:'null', t:'~', d:'2024-01-01', p:'plain text: ok', q:'a #b', r:'a:', c:'tab\there'
        } ;
        t.expect0($yaml(o)).is(
            '"200": "No"\n"yes": "yes"\n"": ""\n" a": "a: b"\n"#x": "1e3"\n$ref: "#/components/schemas/X"\n' +
            '"n": "null"\nt: "~"\nd: "2024-01-01"\np: "plain text: ok"\nq: "a #b"\nr: "a:"\nc: "tab\\there"\n'
        ) ;
        // a lone surrogate and characters JSON.stringify() leaves as is (DEL to NBSP) are escaped, a surrogate pair is plain
        t.expect1($yaml(['\ud800', '\u007f\u00a0', 'a\u{1f600}'])).is('- "\\ud800"\n- "\\u007f\\u00a0"\n- a\u{1f600}\n') ;
    }) ;

    group.unary("multi-line strings", async(t) => {
        t.expect0($yaml({ a:'l1\nl2', b:'l1\nl2\n', c:'l1\n\n', d:' x\ny', e:'a\r\nb' })).is(
            'a: |-\n  l1\n  l2\nb: |\n  l1\n  l2\nc: |+\n  l1\n\nd: " x\\ny"\ne: "a\\r\\nb"\n'
        ) ;
        t.expect1($yaml(['a\n\n b'])).is('- |-\n  a\n\n   b\n') ;
        t.expect2($yaml({ f:'\na', g:'\n\n' })).is('f: |-\n\n  a\ng: "\\n\\n"\n') ;   // leading empty lines, only new lines
    }) ;

    group.unary("wrapper objects (like JSON.stringify())", async(t) => {
        t.expect0($yaml([Object(3), Object('a'), Object(false)])).is('- 3\n- a\n- false\n') ;
        t.expect1(() => $yaml(Object(BigInt(1)))).throws((e:any) => e instanceof TSError) ;   // an unwrapped bigint
        t.expect2($yaml({ [Symbol.toStringTag]:'Number', a:1 })).is('a: 1\n') ;              // a lure: an ordinary object
        t.expect3($yaml(Object('l1\nl2'))).is('|-\n  l1\n  l2\n') ;                       // the unwrapped string follows the string rules
    }) ;

    group.unary("errors", async(t) => {
        const isTSError = (e:any) => e instanceof TSError ;
        t.expect0(() => $yaml(1, { indent:0 })).throws(isTSError) ;
        t.expect1(() => $yaml(1, { indent:9 })).throws(isTSError) ;
        t.expect2(() => $yaml(1, { indent:1.5 })).throws(isTSError) ;
        const a:any = { b:[] } ; a.b.push(a) ;
        t.expect3(() => $yaml(a)).throws((e:any) => isTSError(e) && /cyclic/.test(e.message)) ;
        t.expect4(() => $yaml({ n:BigInt(1) })).throws(isTSError) ;
        t.expect5($yaml(1, { indent:null })).is('1\n') ;
    }) ;
}) ;
