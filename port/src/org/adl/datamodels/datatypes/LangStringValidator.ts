// @port java:org.adl.datamodels.datatypes.LangStringValidator
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/datatypes/LangStringValidator.java.
// implements java.io.Serializable: a marker interface with no members.
//
// The four code tables are compile-time constants: javac copied their values into every use, which is why
// the CFR source shows the literals inline. Each inlined copy was checked byte-identical to its field
// (14 literals: 4 initializers, 10 uses), so the uses read the fields. The values, typos included ("AU,036AUS"),
// are the original's, copied by script from the CFR source.
import { DMTypeValidator } from "../DMTypeValidator.ts";
import { caught, javaCharAt, javaSubstring, javaTrim, parseJavaInt, toJavaByte } from "../../../../java/runtime.ts";
import type { JavaVector } from "../../../../java/runtime.ts";
import { javaEqualsIgnoreCase, javaToLowerCase, javaToUpperCase } from "../../../../java/casing.ts";
import { javaGetBytes } from "../../../../java/charset.ts";
import { registerClass } from "../../../../java/classes.ts";

export class LangStringValidator extends DMTypeValidator {
  static override readonly $javaName: string = "org.adl.datamodels.datatypes.LangStringValidator";

  // @port java:org.adl.datamodels.datatypes.LangStringValidator#mISOCountries:Ljava/lang/String;
  private readonly mISOCountries: string = ",AD.020AND,AE.784ARE,AF.004AFG,AG.028ATG,AI.660AIA,AM.051ARM,AN.530ANT,AO.024AGO,AQ.010ATA,AR.032ARG,AT.040AUT,AU,036AUS,AZ.031AZE,AL.008ALB,AS.016ASM,AW.533ABW,BA.070BIH,BI.108BDI,BB.052BRB,BE.056BEL,BF.854BFA,BG.100BGR,BH.048BHR,BS.044BHS,BJ.204BEN,BM.060BMU,BN.096BRN,BO.068BOL,BR.076BRA,BD.050BGD,BT.064BTN,BV.074BVT,BW.072BWA,BY.112BLR,BZ.084BLZ,CA.124CAN,CC.166CCK,CD.180COD,CF.140CAF,CG.178COG,CH.756CHE,CI.384CIV,CK.184COK,CL.152CHL,CM.120CMR,CN.156CHN,CO.170COL,CR.188CRI,CU.192CUB,CV.132CPV,CX.162CXR,CY.196CYP,CZ.203CZE,DE.276DEU,DJ.262DJI,DK.208DNK,DM.212DMA,DO.214DOM,DZ.012DZA,EC.218ECU,EE.233EST,EG.818EGY,EH.732ESH,ER.232ERI,ES.724ESP,ET.231ETH,FI.246FIN,FJ.242FJI,FK.238FLK,FM.583FSM,FO.234FRO,FR.250FRA,FX.249FXX,GA.266GAB,GB.826GBR,GD.308GRD,GE.268GEO,GF.254GUF,GH.288GHA,GI.292GIB,GL.304GRL,GM.270GMB,GN.324GIN,GP.312GLP,GQ.226GNQ,GR.300GRC,GS.239SGS,GT.320GTM,GU.316GUM,GW.624GNB,GY.328GUY,HK.344HKG,HM.334HMD,HN.340HND,HR.191HRV,HT.332HTI,HU.348HUN,ID.360IDN,IE.372IRL,IL.376ISR,IN.356IND,IO.086IOT,IQ.368IRQ,IR.364IRN,IS.352ISL,IT.380ITA,JM.388JAM,JO.400JOR,JP.392JPN,KE.404KEN,KG.417KGZ,KH.116KHM,KI.296KIR,KM.174COM,KN.659KNA,KP.408PRK,KR.410KOR,KW.414KWT,KY.136CYM,KZ.398KAZ,LA.418LAO,LB.422LBN,LC.662LCA,LI.438LIE,LK.144LKA,LR.430LBR,LS.426LSO,LT.440LTU,LU.442LUX,LV.428LVA,LY.434LBY,MA.504MAR,MC.492MCO,MD.498MDA,MG.450MDG,MH.584MHL,MK.807MKD,ML.466MLI,MM.104MMR,MN.496MNG,MO.446MAC,MP.580MNP,MQ.474MTQ,MR.478MRT,MS.500MSR,MT.470MLT,MU.480MUS,MV.462MDV,MW.454MWI,MX.484MEX,MY.458MYS,MZ.508MOZ,NA.516NAM,NC.540NCL,NE.562NER,NF.574NFK,NG.566NGA,NI.558NIC,NL.528NLD,NO.578NOR,NP.524NPL,NR.520NRU,NU.570NIU,NZ.554NZL,OM.512OMN,PA.591PAN,PE.604PER,PF.258PYF,PG.598PNG,PH.608PHL,PK.586PAK,PL.616POL,PM.666SPM,PR.630PRI,PS.275PSE,PT.620PRT,PW.585PLW,PN.612PCN,PY.600PRY,QA.634QAT,RE.638REU,RO.642ROU,RU.643RUS,RW.646RWA,SA.682SAU,SB.090SLB,SC.690SYC,SD.736SDN,SE.752SWE,SG.702SGP,SH.654SHN,SI.705SVN,SJ.744SJM,SK.703SVK,SL.694SLE,SM.674SMR,SN.686SEN,SO.706SOM,SR.740SUR,ST.678STP,SV.222SLV,SY.760SYR,SZ.748SWZ,TC.796TCA,TD.148TCD,TF.260ATF,TG.768TGO,TH.764THA,TJ.762TJK,TL.626TLS,TK.772TKL,TM.795TKM,TN.788TUN,TO.776TON,TR.792TUR,TT.780TTO,TV.798TUV,TW.158TWN,TZ.834TZA,UA.804UKR,UG.800UGA,UM.581UMI,US.840USA,UY.858URY,UZ.860UZB,VA.336VAT,VC.670VCT,VE.862VEN,VG.092VGB,VI.850VIR,VN.704VNM,VU.548VUT,WF.876WLF,WS.882WSM,YE.887YEM,YT.175MYT,YU.891YUG,ZA.710ZAF,ZM.894ZMB,ZW.716ZWE,";
  // @port java:org.adl.datamodels.datatypes.LangStringValidator#mISOLanguages:Ljava/lang/String;
  private readonly mISOLanguages: string = ",aaaar,ababk,aeave,afafr,akaka,amamh,anarg,arara,asasm,avava,ayaym,azaze,babak,bebel,bgbul,bhbih,bibis,bmbam,bnben,bobod,brbre,bsbos,cacat,ceche,chcha,cocos,csces,crcre,cuchu,cvchv,cycym,dadan,dedeu,dvdiv,dzdzo,eeewe,elell,eneng,eoepo,esspa,etest,eueus,fafas,ffful,fifin,fjfij,fofao,frfra,fyfry,gagle,gdgla,glglg,gngrn,guguj,gvglv,hahau,heheb,hihin,hrhrv,hthat,hohmo,huhun,hyhye,hzher,iaina,idind,ieile,igibo,iiiii,ikipk,ioido,iuiku,jajpn,jvjav,kakat,kgkon,kikik,kjkua,kkkaz,klkal,isisl,itita,kmkhm,knkan,kokor,krkau,kskas,kukur,kvkom,kwcor,kykir,lalat,lbltz,lilim,lglug,lnlin,lolao,ltlit,lulub,lvlav,mgmlg,mhmah,mimri,mkmkd,mlmal,mnmon,momol,mrmar,msmsa,mtmlt,mymya,nanau,nbnob,ndnde,nenep,ngndo,nlnld,nnnno,nonor,nrnbl,nvnav,nynya,ococi,ojoji,omorm,orori,ososs,papan,pipli,plpol,pspus,ptpor,quque,rmroh,rnrun,roron,rurus,rwkin,sasan,scsrd,sesme,sdsnd,sgsag,sisin,skslk,slslv,smsmo,snsna,sosom,sqsqi,srsrp,ssssw,stsot,susun,svswe,swswa,tatam,tetel,tgtgk,ththa,titir,tktuk,tltgl,tntsn,toton,trtur,tstso,tttat,twtwi,tytah,uguig,ukukr,ururd,uzuzb,veven,vivie,vovol,wawln,wowol,xhxho,yiyid,yoyor,zazha,zhzho,zuzul,";
  // @port java:org.adl.datamodels.datatypes.LangStringValidator#mISOExLanguages:Ljava/lang/String;
  private readonly mISOExLanguages: string = "ace,ach,ada,ady,afa,afh,akk,alb,ale,alg,ang,apa,arc,arm,arn,arp,art,arw,ast,ath,aus,awa,bad,bai,bal,ban,baq,bas,bat,bej,bem,ber,bho,bik,bin,bla,bnt,bra,btk,bua,bug,bur,byn,cad,cai,car,cau,ceb,cel,chb,chg,chi,chk,chm,chn,cho,chp,chr,chy,cmc,cop,cpe,cpf,cpp,crh,crp,csb,cus,cze,dak,dar,day,del,den,dgr,din,doi,dsb,dra,dua,dum,dut,dyu,efi,egy,eka,elx,enm,ewo,fan,fat,fiu,fon,fre,frm,fro,fur,gaa,gay,gba,gem,geo,ger,gez,gil,gmh,goh,gon,gor,got,grb,grc,gre,gwi,hai,haw,hil,him,hit,hmn,hsb,hup,iba,ice,ijo,ilo,inc,ine,inh,ira,iro,jbo,jpr,jrb,kaa,kab,kac,kam,kar,kaw,kbd,kha,khi,kho,kmb,kok,kos,kpe,krc,kro,kru,kum,kut,lad,lah,lam,lez,lol,loz,lua,lui,lun,luo,lus,mac,mad,mag,mai,mak,man,mao,map,mas,may,mdf,mdr,men,mga,mic,min,mis,mkh,mnc,mni,mno,moh,mos,mul,mun,mus,mwr,myn,myv,nah,nai,nap,nds,new,nia,nic,niu,nog,non,nso,nub,nwc,nym,nyn,nyo,nzi,osa,ota,oto,paa,pag,pal,pam,pap,pau,peo,per,phi,phn,pon,pra,pro,raj,rap,rar,roa,rom,rum,sad,sah,sai,sal,sam,sas,sat,scc,sco,scr,sel,sem,sga,sgn,shn,sid,sio,sit,sla,slo,sma,smi,smj,smn,sms,snk,sog,son,srr,ssa,suk,sus,sux,syr,tai,tem,ter,tet,tib,tig,tiv,tkl,tlh,tli,tmh,tog,tpi,tsi,tum,tup,tut,tvl,tyv,udm,uga,umb,und,vai,vot,wak,wal,war,was,wel,wen,xal,yao,yap,ypk,zap,zen,znd,zun,fil,mwl,scn,";
  // @port java:org.adl.datamodels.datatypes.LangStringValidator#mIANALangauges:Ljava/lang/String;
  private readonly mIANALangauges: string = "i,x,art-lojban,az-arab,az-cyrl,az-latn,cel-gaulish,de-1901,de-1996,de-at-1901,de-at-1996,de-ch-1901,de-ch-1996,de-de-1901,de-de-1996,en-boont,en-ge-oed,en-scouse,i-ami,i-bnn,i-default,i-enochian,i-hak,i-klingon,i-lux,i-mingo,i-navajo,i-pwn,i-tao,i-tay,i-tsu,no-bok,no-nyn,sgn-be-fr,sgn-be-nl,sgn-br,sgn-ch-de,sgn-co,sgn-de,sgn-dk,sgn-es,sgn-fr,sgn-gb,sgn-gr,sgn-ie,sgn-it,sgn-jp,sgn-mx,sgn-nl,sgn-no,sgn-pt,sgn-se,sgn-us,sgn-za,sl-rozaj,sr-cyrl,sr-latn,uz-cyrl,uz-latn,yi-latn,zh-hans,zh-hant,zh-gan,zh-guoyu,zh-hakka,zh-min,zh-min-nan,zh-wuu,zh-xiang,";
  // @port java:org.adl.datamodels.datatypes.LangStringValidator#mAllowEmpty:Z
  private mAllowEmpty$$LangStringValidator: boolean = false;

  // @port java:org.adl.datamodels.datatypes.LangStringValidator#<init>()V
  protected override init$(): void {
    super.init$();
    this.mAllowEmpty$$LangStringValidator = false;
    this.mType = "language_type";
  }
  static new$(): LangStringValidator {
    const o = new LangStringValidator();
    o.init$();
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.LangStringValidator#<init>(Z)V
  protected init$Z(bl: boolean): void {
    super.init$();
    this.mAllowEmpty$$LangStringValidator = false;
    this.mType = "language_type";
    this.mAllowEmpty$$LangStringValidator = bl;
  }
  static new$Z(bl: boolean): LangStringValidator {
    const o = new LangStringValidator();
    o.init$Z(bl);
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.LangStringValidator#compare(Ljava/lang/String;Ljava/lang/String;Ljava/util/Vector;)Z
  override compare$SSO(string: string | null, string2: string | null, vector: JavaVector<unknown> | null): boolean {
    let bl = true;
    let bl2 = false;
    let n = -1;
    let n2 = -1;
    if (string !== null && string2 !== null) {
      let n3 = 0;
      let n4 = 0;
      let n5 = 0;
      let n6 = 0;
      let string3: string | null;
      let string4: string | null;
      if (javaTrim(string) === "" || javaTrim(string2) === "") {
        bl2 = true;
        if (!(javaTrim(string) === "") || !(javaTrim(string2) === "")) {
          bl = false;
        } else if (!this.mAllowEmpty$$LangStringValidator) {
          bl = false;
        }
      }
      if (!bl2) {
        string4 = string;
        string3 = string2;
        n = string.indexOf("-");
        n2 = string2.indexOf("-");
        if (n !== -1) {
          string4 = javaSubstring(string, 0, n);
        }
        if (n2 !== -1) {
          string3 = javaSubstring(string2, 0, n2);
        }
        if (javaEqualsIgnoreCase((string4 = javaToLowerCase(string4)), (string3 = javaToLowerCase(string3)))) {
          bl2 = true;
        } else if (!(string4 === "x")) {
          n6 = 0;
          if (string4.length === 2) {
            string4 = "," + string4;
          } else if (string4.length === 3) {
            n6 = 3;
            string4 = string4 + ",";
          } else {
            bl = false;
            bl2 = true;
          }
          n5 = 0;
          if (string3.length === 2) {
            string3 = "," + string3;
          } else if (string3.length === 3) {
            n5 = 3;
            string3 = string3 + ",";
          } else {
            bl = false;
            bl2 = true;
          }
          if (
            !bl2 &&
            n6 === 3 &&
            n5 === 3 &&
            javaCharAt(string4, 0) === "q" &&
            javaCharAt(string4, 1) >= "a" &&
            javaCharAt(string4, 1) <= "t" &&
            javaCharAt(string4, 2) >= "a" &&
            javaCharAt(string4, 2) <= "z"
          ) {
            bl = string4 === string3;
            bl2 = true;
          }
          if (!bl2) {
            n4 = this.mISOLanguages.indexOf(string4) - n6;
            n3 = this.mISOLanguages.indexOf(string3) - n5;
            if (n4 < 0 || n3 < 0 || n4 !== n3) {
              n4 = this.mISOExLanguages.indexOf(string4) - n6;
              n3 = this.mISOExLanguages.indexOf(string3) - n5;
              if (n4 < 0 || n3 < 0 || n4 !== n3) {
                bl = false;
                bl2 = true;
              }
            }
          }
        } else {
          n = string.indexOf("-", 2);
          string4 = n === -1 ? javaSubstring(string, 2) : javaSubstring(string, 2, n);
          if (!javaEqualsIgnoreCase(string4, (string3 = (n2 = string2.indexOf("-", 2)) === -1 ? javaSubstring(string2, 2) : javaSubstring(string2, 2, n2)))) {
            bl = false;
            bl2 = true;
          }
        }
      }
      if (n === -1 || n2 === -1) {
        bl2 = true;
        if (n !== n2) {
          bl = false;
        }
      }
      string4 = null;
      string3 = null;
      if (!bl2) {
        string = javaSubstring(string, ++n);
        string2 = javaSubstring(string2, ++n2);
        string4 = string; // new String(string): an identity copy (translation-conventions.md 4)
        string3 = string2; // new String(string2)
        if (javaTrim(string4).length > 0 && javaTrim(string3).length > 0) {
          n = string4.indexOf("-");
          n2 = string3.indexOf("-");
          if (n !== -1) {
            string4 = javaSubstring(string4, 0, n);
          }
          if (n2 !== -1) {
            string3 = javaSubstring(string3, 0, n2);
          }
          n6 = 0;
          if (string4.length === 2) {
            string4 = "," + string4;
          } else if (string4.length === 0) {
            bl2 = true;
          } else {
            bl = false;
            bl2 = true;
          }
          n5 = 0;
          if (string3.length === 2) {
            string3 = "," + string3;
          } else if (string3.length === 3) {
            try {
              n4 = parseJavaInt(string3);
              n5 = 3;
              string3 = "." + string3;
            } catch ($e) {
              caught($e, "NumberFormatException");
              n5 = 7;
              string3 = string3 + ",";
            }
          } else if (string3.length === 0) {
            bl2 = true;
          } else {
            bl = false;
            bl2 = true;
          }
          if (!bl2) {
            string4 = javaToUpperCase(string4);
            string3 = javaToUpperCase(string3);
            const n7 = this.mISOCountries.indexOf(string4) - n6;
            n3 = this.mISOCountries.indexOf(string3) - n5;
            if (n7 < 0 || n3 < 0 || n7 !== n3) {
              bl = false;
              bl2 = true;
            }
          }
        } else if (javaTrim(string4).length > 0 || javaTrim(string3).length > 0) {
          bl = false;
          bl2 = true;
        }
      }
      if (!bl2) {
        const string5 = javaSubstring(string, n);
        const string6 = javaSubstring(string2, n2);
        if (string5.length > 0 || string6.length > 0) {
          bl = string5 === string6;
        }
      }
    } else {
      bl = false;
    }
    return bl;
  }

  // @port java:org.adl.datamodels.datatypes.LangStringValidator#trunc(Ljava/lang/String;)Ljava/lang/String;
  override trunc(string: string | null): string | null {
    let string2 = string;
    if (string!.length > 250) {
      string2 = javaSubstring(string!, 0, 250);
    }
    return string2;
  }

  // @port java:org.adl.datamodels.datatypes.LangStringValidator#validate(Ljava/lang/String;)I
  validate(string: string | null): number {
    let n = 0;
    let bl = false;
    let n2 = -1;
    if (string !== null) {
      let n3 = 0;
      let object: string | number[] | null;
      if (javaTrim(string) === "") {
        if (!this.mAllowEmpty$$LangStringValidator) {
          n = 406;
        }
        bl = true;
      } else {
        object = null;
        // The catch keeps the original's three statements, in order, on one line: an exemption covers one line.
        try {
          object = javaGetBytes(string, "UTF-16");
          // Dead in the original: every Java runtime must support UTF-16 (java.nio.charset.Charset's required charsets), so getBytes never throws UnsupportedEncodingException here.
          /* node:coverage ignore next */
        } catch ($e) { caught($e, "UnsupportedEncodingException"); n = 406; bl = true; }
        if (!bl) {
          let n4 = 0;
          for (n3 = 2; n3 < (object as number[]).length; ++n3) {
            n4 = toJavaByte(n4 | (object as number[])[n3]);
          }
          if ((n4 & 0x80) === 128) {
            n = 406;
            bl = true;
          }
        }
      }
      if (!bl) {
        object = string;
        let string2 = javaToLowerCase(string);
        n2 = string.indexOf("-");
        if (n2 !== -1) {
          object = javaSubstring(string, 0, n2);
          n3 = string.indexOf("-", n2 + 1);
          if (n3 !== -1) {
            string2 = javaToLowerCase(javaSubstring(string, 0, n3));
          }
        }
        n3 = 1;
        let n6 = -1;
        if (string2.length > 0) {
          string2 = string2 + ",";
          n6 = this.mIANALangauges.indexOf(string2);
        }
        if (n6 !== -1) {
          bl = true;
          if (javaEqualsIgnoreCase(object, "x")) {
            if (string2.length > 1) {
              bl = false;
            }
          } else if (javaEqualsIgnoreCase(object, "i")) {
            // Dead in the original: equalsIgnoreCase is false for strings of different lengths, so object.length() is 1 here.
            /* node:coverage ignore next */
            if (object.length !== 1) { n = 406; }
          } else if (object.length === 1) {
            n = 406;
          }
        }
        if (!bl && !javaEqualsIgnoreCase(object, "x")) {
          if (object.length === 2) {
            object = "," + object;
          } else if (object.length === 3) {
            const string3 = javaToLowerCase(object);
            if (
              javaCharAt(string3, 0) === "q" &&
              javaCharAt(string3, 1) >= "a" &&
              javaCharAt(string3, 1) <= "t" &&
              javaCharAt(string3, 2) >= "a" &&
              javaCharAt(string3, 2) <= "z"
            ) {
              n3 = 0;
            }
            if (n3 !== 0) {
              object = object + ",";
            }
          } else {
            n = 406;
            n3 = 0;
            bl = true;
          }
        } else {
          n3 = 0;
          bl = true;
          if (javaTrim((object = javaSubstring(string, ++n2))).length > 0) {
            n2 = object.indexOf("-");
          } else {
            n = 406;
          }
        }
        // Decompiled as `(n5 = ...indexOf(...)) == -1`: n5 is never read.
        if (n3 !== 0 && this.mISOLanguages.indexOf((object = javaToLowerCase(object))) === -1 && this.mISOExLanguages.indexOf(object) === -1) {
          n = 406;
          bl = true;
        }
        if (n2 === -1) {
          bl = true;
        }
      }
      if (!bl) {
        let object2: string;
        if (javaTrim((object2 = javaSubstring(string, ++n2))).length > 0) {
          n2 = object2.indexOf("-");
          if (n2 !== -1) {
            object2 = javaSubstring(object2, 0, n2);
          }
          if (object2.length === 2) {
            object2 = "," + object2;
          } else if (object2.length === 3) {
            n = 406;
            bl = true;
          } else if (object2.length === 0) {
            bl = true;
          } else {
            n = 406;
            bl = true;
          }
          // Decompiled as `(n7 = ...indexOf(...)) == -1`: n7 is never read.
          if (!bl && this.mISOCountries.indexOf((object2 = javaToUpperCase(object2))) === -1) {
            n = 406;
            bl = true;
          }
        } else {
          n = 406;
          bl = true;
        }
      }
      if (!bl && string.length > 250) {
        n = 9002;
      }
    } else {
      n = 9001;
    }
    return n;
  }
}

registerClass(LangStringValidator);
