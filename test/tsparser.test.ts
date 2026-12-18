import { TSTest, TSUnaryTest } from "../src/tstester";
import { $bool, $validateParsedValue, TSCase, TSExtendedArrayNode, TSNode, TSObjectNode, TSParser, TSParserActionContextType, TSParserOptions } from "../src/tsparser";
import { $ok, $phonenumber, $string } from "../src/commons";
import { TSDate } from "../src/tsdate";
import { TSColor } from "../src/tscolor";
import { $inbrowser, $inspect, $logterm } from "../src/utils";
import { $absolute, $filename, $loadJSON } from "../src/fs";
import { Continents, Countries, Currencies, Languages, UINT32_MAX, UUID } from "../src/types";
import { $uuid } from "../src/crypto";
import { TSURL } from "../src/tsurl";
import { $bufferFromHexaString, $decodeBase64 } from "../src/data";
import { TSCharset } from "../src/tscharset";
import { TSData } from "../src/tsdata";
import { TSCountry } from "../src/tscountry";
import { TSList } from "../src/tslist";

const days:TSExtendedArrayNode = {
    _mandatory:false,
    _min:7,
    _max:7,
    _itemsType:'string!'
} ;

const months = {...days, _min:12, _max:12}

const currencies:TSObjectNode = {
    _keysType:'currency',
    _valueItemsType:{
        unit:'string',
        units: 'string',
        subunit: 'string',
        subunits: 'string',
        code: 'string',
        subcode: 'string'
    }
} ;

const names:TSObjectNode = {
    _mandatory:true,
    _keysType:'language',
    _valueItemsType:'string!'
} ;

export const parserStructureTestDefinition = {
    _mandatory: true,
    _keysCase: TSCase.lowercase,
    name:   'string!',
    firstName: 'string',
    mail:   'email!',
    mobile: 'phone',
    bgcolor: 'color',
    language: { 
        _type:'language',
        _default: 'en'
    },
    company: {
        _mandatory: true,
        name: 'string!',
        hiringDate: 'date!',
        position: 'string!',
        photo: 'data',
        website: 'url',
        tags: ['string'],
        offices:[{ 
            officeType: {
                _type:'uint8',
                _mandatory: true,
                _enum:{ 'headquarter': 1, 'agency': 2 }
            },
            name: 'string!',
        }, 0, 8]
    }
} ;
const photoBase64Value = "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" ;
const photoHexaValue = "89504E470D0A1A0A0000000D494844520000003C0000003108060000008662CAAC0000000467414D410000AFC837058AE90000001974455874536F6674776172650041646F626520496D616765526561647971C9653C00000B2B4944415478DAD45A596C14DB11BDB378B7590CB621EC8B09F044108B0D1888D985506461B1F92B8A22254A147E013DBE50100A3CB1248A108978487C802020BD274890080184D902060C7EB6C086806D8C6D301803DE673CD339D5E976CA35F78E872511AFA5D2CCF4DCE9BEE79EAA5355B7C7A33EFEF088F79E75EBD62DF47ABDBFF4783C0BF1390B16C7C6BC833D0D87C3FFC0F79361B9F83C445C33086BB42CEB2CC6FDE9E4C99365CE798B8DB13E76B21F0D74F9F2E583D2D3D37702C4CF9B9B9BBDCB962D538B172F56999999CAE7F3A9AEAE2EF5F0E14375EEDC39555A5AAA060D1AA40A0B0BD5FCF9F3D5C081037BC7343434A8B367CFAAF3E7CFAB112346B401F4EF4E9C38F19503D2FA14C03F042C9917E683F9012A71C3860D7FCDC9C9B18E1E3D6AF577B4B6B6F63BA6A3A3C3DAB66D9B45D784D7FCD6F114BF734F2F9BC7FF84612DA32929293FF4FBFD33E0C28B6A6B6BD7EEDEBD5B2D58B0E0BFCB6F59B68175DBDCCF18DFE77BFBA2CE1830DAFB9E8EBD7BF7AA5BB76E05C0FE86B6B6B65B60BE09A7C3826DEB53018E000A374DCDC8C8F83526FDD396969629E4866043AD5EBD5A6DDDBA3502AC0BC63DE782A5C305E72E8A6E0C7D5EBA74A9CACACA2290F5F87C23140A9DBE79F3E689BABABAD0FBB8B92746B0AEEB7800EA8B8484848335353539F3E6CD536BD7AE55D3A74F5738A7E2E2E2FA4C521E9259CE263FE77EE6E72A2B2B555555956DD7AE5D53D0083572E4C8739D9D9DBF397DFA748DC3B87A5FC6A3C5691C567938E2F4EE92254BACF2F2726DDC0140AFB99FC186D5D3D3D3E73BDD1832DD18771C3F8A8B8BADFCFC7C8BE683D78C4F11DB7DC0C212C1E6F6DCDC5CABBABA3A029C3B690E428E8906CA3DEF8ED15DDFFDDE3D9E3C7962E5E5E591A0EDC4FC129C794605ED8D15745A5A5A1C0913B9EFD8B163FBC4A7FBDE753FEEAE3A17972E2BDD9E5F43DE870E80B65FC78D1B67A734CC6B29DC3B291686BDFDC4ADCBB00F69845E5371F45154A9B05C8C64BC4A60529CF862B80B46DF9399EE3378F060FA2E0D1A2201AB58016B5D1A62B509379A484581BBC23AE03CA54885D689131F233D83332CC7D3015D50972F5FA6D7EF1E3F7EDC6388634F34C0925D32FF9A356BF6D5D7D76F9D387162EABE7DFB2272A83B2197095DDE95C0E402F0DFE8D45BDE878E3D7BF6D8EA8DF3F1493804602D99BEFE982D2828F8D9F3E7CFBFDCBC79B3DAB871A3422C47B02BDDD205CE5D8FBBA27CD5C5B6CE8DE578E465BB1CBD7BF7EEE4193366643D7AF4E8027E131245896502CC5DC02E1771C114B0FAFBD1A347676DD9B225224F4A503A967460F83578ACEBC6486FE0F7193264885AB46811098BBA7EFDFA3488D86D64909A685598D710D736C3D9D9D9E370E131603922A64C93D0C59D3CA7132D0E4E171AF23E5CB58B8A8AEC7300FE63E6D61E11A27D007B340CFB5032D2FB30AA993E8224599293D08914575ED318CEBACEED4DF77153157E1774007B4DE949275ABD1D504545C50B5CA8FAF8F1E3BD2BCF6FCED5940393F959A7B03A45967958578FEBD2D9F6EDDBD5B061C3C22F5EBCB8EA92654A4F3E9D2A3B9600B94F407FDB0A8657A176B67B5B539A91B5B2AE21902ACBE355161CA66BB8AF00A7D03CD8CDCABD7BF75430183C70E5CA95BF3B9B073D8EC958EE03D8C3005389164FA09F3E7DFA6AC2840941E4B91C6ACAC78F1FAFB0080A2D619F0949C1895678C87835A9B47B0D1946740E22A5D6AF5F4FF379FBFAF5EB7D007B1A43020E60B290636113C3BDEAEC18014E842541F9AA870E1DDA00511855525232F0CE9D3B9E152B56684B423E492954B2FD33151EA6BCCE5946F650EDEDEDEAD5AB571D60FA707777775B14C05A95F61852946DA5A5A5B72F5CB8F0152EDC8826DCD8BCF7571DC9899B0A0FD335B837AD5AB58AFAF074F4E6199AF9BF5769C91BE9DE5C867ABA1DCAFD9CE24757D7EA266DAA936511219B099D07C831F7EFDFA7428876423A62DDFDD0C5B097B9B61BCBEEAB1F6E1D078198456960D6AC59110065D9A903675A24D367173C3712AA1D3B76D0F797CACACAA8C2EAC2F06EC7024CB842D144CB2300FB1970BBD44499F912229684589E70FBF66D3566CC183560C0803EBB1D5C78E4568E6E8C4EA1F9F714AB6FDEBC512D2D2DF6AEE7CE9D3BD5810307A8B47C80F8FD1A6EFD0643BB1CEB66B11C11C31E8368B982950C4B8151019DEA187D4E9E3D7BF6A251A3462D6B6E6ECE20B6A74D9BA6A8B1484C4C34E653A9EABABCAC536FDA183C72E488BD954BE791259A5FBE7CF94FB0FC3784D94B67AF9BAC15D60EEB70C007457A8A00CC7738121CD0298EA532A3854806B834A8E517607C1956F907B4DFCC0FD9F1E85895CCCBDA3A1008A8952B572A3443FF827694E33EAF511354A236687180B532B06D0EE04E13CB3E03D33AA5F68A45F162425EB878135C3A0E2C4FA61D88E1C387DB395A97B24C9D93EE3B32DA09A50E0D1D511752E1F1AAAAAAFB48430D2888DA1DD7ED7440773AE6BAB4367E4DA9C8AB71ED2487D55E96172E5CB83633337325FD0631D600779B8218F3519CE5E5E5A94D9B36D15303A3FC171717DB4F1728B5E4E6E6DABB9EEE017755172F5E54870E1DA2A7139DE879BF292F2FBFE730E6C66A87C3669B70E54E07347767255D9ABFF70AD78E770027B9AE9D9393B3142EB66DEEDCB9F616CBB163C7A855BB0A572B07C8291093598D8D8D69B4F73567CE1C5BD828B6DFBE7DAB1E3C78609784D490E037ADEFDEBD4B23B74D4E4E56F1F1F1B640210B506DDC83F1C05A7909D7AD7600740B66DB19E80EC7B84A47EC59FB45CEF538AF6151630778AA82684C2097DBB56B973D08AB4F2A3AB8FA3FC7532C42C9A449937E84094F0293E970F164727FEA6670B4C2FD9B108FC82665CFE11903016E34C60CC5793FAC0342548F66BEA6A1A1A191B9A70BB68B31D9A171E50865E687DF506C28063CE45C2808711A8012730A9848A76682DC9218AEABABA3B4D4E42C8C1F6EDD0C162F91E722BE69E32F1542E403D800BE7B074683EE7D682CAEF55873CFDEFB3AD7E5EC760AC0A65464458B619D6BF7C6727E7EFE6C307118131C81D527570DA3B1F0921B82A44728E60F22F6DA587BE611FDB6696195985C580336C062B78BB1DAC9580F8AB80DEB00FB63DD9947B9FA0B742523F6EFDFAF0E1E3CA86A6B6B5BC1DAD770BF208A904A286A58B36BE8D5ED3A684AC0307BD5B1CB8B8A4EC676B710A890895913E0889404374E9E3A75EA4F006E36094B7676368127C0564545C555C46E883DC60C6A761B4C802D03BB6116B701E6CEB292EA16AC8604B3DA9ADA1F05ACEDD23367CEFC23726D1195914D4D4D8A1EA0510A81EA9E8228B53B8C5A0CAC299F9B74C2E4CEBAF8ED66E764A36F746313A3B2C4F4151414AC04AB7F292A2A8AA33472EAD4A9105CF71B9493B76EDCB8510245F50AB7B5627C4A691958D6B9348FE3003B1F626619AEA9FA63B8B7632A2C2CDC0026FF00318AA3CA097D30553FF567CE9CD90DA0AE9859EC8661F19EDF341A601EC73AD03DA2FBE9D134F7313F1FF61B9E25F991667E853A79003D8846E34F8F02BF7BF6ECD99F01D65D1817949C1C77AF587A6D1DCBDCB5430264288AFBF6FB4CD86F6A0F51AFDE44DCCEA1BE13E0CF7DFBEDB75F3A55974F286A50B85F2806C05614D092E9B0B8663856F7356D00C81ADA2E29DBDADACA90779BC06C496969E961A49F1E06D66260834C39B90563B01ECD82F518DC37F4A1FFEB88F62C89D7CF894E8B98E0EE763015D61506014DFF69C5C0B0E99CD58F187DD0DF95FC1A7796E631B81A4F1901910F43314ECC7ACFC5F8E8FF65F9A3B0AE445C71579639526E8D5AFDE5C3F79CFC27FBF399A9D2B21838AF58F590263FF644A961FF2FFF94FB50C0B2BC93C57F585441C1EF13580E5897033D62675357FAC9980D7FAE403960DEF8BB2EAB18A35E0DFB214369F7598335316C12304B24FF702CDDC9E70A58A7C696A1A59329EA7B03968E7F0B3000E19DE15F5B953B610000000049454E44AE426082" ;
export function parserStructureTestValue():any {
    return {
        name:   "Monserat",
        firstName: "Henry",
        mail:   'h.monserat@orange.fr',
        mobile: '+(33 1) 45 24 70 00',
        bgcolor: '#ff0000',
        company:{
            name:"MyCompany",
            hiringDate: "2023-06-15",
            position: "chef de projet",
            photo: photoBase64Value,
            tags:["informatique", "services"],
            offices:[{
                officeType:"agency",
                name:"Agence de Paris Nord"
            }]
        }
    }
} ;

export function parserStructureTestInterpretation() {
    const v = parserStructureTestValue() ;
    return {
        name:   "Monserat",
        firstname: "Henry",
        language: 'en',
        mail:   'h.monserat@orange.fr',
        mobile: $phonenumber(v.mobile),
        bgcolor: TSColor.fromString(v.bgcolor),
        company:{
            name:"MyCompany",
            hiringDate:TSDate.fromIsoString(v.company.hiringDate),
            position: "chef de projet",
            photo:$decodeBase64(photoBase64Value),
            tags:["informatique", "services"],
            offices:[{
                officeType:2,
                name:"Agence de Paris Nord"
            }]
        }
    } ;
} 
interface BoolTestEntry {
    v:any ;
    b:boolean ;
} ;

const boolTestEntries:BoolTestEntry[] = [
    {v:null, b:false},
    {v:undefined, b:false},
    {v:true, b:true},
    {v:false, b:false},
    {v:1, b:true},
    {v:-1, b:true},
    {v:Number.NaN, b:false},
    {v:-1.25665, b:true},
    {v:Number.POSITIVE_INFINITY, b:true},
    {v:Number.NEGATIVE_INFINITY, b:true},
    {v:0, b:false},
    {v:0.0, b:false},
    {v:'1', b:true},
    {v:'0', b:false},
    {v:'  1 ', b:true},
    {v:'2', b:false},
    {v:'', b:false},
    {v:'    ', b:false},
    {v:'false', b:false},
    {v:'true', b:true},
    {v:' True ', b:true},
    {v:' YES ', b:true},
    {v:' y ', b:true},
    {v:'yes', b:true},
    {v:new Date(), b:false},
    {v:{}, b:false},
    {v:[], b:false}
] ;

export const structureGroups = TSTest.group("TSParser class ", async (group) => {
    group.unary("$bool() function", async(t) => {
        for (let i = 0, n = boolTestEntries.length ; i < n ; i++) {
            const entry = boolTestEntries[i] ;
            t.expect($bool(entry.v), `BT-${i}`).is(entry.b) ;
        }
    }) ;
    
    group.unary('TSParser unary data parser', async(t) => {

        const b64decoded = $decodeBase64(photoBase64Value) ;
        const hexaDecoded = $bufferFromHexaString(photoHexaValue) ;
        t.expect0(hexaDecoded).is(b64decoded) ;

        const def = {
            _mandatory:true,
            _type:'hexa'
        }
        const [struct, _v] = _define(0, t, def, 'unary hexa data parser') ;
        if ($ok(struct)) {    
            if (_v(0, photoHexaValue)) {
                const res = struct.rawInterpret(photoHexaValue) ;
                t.expect1(res).is(b64decoded) ;
            }
            if (_v(1, hexaDecoded)) {
                const res = struct.rawInterpret(hexaDecoded) ;
                t.expect3(res).is(b64decoded) ;
            }
            if (_v(2, b64decoded)) {
                const res = struct.rawInterpret(b64decoded) ;
                t.expect4(res).is(hexaDecoded) ;
            }
            const data_object = new TSData(b64decoded) ;
            if (_v(3, data_object)) {
                const res = struct.rawInterpret(data_object) ;
                t.expect5(res instanceof TSData).OK() ;
                t.expect6(res).is(hexaDecoded) ;
            }

        }

        const def64 = {
            _mandatory:true,
            _type:'data'
        } ;
        const [struct64, _v64] = _define(1, t, def64, 'unary base64 data parser') ;
        if ($ok(struct64)) {    
            if (_v64(0, photoBase64Value)) {
                const res = struct64.rawInterpret(photoBase64Value) ;
                t.expect2(res).is(hexaDecoded) ;
            }
            if (_v64(1, b64decoded)) {
                const res = struct64.rawInterpret(b64decoded) ;
                t.expect3(res).is(hexaDecoded) ;
            }
            if (_v64(2, hexaDecoded)) {
                const res = struct64.rawInterpret(hexaDecoded) ;
                t.expect4(res).is(b64decoded) ;
            }
            const data_object = new TSData(hexaDecoded) ;
            if (_v64(3, data_object)) {
                const res = struct64.rawInterpret(data_object) ;
                t.expect5(res instanceof TSData).OK() ;
                t.expect6(res).is(b64decoded) ;
            }
        }


    }) ;

    group.unary("TSParser example", async(t) => {
        const [struct, _v, _i] = _define(0, t, parserStructureTestDefinition, 'example') ;
        if ($ok(struct)) {    
            let v = parserStructureTestValue() ;         
            if (_v(2, v)) {
                const res = struct!.rawInterpret(v) ;
                if (!t.expect3(res).is(parserStructureTestInterpretation())) {
                    console.log($inspect(struct.toJSON(), 10)) ;
                }
            }
            v = parserStructureTestValue() ;
            v.language = '@@' ;                     _i(11, v) ;

            v = parserStructureTestValue() ;
            v.plus = '+' ;                          _i(13, v) ;

            v = parserStructureTestValue() ;
            v.language = 'fr' ;
            if (_v(14, v)) {
                const r = parserStructureTestInterpretation() ;
                r.language = 'fr' ;
                const res = struct.rawInterpret(v) ;
                if (!t.expectA(res).is(r)) {
                    console.log($inspect(struct.toJSON(), 10)) ;
                }
            }
            v = parserStructureTestValue() ;
            v.language = null ;
            if (_v(15, v)) {
                const r = parserStructureTestInterpretation() ;
                const res = struct!.rawInterpret(v) ;
                if (!t.expectB(res).is(r)) {
                    console.log($inspect(struct!.toJSON(), 10)) ;
                }
            }
            v = parserStructureTestValue() ;
            v.language = undefined ;
            if (_v(16, v)) {
                const r = parserStructureTestInterpretation() ;
                const res = struct!.rawInterpret(v) ;
                if (!t.expectC(res).is(r)) {
                    console.log($inspect(struct!.toJSON(), 10)) ;
                }
            }


            v.company.tags.push('other') ;          _v(20, v) ;
            v.company.tags = [] ;                   _v(21, v) ;
            delete v.company.tags ;                 _v(22, v) ;
            v.company.offices.push({
                officeType:'unknown',
                name:'Bad office'
            }) ;                                    _i(23, v) ;
            v.company.offices[1].officeType = 1 ;   _v(24, v) ;
        }
    }) ;

    group.unary("TSParser check dictionary enumeration output", async(t) => {
        const def = {
            ...parserStructureTestDefinition,
            company:{
                ...parserStructureTestDefinition.company,
                offices:[{ 
                    officeType: {
                        _type:'uint8',
                        _mandatory: true,
                        _enum:{ 'headquarter': 1, 'agency': 2 },
                        _exportAsEnum:true
                    },
                    name: 'string!',
                }, 0, 8]        
            }
        } ;
        const [struct, _v, _i] = _define(0, t, def, 'example with enum exported') ;
        if ($ok(struct)) {    
            let v = parserStructureTestValue() ;
            if (_v(2, v)) {
                const r = parserStructureTestInterpretation() ;
                const res = struct.rawInterpret(v) ;
                if (!t.expect3(res).is(r)) {
                    console.log($inspect(struct.toJSON(), 10)) ;
                }
                else {
                    let out = parserStructureTestValue() ;
                    out.firstname = out.firstName ; delete out.firstName ;
                    out.language = 'en' ;
                    out.bgcolor = out.bgcolor + 'ff' ;
                    out.mobile = $phonenumber(out.mobile)?.standardNumber ;
                    out.company.hiringDate = out.company.hiringDate+'T00:00:00' ;
                    
                    // here, the exported office type is the string of the enum

                    if (!t.expect4(struct.rawEncode(res)).is(out)) {
                        console.log($inspect(struct.toJSON(), 10)) ;
                    }
                }
            }

        }
    }) ;

    group.unary('TSParser validate enum and default values', async(t) => {
        const def0 = {
            _mandatory:true, 
            name:'string!',
            format:{
                _type:'paper',
                _default:'toto'
            },
        } ;
        let errors:string[] = [] ;
        const struct0 = TSParser.define(def0, errors) ;
        if (t.expect0(struct0).KO()) {
            if (!t.expect1(errors.length).is(1) || 
                !t.expect2(errors[0]).is("Parser type 'paper' cannot have toto as default value")) {
                console.log(errors) ;
            }
        } 

        errors = [] ;        
        const def3 = {
            _mandatory:true, 
            name:'string!',
            lang:{
                _type:'paper',
                _enum:['a4', 'c1', 'toto']
            },
        } ;
        const struct3 = TSParser.define(def3, errors) ;
        if (t.expect3(struct3).KO()) {
            if (!t.expect4(errors.length).is(1) || 
                !t.expect5(errors[0]).is("Enumeration value 'toto' is invalid for type 'paper'")) {
                console.log(errors) ;
            }
        } 

    }) ;

    group.unary("TSParser example with aliases", async(t) => {
        const ma = new Map<string,string>() ;
        const ca = new Map<string,string>() ;
        const mao = new Map<string,string>() ;
        const cao = new Map<string,string>() ;
        const aliasParserDefinition = {
            ...parserStructureTestDefinition,
            company:{
                ...parserStructureTestDefinition.company,
                _aliases:ca,
                _outputAliases:cao
            },
            _aliases:ma,
            _outputAliases:mao
        } ;
        ma.set('lastName', 'name') ;
        ma.set('last-name', 'name') ;
        ma.set('color', 'bgColor') ;
        ma.set('phone', 'mobile') ;
        ma.set('tel', 'mobile') ;
        ma.set('mobile-phone', 'mobile') ;
        ma.set('color', 'bgColor') ;
        ma.set('background-color', 'bgColor') ;
        ma.set('email', 'mail') ;
        ma.set('e-mail', 'mail') ;

        ca.set('situation', 'position') ;
        ca.set('job', 'position') ;
        
        mao.set('name', 'lastName') ;
        mao.set('bgcolor', 'background-color') ;

        cao.set('position', 'job') ;

        const [struct, _v, _i] = _define(0, t, aliasParserDefinition, 'example with aliases') ;

        if ($ok(struct)) {    
            let v = parserStructureTestValue() ;
            v.lastName = v.name ; delete v.name ;
            v['mobile-phone'] = v.mobile ; delete v.mobile ;
            v['color'] = v.bgcolor ; delete v.bgcolor ;
            v.company.job = v.company.position ; delete v.company.position ;
            
            if (_v(2, v)) {
                const r = parserStructureTestInterpretation() ;
                const res = struct.rawInterpret(v) ;
                if (!t.expect3(res).is(r)) {
                    console.log($inspect(struct.toJSON(), 10)) ;
                }
                else {
                    let out = parserStructureTestValue() ;
                    out.firstname = out.firstName ; delete out.firstName ;
                    out.lastName = out.name ; delete out.name ;
                    out['background-color'] = out.bgcolor+'ff' ; delete out.bgcolor ; // TODO: export as HTML ?
                    out.language = 'en' ;
                    out.mobile = $phonenumber(out.mobile)?.standardNumber ;
                    out.company.hiringDate = out.company.hiringDate+'T00:00:00' ; // TODO: export short day values if there's no time ?
                    out.company.job = out.company.position ; delete out.company.position ;
                    out.company.offices[0].officeType = 2 ; // TODO: export the enum value ?

                    if (!t.expect4(struct.rawEncode(res)).is(out)) {
                        console.log($inspect(struct.toJSON(), 10)) ;
                    }
                }

            }
        }

    }) ;
    
    /*group.unary('Remaining types validation', async(t) => {
        const all = {
            _mandatory:true,
            'int8!',
            'int16!',
            'int32!', 
            'ipaddress!',
            'ipv4!',
            'ipv6!', 
            'jsdate!',
            'uint16!',
            'uint32!',
            'unsigned!'            
        }
    }) ;*/
    group.unary('TSParser with any values', async(t) => {
        const def = {
            _mandatory:true,
            name:"string!",
            x:'native!',
            y:'native'
        } ;
        const values:Array<any> = [
            /* 0 */{ name:"A", x:"folio" },
            /* 1 */{ name:"B", x:true, y:3 },
            /* 2 */{ name:"C", x:1, y:"mine"},
            /* 3 */{ name:"D", x:Symbol("foo"), y:false},
            /* 4 */{ name:"E", x:142, y:BigInt(1)},
            /* 5 */{ name:'F', x:true },
            /* 6 */{ name:'G', x:'true', y:undefined },
            /* 7 */{ name:'H', x:-1024, y:null }
        ] ;

        
        const decodedValues = [...values] ;
        decodedValues.pop() ;
        decodedValues.push({ name:'H', x:-1024 }) ;

        const exportedValues = [... decodedValues] ;
        exportedValues[3] = {...values[3], x:$string(values[3].x) } ;
        exportedValues[4] = {...values[4], y:Number(values[4].y) } ;
        exportedValues[6] = { name:values[6].name, x:values[6].x } ;
        exportedValues[7] = { name:values[7].name, x:values[7].x } ;

        const [struct, _v, _i] = _define(0, t, def, 'managing "any" values' ) ;
        if ($ok(struct)) {
            const n = values.length ;
            for (let i = 0 ; i < n ; i++) {
                const v = values[i] ;
                if (_v(i, v)) {
                    const res = struct.rawInterpret(v) ;
                    if (t.expect(res, 'raw'+i).is(decodedValues[i])) {
                        t.expect(struct.rawEncode(res), 'enc'+i).is(exportedValues[i]) ;
                    }
                }
            }
            _i(50, {name:'AA', x:undefined}) ;
            _i(51, {name:'BB', x:null}) ;
            _i(52, {name:'CC', x:{}}) ;
            _i(53, {name:'DD', x:{a:'NO'}}) ;
            _i(54, {name:'EE', x:Buffer.from('A1B0C3')}) ;
            _i(55, {name:'FF', x:TSDate}) ;
            _i(56, {name:'GG', x:(c:string)=>console.log(c)}) ;
            _i(57, {name:'HH', y:'missing-x' }) ;
        }

    }) ;

    group.unary('TSParser emulating insensitive case entries', async(t) => {
        const aliases = new Map<string,string>() ;
        aliases.set('documentformat', 'documentFormat') ;
        aliases.set('name', 'name') ;
        const def = {
            _mandatory:true, 
            name:'string!',
            documentFormat:{
                _type:'paper',
                _default:'a4'
            },
            _aliases:aliases,
            _aliasUnsensitive:true
        } ;

        const value = { NAME:"John DOE", DOCUMENTFORMAT:"folio" }
        const interpretedValue = { name:"John DOE", documentFormat:"folio" }
        
        const [struct, _v, _i] = _define(0, t, def, 'emulating insensitive keys entries' ) ;
        if ($ok(struct)) {
            if (_v(0, value)) {
                const res = struct.rawInterpret(value) ;
                t.expect0(res).is(interpretedValue)
            }
        }
        const outa = new Map<string,string>() ;
        outa.set('documentFormat', 'document-format') ;
        outa.set('name', 'field-name') ;
        aliases.set('document-format', "documentFormat") ;
        (def as any)._outputAliases = outa ; 
        
        const value1 = { NAME:"John DOE", "DOCUMENT-FORMAT":"ledger" }
        const interpretedValue1 = { name:"John DOE", documentFormat:"ledger" }
        
        const [struct1, _v1, _i1] = _define(1, t, def, 'emulating insensitive keys entries with other aliases' ) ;
        if ($ok(struct1)) {
            if (_v1(1, value1)) {
                const res = struct1.rawInterpret(value1) ;
                if (t.expect1(res).is(interpretedValue1)) {
                    if (!t.expect2(struct1.rawEncode(res)).is({ "field-name":"John DOE", "document-format":"ledger" })) {
                        console.log($inspect(struct1.toJSON(), 10)) ;
                    }
                }
            }
        }

    }) ;

    group.unary("TSParser path array example", async (t) => {
        const [struct, _v, _i] = _define(0, t, ['path!'], 'path array' ) ;
        if ($ok(struct)) {            
            const v = [
                ".",
                ".doc",
                "c:",
                "c:/",
                "c:\\",
                "C:",
                "C:/",
                "C:\\",
                "à:/",
                "à:\\",
                "À:/",
                "À:\\",
                "z:/",
                "z:\\",
                "AB:/",
                "AB:\\",
                "c:/.doc",
                "c:\\.doc",
                "C:/folder",
                "C:\\folder",
                "C:/file.pdf",
                "C:\\file.pdf",
                "C:/folder/",
                "C:\\folder\\",
                "C:/folder/file.pdf",
                "C:\\folder\\file.pdf",
                "C:/folder/folder2",
                "C:\\folder\\folder2",
                "C:/folder/folder2/file.pdf",
                "C:\\folder\\folder2\\file.pdf",
                "C://",
                "C:\\\\",
                "C://folder",
                "C:\\\\folder",
                "/",
                "\\",
                "/.doc",
                "\\.doc",
                "/folder",
                "\\folder",
                "/folder/",
                "\\folder\\",
                "/folder/.doc",
                "\\folder\\.doc",
                "/file.pdf",
                "\\file.pdf",
                "/folder/file.pdf",
                "\\folder\\file.pdf",
                "/folder/folder2",
                "\\folder\\folder2",
                "/folder/folder2/",
                "\\folder\\folder2\\",
                "/folder/folder2/file.pdf",
                "\\folder\\folder2\\file.pdf",
                "//",
                "\\\\",
                "//.doc",
                "\\\\.doc",
                "//server",
                "\\\\server",
                "//server/",
                "\\\\server\\",
                "//server/.doc",
                "\\\\server\\.doc",
                "//server/volume",
                "\\\\server\\volume",
                "//server/volume/",
                "\\\\server\\volume\\",
                "//server/volume/.doc",
                "\\\\server\\volume\\.doc",
                "//server/volume/file.pdf",
                "\\\\server\\volume\\file.pdf",
                "//server/volume/folder",
                "\\\\server\\volume\\folder",
                "//server/volume/folder/",
                "\\\\server\\volume\\folder\\",
                "//server/volume/folder/file.pdf",
                "\\\\server\\volume\\folder\\file.pdf",
                "//server/volume/folder/folder2",
                "\\\\server\\volume\\folder\\folder2",
                "//server/volume/folder/folder2/",
                "\\\\server\\volume\\folder\\folder2\\",
                "//server/volume/folder/folder2/file.pdf",
                "\\\\server\\volume\\folder\\folder2\\file.pdf",
                "//server/volume/folder/folder2/.doc",
                "\\\\server\\volume\\folder\\folder2\\.doc",
                "///",
                "\\\\\\",
                "/Users/Durand/Developer/foundation-ts/files",
                "\\Users\\Durand\\Developer\\foundation-ts\\files",
                "C:/Users/Durand/Developer/foundation-ts/files",
                "C:\\Users\\Durand\\Developer\\foundation-ts\\files",
                "//LocalServer/SharedVolume/Users/Durand/Developer/foundation-ts/files",
                "\\\\LocalServer\\SharedVolume\\Users\\Durand\\Developer\\foundation-ts\\files",
                "/folder/folder2\\",
                "/folder\\folder2",
                "/folder\\folder2/",
                "/folder\\folder2\\",
                "\\folder/folder2",
                "\\folder/folder2/",
                "\\folder/folder2\\",
                "\\folder\\folder2/",
                "C:/folder/folder2\\",
                "C:/folder\\folder2",
                "C:/folder\\folder2/",
                "C:/folder\\folder2\\",
                "C:\\folder/folder2",
                "C:\\folder/folder2/",
                "C:\\folder/folder2\\",
                "C:\\folder\\folder2/",
                "//server/volume/folder/folder2\\",
                "//server/volume/folder\\folder2",
                "//server/volume/folder\\folder2/",
                "//server/volume/folder\\folder2\\",
                "//server/volume\\folder\\folder2",
                "//server/volume\\folder\\folder2\\",
                "//server\\volume\\folder\\folder2",
                "//server\\volume\\folder\\folder2\\",
                "/\\server\\volume\\folder\\folder2",
                "/\\server\\volume\\folder\\folder2\\",
                "\\\\server\\volume\\folder\\folder2/",
                "\\\\server\\volume\\folder/folder2/",
                "\\\\server\\volume\\folder/folder2",
                "\\\\server\\volume/folder/folder2/",
                "\\\\server\\volume/folder/folder2",
                "\\\\server/volume/folder/folder2/",
                "\\\\server/volume/folder/folder2",
                "\\/server/volume/folder/folder2"            
            ] ;
            if (_v(2, v)) {
                const res = struct.rawInterpret(v) ;
                if (!t.expect0(res).is(v)) {
                    console.log('\n>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>', v) ;
                }
            }
        }
    }) ;

    group.unary("TSParser language array", async (t) => {
        const [struct, _v, _i] = _define(0, t, ['language!'], 'language array' ) ;
        if ($ok(struct)) {            
            const v = Object.values(Languages) ;
            _v(0, v) ;
            _i(1, ['XX']) ;
            _v(2, ['DE ', ' EN   ', '   Fr ']) ;
        }
    }) ;

    group.unary("TSParser currency array", async (t) => {
        const [struct, _v, _i] = _define(0, t, ['currency!'], 'currency array' ) ;
        if ($ok(struct)) {            
            const v = Object.values(Currencies) ;
            _v(0, v) ;
            _i(1, ['FRF']) ;
            _v(2, ['eur ', '   gbP ']) ;
        }
    }) ;

    group.unary("TSParser charset array", async (t) => {
        const [struct, _v, _i] = _define(0, t, ['charset!'], 'charset array' ) ;
        if ($ok(struct)) {            
            _v(0, TSCharset.allCharsetNames()) ;
            _i(1, ['ISO-8859-12']) ;
            _i(2, ['linux']) ;
        }
    }) ;

    group.unary("TSParser countries array", async (t) => {
        const [struct, _v, _i] = _define(0, t, ['country!'], 'country array' ) ;
        if ($ok(struct)) {            
            const v = Object.values(Countries) ;
            _v(0, v) ;
            _i(1, ['Alaska']) ;
            _v(2, [' Fr ', '  us  ', ' ua ']) ;
            _v(3, [' frA ', '  Usa  ', 'gbr', 'Gb ']) ;

            const v4 = TSCountry.alpha2Codes() ;
            _v(4, v4) ;

            const v5 = TSCountry.alpha3Codes() ;
            if (_v(5, v5)) {
                const res = struct.rawInterpret(v5) ;
                t.expect5(res).is(v4) ;
            }

        }
    }) ;

    group.unary("TSParser continents array", async (t) => {
        const [struct, _v, _i] = _define(0, t, ['continent!'], 'continent array' ) ;
        if ($ok(struct)) {            
            const v = Object.values(Continents) ;
            _v(0, v) ;
            _i(1, ['Middle Earth']) ;
            _v(2, [' Eu', '  oc     '])
        }
    }) ;


    group.unary("TSParser url array example", async (t) => {
        const [struct, _v, _i] = _define(0, t, ['url!'], 'url array' ) ;
        if ($ok(struct)) {            
            const v = ['http://localhost', 'http://localhost/', 'http://localhost:8000', 'http://localhost:8000/toto'] ;
            const vr = v.map(s => TSURL.url(s)) ;
            if (_v(2, v)) {
                const res = struct.rawInterpret(v) ;
                if (!t.expect0(res).is(vr)) {
                    console.log($inspect(struct.toJSON(), 10)) ;
                }
            }
        }

    }) ;
    group.unary("TSParser UUID array example", async (t) => {
        const definition:TSExtendedArrayNode = {
            _mandatory:true,
            _itemsType:'uuid!',
            _min:2,
            _max:4
        } 
        const [struct, _v, _i] = _define(0, t, definition, 'UUID array') ;
        if ($ok(struct)) {   
            for (let i = 2 ; i < 8 ; i+=2 ) {
                const v:UUID[] = [] ;
                for (let j = 0 ; j < i ; j++) { v.push($uuid()) ; }
                if (i <= 4 ? _v(i, v) : _i(i, v)) {
                    if (i <= 4) {
                        const res = struct.rawInterpret(v) ;
                        if (!t.expect(res, 'res'+i).is(v)) {
                            console.log($inspect(struct.toJSON(), 10)) ;
                        }
                    } 
                }
            }    
        }

    }) ;

    group.unary("TSParser example in JSON mode", async(t) => {
        const [struct, _v, _i] = _define(0, t, parserStructureTestDefinition, 'example', 'json') ;
        if ($ok(struct)) {            
            const v = parserStructureTestValue() ;         
            if (_v(2, v)) {
                const res = struct.rawInterpret(v) ;
                if (!t.expect3(res).is(parserStructureTestInterpretation())) {
                    console.log($inspect(struct.toJSON(), 10)) ;
                }
            }
        }
    }) ;

    // these four validate JSON files read from disk ($loadJSON/$absolute assert
    // against a browser environment): skip them under jsdom / headless Chrome.
    if (!$inbrowser()) {
    group.unary("Currencies JSON", async(t) => {
        const def:TSObjectNode = {
            _mandatory:true,
            _keysType:'currency',
            _valueItemsType:{
                _mandatory:true,
                unit:'string!',
                units:'string!',
                subunit: 'string!',
                subunits: 'string!',
                code: 'string',
                subcode: 'string'
            }
        } ;
        _validateJSON(t, def, 'tdist/src/currencies.json') ;
    }) ;

    group.unary("Charsets JSON", async(t) => {
        const def:TSExtendedArrayNode = {
            _mandatory:true,
            _itemsType:{
                name:'string!',
                aliases:['string!'],
                charset:[{
                    _mandatory:true,
                    _type:'int',
                    _checker:(v:any) => v === -1 || (v >= 0 && v <= UINT32_MAX)
                }]
            }
        } ;
        _validateJSON(t, def, 'tdist/src/tscharsets.json') ;
    }) ;

    group.unary("Locales JSON", async(t) => {
        const def:TSExtendedArrayNode = {
            _mandatory:true,
            _itemsType:{
                ampm: ['string!', 2, 2],
                continentNames:{
                    _mandatory:true,
                    _keysType:'continent',
                    _valueItemsType:'string!'
                },
                currencies:currencies,
                dateFormat: 'string!',
                dateTimeFormat:'string!',
                days:['string!', 7, 7],
                daysList:days,
                language:'language!',
                months:['string!', 12, 12],
                monthsList:months,
                names:names,
                ordinals:['string'],
                partialTimeFormat:'string!',
                shortDateFormat:'string!',
                shortDateTimeFormat:'string!',
                datePartialTimeFormat: 'string!',
                shortDatePartialTimeFormat: 'string!',
                shortDays:['string!', 7, 7],
                shortMonths:['string!', 12, 12],
                startingWeekDay:'uint8!',
                timeFormat: 'string!',
                unitNames:{
                    _mandatory:true,
                    _keysType:'string',
                    _valueItemsType:['string!',2,3] /* 0 = singulat unit name, 1 = plural unit name, 2 = optional translated SI abbreviation */
                }
            }
        } ;
        _validateJSON(t, def, 'tdist/src/locales.json') ;
    }) ;

    group.unary("Countries JSON", async(t) => {

        const def:TSExtendedArrayNode = {
            _mandatory:true,
            _itemsType:{
                _mandatory:true,
                alpha2Code:'country!',
                alpha3Code:'string!',
                numericCode:'number!',
                continent:'continent!',
                currency: 'currency!',
                domains:['string!', 1],
                EEC:'boolean!',
                names:names,
                phonePlan:{
                    _mandatory:true,
                    dialCode:'string!',
                    trunkCode:'string!',
                    areaCodes:['string!'],
                    minDigits:'uint8!',
                    maxDigits:'uint8!',
                    format:'string',
                    regex:'string',
                    mobileRegex:'string',
                    fixedLineRegex:'string',
                    note:'string',
                    dummies:['string!'],
                    _checker: (v:any) => v.minDigits <= v.maxDigits
                },
                aliases:['string!'],
                localeLanguage:'language',
                specificLocales:{
                    ampm: {
                        _mandatory:false,
                        _itemsType:'string',
                        _min:2,
                        _max:2
                    },
                    currencies:{
                        _keysType:'currency',
                        _valueItemsType:{
                            unit:'string',
                            units: 'string',
                            subunit: 'string',
                            subunits: 'string',
                            code: 'string',
                            subcode: 'string'
                        }
                    },
                    dateFormat: 'string',
                    dateTimeFormat:'string',
                    days:days,
                    daysList:days,
                    months:months,
                    monthsList:months,
                    partialTimeFormat:'string',
                    shortDateFormat:'string',
                    shortDateTimeFormat:'string',
                    datePartialTimeFormat: 'string',
                    shortDatePartialTimeFormat: 'string',
                    shortDays:days,
                    shortMonths:months,
                    startingWeekDay:'uint8',
                    timeFormat: 'string'
                },
                spokenLanguages:['language!', 1],
                state:'country'
            }
        } ;
        _validateJSON(t, def, 'tdist/src/countries.json') ;
    }) ;
    }

    group.unary('encode() / stringify() / parse() round-trip', async (t) => {
        const def:TSNode = { _mandatory:true, name:'string!', when:'date!', color:'color', count:'uint8', tags:['string'] } ;
        const p = TSParser.define(def)! ;
        t.expect0(p).OK() ;

        const nat = { name:'Bob', when:new TSDate(2020, 3, 15), color:TSColor.rgb('red'), count:3, tags:['a', 'b'] } ;
        const encoded = p.encode(nat) ;
        t.expect1(encoded).is({ name:'Bob', when:'2020-03-15T00:00:00', color:'#ff0000ff', count:3, tags:['a', 'b'] }) ;

        const str = p.stringify(nat)! ;
        t.expect2(JSON.parse(str)).is(encoded) ; // don't replace this by $jsonparse(): we want to test the actual JSON.stringify() output

        const back = p.parse(str) ;
        t.expect3(back?.name).is('Bob') ;
        t.expect4(back?.when instanceof TSDate).true() ;
        t.expect5((back?.when as TSDate).toIsoString()).is('2020-03-15T00:00:00') ;
        t.expect6(back?.color instanceof TSColor).true() ;
        t.expect7(back?.count).is(3) ;

        t.expect8(p.validate(nat)).true() ;
        t.expect9(p.validate({ name:123 })).false() ;
        t.expectA(p.toString().length).gt(0) ;
    }) ;

    group.unary('parse() / stringify() failures', async (t) => {
        const p = TSParser.define({ _mandatory:true, a:'uint8!' })! ;
        const errs:string[] = [] ;
        t.expect0(p.parse('{ not json', errs)).null() ;
        t.expect1(errs.length).gt(0) ;
        t.expect2(p.parse(null)).null() ;
        t.expect3(p.parse('{"a":999}')).null() ;         // 999 not a uint8
        t.expect4(p.stringify({ a:'x' })).null() ;        // not encodable
        t.expect5(p.stringify({ a:7 })).is('{"a":7}') ;
    }) ;

    group.unary('TSParser.define() — malformed structure definitions', async (t) => {
        const KO = (def:any) => { const e:string[] = [] ; return { p:TSParser.define(def, e), e } ; } ;

        t.expect0(KO(42).p).null() ;                                  // not a node at all
        t.expect1(KO(null).p).null() ;
        t.expect2(KO([]).p).null() ;                                  // empty array node
        t.expect3(KO(['string', 1, 2, 3]).p).null() ;                 // array node too long
        t.expect4(KO(['string', -1]).e.length).gt(0) ;               // wrong min
        t.expect5(KO(['string', 0, 'x']).e.length).gt(0) ;           // wrong max
        t.expect6(KO([['notatype']]).p).null() ;                      // invalid nested item type
        t.expect7(KO({ _mandatory:true }).p).null() ;                 // object without a real field
        t.expect8(KO({ 'bad key!':'string' }).p).null() ;             // invalid field name
        t.expect9(KO({ _keysType:'notatype', _valueItemsType:'string' }).p).null() ; // bad keys type
        t.expectA(KO({ _keysType:'string', _valueItemsType:'notatype' }).p).null() ; // bad values type
        t.expectB(KO({ _keysType:'string' }).e.length).gt(0) ;       // dictionary without _valueItemsType
        t.expectC(KO({ _itemsType:'notatype' }).p).null() ;           // extended array with bad items
    }) ;

    group.unary('TSParser — dictionary node round-trip', async (t) => {
        const p = TSParser.define({
            _mandatory:true,
            _keysType:'string',
            _valueItemsType:'uint8',
        })! ;
        t.expect0(p).OK() ;
        t.expect1(p.nodeType()).is('object') ;

        const nat = { a:1, b:2, c:3 } ;
        t.expect2(p.validate(nat)).true() ;
        t.expect3(p.rawInterpret(nat)).is(nat) ;
        t.expect4(p.rawEncode(nat)).is(nat) ;
        t.expect5(p.validate([1, 2, 3])).false() ;      // not a dictionary
        t.expect6(p.validate({})).false() ;             // mandatory + empty
        t.expect7(p.validate({ a:999 })).false() ;      // value out of uint8 range

        const j = p.toJSON() as any ;
        t.expect8(j._type).is('dictionary') ;

        const p2 = TSParser.define({ _keysType:'string', _valueItemsType:'uint8' })! ;
        t.expect9(p2.rawInterpret(undefined)).undef() ; // not mandatory -> returns value as-is
    }) ;

    group.unary('TSParser — leaf-type _enum validators + key casing', async (t) => {
        // a leaf node with an _enum option exercises each type manager's `enum` closure
        const E = (type:string, values:any[]) => {
            const e:string[] = [] ;
            const p = TSParser.define({ x:{ _type:type, _enum:values } } as any, e) ;
            return { ok:$ok(p), e } ;
        } ;
        t.expect0(E('continent', ['EU', 'AS']).ok).true() ;
        t.expect1(E('country',   ['FR', 'US']).ok).true() ;
        t.expect2(E('currency',  ['EUR', 'USD']).ok).true() ;
        t.expect3(E('language',  ['fr', 'en']).ok).true() ;
        t.expect4(E('paper',     ['a4', 'letter']).ok).true() ;
        t.expect5(E('path',      ['/tmp/a', '/var/b']).ok).true() ;
        t.expect6(E('string',    ['a', 'b']).ok).true() ;
        t.expect7(E('int',       [-5, 5]).ok).true() ;
        t.expect8(E('int8',      [1, 2]).ok).true() ;
        t.expect9(E('int16',     [1, 2]).ok).true() ;
        t.expectA(E('int32',     [1, 2]).ok).true() ;
        t.expectB(E('uint8',     [1, 2]).ok).true() ;
        t.expectC(E('uint16',    [1, 2]).ok).true() ;
        t.expectD(E('uint32',    [1, 2]).ok).true() ;
        t.expectE(E('unsigned',  [1, 2]).ok).true() ;
        t.expectF(E('uuid',      [$uuid(), $uuid()]).ok).true() ;
        t.expectG(E('ipaddress', ['10.0.0.1']).ok).true() ;
        t.expectH(E('ipv4',      ['10.0.0.1']).ok).true() ;
        t.expectI(E('ipv6',      ['::1']).ok).true() ;
        t.expectJ(E('url',       ['https://x.example/']).ok).true() ;
        t.expectK(E('number',    [1.5, 2.5]).ok).true() ;
        // an invalid enum value is rejected by the closure
        t.expectL(E('country', ['ZZ']).ok).false() ;
        t.expectM(E('int8', [9999]).ok).false() ;
        // object-form enumeration ({ key: value })
        t.expectN(E('string', { a:'alpha', b:'beta' } as any).ok).true() ;

        // key casing transforms (_keysCase -> InternalCasingMap 'uppercase' / 'lowercase')
        const up = TSParser.define({ _keysCase:'uppercase', name:'string!' } as any)! ;
        t.expectO((up.rawInterpret({ NAME:'Bob' }) as any).NAME).is('Bob') ;
        const lo = TSParser.define({ _keysCase:'lowercase', name:'string!' } as any)! ;
        t.expectP((lo.rawInterpret({ name:'Bob' }) as any).name).is('Bob') ;
    }) ;

    group.unary("TSParser — _keysCase 'camelcase', 'snakecase', 'kebabcase' and 'pascalcase'", async (t) => {
        // the definition keys and the input keys are both converted with the casing function
        const P = (c:string) => TSParser.define({ _keysCase:c, first_name:'string!', 'last-name':'string' } as any)! ;
        const camel = P(TSCase.camelcase), snake = P(TSCase.snakecase), kebab = P(TSCase.kebabcase), pascal = P(TSCase.pascalcase) ;
        t.expect0(camel.interpret({ 'first-name':'a', last_name:'b' })).is({ firstName:'a', lastName:'b' }) ;
        t.expect1(camel.interpret({ firstName:'a' })).is({ firstName:'a' }) ;
        t.expect2(camel.validate({ FirstName:'a' })).false() ;     // camel case keeps the first letter as given
        t.expect3(snake.interpret({ 'first-name':'a', last_name:'b' })).is({ first_name:'a', last_name:'b' }) ;
        t.expect4(kebab.interpret({ first_name:'a', 'last-name':'b' })).is({ 'first-name':'a', 'last-name':'b' }) ;
        t.expect5(pascal.interpret({ firstName:'a', 'last-name':'b' })).is({ FirstName:'a', LastName:'b' }) ;
        t.expect6(kebab.encode({ first_name:'a' })).is({ 'first-name':'a' }) ;
    }) ;

    group.unary('TSParser — every leaf type round-trips (parse + encode)', async (t) => {
        const def:TSNode = {
            _mandatory:true,
            aBool:      'boolean',
            aCharset:   'charset',
            aColor:     'color',
            aData:      'data',
            aDate:      'date',
            aEmail:     'email',
            aHexa:      'hexa',
            aIp:        'ipaddress',
            aIp4:       'ipv4',
            aIp6:       'ipv6',
            aInt:       'int',
            aInt8:      'int8',
            aInt16:     'int16',
            aInt32:     'int32',
            aJsDate:    'jsdate',
            aLanguage:  'language',
            aNumber:    'number',
            aPaper:     'paper',
            aPath:      'path',
            aPhone:     'phone',
            aString:    'string',
            aUint8:     'uint8',
            aUint16:    'uint16',
            aUint32:    'uint32',
            aUnsigned:  'unsigned',
            aUrl:       'url',
            aUuid:      'uuid',
            aContinent: 'continent',
            aCountry:   'country',
            aCurrency:  'currency',
        } ;
        const p = TSParser.define(def)! ;
        t.expect0(p).OK() ;

        const json = {
            aBool:'true', aCharset:'UTF-8', aColor:'#11223344', aData:'QUJD', aDate:'2021-06-01T10:00:00',
            aEmail:'a@b.com', aHexa:'a1b2c3', aIp:'10.0.0.1', aIp4:'192.168.1.1', aIp6:'::1',
            aInt:'-5', aInt8:'-8', aInt16:'-16', aInt32:'-32', aJsDate:'2021-06-01T10:00:00.000Z',
            aLanguage:'FR', aNumber:'3.5', aPaper:'A4', aPath:'/tmp/x', aPhone:'+33612345678',
            aString:'hi', aUint8:'8', aUint16:'16', aUint32:'32', aUnsigned:'64',
            aUrl:'https://example.org/p', aUuid:$uuid(), aContinent:'eu', aCountry:'fr', aCurrency:'eur',
        } ;
        const back = p.parse(JSON.stringify(json)) ;
        if (t.expect1(back).OK()) {
            t.expect2(back.aBool).is(true) ;
            t.expect3(back.aCharset instanceof TSCharset).true() ;
            t.expect4(back.aColor instanceof TSColor).true() ;
            t.expect5(back.aJsDate instanceof Date).true() ;
            t.expect6(back.aInt).is(-5) ;
            t.expect7(back.aUrl instanceof TSURL).true() ;

            // encode the interpreted native values back to their transport form
            const enc = p.encode(back) as any ;
            t.expect8(enc).OK() ;
            t.expect9(enc.aDate).is('2021-06-01T10:00:00') ;
            t.expectA(enc.aCountry).is('FR') ;
            t.expectB(typeof enc.aPhone).is('string') ;
            t.expectC(enc.aHexa.toLowerCase()).is('a1b2c3') ;
            t.expectD(enc.aData).is('QUJD') ;
            t.expectE(String(enc.aCharset).toLowerCase().replace('-', '')).is('utf8') ;
        }
    }) ;

    group.unary('TSParser — non mandatory objects and dictionaries accept absent values', async (t) => {
        // these used to throw "Cannot convert undefined or null to object"
        const obj = TSParser.define({ a:'int' })! ;
        const dict = TSParser.define({ _keysType:'string', _valueItemsType:'int' })! ;
        const nested = TSParser.define({ a:{ b:'int' } })! ;
        t.expect0(obj.validate(null)).true() ;
        t.expect1(obj.validate(undefined)).true() ;
        t.expect2(dict.validate(null)).true() ;
        t.expect3(nested.validate({ a:null })).true() ;
        t.expect4(nested.interpret({ a:null })).is({}) ;
        t.expect5(obj.interpret(null)).null() ;
        // mandatory ones are still refused
        const errors:string[] = [] ;
        t.expect6(TSParser.define({ _mandatory:true, a:'int' })!.validate(null, { errors })).false() ;
        t.expect7(errors).is(['value is mandatory.']) ;
        t.expect8(TSParser.define({ a:{ _mandatory:true, b:'int' } })!.validate({ a:null })).false() ;
    }) ;

    group.unary('TSParser — enumeration on a type which does not support it', async (t) => {
        // these definitions used to throw "manager?.enum is not a function"
        // an invalid root definition gives null and its errors (it used to give an invalid parser)
        const a:string[] = [] ;
        t.expect0(TSParser.define({ _type:'boolean', _enum:[true] } as any, a)).null() ;
        t.expect1(a).is([`Parser type 'boolean' does not support enumeration`, `Enumeration value 'true' is invalid for type 'boolean'`]) ;
        const d:string[] = [] ;
        t.expect2(TSParser.define({ _type:'boolean', _enum:{ yes:true } } as any, d)).null() ;
        t.expect3(d[0]).is(`Parser type 'boolean' does not support enumeration`) ;
    }) ;

    group.unary('TSParser — encoding of absent values, unchecked items and items context', async (t) => {
        // these used to throw (and stringify() used to return null)
        t.expect0(TSParser.define({ a:'int' })!.encode(null)).null() ;
        t.expect1(TSParser.define({ _keysType:'string', _valueItemsType:'int' })!.encode(undefined)).undef() ;
        t.expect2(TSParser.define(['int'])!.encode(null)).null() ;
        const nested = TSParser.define({ a:{ b:['int'] } })! ;
        t.expect3(nested.encode({ a:{ b:null } })).is({ a:{} }) ;
        t.expect4(nested.stringify({ a:{ b:null } })).is('{"a":{}}') ;
        const unchecked = TSParser.define({ a:'int', _acceptsUncheckedItems:true })! ;
        t.expect5(unchecked.encode({ a:1, x:{ y:2 } })).is({ a:1, x:{ y:2 } }) ;
        // the context is given to the object items : base64url in url context
        const dataParser = TSParser.define({ d:'data' })! ;
        const value = { d:Buffer.from([0xfb, 0xff]) } ;
        t.expect6(dataParser.encode(value, { context:'url' })).is({ d:'-_8' }) ;
        t.expect7(dataParser.encode(value, { context:'json' })).is({ d:'+/8=' }) ;
    }) ;

    group.unary('TSParser — definition errors', async (t) => {
        // returns the definition errors (the parser ones, or the construction ones when there's no parser)
        const errs = (node:any):string[] => {
            const errors:string[] = [] ;
            const p = TSParser.define(node, errors) ;
            return $ok(p) ? [...errors, ...p.errors] : ['<null>', ...errors] ;
        } ;
        // dictionaries
        t.expect0(errs({ _keysType:'boolean', _valueItemsType:'int' })).is(['<null>', '_keysType field is not a valid node key definition']) ;
        t.expect1(errs({ _keysType:'data', _valueItemsType:'int' })).is(['<null>', '_keysType field is not a valid node key definition']) ;
        t.expect2(errs({ _keysType:'string', _valueItemsType:{ _type:'int', _default:1 } })).is(['<null>', '_keysParser or _valuesParser cannot contain a default value']) ;
        t.expect3(errs({ _keysType:{ _type:'string', _default:'a' }, _valueItemsType:'int' })).is(['<null>', '_keysParser or _valuesParser cannot contain a default value']) ;
        t.expect4(errs({ _keysType:'string', _valueItemsType:'int', _mandatory:'x' })).is(['<null>', '_mandatory field should be a boolean']) ;
        t.expect5(errs({ _keysType:'string', _valueItemsType:'int', _keysCase:'lowercase' })).is(['<null>', '_keysCase field should not be set for a dictionary']) ;
        t.expect6(errs({ _keysType:'string', _valueItemsType:'int', _acceptsUncheckedItems:false })).is(['_acceptsUncheckedItems field cannot be set for a dictionary node definition']) ;
        t.expect(errs({ _keysType:'string', _valueItemsType:'int', _dropsUncheckedItems:true }), 'drop-err-0').is(['_dropsUncheckedItems field cannot be set for a dictionary node definition']) ;
        t.expect(errs({ a:'int', _dropsUncheckedItems:'yes' }), 'drop-err-1').is(['<null>', '_dropsUncheckedItems field should be a boolean']) ;
        t.expect7(errs({ _valueItemsType:'int' })).is(['<null>', '_keysType field is not set for dictionary node definition']) ;
        t.expect8(errs({ _keysType:'string' })).is(['<null>', '_valueItemsType field is not set for a dictionary node definition']) ;
        // objects
        t.expect9(errs({ a:'int', _keysCase:'weird' })).is(['<null>', '_keysCase field should be one of standard,lowercase,uppercase,camelcase,snakecase,kebabcase,pascalcase']) ;
        t.expectA(errs({ a:'int', _aliases:new Map([['X','a'], ['x','a']]), _aliasUnsensitive:true })).is(['<null>', '_aliases field should not contain insensitive similar alias x twice.']) ;
        t.expectB(errs({ a:'int', _mandatory:1 })).is(['<null>', '_mandatory field should be a boolean']) ;
        t.expectC(errs({ _mandatory:true })).is(['<null>', 'empty object node definition']) ;
        t.expectD(errs({ '1a':'int', b:'int' })).is(["wrong key '1a' for object node definition"]) ;
        t.expectE(errs({ a:'nope', b:'int' })).is(['<null>', "Invalid parser type 'nope'"]) ;
        // arrays
        t.expectF(errs({ _itemsType:'int', _min:-1 })).is(['<null>', 'wrong minimal size definition for array node']) ;
        t.expectG(errs({ _itemsType:'int', _max:'x' })).is(['<null>', 'wrong maximal size definition for array node']) ;
        t.expectH(errs({ _itemsType:'int', _min:3, _max:2 })).is(['<null>', 'maximal size < minimal size for array node']) ;
        t.expectI(errs({ _itemsType:{ _type:'int', _default:1 } })).is(['<null>', '_itemsParser cannot contain a default value']) ;
        t.expectJ(errs(['int', -1])).is(['wrong minimal size definition for array node']) ;
        t.expectK(errs(['int', 1, 'y'])).is(['wrong maximal size definition for array node']) ;
        t.expectL(errs([])).is(['<null>', 'wrong empty array node definition']) ;
        t.expectM(errs(['int', 1, 2, 3])).is(['<null>', 'wrong empty array node definition']) ;
        // leaves
        t.expectN(errs({ _type:'int', _enum:5 })).is(['<null>', "Bad enumeration definition for type 'int'"]) ;
        t.expectO(errs({ _type:'int', _enum:[] })).is(['<null>', "Empty enumeration definition array for type 'int'"]) ;
        t.expectP(errs({ _type:'string', _enum:{} })).is(['<null>', "Empty enumeration definition dictionary for type 'string'"]) ;
        t.expectQ(errs({ _type:'string', _enum:{ '1a':'A' } })).is(['<null>', "Wrong enumeration key '1a' for type 'string'"]) ;
        t.expectR(errs({ _type:'int', _enum:{ a:'x' } })).is(['<null>', "Enumeration value 'x' for key 'a' is invalid for type 'int'", "Empty enumeration definition dictionary for type 'int'"]) ;
        t.expectS(errs({ _type:'int', _mandatory:true, _default:3 })).is(['<null>', "Parser type 'int' cannot be mandatory and have a default value at the same time"]) ;
        t.expectT(errs({ _type:'int', _default:'x' })).is(['<null>', "Parser type 'int' cannot have x as default value"]) ;
        t.expectU(errs({ _type:'nope' })).is(['<null>', "Invalid parser type 'nope'"]) ;
        // a null _mandatory is absent, like undefined (it used to be an error for the dictionaries, objects and arrays)
        t.expectV([errs({ _keysType:'string', _valueItemsType:'int', _mandatory:null }), errs({ a:'int', _mandatory:null }), errs({ _itemsType:'int', _mandatory:null })]).is([[], [], []]) ;
    }) ;

    group.unary('TSParser — validation errors, enumerations encoding and helpers', async (t) => {
        const verrs = (node:any, value:any, context?:TSParserActionContextType):[boolean, string[]] => {
            const opts:TSParserOptions = { errors:[], context:context } ;
            return [TSParser.define(node)!.validate(value, opts), opts.errors!] ;
        } ;
        t.expect0(verrs({ a:'int' }, [1])).is([false, ['value is not an object.']]) ;
        t.expect1(verrs({ a:'int' }, 5)).is([false, ['value is not an object.']]) ;
        t.expect2(verrs(['int'], { a:1 })).is([false, ['value is not an array.']]) ;
        t.expect3(verrs(['int', 2, 3], [1])).is([false, ['value.size is too small (1 < 2).']]) ;
        t.expect4(verrs(['int', 2, 3], [1, 2, 3, 4])).is([false, ['value.size is too large (4 > 3).']]) ;
        t.expect5(verrs({ _itemsType:'int', _min:1, _max:2 }, [])).is([false, ['value.size is too small (0 < 1).']]) ;
        t.expect6(verrs({ _type:'int', _enum:[1, 2] }, 3)).is([false, ['value has not a valid enum value 3.']]) ;
        t.expect7(verrs({ _type:'string', _enum:['a', 'b'] }, 'c')).is([false, ["value has not a valid enum value 'c'."]]) ;
        t.expect8(verrs({ _type:'string', _enum:{ a:'A' } }, 'z')).is([false, ['value has not a valid enum tag z.']]) ;
        t.expect9(verrs({ a:'int' }, { a:1, b:2 })).is([false, ['value.b is unknown.']]) ;
        t.expectA(verrs({ a:'int', _acceptsUncheckedItems:true }, { a:1, b:2 })).is([true, []]) ;
        // the acceptsUncheckedItems option of validate(), interpret() and encode(), for all the objects (it used to be ignored)
        const up = TSParser.define({ a:'int', o:{ b:'string' } })! ;
        const uvalue = { a:1, x:2, o:{ b:'s', y:3 } } ;
        const opts:TSParserOptions = { errors:[], acceptsUncheckedItems:true } ;
        t.expect(up.validate(uvalue, opts), 'unchk-0').true() ;
        t.expect(opts.errors, 'unchk-1').is([]) ;
        t.expect(up.interpret(uvalue, { acceptsUncheckedItems:true }), 'unchk-2').is(uvalue) ;
        t.expect(up.encode(uvalue, { acceptsUncheckedItems:true }), 'unchk-3').is(uvalue) ;
        const opts2:TSParserOptions = { errors:[], acceptsUncheckedItems:false } ;
        t.expect(up.validate(uvalue, opts2), 'unchk-4').false() ;
        t.expect(opts2.errors, 'unchk-5').is(['value.x is unknown.', 'value.o.y is unknown.']) ;
        t.expect(up.interpret(uvalue), 'unchk-6').null() ;
        // _dropsUncheckedItems: the non described items are accepted, then removed (in the sub-objects too)
        const dp = TSParser.define({ a:'int', o:{ b:'string', _dropsUncheckedItems:true }, _dropsUncheckedItems:true })! ;
        const dvalue = { a:1, x:2, o:{ b:'s', y:3 } } ;
        const dopts:TSParserOptions = { errors:[] } ;
        t.expect(dp.validate(dvalue, dopts), 'drop-0').true() ;
        t.expect(dopts.errors, 'drop-1').is([]) ;
        t.expect(dp.interpret(dvalue), 'drop-2').is({ a:1, o:{ b:'s' } }) ;
        t.expect(dp.encode(dvalue), 'drop-3').is({ a:1, o:{ b:'s' } }) ;
        t.expect(dp.parse('{"a":"1","x":2,"o":{"b":"s","y":[3]}}'), 'drop-4').is({ a:1, o:{ b:'s' } }) ;
        t.expect(dp.stringify(dvalue), 'drop-5').is('{"a":1,"o":{"b":"s"}}') ;
        // _dropsUncheckedItems wins over _acceptsUncheckedItems and the acceptsUncheckedItems option
        const dap = TSParser.define({ a:'int', _dropsUncheckedItems:true, _acceptsUncheckedItems:true })! ;
        t.expect(dap.interpret({ a:1, x:2 }), 'drop-6').is({ a:1 }) ;
        t.expect(TSParser.define({ a:'int', _dropsUncheckedItems:true })!.interpret({ a:1, x:2 }, { acceptsUncheckedItems:true }), 'drop-7').is({ a:1 }) ;
        // only the objects with _dropsUncheckedItems drop their items
        const dsub = TSParser.define({ a:'int', o:{ b:'string' }, _dropsUncheckedItems:true })! ;
        t.expect(dsub.validate({ a:1, x:2, o:{ b:'s', y:3 } }), 'drop-8').false() ;
        t.expect(dsub.interpret({ a:1, x:2, o:{ b:'s' } }), 'drop-9').is({ a:1, o:{ b:'s' } }) ;
        // the described items are still validated
        t.expect(verrs({ a:'int!', _dropsUncheckedItems:true }, { x:1 }), 'drop-A').is([false, ['value.a is mandatory.']]) ;
        t.expect(verrs({ a:'int', _dropsUncheckedItems:true }, { a:'z', x:1 }), 'drop-B').is([false, ['value.a is not a valid int.']]) ;
        // the aliases are resolved before dropping
        t.expect(TSParser.define({ a:'int', _aliases:new Map([['b', 'a']]), _dropsUncheckedItems:true })!.interpret({ b:1, c:2 }), 'drop-C').is({ a:1 }) ;
        t.expect((dp.toJSON() as any)._dropsUncheckedItems, 'drop-D').true() ;
        t.expectB(verrs({ a:'int!', b:'int!' }, {})).is([false, ['value.a is mandatory.', 'value.b is mandatory.']]) ;
        // an invalid mandatory item used to be also reported as missing
        t.expectC(verrs({ a:'int!', b:'string' }, { a:'x' })).is([false, ['value.a is not a valid int.']]) ;
        // a duplicate key (through an alias) is reported, even when the first one was not valid
        t.expectD(verrs({ a:'int', _aliases:new Map([['b', 'a']]) }, { a:'x', b:1 })).is([false, ['value.a is not a valid int.', 'value.a is present several times.']]) ;

        // interpret(), encode(), stringify() and parse() on invalid values
        const p = TSParser.define({ a:'int' })! ;
        t.expectE(p.interpret({ a:'x' })).null() ;
        t.expectF(p.encode({ a:'x' })).null() ;
        t.expectG(p.stringify({ a:'x' })).null() ;
        t.expectH(p.parse('{bad')).undef() ;
        t.expectI(p.parse('   ')).undef() ;
        t.expectJ(p.parse('{"a":2}')).is({ a:2 }) ;

        // dictionary enumerations: the tag is interpreted as its value, _exportAsEnum encodes the value as its tag
        const colors = { red:'R', green:'G' } ;
        const pe = TSParser.define({ _type:'string', _enum:colors })! ;
        const px = TSParser.define({ _type:'string', _enum:colors, _exportAsEnum:true })! ;
        t.expectK([pe.interpret('red'), pe.encode('red')]).is(['R', 'R']) ;
        t.expectL([px.interpret('red'), px.encode('red')]).is(['R', 'red']) ;
        t.expectM(pe.validate('R')).false() ;   // the tags are expected, not the values

        // helpers and specific types
        t.expectN([$validateParsedValue(3, 'int'), $validateParsedValue('x', 'int'), $validateParsedValue(null, 'int'), $validateParsedValue('x', 'nope' as any)]).is([true, false, false, false]) ;
        const pn = TSParser.define('native')! ;
        t.expectO([pn.encode(BigInt(1)), pn.encode(true), pn.encode('s'), pn.encode(null)]).is([1, true, 's', null]) ;
        t.expectP([pn.validate({}), pn.validate([1])]).is([false, false]) ;
        const pc = TSParser.define('country')! ;
        t.expectQ([pc.validate('FRA'), pc.validate('fra'), pc.validate('XXX'), pc.validate('F')]).is([true, true, false, false]) ;
        t.expectR([pc.interpret('FRA'), pc.interpret(' fr ')]).is(['FR', 'FR']) ;
        t.expectS(TSParser.define({ _type:'country', _enum:['FR', 'DE'] })!.validate('DEU')).true() ;
        const pa = TSParser.define({ _type:'path', _options:{ absolute:true } })! ;
        const pr = TSParser.define('path')! ;
        t.expectT([pa.validate('/a/b'), pa.validate('a/b'), pr.validate('a/b'), pr.validate('file:/a'), pr.validate('  ')]).is([true, false, true, false, false]) ;
        const pu = TSParser.define('url')! ;
        const u = pu.interpret(new URL('https://a.com/x?y=1')) ;
        t.expectU(u instanceof TSURL).true() ;
        t.expectV(u?.href).is('https://a.com/x?y=1') ;
        t.expectW([pu.validate('https://a.com/x?y=1', { context:'url' }), pu.validate('https://a.com/x', { context:'url' })]).is([false, true]) ;
        t.expectX(pu.encode(new URL('https://a.com/x?y=1'))).is('https://a.com/x?y=1') ;
    }) ;

    group.unary("TSParser — 'url' transformer, absent arrays and numeric countries", async (t) => {
        const pu = TSParser.define('url')! ;
        // rawInterpret() should never be used without validate(): the 'url' transformer throws on what validate() refuses
        t.expect0(() => pu.rawInterpret(42)).throws('Impossible to convert any object to TSURL') ;
        t.expect1(() => pu.rawInterpret(new URL('https://a.com/x?y=1'), { context:'url' })).throws('Impossible to convert URL to TSURL') ;
        t.expect2(pu.rawInterpret(new URL('https://a.com/x'), { context:'url' })?.href).is('https://a.com/x') ;
        t.expect3(() => TSParser.define('url!')!.rawInterpret(undefined)).throws('Impossible to convert any object to TSURL') ;
        t.expect4(pu.interpret(42)).null() ;                                          // validate() first: no throw
        t.expect5(pu.interpret(new URL('https://a.com/x?y=1'), { context:'url' })).null() ;

        // a non mandatory array may be absent
        const pa = TSParser.define({ _itemsType:'int' })! ;
        const opts:TSParserOptions = { errors:[] } ;
        t.expect6(pa.validate(undefined, opts)).true() ;
        t.expect7(opts.errors).is([]) ;
        t.expect8(pa.interpret(undefined)).undef() ;
        t.expect9(pa.encode(null)).null() ;
        // a defined _min makes the absent array mandatory
        const pm = TSParser.define({ _itemsType:'int', _min:1 })! ;
        const mopts:TSParserOptions = { errors:[] } ;
        t.expectA(pm.validate(undefined, mopts)).false() ;
        t.expectB(mopts.errors).is(['value is mandatory.']) ;
        // an explicitly non mandatory array with _min may be absent (it used to be refused as too small)
        const po = TSParser.define({ _itemsType:'int', _min:1, _max:2, _mandatory:false })! ;
        const oopts:TSParserOptions = { errors:[] } ;
        t.expect(po.validate(undefined, oopts), 'opt1').true() ;
        t.expect(po.validate(null), 'opt2').true() ;
        t.expect(oopts.errors, 'opt3').is([]) ;
        t.expect(po.validate([]), 'opt4').false() ;               // a given array is still checked
        t.expect(po.validate([1, 2, 3]), 'opt5').false() ;
        t.expect(po.interpret({ length:0 } as any), 'opt6').null() ;
        t.expect(TSParser.define({ a:{ _itemsType:'int', _min:1, _mandatory:false } })!.interpret({}), 'opt7').is({}) ;
        const pcheck = TSParser.define({ _itemsType:'int', _mandatory:false, _checker:(a:any) => Array.isArray(a) && a.length > 0 } as any)! ;
        t.expect(pcheck.validate(undefined), 'opt8').true() ;         // the checker only checks a given array
        t.expect(pcheck.validate([]), 'opt9').false() ;

        // countries given by their numeric ISO code
        const pc = TSParser.define('country')! ;
        t.expectC(pc.interpret(250)).is('FR') ;
        t.expectD([pc.validate(250), pc.validate(0), pc.validate(9999)]).is([true, false, false]) ;
        t.expectE(pc.interpret(9999)).null() ;
        // rawEncode() without validation: a function cannot be encoded
        t.expectF(TSParser.define('string')!.rawEncode(() => 1)).null() ;
    }) ;

    group.unary("TSParser — 'native' rawEncode() without validation", async (t) => {
        // rawEncode() can be called directly, without validate() : the 'native' natifier must stay,
        // so that a non primitive value is encoded as null and never as '[object Object]'
        const p = TSParser.define('native')! ;
        t.expect0(p.rawEncode({ a:1 })).null() ;
        t.expect1(p.rawEncode([1, 2])).null() ;
        t.expect2(p.rawEncode(new Date(0))).null() ;
        t.expect3(p.rawEncode(BigInt(7))).is(7) ;
        t.expect4(p.rawEncode(Symbol('s'))).is('s') ;
        t.expect5(p.rawEncode(undefined)).undef() ;
    }) ;

    group.unary('TSParser.itemParserForKey()', async (t) => {
        const aliases = new Map<string,string>([['ID', 'ids']]) ;
        const obj = TSParser.define({ ids:['int'], name:'string', _aliases:aliases, _aliasUnsensitive:true } as any)! ;
        t.expect0(obj.itemParserForKey('ids')?.nodeType()).is('array') ;
        t.expect1(obj.itemParserForKey('id')?.nodeType()).is('array') ;     // insensitive alias
        t.expect2(obj.itemParserForKey('name')?.nodeType()).is('string') ;
        t.expect3(obj.itemParserForKey('other')).undef() ;
        const lc = TSParser.define({ name:'string', _keysCase:TSCase.lowercase })! ;
        t.expect4(lc.itemParserForKey('NAME')?.nodeType()).is('string') ;   // keys case
        const dict = TSParser.define({ _keysType:'string', _valueItemsType:['int'] })! ;
        t.expect5(dict.itemParserForKey('anything')?.nodeType()).is('array') ;
        t.expect6(TSParser.define('int')!.itemParserForKey('x')).undef() ;
    }) ;

    group.unary('default values are checked and interpreted like given values', async (t) => {
        const errors:string[] = [] ;
        // checked at definition: type and enumeration (an enumeration tag is accepted)
        t.expect0(TSParser.define({ a:{ _type:'string', _enum:['x', 'y'], _default:'z' } }, errors)).KO() ;
        t.expect1(errors.some(e => e.includes('not in its enumeration'))).true() ;
        t.expect2(TSParser.define({ a:{ _type:'uint8', _enum:{ red:1, blue:2 }, _default:'red' } })?.interpret({})).is({ a:1 }) ;
        t.expect3(TSParser.define({ a:{ _type:'uint8', _default:'x' } })).KO() ;

        // interpreted like given values (the raw default value used to be returned)
        const p = TSParser.define({ a:{ _type:'uint8', _default:'12' } })! ;
        t.expect4(p.interpret({})).is({ a:12 }) ;           // was { a:'12' }
        t.expect5(p.interpret({ a:null })).is({ a:12 }) ;
        t.expect6(p.interpret({ a:7 })).is({ a:7 }) ;

        // the specific checker is applied on the used default value
        const c = TSParser.define({ a:{ _type:'uint8', _checker:(v:any) => v > 10, _default:3 } })! ;
        const cerrors:string[] = [] ;
        t.expect7(c.interpret({}, { errors:cerrors })).null() ;  // was { a:3 }
        t.expect8(cerrors).is(['value.a specific check did fail.']) ;
        t.expect9(c.interpret({ a:20 })).is({ a:20 }) ;
    }) ;

    group.unary('array nodes accept arrays, sets and collections', async (t) => {
        const p = TSParser.define(['uint8'])! ;
        const set = new Set([1, 2, 3]) ;
        const list = new TSList([4, 5]) ;
        t.expect0(p.validate(set)).true() ;
        t.expect1(p.interpret(set)).is([1, 2, 3]) ;     // an array node always gives an array
        t.expect2(p.encode(set)).is([1, 2, 3]) ;        // was null
        t.expect3(p.validate(list)).true() ;
        t.expect4(p.interpret(list)).is([4, 5]) ;
        t.expect5(p.encode(list)).is([4, 5]) ;
        t.expect6(p.validate(new Set([1, 300]))).false() ;  // the items are still validated

        const errors:string[] = [] ;
        t.expect7(TSParser.define({ a:{ _itemsType:'int', _min:2 } })!.validate({ a:new Set([1]) }, { errors:errors })).false() ;
        t.expect8(errors).is(['value.a.size is too small (1 < 2).']) ;

        // the checker always receives an array
        const c = TSParser.define({ _itemsType:'int', _checker:(v:any) => Array.isArray(v) && v.length === 2 })! ;
        t.expect9(c.validate(new Set([1, 2]))).true() ;

        // strings, maps and one-shot iterators are refused
        t.expectA(p.validate('abc')).false() ;
        t.expectB(TSParser.define(['string'])!.validate('abc')).false() ;
        t.expectC(p.validate(new Map([[1, 2]]))).false() ;
        t.expectD(p.validate([1, 2].values())).false() ;
        t.expectE(p.validate(new Uint8Array([1, 2]))).false() ;
    }) ;

    group.unary('specific checkers of dictionaries, objects and arrays', async (t) => {
        const verrs = (node:any, value:any):[boolean, string[]] => {
            const errors:string[] = [] ;
            return [TSParser.define(node)!.validate(value, { errors }), errors] ;
        } ;
        t.expect0(verrs({ _keysType:'string', _valueItemsType:'int', _checker:(d:any) => Object.keys(d).length < 2 }, { a:1, b:2 })).is([false, ['value specific check did fail.']]) ;
        t.expect1(verrs({ _keysType:'string', _valueItemsType:'int', _checker:(d:any) => Object.keys(d).length < 2 }, { a:1 })).is([true, []]) ;
        t.expect2(verrs({ _keysType:'string', _valueItemsType:'int', _mandatory:true }, undefined)).is([false, ['value is mandatory.']]) ;
        t.expect3(verrs({ a:'int', _checker:(o:any) => o.a > 0 }, { a:-1 })).is([false, ['value specific check did fail.']]) ;
        t.expect4(verrs({ a:'int', _checker:(o:any) => o.a > 0 }, { a:1 })).is([true, []]) ;
        t.expect5(verrs({ _itemsType:'int', _checker:(a:any) => a.length === 1 }, [1, 2])).is([false, ['value specific check did fail.']]) ;
        t.expect6(verrs({ a:{ _itemsType:'int', _checker:(a:any) => a.length === 1 } }, { a:[1, 2] })).is([false, ['value.a specific check did fail.']]) ;

        const bad:string[] = [] ;
        t.expect7(TSParser.define({ _itemsType:'int', _mandatory:'yes' } as any, bad)).null() ;
        t.expect8(bad).is(['_mandatory field should be a boolean']) ;
    }) ;

    group.unary('TSParser — integer strings, absent optional values, checker options and enumeration tags', async (t) => {
        const I = (node:any, v:any, o:TSParserOptions = {}):[any, string[]] => { const e:string[] = [] ; return [TSParser.define(node)!.interpret(v, { errors:e, ...o }), e] ; } ;
        const V = (node:any, v:any):[boolean, string[]] => { const e:string[] = [] ; return [TSParser.define(node)!.validate(v, { errors:e }), e] ; } ;
        // integer strings are converted like they are validated, with Number() (they used to give 0 or 1)
        t.expect0(I({ a:'int' }, { a:'0x10' })[0]).is({ a:16 }) ;
        t.expect1(I({ a:'int' }, { a:'1e3' })[0]).is({ a:1000 }) ;
        t.expect2(I({ a:'uint8' }, { a:'0b11' })[0]).is({ a:3 }) ;
        t.expect3(I({ a:'int' }, { a:' 12 ' })[0]).is({ a:12 }) ;
        t.expect4(I({ a:'int' }, { a:'' })[0]).is({ a:0 }) ;   // unchanged: an empty string gives 0
        t.expect5(Object.is(I({ a:'unsigned' }, { a:'-0' })[0].a, 0)).true() ;
        t.expect6(I({ a:'int' }, { a:'1.5' })).is([null, ['value.a is not a valid int.']]) ;
        // an absent optional value is valid: no enumeration test, no specific check (it used to be refused or checked)
        t.expect7(V({ a:{ _type:'string', _enum:['x', 'y'] } }, { a:null })).is([true, []]) ;
        t.expect8(V({ _type:'string', _enum:['x', 'y'] }, undefined)).is([true, []]) ;
        t.expect9(V({ a:{ _type:'string', _checker:(v:any) => v.length > 0 } }, { a:null })).is([true, []]) ;
        t.expectA(V({ a:{ _type:'string', _enum:['x', 'y'] } }, { a:'z' })).is([false, ["value.a has not a valid enum value 'z'."]]) ;
        t.expectB(V({ a:{ _type:'string', _mandatory:true, _enum:['x', 'y'] } }, { a:null })).is([false, ['value.a is mandatory.']]) ;
        // the specific checker receives the node options (it used to receive only the call options)
        const max3 = { a:{ _type:'string', _options:{ max:3 }, _checker:(v:any, o:any) => v.length <= o?.options?.max } } ;
        t.expectC(V(max3, { a:'abc' })).is([true, []]) ;
        t.expectD(V(max3, { a:'abcd' })).is([false, ['value.a specific check did fail.']]) ;
        // only the own keys of an enumeration dictionary are tags
        t.expectE(V({ a:{ _type:'string', _enum:{ t:'T' } } }, { a:'toString' })).is([false, ['value.a has not a valid enum tag toString.']]) ;
        t.expectF(V({ a:{ _type:'string', _enum:{ t:'T' } } }, { a:'__proto__' })).is([false, ['value.a has not a valid enum tag __proto__.']]) ;
        t.expectG(I({ a:{ _type:'string', _enum:{ t:'T' } } }, { a:'t' })[0]).is({ a:'T' }) ;
        // no double space in the empty dictionary message
        t.expectH(V({ _keysType:'string', _valueItemsType:'int', _mandatory:true }, {})).is([false, ['value is empty.']]) ;
    }) ;

    group.unary("TSParser — 'jsdate' strings", async (t) => {
        const p = TSParser.define({ a:'jsdate' })! ;
        const iso = (v:any) => { const r = p.interpret({ a:v }) ; return r ? (r.a as Date).toISOString() : null ; } ;
        // without timezone, a UTC date (Date.parse() used local times for some forms)
        t.expect0(iso('2024-05-01')).is('2024-05-01T00:00:00.000Z') ;
        t.expect1(iso('2024-05-01T10:20')).is('2024-05-01T10:20:00.000Z') ;
        t.expect2(iso('2024-05-01T10:20:30.123')).is('2024-05-01T10:20:30.123Z') ;
        t.expect3(iso('2024-05-01T10:20:30+02:00')).is('2024-05-01T08:20:30.000Z') ;
        t.expect4(iso('2024-05-01T10:20:30Z')).is('2024-05-01T10:20:30.000Z') ;
        t.expect5(iso('2024-02-29')).is('2024-02-29T00:00:00.000Z') ;
        // the year, the month and the day must exist
        for (const [i, s] of ['2023-02-29', '2024-02-30', '2024-07-32', '2024-13-01', '2024-00-10', '2024', '2024-05'].entries()) { t.expect(iso(s), `bad-${i}`).null() ; }
        // a number alone is refused (Date.parse() gives strange dates for it), and so are numbers
        for (const [i, s] of ['5', '20240501', '-1', '1.5', '', '10:20:30', 0, 1700000000000].entries()) { t.expect(iso(s), `num-${i}`).null() ; }
        t.expect6(iso(new Date(Number.NaN))).null() ; // an invalid Date object
        t.expect7(iso(new Date(0))).is('1970-01-01T00:00:00.000Z') ;
        if (!$inbrowser()) { // the other forms of Date.parse() depend on the JavaScript engine
            t.expect8(iso('May 1, 2024')).is('2024-05-01T00:00:00.000Z') ;
            t.expect9(iso('1 May 2024 10:20')).is('2024-05-01T10:20:00.000Z') ;
            t.expectA(iso('Wed, 01 May 2024 10:20:30 GMT')).is('2024-05-01T10:20:30.000Z') ;
            t.expectB(iso('Tue May 01 2001 00:00:00 GMT+0200')).is('2001-04-30T22:00:00.000Z') ;
            t.expectC(iso('5/1/2024 10:20')).is('2024-05-01T10:20:00.000Z') ;
            t.expectD(iso('2024/05/01')).is('2024-05-01T00:00:00.000Z') ;
            for (const [i, s] of ['February 30, 2024', '29 February 2023', '2/30/2024', 'May 2024', 'May', '1/5/24'].entries()) { t.expect(iso(s), `form-${i}`).null() ; }
            t.expectE(iso('29 February 2024')).is('2024-02-29T00:00:00.000Z') ;
        }
    }) ;

    group.unary('TSParser — dictionaries with _normalizesKeys', async (t) => {
        const I = (node:any, v:any):[any, string[]] => { const e:string[] = [] ; return [TSParser.define(node)!.interpret(v, { errors:e }), e] ; } ;
        const ints = { _keysType:'int', _valueItemsType:'string', _normalizesKeys:true } ;
        t.expect0(I(ints, { '02':'a', ' 7':'b', '0x10':'c' })).is([{ '2':'a', '7':'b', '16':'c' }, []]) ;
        // two keys with the same interpreted form are refused
        t.expect1(I(ints, { '02':'a', '2':'b' })).is([null, ['value.2 is present several times.']]) ;
        t.expect2(I({ _keysType:'country', _valueItemsType:'int', _normalizesKeys:true }, { fr:1, DEU:2 })).is([{ FR:1, DE:2 }, []]) ;
        t.expect3(I({ _keysType:'email', _valueItemsType:'int', _normalizesKeys:true }, { ' Bob@Example.COM ':1 })).is([{ 'bob@example.com':1 }, []]) ;
        const countries = TSParser.define({ _keysType:'country', _valueItemsType:'int', _normalizesKeys:true })! ;
        t.expect4(countries.encode({ fr:1 })).is({ FR:1 }) ;
        // without the option, nothing changes: the keys are kept as they were given
        t.expect5(I({ _keysType:'int', _valueItemsType:'string' }, { '02':'a', '2':'b' })).is([{ '2':'b', '02':'a' }, []]) ;
        t.expect6(I({ _keysType:'country', _valueItemsType:'int' }, { fr:1 })).is([{ fr:1 }, []]) ;
        // definition errors
        const derrs = (node:any) => { const e:string[] = [] ; TSParser.define(node, e) ; return e ; } ;
        t.expect7(derrs({ a:'int', _normalizesKeys:true })).is(['_normalizesKeys field can only be set for a dictionary node definition']) ;
        t.expect8(derrs({ _keysType:'int', _valueItemsType:'string', _normalizesKeys:'yes' })).is(['_normalizesKeys field should be a boolean']) ;
        // null is absent, like undefined: no error, and the normalizes argument of rawEncode() keeps its default (true)
        t.expect9(derrs({ _keysType:'int', _valueItemsType:'string', _normalizesKeys:null })).is([]) ;
        const country = TSParser.define('country')! as any ;
        t.expectA([country.rawEncode('fra', null, null), country.rawEncode('fra', null, false)]).is(['FR', 'fra']) ;
    }) ;
    group.unary("'date' and 'boolean' string values", async (t) => {
        const D = TSParser.define({ _type:'date' })!, B = TSParser.define({ _type:'boolean' })! ;
        const dates = ['2024-05-01', ' 2024-05-01T10:20:30 ', '2024-05-01T10:20:30Z', '20240501T102030Z', '2024-02-29', '2024-02-30', '2024-13-01', '2024-05-01T25:00:00', '', 'abc'] ;
        t.expect0(dates.map(s => D.validate(s))).is([true, true, true, true, true, false, false, false, false, false]) ;
        t.expect1(D.interpret(' 2024-05-01T10:20:30 ')?.toIsoString()).is('2024-05-01T10:20:30') ;
        t.expect2([D.validate(new TSDate(2024, 5, 1)), D.validate(12)]).is([true, false]) ;
        const bools = ['true', ' TRUE ', 'Yés', 'nö', '1', '0', 'maybe', 'ｙｅｓ', ''] ;
        t.expect3(bools.map(s => B.validate(s) ? B.interpret(s) : null)).is([true, true, true, false, true, false, null, true, null]) ;
        t.expect4(bools.map(s => B.validate(s, { context:'json' }))).is([true, true, false, false, false, false, false, false, false]) ;
    }) ;

    group.unary("an empty 'data' value is written '' and read back (1.8.14)", async (t) => {
        const P = TSParser.define({ d:'data!' })!, U = TSParser.define({ d:'data!' })! ;
        const s = P.stringify({ d:new TSData() }) ;
        t.expect0(s).is('{"d":""}') ;
        t.expect1(P.parse(s)?.d?.length).is(0) ;
        t.expect2(P.validate({ d:'' })).true() ;                     // '' is a present value for a mandatory data
        t.expect3(P.validate({ d:'=' })).false() ;                   // a lone padding is not a data
        t.expect4(P.validate({})).false() ;
        t.expect5(U.validate({ d:'' }, { context:'url' })).true() ;
        t.expect6(P.parse('{"d":"QUI="}')?.d).is($decodeBase64('QUI=')) ;
        t.expect7([P.validate({ d:'QUJD=' }), P.validate({ d:'Q' })]).is([false, false]) ; // not decodable (1.8.15)
    }) ;
}) ;

function _validateJSON(t:TSUnaryTest, def:TSNode, file:string, n:number = 0) {
    const [struct, _v, _i] = _define(0, t, def, $filename(file)) ;
    if ($ok(struct)) {
        const json = $loadJSON($absolute(file)) ;
        if (t.expect(json).OK(), `json${n*2}`) {
            if (!_v(n*2+1, json)) {
                $logterm('&0\n&x=================================================================') ;
                $logterm(`&0&x Faulty JSON &R&w ${file} &0&x":`) ;
                $logterm('&0&x=================================================================') ;
                $logterm(`&0&a${$inspect(json)}`) ;
                $logterm('&0&x=================================================================') ;
                $logterm(`&0&x End of faulty JSON &R&w ${file} &0&x":`) ;
                $logterm('&0&x=================================================================&0') ;
            }
        }
    }
}

function _define(n:number, t:TSUnaryTest, def:TSNode, test:string, context?:TSParserActionContextType):[TSParser|null, (n:number, v:any) => boolean, (n:number, v:any) => boolean] {
    let errors:string[] = [] ;
    const struct = TSParser.define(def, errors) ;
    if (t.expect(struct, `def-${n}`).OK() && t.expect(errors.length, `err-${n}`).is(0)) { 
        function _v(n:number, v:any) { return _valid(t, struct!, v, n, true, context) ; }
        function _i(n:number, v:any) { return _valid(t, struct!, v, n, false, context) ; }

        return [struct, _v, _i] ; 
    }

    $logterm(`Test[${test}]: cannot define parser. Errors:\n&o${errors.join('\n')}`) ;
    // @ts-ignore
    function _vfalse(n:number, v:any) { return false ;}
    return [null, _vfalse, _vfalse]
}

function _valid(t:TSUnaryTest, struct:TSParser, v:any, n:number, res:boolean, context?:TSParserActionContextType):boolean {
    const opts:TSParserOptions = { errors: [], context:context } ;
    const ret = t.expect(struct.validate(v, opts), `val-${n}`).is(res) ;
    if (!ret) {
        $logterm(`Test[${n}]: struct value should be ${res?"valid":"INVALID"}. Error:\n&o${opts.errors!.join('\n')}`) ;
    }
    return ret ;
}
