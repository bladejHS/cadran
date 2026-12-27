/* The guides: the way up in one part of life, in steps, each one with the sign that it is time for the next. Only what
   the studies say is told as found; what is a habit of practice is said to be one. */
import type { Area } from './types.ts';

export interface Stage { name: string; what: string[]; next: string }
export interface Guide {
  id: string; title: string; line: string; area: Area;
  stages: Stage[];
  /** What does not fit a step. */
  notes?: string[];
  sources: [string, string][];
  /** Goals of the library that follow it. */
  goals: string[];
  duty?: boolean;
}

export const GUIDES: Guide[] = [
  {
    id: 'obicei', title: 'Cum crește un obicei', area: 4, goals: ['casa'],
    line: 'De la varianta scurtă la ceva ce faci fără să te gândești, în vreo două luni.',
    stages: [
      { name: 'Pornire', what: ['Alege o variantă atât de mică încât să nu o poți refuza.', 'Leagă-o de ceva ce faci deja, la aceeași oră și în același loc.'], next: 'Mai departe după două săptămâni în care l-ai făcut aproape zilnic.' },
      { name: 'Ritm', what: ['În zilele bune îl faci întreg, în cele grele varianta scurtă.', 'O zi ratată nu strică nimic. Două la rând încep să se simtă.'], next: 'Mai departe când ții șase zile din șapte.' },
      { name: 'Creștere', what: ['Urci ținta cu un pas mic: cinci minute sau 1.000 de pași.', 'Dacă ratezi mai mult de jumătate din zile, cobori înapoi un pas.'], next: 'Mai departe când ținta nouă iese de la sine.' },
      { name: 'Automat', what: ['Îl faci fără să te gândești. Durează în medie cam 66 de zile, dar la unii oameni 18, la alții peste 200.', 'E loc pentru următorul obicei.'], next: '' },
    ],
    notes: ['Aplicația îți arată treapta fiecărui obicei, din bifele tale, în fișa lui.'],
    sources: [
      ['Lally și colab., European Journal of Social Psychology, 2010', 'https://doi.org/10.1002/ejsp.674'],
      ['Gardner și colab., British Journal of General Practice, 2012', 'https://doi.org/10.3399/bjgp12X659466'],
      ['Singh și colab., Healthcare, 2024', 'https://pubmed.ncbi.nlm.nih.gov/39685110/'],
    ],
  },
  {
    id: 'obiective', title: 'Obiective care se țin', area: 0, goals: ['proiect'],
    line: 'Cum alegi un obiectiv, cum îl împarți și cum îl duci la capăt.',
    stages: [
      { name: 'Alege', what: ['Un obiectiv precis și greu, nu „fac cât pot”.', 'Scrie într-o propoziție de ce contează pentru tine.'], next: 'Mai departe când știi cum arată „gata”.' },
      { name: 'Împarte', what: ['Pași de una sau două săptămâni, fiecare cu data lui.', 'Pentru fiecare pas, primul lucru de zece minute.'], next: 'Mai departe când primul pas are o zi în plan.' },
      { name: 'Pregătește obstacolele', what: ['Gândește-te la cel mai bun rezultat, apoi la ce din tine te-ar putea opri.', 'Scrie un plan: „dacă apare obstacolul, atunci fac...”. Unealta WOOP te duce prin toți pașii.'], next: 'Mai departe când ai cel puțin un plan dacă–atunci.' },
      { name: 'Urmărește', what: ['Notează progresul în fiecare săptămână, nu doar în minte.', 'Duminica: ce a mers, ce schimbi, care e următorul pas.'], next: '' },
    ],
    sources: [
      ['Locke și Latham, American Psychologist, 2002', 'https://doi.org/10.1037/0003-066X.57.9.705'],
      ['Gollwitzer și Sheeran, Advances in Experimental Social Psychology, 2006', 'https://doi.org/10.1016/S0065-2601(06)38002-1'],
      ['Oettingen, European Review of Social Psychology, 2012', 'https://doi.org/10.1080/10463283.2011.643698'],
      ['Harkin și colab., Psychological Bulletin, 2016', 'https://doi.org/10.1037/bul0000025'],
    ],
  },
  {
    id: 'saptamana', title: 'Săptămâna planificată', area: 0, goals: ['proiect'],
    line: 'Un ritual de duminică, trei lucruri pe zi și o seară care închide ziua.',
    stages: [
      { name: 'Duminica', what: ['Te uiți la bilanțul săptămânii trecute: ce a mers și ce schimbi.', 'Pui turele, apoi lucrurile care contează în săptămâna care vine.'], next: 'Mai departe după două duminici la rând.' },
      { name: 'Cele trei', what: ['Dimineața alegi cel mult trei lucruri importante. Dacă doar ele ies, ziua e bună.'], next: 'Mai departe când alegi cele trei aproape zilnic.' },
      { name: 'Matricea', what: ['Ne repezim la ce e urgent chiar când importantul aduce mai mult.', 'Trece lista prin matricea urgent și important: ce faci acum, ce planifici, ce scurtezi, la ce renunți.'], next: 'Mai departe când lista nu mai crește de la o săptămână la alta.' },
      { name: 'Seara', what: ['Scrii ce a rămas și ce faci mâine. Un plan scris pentru ce nu e gata îți eliberează mintea și te ajută să adormi.'], next: '' },
    ],
    sources: [
      ['Harkin și colab., Psychological Bulletin, 2016', 'https://doi.org/10.1037/bul0000025'],
      ['Zhu și colab., Journal of Consumer Research, 2018', 'https://doi.org/10.1093/jcr/ucy008'],
      ['Masicampo și Baumeister, Journal of Personality and Social Psychology, 2011', 'https://doi.org/10.1037/a0024192'],
      ['Scullin și colab., Journal of Experimental Psychology: General, 2018', 'https://pubmed.ncbi.nlm.nih.gov/29058942/'],
    ],
  },
  {
    id: 'concentrare', title: 'Concentrarea, de la 10 la 90 de minute', area: 0, goals: ['concentrare', 'telefon'],
    line: 'Reprize tot mai lungi, cu telefonul departe și gândurile parcate.',
    stages: [
      { name: 'Zece minute', what: ['Telefonul întors sau în altă cameră.', 'Un singur lucru, ales înainte să pornești cronograful.'], next: 'Mai departe după o săptămână în care nu te-ai ridicat din repriză.' },
      { name: 'Douăzeci și cinci', what: ['Gândurile care te întrerup le scrii în aplicație și le citești după.', 'Mesajele, doar la orele alese.'], next: 'Mai departe când reprizele de 25 de minute ies aproape zilnic.' },
      { name: 'Cincizeci', what: ['O pauză de zece minute între reprize, departe de ecran.', 'Când te oprești, scrii unde ai rămas: te întorci mai ușor.'], next: 'Mai departe când ții două reprize de 50 într-o zi.' },
      { name: 'Nouăzeci', what: ['Treaba cea mai grea, în orele tale bune: aplicația le găsește din reprizele tale.', 'Lucrurile durează mai mult decât credem, așa că le lași loc în plan.'], next: '' },
    ],
    sources: [
      ['Castelo și colab., PNAS Nexus, 2025', 'https://academic.oup.com/pnasnexus/article/4/2/pgaf017/8016017'],
      ['Kushlev și Dunn, Computers in Human Behavior, 2015', 'https://doi.org/10.1016/j.chb.2014.11.005'],
      ['Leroy și Glomb, Organization Science, 2018', 'https://doi.org/10.1287/orsc.2017.1184'],
      ['Buehler și colab., Journal of Personality and Social Psychology, 1994', 'https://doi.org/10.1037/0022-3514.67.3.366'],
    ],
  },
  {
    id: 'invatat', title: 'Învățatul care rămâne', area: 4, goals: ['abilitate', 'limba', 'carti'],
    line: 'Întrebări în loc de recitit, repetări la distanță, apoi folosit.',
    stages: [
      { name: 'Întrebări', what: ['După fiecare pagină, închizi cartea și spui ce ai reținut. Abia apoi verifici.'], next: 'Mai departe când o faci la fiecare repriză.' },
      { name: 'La distanță', what: ['Aceeași temă peste o zi, peste câteva zile, apoi peste o săptămână.', 'Cu cât vrei să ții minte mai mult, cu atât lași pauze mai lungi.'], next: 'Mai departe când ai un calendar de repetări.' },
      { name: 'Folosit', what: ['Un proiect mic în care aplici ce ai învățat.', 'Explici altcuiva, cu cuvintele tale.'], next: '' },
    ],
    notes: ['Recititul și sublinierea au ieșit printre cele mai puțin folositoare metode.'],
    sources: [
      ['Rowland, Psychological Bulletin, 2014', 'https://pubmed.ncbi.nlm.nih.gov/25150680/'],
      ['Cepeda și colab., Psychological Bulletin, 2006', 'https://doi.org/10.1037/0033-2909.132.3.354'],
      ['Dunlosky și colab., Psychological Science in the Public Interest, 2013', 'https://doi.org/10.1177/1529100612453266'],
    ],
  },
  {
    id: 'somn', title: 'Somnul regulat', area: 5, goals: ['somn'],
    line: 'Întâi ora de trezire, apoi seara, apoi orele de somn.',
    stages: [
      { name: 'Ora de trezire', what: ['Aceeași oră în fiecare zi, cu cel mult o jumătate de oră abatere, și în weekend.', 'Zece minute de lumină afară, în prima oră.'], next: 'Mai departe după două săptămâni la aceeași oră.' },
      { name: 'Seara', what: ['Ultima cafea cu nouă ore înainte de somn.', 'Lumini mici și calde în ultimele două ore, telefonul departe de pat.'], next: 'Mai departe când seara îți iese aproape zilnic.' },
      { name: 'Orele', what: ['Cel puțin șapte ore de somn, cu regularitate.', 'Ora de culcare iese din ora de trezire și din cât dormi.'], next: '' },
    ],
    sources: [
      ['Windred și colab., Sleep, 2024', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10782501/'],
      ['Watson și colab., Journal of Clinical Sleep Medicine, 2015', 'https://doi.org/10.5664/jcsm.4758'],
      ['Gardiner și colab., Sleep Medicine Reviews, 2023', 'https://pubmed.ncbi.nlm.nih.gov/36870101/'],
      ['Phillips și colab., PNAS, 2019', 'https://doi.org/10.1073/pnas.1901824116'],
      ['Dautovich și colab., Sleep Health, 2019', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6814154/'],
    ],
  },
  {
    id: 'ture', title: 'Somnul pe ture', area: 5, goals: ['ture'], duty: true,
    line: 'Ce faci înaintea nopții, în tură, după ea și când te întorci la zi.',
    stages: [
      { name: 'Înaintea primei nopți', what: ['Un pui de somn de o oră și jumătate după-amiaza, cu 15 minute să te dezmeticești.'], next: '' },
      { name: 'În tură', what: ['Cafeaua la începutul turei, nu în a doua jumătate.', 'Lumină puternică la lucru, cât se poate.'], next: '' },
      { name: 'După tură', what: ['Ochelari de soare pe drum, numai dacă nu conduci tu.', 'Camera întunecată, răcoroasă și liniștită, telefonul pe mut.'], next: '' },
      { name: 'Înapoi la zi', what: ['După ultima noapte dormi ceva mai puțin dimineața, ca seara să adormi la timp.'], next: '' },
    ],
    notes: ['Pentru ture care se schimbă repede sunt puține studii: păstrează ce merge la tine.'],
    sources: [
      ['NIOSH, cursul despre munca în ture', 'https://www.cdc.gov/niosh/work-hour-training-for-nurses/longhours/mod9/05.html'],
      ['NIOSH, puiul de somn înaintea nopții', 'https://www.cdc.gov/niosh/work-hour-training-for-nurses/longhours/mod7/06.html'],
      ['Kalkanis și colab., Frontiers in Neurology, 2023', 'https://www.frontiersin.org/journals/neurology/articles/10.3389/fneur.2023.1270043/full'],
    ],
  },
  {
    id: 'liniste', title: 'Liniștea minții', area: 4, goals: ['liniste'],
    line: 'Respirație, meditație, scris și recunoștință, adăugate una câte una.',
    stages: [
      { name: 'Respirație', what: ['Cinci minute pe zi: două inspirații scurte pe nas, apoi un expir lung pe gură.'], next: 'Mai departe după o săptămână.' },
      { name: 'Meditație', what: ['Câteva minute în care observi respirația și aduci mintea înapoi când pleacă.'], next: 'Mai departe când ajungi la zece minute.' },
      { name: 'Scris', what: ['De trei ori pe săptămână, un sfert de oră despre ce gândești și simți cu adevărat.'], next: 'Mai departe după trei săptămâni.' },
      { name: 'Recunoștință', what: ['Seara, trei lucruri bune și de ce s-au întâmplat.'], next: '' },
    ],
    sources: [
      ['Balban și colab., Cell Reports Medicine, 2023', 'https://pubmed.ncbi.nlm.nih.gov/36630953/'],
      ['Goyal și colab., JAMA Internal Medicine, 2014', 'https://doi.org/10.1001/jamainternmed.2013.13018'],
      ['Frattaroli, Psychological Bulletin, 2006', 'https://doi.org/10.1037/0033-2909.132.6.823'],
      ['Emmons și McCullough, Journal of Personality and Social Psychology, 2003', 'https://doi.org/10.1037/0022-3514.84.2.377'],
    ],
  },
  {
    id: 'oameni', title: 'Oamenii din viața ta', area: 3, goals: ['oameni'],
    line: 'O listă scurtă, un ritm de contact, întâlniri și fapte bune.',
    stages: [
      { name: 'Lista', what: ['Cinci oameni la care ții și pe care îi vezi prea rar.'], next: 'Mai departe când ai scris lista.' },
      { name: 'Ritm', what: ['Un telefon sau un mesaj cu o întrebare anume, de trei ori pe săptămână.'], next: 'Mai departe după trei săptămâni.' },
      { name: 'Față în față', what: ['O întâlnire pe lună cu fiecare: o plimbare, o cafea, o masă.'], next: 'Mai departe când ai o întâlnire în plan.' },
      { name: 'Fapte bune', what: ['Ceva bun pentru cineva, fără să ți se ceară. Te face să te simți mai bine și pe tine.'], next: '' },
    ],
    sources: [
      ['Holt-Lunstad și colab., PLOS Medicine, 2010', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2910600/'],
      ['Curry și colab., Journal of Experimental Social Psychology, 2018', 'https://doi.org/10.1016/j.jesp.2018.02.014'],
    ],
  },
  {
    id: 'bani', title: 'Banii, pe trepte', area: 2, goals: ['buget', 'fond'],
    line: 'Vezi unde se duc, verifici săptămânal, pui deoparte singur.',
    stages: [
      { name: 'Vezi', what: ['O lună în care notezi fiecare cheltuială.', 'La sfârșit le împarți pe categorii.'], next: 'Mai departe după prima lună notată.' },
      { name: 'Verifică', what: ['Zece minute în fiecare duminică: ce a intrat, ce a ieșit, ce a rămas.', 'Un memento regulat a crescut economiile clienților unor bănci.'], next: 'Mai departe după patru duminici la rând.' },
      { name: 'Automat', what: ['Un transfer care pleacă singur în ziua salariului, într-un cont separat.', 'Ce se întâmplă de la sine se ține mult mai ușor decât ce trebuie hotărât de fiecare dată.'], next: 'Mai departe când transferul merge de trei luni.' },
      { name: 'Fondul', what: ['Întâi suma pentru o lună de cheltuieli, apoi pentru trei. E o regulă des folosită, nu rezultatul unui studiu.'], next: '' },
    ],
    notes: ['Aici nu sunt sfaturi de investiții, doar ordinea de bază.'],
    sources: [
      ['Karlan și colab., Management Science, 2016', 'https://www.nber.org/papers/w16205'],
      ['Thaler și Benartzi, Journal of Political Economy, 2004', 'https://doi.org/10.1086/380085'],
    ],
  },
  {
    id: 'renunt', title: 'Cum renunți la ceva', area: 1, goals: ['fumat', 'alcool', 'mancare', 'telefon'],
    line: 'O zi aleasă, un mediu schimbat, un plan pentru poftă, o întoarcere după alunecare.',
    stages: [
      { name: 'Ziua', what: ['Alegi o zi din următoarele două săptămâni și o scrii în plan.'], next: 'Mai departe când ziua e pusă.' },
      { name: 'Mediul', what: ['Scoți din casă, din geantă sau de pe primul ecran ce te tentează.'], next: 'Mai departe în ziua aleasă.' },
      { name: 'Poftele', what: ['Pentru fiecare situație grea, un plan: „dacă îmi vine la cafea, atunci beau un pahar cu apă și ies cinci minute”.', 'Planurile de felul acesta au ajutat mult oamenii să facă ce și-au propus.'], next: 'Mai departe după prima săptămână.' },
      { name: 'Alunecarea', what: ['O zi scăpată nu șterge ce ai construit. A doua zi o iei de unde ai rămas.'], next: '' },
    ],
    notes: ['La fumat, medicul de familie îți poate da tratamente care te ajută să te lași.'],
    sources: [
      ['Gollwitzer și Sheeran, Advances in Experimental Social Psychology, 2006', 'https://doi.org/10.1016/S0065-2601(06)38002-1'],
      ['Jha și colab., The New England Journal of Medicine, 2013', 'https://www.eurekalert.org/news-releases/773723'],
      ['Imamura și colab., BMJ, 2015', 'https://doi.org/10.1136/bmj.h3576'],
    ],
  },
  {
    id: 'miscare', title: 'Mișcarea de zi cu zi', area: 1, goals: ['pasi', 'antrenament'],
    line: 'Mers după masă, pași tot mai mulți, forță de trei ori pe săptămână, natură.',
    stages: [
      { name: 'După masă', what: ['Zece minute de mers ușor după masa principală.'], next: 'Mai departe după două săptămâni.' },
      { name: 'Pașii', what: ['De la media ta de acum, cu câte 1.000 în plus la două săptămâni, până pe la 7.000–8.000.'], next: 'Mai departe când ții ținta patru săptămâni.' },
      { name: 'Forța', what: ['Trei antrenamente pe săptămână. Programul rămâne în aplicația ta de antrenament; aici doar le bifezi.'], next: 'Mai departe după patru săptămâni la rând.' },
      { name: 'Natura', what: ['Cel puțin două ore pe săptămână în parc sau în pădure, oricum le împarți.'], next: '' },
    ],
    sources: [
      ['Buffey și colab., Sports Medicine, 2022', 'https://pubmed.ncbi.nlm.nih.gov/35147898/'],
      ['Ding și colab., The Lancet Public Health, 2025', 'https://pubmed.ncbi.nlm.nih.gov/40713949/'],
      ['Momma și colab., British Journal of Sports Medicine, 2022', 'https://pubmed.ncbi.nlm.nih.gov/35228201/'],
      ['White și colab., Scientific Reports, 2019', 'https://www.nature.com/articles/s41598-019-44097-3'],
    ],
  },
];
export const guideOf = (id: string | null) => GUIDES.find((g) => g.id === id);
