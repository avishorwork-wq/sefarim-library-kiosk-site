/* Bilingual subject intent and evidence for library 303. Does not edit book fields. */
(() => {
  const norm = x => String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/["'\u05f3\u05f4’‘`“”]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const includes = (q, a) => (' '+q+' ').includes(' '+a+' ');
  const matches = (q, aliases) => aliases.some(a => includes(q,norm(a)));
  const gemara = ['gemara','gemorah','talmud','talmud bavli','shas','גמרא','הגמרא','בגמרא','לגמרא','התלמוד','תלמוד','לתלמוד','בשס','השס','לשס','שס'];
  const chumash = ['chumash','chumosh','humash','pentateuch','five books of moses','weekly torah portion','parsha','parashah','parashat hashavua','parshas hashavua','torah','חומש','החומש','לחומש','לחומשים','חומשי תורה','תורה','פרשת השבוע','פרשיות התורה','פרשות השבוע','התורה'];
  const tanakh = ['tanach','tanakh','hebrew bible','nach','תנך','התנך','נך','הנביאים','נביאים וכתובים'];
  const mishnah = ['mishnah','mishna','mishnayot','mishnayos','משנה','משניות','המשנה','למשנה','המשניות','למשניות'];
  const commentators = ['commentary','commentaries','commentators','commentating','explanation','explanations','mefarshim','meforshim','meforashim','mepharshim','perush','peirush','pirush','chidushim','chiddushim','פירוש','פירושים','פירושי','פרשנות','ביאור','ביאורים','מפרשים','מפרשי','פרשני','פרשנים','חידושים','חידושי','פירושיהם','שיעורים'];
  const aliases = {
    'mishnah':['mishnayos','study mishnah','משניות'], 'tosefta':['tosefta','תוספתא'],
    'responsa':['responsa','rabbinic responsa','teshuvot','teshuvos','שאלות ותשובות','שות','תשובות הלכתיות'],
    'aggadah':['aggadah','agadata','aggadata','agadah','talmudic stories','אגדה','אגדתא','אגדות','אגדות חזל','אגדות השס'],
    'midrash':['midrash','midrashim','מדרש','מדרשים'], 'minor-tractates':['minor tractates','מסכתות קטנות'],
    'shulchan':['shulchan aruch','shulchan arukh','code of jewish law','שולחן ערוך','שולחן הערוך'],
    'shabbat-law':['shabbat laws','shabbos laws','hilchos shabbos','hilchot shabbat','laws of shabbat','laws of shabbos','laws of shabbas','laws of the sabbath','shabbas laws','keeping the sabbath','keeping shabbat','keeping shabbos','הלכות שבת','דיני שבת','שמירת שבת','מלאכות שבת'],
    'muktzeh':['muktzeh','muktzah','מוקצה','המוקצה'], 'hot-water-shabbat':['hot water on shabbat','heating water on shabbos','heating water on shabbat','hot water on shabbos','hot water on shabbat','חימום מים בשבת','מים חמים בשבת'], 'kiddush':['kiddush','קידוש','דיני קידוש','הלכות קידוש'], 'eruv':['eruv','eiruv','eruvin','עירובין','עירוב'], 'halakha':['halacha','halakha','halacha books','halacha seforim','jewish law','הלכה','הלכות'],
    'pesach':['pesach','passover','chametz','פסח','חמץ'], 'haggadah':['haggadah','haggada','passover seder','הגדה','הגדה של פסח'],
    'purim':['purim','megillat esther','megillas esther','פורים','מגילת אסתר'], 'shavuot':['shavuot','shavuos','shavuoth','חג השבועות'],
    'chanukah':['chanukah','hanukkah','chanuka','hanuka','חנוכה'], 'sukkot':['sukkot','succot','sukkos','lulav','four species','סוכות','ארבעת המינים'],
    'rosh-hashanah':['rosh hashanah','rosh hashana','ראש השנה'], 'yom-kippur':['yom kippur','יום כיפור','יום הכיפורים'],
    'high-holidays':['high holidays','high holy days','yamim noraim','ימים נוראים'], 'holidays':['jewish holidays','festivals','yamim tovim','חגים','מועדים'],
    'prayer':['prayer','tefillah','tefila','davening','daven','תפילה','תפלה','תפילות'], 'liturgy':['siddur','machzor','prayer books','סידור','מחזור'],
    'blessings':['blessings','brachos','brachot','berakhot over food','food blessings','ברכת הנהנין','הלכות ברכות','ברכות הנהנין'],
    'mitzvot':['mitzvot','mitzvos','commandments','613 mitzvot','תריג מצוות','מצוות'],
    'agriculture':['agricultural mitzvot','mitzvot of the land','laws of tithes','מצוות התלויות בארץ','תרומות ומעשרות','מצוות הארץ'], 'shemittah':['shemittah','shmita','shemita','sabbatical year','שמיטה','השמיטה'],
    'charity':['charity','tzedakah','maaser kesafim','צדקה','מעשר כספים'], 'ribbit':['ribbit','ribis','interest on loans','usury','ריבית','רבית'],
    'civil-law':['jewish civil law','business halacha','monetary law','choshen mishpat','property law','חושן משפט','דיני ממונות','דיני ממון','משפט עברי'],
    'temple':['beit hamikdash','beis hamikdash','temple service','korbanot','korbanos','korbanot laws','בית המקדש','קורבנות','קרבנות'],
    'medical-halakha':['medical halacha','medical ethics','jewish medical ethics','medical halakha','הלכה ורפואה','רפואה והלכה'], 'mourning':['aveilut','aveilus','jewish mourning','mourning','אבלות','אבילות'],
    'family-purity':['family purity','taharat hamishpacha','niddah','nidda','mikveh','mikvah','טהרת המשפחה','טהרת הבית','נידה','נדה','מקווה','מקוואות'],
    'kashrut':['kashrut','kashrus','kosher','kashruth','kosher kitchen','keeping kosher','כשרות','איסור והיתר','הכשרת כלים','הגעלת כלים'],
    'stam':['stam','safrut','writing a torah scroll','ספרי סתם','סופרות','כתיבת ספר תורה'], 'tefillin':['tefillin','tefilin','תפילין'], 'mezuzah':['mezuzah','mezuza','mezuzot','מזוזה','מזוזות'],
    'tzitzit':['tzitzit','tzitzis','tekhelet','techeiles','ציצית','תכלת'], 'brit-milah':['brit milah','bris milah','ברית מילה'], 'pidyon-haben':['pidyon haben','פדיון הבן'],
    'honoring-parents':['honoring parents','kibbud av vaem','kibud av vaem','כיבוד אב ואם'],
    'minhag':['minhag','minhagim','jewish customs','מנהגים','מנהגי ישראל'],
    'mussar':['mussar','musar','character development','מוסר','ספרי מוסר','תיקון המידות'], 'thought':['jewish thought','jewish philosophy','hashkafa','מחשבת ישראל','השקפה'],
    'chasidut':['chassidus','hasidut','hasidic thought','חסידות'], 'kabbalah':['kabbalah','jewish mysticism','קבלה'], 'teshuva':['repentance','doing teshuva','ימי תשובה','חזרה בתשובה'],
    'bible-text':['masorah','masora','masoretic text','torah text variants','masoretic notes','מסורה','נוסח המקרא','ניקוד המקרא'], 'talmud-study-method':['pilpul','lamdus','lomdus','talmudic reasoning','פלפול','למדנות'], 'vows':['laws of vows','laws of oaths','halacha of vows','הלכות נדרים','דיני נדרים','נדרים ושבועות'], 'marriage-law':['marriage law','jewish marriage law','even haezer','אבן העזר','הלכות קידושין','דיני קידושין'], 'derashot':['sermons','derashot','droshos','דרשות'], 'history':['jewish history','תולדות עם ישראל'], 'biography':['biography','ביוגרפיה'], 'reference':['encyclopedia','אנציקלופדיה'],
  };
  const tract = {
    'berakhot':['berakhot','brachot','brachos','berachos','berachot','berachoth','ברכות'], 'shabbat':['shabbat','shabbos','שבת'],'pesachim':['pesachim','פסחים'], 'eruvin':['eruvin','עירובין'], 'yoma':['yoma','יומא'],
    'rosh-hashana':['rosh hashanah','rosh hashana','ראש השנה'], 'sukkah':['sukkah','סוכה'], 'beitzah':['beitzah','beitsa','ביצה'], 'taanit':['taanit','taanis','תענית'], 'megillah':['megillah','megilla','מגילה'], 'moed-katan':['moed katan','מועד קטן'], 'chagigah':['chagigah','חגיגה'],
    'yevamot':['yevamot','yevamos','יבמות'], 'ketubot':['ketubot','kesubos','כתובות'],'nedarim':['nedarim','נדרים'],'nazir':['nazir','נזיר'],'sotah':['sotah','סוטה'],'gittin':['gittin','gitin','גיטין'],'kiddushin':['kiddushin','kidushin','קידושין'],
    'bava-kamma':['bava kamma','baba kama','bava kama','בבא קמא'],'bava-metzia':['bava metzia','bava metsia','baba metzia','בבא מציעא'],'bava-batra':['bava batra','bava basra','baba batra','בבא בתרא'],'sanhedrin':['sanhedrin','סנהדרין'],'makkot':['makkot','makos','מכות'],'shevuot':['shevuot','shevuos','שבועות'],'avodah-zarah':['avodah zarah','avoda zara','עבודה זרה'],'horayot':['horayot','הוריות'],
    'zevachim':['zevachim','זבחים'],'menachot':['menachot','menachos','מנחות'],'chullin':['chullin','chulin','חולין'],'bekhorot':['bekhorot','bechoros','בכורות'],'arakhin':['arakhin','arochin','ערכין'],'temurah':['temurah','תמורה'],'keritot':['keritot','kerisos','כריתות'],'meilah':['meilah','מעילה'],'niddah':['niddah','nida','נדה','נידה'],'sheviit':['sheviit','שביעית']
  };
  const pentateuch = {'genesis':['genesis','bereishis','bereishit','bereshit','בראשית'], 'exodus':['exodus','shemot','shemos','שמות'], 'leviticus':['leviticus','vayikra','ויקרא'], 'numbers':['numbers','bamidbar','bemidbar','במדבר'], 'deuteronomy':['deuteronomy','devarim','devarims','דברים']};
  function intent(query) {
    const q=norm(query); if(!q) return null;
    const words=q.split(' '); const c=matches(q,commentators),g=matches(q,gemara),h=matches(q,chumash),m=matches(q,mishnah);
    const work=Object.entries(tract).find(([k,a])=>matches(q,a) && (g||matches(q,['masechet','maseches','tractate','מסכת','למסכת','במסכת'])||(!h&&c&&a.some(x=>!['ראש השנה','שבת','שבועות','מגילה','סוכה','ברכות','תענית','ביצה','niddah','נידה','נדה'].includes(x)&&includes(q,norm(x))))));
    const pent=Object.entries(pentateuch).find(([k,a])=>matches(q,a));
    if(c && matches(q,['mishneh torah','mishne torah','rambam','maimonides','משנה תורה','רמבם','הרמבם']))return {tag:'rambam-commentary',explicit:true};
    if(c && g && h) return null; // Two separate corpora cannot be joined safely from an ambiguous phrase.
    if((c||matches(q,['books on','study','ספרים על','לימוד']))&&(g||work)) return {tag:c?'gemara-commentary':'gemara',narrow:work?'tractate:'+work[0]:null,explicit:true};
    if(c && (h||pent)) return {tag:'chumash-commentary',narrow:pent?'torah-book:'+pent[0]:null,explicit:true};
    if(c && m) return {tag:'mishnah-commentary',explicit:true};
    if(c && matches(q,tanakh)) return {tag:'tanakh-commentary',explicit:true};
    if((words.length===1||matches(q,['books about','books on','seforim on','sefarim on','looking for','i want','study','ספרים על','ספרים בנושא','ספר על','לימוד','מה ללמוד','בנושא'])) && (g||h||m) && !work) return {tag:g?'gemara':h?'chumash':'mishnah',explicit:words.length>1};
    const k=Object.entries(aliases).flatMap(([k,v])=>v.map(a=>[k,norm(a)])).filter(([,a])=>includes(q,a)).sort((a,b)=>b[1].length-a[1].length)[0];
    if(!k)return null;
    const generic=/\b(?:on|about|study|learn|books?|sefarim|seforim|jewish|laws?|halacha|halakha)\b/.test(q)||matches(q,['ספרים','ספר','לימוד','הלכות','דיני','בנושא','על']);
    const specific=q===k[1]||k[1].includes(' ');
    return !generic&&!specific?null:{tag:k[0],explicit:generic&&!(q===k[1]&&words.length===1)};
  }
  function evidence(b,want){
    if(!want||b.library!=='עברית (303)'||b.hidden===true)return 0;
    const cell=window.KioskHebrewSubjectData?.[b.row]; if(!cell)return 0;
    const [id,tags]=cell;
    if(id[0]!==b.title||id[1]!==String(b.author??'')||String(id[2])!==String(b.location??'')||id[3]!==String(b.metadata??''))return 0;
    const v=tags[want.tag]; if(!v||want.narrow&&!tags[want.narrow])return 0;
    return v;
  }
  window.KioskHebrewSubjects=Object.freeze({intent,evidence});
})();
