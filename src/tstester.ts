import { Ascending, Descending, Nullable, Same, TSDictionary } from "./types";

// core imports
import { $string } from "./stringcore";
import { $fpad4 } from "./numbercore";
import { $count, $defined, $isarray, $isbool, $isfunction, $isint, $isiterable, $isnumber, $isobject, $isstring, $isunsigned, $length, $ok, $strlen, $isipaddress, $isipv4, $isipv6, $keys } from "./core";

// other foundation imports
import { $isdataobject, $isdate, $isemail, $isphonenumber, $isurl, $isuuid } from "./commons";
import { $compare, $equal, $unorderedEqual } from "./compare";
import { TSRange } from "./tsrange";
import { TSRangeSet } from "./tsrangeset";
import { TSInterval } from './tsinterval'
import { $inspect, $logterm, $term, $writeterm, $mark, $ellapsed } from "./utils";
import { TSList } from "./tslist";
import { $left } from "./strings";
import { $isdirectory, $isfile } from "./fs";

export type groupFN = (t:TSTestGroup) => Promise<void> ;
export type unaryFN = (t:TSUnaryTest) => Promise<void> ;
export type testFN = (t:TSGenericTest) => Promise<void> ;

const noopTest:testFN = async (_:TSGenericTest):Promise<void> => {}
const PADN = 5 ;

export interface TSTesterGlobalOptions {
    stopOnFirstFail?:boolean | null ;
    silent?:boolean | null ;
}

export interface TSTesterOptions {
    focusNames?:string[] | null ;
    clearScreen?:boolean | null ;
    listTests?:boolean | null ;
    stopItCallback?:((tester:TSTester) => Promise<void>) | null ;
}

export interface TSTesterResult {
    groups:number ;             // number of groups actually run
    passed:number ;             // groups with no failed expectation
    silent:number ;             // passed groups run in silent mode
    failed:number ;             // groups with at least one failed expectation
    expectations:number ;       // total expectations evaluated
    failures:number ;           // total failed expectations
    stopped:boolean ;           // run interrupted by stopOnFirstFail or by TSUnaryTest.stop()
    stopReason?:string ;   // the reason given to TSUnaryTest.stop() when it did interrupt the run
}

const _emptyTesterResult:TSTesterResult = { groups:0, passed:0, silent:0, failed:0, expectations:0, failures:0, stopped:false } ;

export class TSTester {
    public static globalOptions:TSTesterGlobalOptions = {} ; // NOSONAR: kept public and writable to avoid a breaking change

    public groups:TSTestGroup[] = [] ;
    public _names:Set<string> ;
    public desc:string ;

    public static group(s:string, f:groupFN, opts?:TSGenericTestOptions) {
        const g = TSTester.globalOptions ;
        return new TSTestGroup(s, f, { ...g, ...opts, stopOnFirstFail:opts?.stopOnFirstFail ?? g.stopOnFirstFail, silent:opts?.silent ?? g.silent }) ;
    }

    public constructor(s:string) {
        this._names = new Set<string>() ;
        this.desc = s ;
    }
    
    public addGroup(s:string, f:groupFN, name?:Nullable<string>, opts?:TSGenericTestOptions)
    { this.addGroups([TSTester.group(s, f, opts)], name) ; }

    public addGroups(grps:TSTestGroup|TSTestGroup[], name?:Nullable<string>) {
        const hasName = $strlen(name) > 0 ;
        if (hasName) { this._names.add(name!) ; }
        if (grps instanceof TSTestGroup) { grps = [grps] ; }
        for (let g of grps) { 
            this.groups.push(g) ; 
            if (hasName) { g.name = name! ; }
            else if ($strlen(g.name) > 0) { this._names.add(g.name!) ; }
        }
    }
    public log(format:string, ...args:any[]) {
        $logterm(format, ...args) ;
    }

    public get names():string[] { return Array.from(this._names) ; }
    public containsName(s:Nullable<string>) { return $strlen(s) ? this._names.has(s!) : false ; }

    public async dumpGroupsList(clearScreen:Nullable<boolean> = false) {
        const n = $count(this.groups) ;
        if (n > 0) {
            this.log(`${clearScreen?'&Z':''}&eTSTester will now list &Y&k ${this.desc} &0&e :`) ;
            let i = 1 ;
            for (let g of this.groups) {
                await g.prepare() ; // NOSONAR: groups are prepared in order, keep it that way
                $writeterm(`&e${$fpad4(i)} `) ; 
                g.dumpGroupInfo() ;
                $logterm('') ;
                i++ ;
            }
        }
        else {
            this.log(`&aTSTester has no test groups defined for &O&w ${this.desc} &0&e !`) ;
        }
    }

    public async run(opts?:Nullable<TSTesterOptions>):Promise<TSTesterResult> {
        if (!$ok(opts)) { opts = {}; }

        if (opts.listTests) {
            await this.dumpGroupsList(opts.clearScreen) ;
            return { ..._emptyTesterResult } ;
        }

        const start = $mark() ;
        this.log(`${opts.clearScreen?'&Z':''}&eTSTester will now start &Y&k ${this.desc} &0&e :`) ;

        // first phase, we prepare the groups, then we run the tests
        const groups = await this._preparedGroups(opts.focusNames) ;
        const result = await this._runGroups(groups) ;

        if (result.stopped) {
            this.log($strlen(result.stopReason) ? `&R&w  TESTS DID STOP: ${result.stopReason!.doubleEscape('&')}  &0` : '&R&w  TESTS DID STOP ON FIRST TEST FAILED  &0') ;
            if ($isfunction(opts.stopItCallback)) { await opts.stopItCallback(this) ; }
        }
        else { this._logResult(result, start) ; }
        return result ;
    }

    // prepares all the groups and returns the ones to run
    private async _preparedGroups(names:Nullable<string[]>):Promise<TSTestGroup[]> {
        const focusNames = $count(names) ? names!.filter(fn => this.containsName(fn)) : [] ;
        for (let g of this.groups) { 
            if ($strlen(g.name) && focusNames.includes(g.name!)) { g.focused = true ; }
            await g.prepare() ; // NOSONAR: groups are prepared in order, keep it that way
        }

        const groups = this.groups.filter(g => g.focused) ;
        if (!groups.length) { return this.groups ; }
        this.log(`&0&O&r Test will be restricted to ${groups.length} groups out of all ${this.groups.length} &0`) ;
        return groups ;
    }

    private async _runGroups(groups:TSTestGroup[]):Promise<TSTesterResult> {
        const result:TSTesterResult = { ..._emptyTesterResult } ;
        for (let g of groups) {
            const [groupExpected, groupFailed, stopit] = await g.run() ; // NOSONAR: groups are run in order, keep it that way
            // the group which did stop the run is counted, so its failures are reported
            result.expectations += groupExpected ;
            result.failures += groupFailed ;
            if (groupFailed > 0) { result.failed++ ; }
            else if (g.silent) { result.silent++ ; }
            else { result.passed++ ; }
            if (stopit) { 
                result.stopped = true ;
                if ($strlen(g.stopReason)) { result.stopReason = g.stopReason ; }
                break ; 
            }
        }
        result.groups = result.passed + result.silent + result.failed ;
        return result ;
    }

    private _logResult(result:TSTesterResult, start:number) {
        const { expectations, passed, silent, failed, failures } = result ;
        this.log(`&y${expectations.toString().padStart(PADN)}&0&e test${expectations === 1 ? ' was' : 's were'} executed in &y${$ellapsed(start)}&0`) ;
        if (passed > 0) { this.log(`&g${passed.toString().padStart(PADN)}&0&j group${passed === 1 ? ' ' : 's'} of tests did &G&w  PASS  &0`) ; }
        if (silent > 0) { this.log(`&g${silent.toString().padStart(PADN)}&0&j&? group${silent === 1 ? ' ' : 's'} of tests did &J&?&w  PASS IN SILENT MODE  &0`) ; }
        if (failed > 0) { this.log(`&r${failed.toString().padStart(PADN)}&0&o group${failed === 1 ? ' ' : 's'} of tests did &R&w  FAIL  &0`) ; }
        if ((passed > 0 || silent > 0) && !failed) {
            this.log('&G&w  ALL TESTS PASSED  &0') ;
        }
        else if (failures > 0) {
            this.log(`&R&w${failures.toString().padStart(PADN)} TEST${failures > 1 ? 'S' : ''} FAILED  &0`) ;
        }
    }
}

export { TSTester as TSTest }

export interface TSGenericTestOptions extends TSTesterGlobalOptions {
    focus?:boolean | null ;
    focusGroup?:boolean | null ;
    name?:string | null ;
}

export abstract class TSGenericTest {
    public desc:string ;
    public fn:testFN ;
    public name:string|undefined = undefined ;
    public focused:boolean = false ;
    public silent:boolean = false ;
    public stopOnFirstFail:boolean = false ;
    
    protected constructor(s:string, f:testFN, opts?:TSGenericTestOptions) {
        this.desc = s.doubleEscape('&').normalizeSpaces() ;
        this.fn = f ;
        if (opts?.focus) { this.focused = true ; }
        if (opts?.silent) { this.silent = true ; }
        if (opts?.stopOnFirstFail) { this.stopOnFirstFail = true ; }

        if ($strlen(opts?.name) > 0) { this.name = opts!.name! ; }
    }

    public /* async */ run():Promise<[number, number, boolean]> { return Promise.resolve([0,0, false]) ; }
    // the reason given to TSUnaryTest.stop() if this test did stop the run
    public get stopReason():string|undefined { return undefined ; }
    public log(format:string, ...args:any[]) { $logterm(format, ...args) ; }

}

export class TSTestGroup extends TSGenericTest {
    private readonly _unaries:TSGenericTest[] = [] ; 
    private _stopReason:string|undefined = undefined ;
    private _prepareError:unknown = undefined ;
    private _prepareFailed = false ;
    public constructor(s:string, f:groupFN, opts?:TSGenericTestOptions) {
        super(s, f as testFN, opts) ;
        if (opts?.focusGroup) { this.focused = true ; }
    }

    public unary(s:string, f:unaryFN, opts?:Nullable<TSGenericTestOptions>)
    {
        opts = { ...opts } ; // never modify the caller's options object
        if (this.silent) { opts.silent = true ; } 
        if (this.stopOnFirstFail) { opts.stopOnFirstFail = true ; }
        this._unaries.push(new TSUnaryTest(this, s, f, opts)) ; 
    }
    
    public description(str:string)
    { if ($strlen(str) && !this.silent) { this._unaries.push(new TSTestDescriptor(str)) ; }}

    // an exception thrown by the group function is a failure of the group, reported when it is run
    // (it used to stop the whole run). The unary tests declared before the exception are run.
    public async prepare():Promise<void> {
        this._prepareFailed = false ;
        this._prepareError = undefined ;
        try { await this.fn(this) ; }
        catch (e) {
            this._prepareFailed = true ;
            this._prepareError = e ;
        }
    }

    public override log(format:string, ...args:any[])
    { super.log('  '+format, ...args) ; }

    public dumpGroupInfo() {
        const n = this._unaries.length ;
        if (n > 0) {
            const silent = this.silent ? 'silent ' : '' ;
            const focused = this.focused ? 'focused ' : '' ;
            const name = $strlen(this.name) ? `&J&w ${this.name!} &0` : '&U&k <Unamed> &0' ;
            let tests = n === 1 ? `1 test` : `${n} tests` ;
            $writeterm(`&u${silent}${focused}group ${this.desc} ${name}&B&w ${tests} &0`) ;
        }
    }

    public override async run():Promise<[number, number, boolean]> {
        const start = $mark() ;
        let expectations = 0 ;
        let expectationFailed = 0 ;
        let stopit = false ;
        this._stopReason = undefined ;
        
        if (!this.silent) { this.log(`&u- Running ${this.silent?"silent ":""}group tests &U&k ${this.desc} &0`) ; }
        let unaries = this._unaries.filter(u => u.focused) ;
        if (unaries.length === 0) { unaries = this._unaries ; }

        if (this._prepareFailed) {
            $logterm(`&x     ➤ &lpreparing group &B&w ${this.desc} &0`) ;
            _logUnexpectedException(this._prepareError) ;
            $logterm('&R&w 1 KO &0') ;
            expectations++ ;
            expectationFailed++ ;
            if (this.stopOnFirstFail) {
                stopit = true ;
                unaries = [] ;
            }
        }

        for (let u of unaries) {
            let unaryExpected, unaryFailed ;
            [unaryExpected, unaryFailed, stopit] = await u.run() ;
            expectationFailed += unaryFailed ;
            expectations += unaryExpected ;
            if (stopit) { 
                this._stopReason = u.stopReason ;
                break ; 
            }
        }
        
        if (!stopit) { this._logResult(expectationFailed, start) ; }
        return [expectations, expectationFailed, stopit] ;
    }

    public override get stopReason():string|undefined { return this._stopReason ; }

    // a silent group only logs its result when it fails
    private _logResult(expectationFailed:number, start:number) {
        if (expectationFailed === 0) {
            if (!this.silent) { $logterm(`&j    ${this.desc} tests &G&w  PASSED  &0&y in ${$ellapsed(start)}\n`) ; }
            return ;
        }
        if (this.silent) { this.log(`&u- Did run group tests &U&k ${this.desc} &0`) ; }
        $logterm(`\n&o    ${this.desc} tests &R&w  FAILED  &0&y in ${$ellapsed(start)}\n`) ;
    }
}

export class TSTestDescriptor extends TSGenericTest {
    public constructor(s:string) { super($term(s), noopTest) ; }
    public override log(format:string, ...args:any[]) { super.log('    '+format, ...args) ; }
    public override async run():Promise<[number, number, boolean]> {
        $logterm(`&x     ➤ logging &y${this.desc} &0`) ;
        return [0,0, false] ; 
    }

}
export type TSUnaryTestCatch = (t:TSUnaryTest, e:Error) => Promise<void> ;
export class TSUnaryTest extends TSGenericTest {
    public readonly group:TSTestGroup ;
    public logAllTests:boolean = false ;

    private _failed:number = 0 ;
    private _passed:number = 0 ;
    private _expected:number = 0 ;
    private _stopped:string|undefined = undefined ;
    private _catched:boolean = false ;
    private _catchFunction:TSUnaryTestCatch|undefined ;
    private _registrations:TSDictionary = {} ;

    public constructor(g:TSTestGroup, s:string, f:unaryFN, opts?:TSGenericTestOptions) {
        super(s, f as testFN, opts) ;
        this.group = g ;
        if (opts?.focusGroup) { g.focused = true ; }
    }

    public get stopped() { return $ok(this._stopped) ; }
    public override get stopReason():string|undefined { return this._stopped ; }
    public get catched() { return this._catched ; }

    public set catchFunction(fn:TSUnaryTestCatch) { this._catchFunction = fn ; }

    public description(str:string) { this.group.description(str) ; }
    public override log(format:string, ...args:any[]) { super.log('    '+format, ...args) ; }

    public override async run():Promise<[number, number, boolean]> {
        this._passed = 0 ;
        this._failed = 0 ;
        this._stopped = undefined ;
        this._catched = false ;

        if (!this.silent) { $writeterm(`&x     ➤ &ltesting &B&w ${this.desc} &0`) ; }

        try { await this.fn(this) ; }
        catch (e) {
            this._catched = true ;
            await this._manageException(e) ;
        }

        if (!this.silent) {
            if (this._failed > 0) { 
                $writeterm('\n     ') ; 
                this.printRegistrations() ;
            }
            if (this._passed > 0) { $writeterm(`&J&k ${this._passed} OK &0`) ; }
            if (this._failed > 0) { $writeterm(`&R&w ${this._failed} KO &0`) ; }
            $logterm('') ;    
        }
        else if (this._failed > 0) {
            $logterm(`&x     ➤ &ldid execute test &B&w ${this.desc} &0&R&w ${this._failed} KO &0`) ;
        }

        // stop() interrupts the whole run once this unary test is finished
        return [this._expected, this._failed, this.stopped || (this.stopOnFirstFail && this._failed > 0)] ;
    }
    
    // an exception which is not managed by a catchFunction (or thrown by it) is a failed expectation
    // (it used to be thrown again, which stopped the whole run without any report)
    private async _manageException(e:unknown):Promise<void> {
        if ($ok(this._catchFunction)) {
            try { await this._catchFunction!(this, e as Error) ; return ; }
            catch (error_) { e = error_ ; }
        }
        this._expected ++ ;
        _logUnexpectedException(e) ;
        this.fail() ;
    }

    public register(name:string, value:any)
    { if ($defined(value) && $strlen(name)) { this._registrations[name] = value ; }}

    public printRegistrations() {
        const keys = $keys(this._registrations)
        const n = keys.length ;
        if (n === 1) {
            $logterm(`\n&Y&b  REGISTERED ITEM &r&!${keys[0]}  &0&c\n${$inspect(this._registrations[keys[0]])}&0\n`) ;
        }
        else if (n > 1) {
            $logterm('\n&Y&b  REGISTERED ITEMS  &0') ;
            keys.forEach(k => { $logterm(`&x  + &o&_&/&!${k}&0&x: &c${$inspect(this._registrations[k])}&0`) ; }) ;
            $logterm('') ;
        }
    }

    public expect(v:any,msg?:Nullable<string>):TSExpectAgent {
        this._expected ++ ;
        const len = $strlen(msg) ;
        if (!len) { msg = this._expected.toString().padStart(4) ; }
        else if (len > 6) { msg = $left(msg, 6) ; }
        return new TSExpectAgent(this, v, msg!.toLowerCase()) ;
    }

    // this could be considered as useless but eventually, I find it very usefull and literrate 
    public expect0(v:any):TSExpectAgent { return this.expect(v, 'expct0') ; }
    public expect1(v:any):TSExpectAgent { return this.expect(v, 'expct1') ; }
    public expect2(v:any):TSExpectAgent { return this.expect(v, 'expct2') ; }
    public expect3(v:any):TSExpectAgent { return this.expect(v, 'expct3') ; }
    public expect4(v:any):TSExpectAgent { return this.expect(v, 'expct4') ; }
    public expect5(v:any):TSExpectAgent { return this.expect(v, 'expct5') ; }
    public expect6(v:any):TSExpectAgent { return this.expect(v, 'expct6') ; }
    public expect7(v:any):TSExpectAgent { return this.expect(v, 'expct7') ; }
    public expect8(v:any):TSExpectAgent { return this.expect(v, 'expct8') ; }
    public expect9(v:any):TSExpectAgent { return this.expect(v, 'expct9') ; }
    public expectA(v:any):TSExpectAgent { return this.expect(v, 'expctA') ; }
    public expectB(v:any):TSExpectAgent { return this.expect(v, 'expctB') ; }
    public expectC(v:any):TSExpectAgent { return this.expect(v, 'expctC') ; }
    public expectD(v:any):TSExpectAgent { return this.expect(v, 'expctD') ; }
    public expectE(v:any):TSExpectAgent { return this.expect(v, 'expctE') ; }
    public expectF(v:any):TSExpectAgent { return this.expect(v, 'expctF') ; }
    public expectG(v:any):TSExpectAgent { return this.expect(v, 'expctG') ; }
    public expectH(v:any):TSExpectAgent { return this.expect(v, 'expctH') ; }
    public expectI(v:any):TSExpectAgent { return this.expect(v, 'expctI') ; }
    public expectJ(v:any):TSExpectAgent { return this.expect(v, 'expctJ') ; }
    public expectK(v:any):TSExpectAgent { return this.expect(v, 'expctK') ; }
    public expectL(v:any):TSExpectAgent { return this.expect(v, 'expctL') ; }
    public expectM(v:any):TSExpectAgent { return this.expect(v, 'expctM') ; }
    public expectN(v:any):TSExpectAgent { return this.expect(v, 'expctN') ; }
    public expectO(v:any):TSExpectAgent { return this.expect(v, 'expctO') ; }
    public expectP(v:any):TSExpectAgent { return this.expect(v, 'expctP') ; }
    public expectQ(v:any):TSExpectAgent { return this.expect(v, 'expctQ') ; }
    public expectR(v:any):TSExpectAgent { return this.expect(v, 'expctR') ; }
    public expectS(v:any):TSExpectAgent { return this.expect(v, 'expctS') ; }
    public expectT(v:any):TSExpectAgent { return this.expect(v, 'expctT') ; }
    public expectU(v:any):TSExpectAgent { return this.expect(v, 'expctU') ; }
    public expectV(v:any):TSExpectAgent { return this.expect(v, 'expctV') ; }
    public expectW(v:any):TSExpectAgent { return this.expect(v, 'expctW') ; }
    public expectX(v:any):TSExpectAgent { return this.expect(v, 'expctX') ; }
    public expectY(v:any):TSExpectAgent { return this.expect(v, 'expctY') ; }
    public expectZ(v:any):TSExpectAgent { return this.expect(v, 'expctZ') ; }

    public fail():boolean { this._failed ++ ; return false ; }
    public pass():boolean { this._passed ++ ; return true ; }

    // stops the whole run at the end of this unary test (use return to leave the test immediately)
    public stop(reason?:Nullable<string>) { 
        this._stopped = $strlen(reason) ? reason! : "By user command." ; 
    }
}

export class TSExpectAgent {
    private readonly _value:any ;
    private readonly _step:TSUnaryTest ;
    private readonly _message:string ;
    public constructor(step:TSUnaryTest, value:any, msg:string='') {
        this._step = step ;
        this._value = value ;
        this._message = msg ;
    }

    public toBe(aValue:any):boolean     { return !$equal(aValue, this._value) ? this._elogfail(aValue) : this._logpass() ; }
    public notToBe(aValue:any):boolean  { return $equal(aValue, this._value)  ? this._nelogfail(aValue) : this._logpass() ; }

    // strict identity (===) siblings of toBe()/notToBe() : those use $equal()
    // (value equality, e.g. isEqual()/compare() for TSObject-conformant
    // classes), which is not the same question as "is this the exact same
    // object reference" — the latter is what these two answer.
    public toStrictlyBe(aValue:any):boolean    { return aValue !== this._value ? this._elogfail(aValue) : this._logpass() ; }
    public notToStrictlyBe(aValue:any):boolean { return aValue === this._value ? this._nelogfail(aValue) : this._logpass() ; }
    public toBeTruthy():boolean         { return !this._value           ? this._elogfail(true)       : this._logpass() ; }
    public toBeFalsy():boolean          { return this._value            ? this._elogfail(false)      : this._logpass() ; }
    public toBeUndefined():boolean      { return $defined(this._value)  ? this._elogfail(undefined)  : this._logpass() ; }
    public toBeDefined():boolean        { return !$defined(this._value) ? this._nelogfail(undefined) : this._logpass() ; }
    public toBeNull():boolean           { return this._value !== null   ? this._elogfail(null)       : this._logpass() ; }
    public toBeNotNull():boolean        { return this._value === null   ? this._nelogfail(null)      : this._logpass() ; }

    public toBeOK():boolean             { return !$ok(this._value)          ? this._elogfail('<a non null defined value>')  : this._logpass() ; }
    public toBeNotOK():boolean          { return $ok(this._value)           ? this._elogfail('<a null or undefined value>') : this._logpass() ; }

    public toBeNaN():boolean            { return !Number.isNaN(Number(this._value)) ? this._elogfail(Number.NaN)                : this._logpass() ; }
    public toBeANumber():boolean        { return this._toBe('a valid number', $isnumber) ; }
    public toBeAnInt():boolean          { return this._toBe('an integer', $isint) ; }
    public toBeAnUnsigned():boolean     { return this._toBe('an unsigned', $isunsigned) ; }
    public toBeAString():boolean        { return this._toBe('a string', $isstring) ; }
    public toBeBool():boolean           { return this._toBe('a boolean', $isbool) ; }
    public toBeAnEmail():boolean        { return this._toBe('an email', $isemail) ; }
    public toBeAnUrl():boolean          { return this._toBe('an url', $isurl) ; }
    public toBeAnUUID():boolean         { return this._toBe('an UUID', $isuuid) ; }
    public toBeAnObject():boolean       { return this._toBe('an object', $isobject) ; }
    public toBeArray():boolean          { return this._toBe('an array', $isarray) ; }
    public toBeADate():boolean          { return this._toBe('a date', $isdate) ; }
    public toBeIterable():boolean       { return this._toBe('an iterable object', $isiterable) ; }
    public toBeAFunction():boolean      { return this._toBe('a function', $isfunction) ; }
    public toBeAFile():boolean          { return this._toBe('a file', $isfile) ; }
    public toBeADirectory():boolean     { return this._toBe('a folder', $isdirectory) ; }
    public toBeAnIPv4():boolean         { return this._toBe('an IPv4 address', $isipv4) ; }
    public toBeAnIPv6():boolean         { return this._toBe('an IPv6 address', $isipv6) ; }
    public toBeAnIPAddress():boolean    { return this._toBe('an IP address', $isipaddress) ; }
    public toBeAPhoneNumber():boolean   { return this._toBe('a phone number', $isphonenumber) ; }
    public toBeADataObject():boolean    { return this._toBe('a data object', $isdataobject) ; }

    public toBeEmpty():boolean {
        const container = _containerEmptiness(this._value) ;
        if (!$ok(container)) { return $ok(this._value) ? this._elogfail('<not a container>') : this._logpass() ; }
        const [kind, empty] = container ;
        return empty ? this._logpass() : this._elogfail(`<an empty ${kind}>`) ;
    }

    public toBeNotEmpty():boolean {
        const container = _containerEmptiness(this._value) ;
        if (!$ok(container)) { return this._elogfail($ok(this._value) ? '<not a container>' : 'null or undefined value') ; }
        const [kind, empty] = container ;
        return empty ? this._elogfail(`<a significant ${kind}>`) : this._logpass() ;
    }

    public toBeUnordered(aValue:Set<any>|Array<any>)
    { return !$ok(this._value) || !$ok(aValue) || !$unorderedEqual(this._value, aValue) ? this._elogfail(aValue) : this._logpass() ; }

    // the tested value must be a 0-ary function ; it is invoked and the assertion
    // passes if it throws. An optional matcher constrains the thrown value :
    //   - a RegExp is tested against the error message (or its string form)
    //   - a string must be a substring of that message
    //   - a function is used as a predicate on the thrown value
    public toThrow(matcher?:Nullable<RegExp|string|((e:any)=>boolean)>):boolean { // NOSONAR: I don't want a special type for this method
        if (!$isfunction(this._value)) { return this._elogfail('<a function to invoke>') ; }
        let thrown:any = undefined ;
        let didThrow = false ;
        try { this._value() ; } catch (e) { didThrow = true ; thrown = e ; }
        if (!didThrow) { return this._elogfail('<the function to throw>') ; }
        return _errorMatches(thrown, matcher) ? this._logpass() : this._elogfail(`<a thrown value matching ${$inspect(matcher)}>`) ;
    }

    public notToThrow():boolean {
        if (!$isfunction(this._value)) { return this._elogfail('<a function to invoke>') ; }
        try { this._value() ; } catch (e) { return this._elogfail(`<no error but got ${$inspect(e)}>`) ; }
        return this._logpass() ;
    }

    // async variant : the tested value must be a function returning a promise
    // (or a promise itself) ; the assertion passes if the promise rejects.
    public async toReject(matcher?:Nullable<RegExp|string|((e:any)=>boolean)>):Promise<boolean> {
        try { await ($isfunction(this._value) ? this._value() : this._value) ; }
        catch (e) { return _errorMatches(e, matcher) ? this._logpass() : this._elogfail(`<a rejection matching ${$inspect(matcher)}>`) ; }
        return this._elogfail('<the promise to reject>') ;
    }

    public eq(aValue:any):boolean       { return this.toBe(aValue) ; }
    public neq(aValue:any):boolean      { return this.notToBe(aValue) ; }

    public gt(aValue:any):boolean       { return $compare(aValue, this._value) !== Ascending  ? this._compfail(aValue, '>') : this._logpass() ; }
    public gte(aValue:any):boolean      { const c = $compare(aValue, this._value) ; return c === Ascending || c === Same ? this._logpass() : this._compfail(aValue, '≥') ; }
    public lt(aValue:any):boolean       { return $compare(aValue, this._value) !== Descending ? this._compfail(aValue, '<') : this._logpass() ; }
    public lte(aValue:any):boolean      { const c = $compare(aValue, this._value) ; return c === Descending || c === Same ? this._logpass() : this._compfail(aValue, '≤') ; }

    // simpler methods
    // NOTE: these used to be instance fields aliased to the methods above
    // (e.g. `public is = this.toBe ;`), this is much faster on allocation
    // and easier on memory usage.
    public is(aValue:any):boolean           { return this.toBe(aValue) ; }
    public isnot(aValue:any):boolean        { return this.notToBe(aValue) ; }
    public strictis(aValue:any):boolean     { return this.toStrictlyBe(aValue) ; }
    public strictnotis(aValue:any):boolean  { return this.notToStrictlyBe(aValue) ; }
    public OK():boolean                     { return this.toBeOK() ; }
    public KO():boolean                     { return this.toBeNotOK() ; }
    public def():boolean                    { return this.toBeDefined() ; }
    public undef():boolean                  { return this.toBeUndefined() ; }
    public notnull():boolean                { return this.toBeNotNull() ; }
    public null():boolean                   { return this.toBeNull() ; }
    public empty():boolean                  { return this.toBeEmpty() ; }
    public filled():boolean                 { return this.toBeNotEmpty() ; }
    public true():boolean                   { return this.toBeTruthy() ; }
    public false():boolean                  { return this.toBeFalsy() ; }
    public isnumber():boolean               { return this.toBeANumber() ; }
    public isint():boolean                  { return this.toBeAnInt() ; }
    public isuint():boolean                 { return this.toBeAnUnsigned() ; }
    public isstring():boolean               { return this.toBeAString() ; }
    public isbool():boolean                 { return this.toBeBool() ; }
    public isemail():boolean                { return this.toBeAnEmail() ; }
    public isurl():boolean                  { return this.toBeAnUrl() ; }
    public isuuid():boolean                 { return this.toBeAnUUID() ; }
    public isobject():boolean               { return this.toBeAnObject() ; }
    public isiterable():boolean             { return this.toBeIterable() ; }
    public isarray():boolean                { return this.toBeArray() ; }
    public isdate():boolean                 { return this.toBeADate() ; }
    public isfunction():boolean             { return this.toBeAFunction() ; }
    public isfile():boolean                 { return this.toBeAFile() ; }
    public isdir():boolean                  { return this.toBeADirectory() ; }
    public isipv4():boolean                 { return this.toBeAnIPv4() ; }
    public isipv6():boolean                 { return this.toBeAnIPv6() ; }
    public isip():boolean                   { return this.toBeAnIPAddress() ; }
    public isphone():boolean                { return this.toBeAPhoneNumber() ; }
    public isdata():boolean                 { return this.toBeADataObject() ; }
    public throws(matcher?:Nullable<RegExp|string|((e:any)=>boolean)>):boolean       { return this.toThrow(matcher) ; }
    public doesNotThrow():boolean                                                    { return this.notToThrow() ; }
    public rejects(matcher?:Nullable<RegExp|string|((e:any)=>boolean)>):Promise<boolean> { return this.toReject(matcher) ; }

    private _toBe(t:string,f:(x:any)=>boolean):boolean { 
        return !f(this._value) ? this._elogfail(`<${t}>`) : this._logpass() ;
    }

    private _logpass():boolean {
        if (this._step.logAllTests) {
            this._writeMessage() ;
            $logterm('&wdid &jPASS&0') ; 
        }
        return this._step?.pass() ;
    }

    private _compfail(aValue:any, op:string):boolean {
        const start = this._writeMessage() ;
        $logterm(`&adid expect value:&O&w${$inspect(this._value).replaceAll("&", '&&')}&0`) ;
        $logterm(`${start}&eto be ${op} to value:&E&b${$inspect(aValue)}&0`) ;
        return this._step?.fail() ;
    }

    private _elogfail(aValue:any):boolean {
        const start = this._writeMessage() ;
        $logterm(`&edid expect value:&E&b${$inspect(aValue).replaceAll("&", '&&')}&0`) ;
        $logterm(`${start}&adid get as value:&O&w${$inspect(this._value).replaceAll("&", '&&')}&0`) ; 
        return this._step?.fail() ;
    }

    private _nelogfail(aValue:any):boolean {
        this._writeMessage() ;
        $logterm(`&adid not expect  :&O&w${$inspect(aValue).replaceAll("&", '&&')}&0`) ; 
        return this._step?.fail() ;
    }

    private _writeMessage():string {
        const l = this._message.length ;
        $writeterm(`\n&y${this._message}&0 `) ;
        return l > 0 ? "".padStart(l+1, " ") : "" ;
    }
}

// logs an unexpected exception with the first lines of its stack
function _logUnexpectedException(e:unknown) {
    $logterm(`\n&yexcept&0 &edid throw an unexpected exception:&0\n&O&w${__unexpectedExceptionText(e).replaceAll('&', '&&')}&0`) ;
}

/**
 * @internal
 * The text logged for an unexpected exception: for an Error, "name: message" then the first lines
 * of its stack. Only V8 starts its stacks with "name: message" (not SpiderMonkey, JavaScriptCore
 * nor QuickJS): when the first line of the stack does not hold the message, it is added before.
 */
export function __unexpectedExceptionText(e:unknown):string {
    if (!(e instanceof Error)) { return $inspect(e) ; }
    const head = $strlen(e.message) ? `${e.name}: ${e.message}` : e.name ;
    const stack = $strlen(e.stack) ? e.stack!.split('\n').filter(l => l.trim().length > 0) : [] ;
    const first = $strlen(e.message) ? e.message.split('\n')[0] : e.name ;
    if (!stack.length || !stack[0].includes(first)) { stack.unshift(head) ; }
    return stack.slice(0, 6).join('\n') ;
}

// returns the kind of container and if it is empty, or undefined if v is not a container
function _containerEmptiness(v:any):[string, boolean]|undefined {
    if (v instanceof Set || v instanceof Map) { return [v instanceof Set ? 'Set' : 'Map', v.size === 0] ; }
    if ($isarray(v))      { return ['Array', $count(v) === 0] ; }
    if ($isstring(v))     { return ['String', $strlen(v) === 0] ; }
    if ($isdataobject(v)) { return ['buffer', $length(v) === 0] ; }
    if (v instanceof TSList) { return ['List', v.count === 0] ; }
    if (v instanceof TSRange || v instanceof TSRangeSet || v instanceof TSInterval) { return ['interval', v.isEmpty] ; }
    return undefined ;
}

function _errorMatches(thrown:any, matcher?:Nullable<RegExp|string|((e:any)=>boolean)>):boolean {
    if (!$ok(matcher)) { return true ; }
    if ($isfunction(matcher)) { return !!(matcher as (e:any)=>boolean)(thrown) ; }
    const message = $isstring(thrown) ? thrown : $string((thrown as any)?.message ?? thrown) ;
    if (matcher instanceof RegExp) { return matcher.test(message) ; }
    return message.includes(matcher as string) ;
}

