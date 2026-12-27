/* The habits worth having, chosen by what the studies found and not by how often they are talked about. Each one says
   how strong its proof is, and what the study really saw. */
import type { DayKey } from './time.ts';
import type { Aim, Area, Habit, Kind, Moment, Rhythm } from './types.ts';

/** 3: many studies agree, experiments among them. 2: a large study or a good trial. 1: a small or a single one. 0: none that is good. */
export type Proof = 0 | 1 | 2 | 3;
export const PROOFS = ['Fără dovezi bune', 'Dovezi puține', 'Dovezi bune', 'Dovezi tari'] as const;

export interface Seed {
  id: string; name: string; area: Area; kind: Kind; unit?: string;
  /** The target it begins with, how it grows and where it stops. */
  start: number; step?: number; top?: number;
  small: string; cue: string; moment: Moment; rhythm: Rhythm; avoid?: boolean;
  /** Minutes before going to sleep, when the hour is counted back from it. */
  ahead?: number;
  line: string; why: string; proof: Proof; source: string; link: string; how: string[];
  aims: Aim[];
  /** Where the app can tick it by itself. */
  self?: 'wake' | 'focus' | 'close' | 'breath' | 'journal';
  /** What is said differently to someone who works in shifts. */
  duty?: Partial<Pick<Seed, 'line' | 'why' | 'how'>>;
}
const DAILY: Rhythm = { type: 'daily' };

export const CATALOGUE: Seed[] = [
  {
    id: 'somn', name: 'Trezire la ora ta', area: 5, kind: 'check', start: 1, small: 'Te ridici la cel mult o oră de ora ta', cue: 'Când sună alarma', moment: 'wake', rhythm: DAILY, self: 'wake',
    line: 'Aceeași oră în fiecare zi, cu cel mult 30 de minute abatere.',
    why: 'La 60.977 de oameni urmăriți cu brățara, cei cu somnul cel mai regulat au avut un risc de deces cu 20–48% mai mic decât cei cu somnul cel mai haotic. Regularitatea a prezis mai bine riscul decât numărul de ore.',
    proof: 2, source: 'Windred și colab., Sleep, 2024', link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10782501/',
    how: ['Alegi o singură oră, bună și în weekend.', 'Dimineața confirmi când te-ai trezit, iar bifa se pune singură.'], aims: ['energie', 'corp', 'minte'],
    duty: {
      line: 'Ora iese din tură. O ții cu cel mult 30 de minute abatere.',
      why: 'La 60.977 de oameni urmăriți cu brățara, cei cu somnul cel mai regulat au avut un risc de deces cu 20–48% mai mic decât cei cu somnul cel mai haotic. În trei schimburi ora nu poate fi mereu aceeași, dar poate fi aceeași la fiecare fel de tură.',
      how: ['Aplicația calculează ora din tura ta, din drum și din cât dormi.', 'La trezire confirmi ora, iar bifa se pune singură.', 'După noapte, camera cât mai întunecată și mai răcoroasă, cu telefonul pe mut.'],
    },
  },
  {
    id: 'pasi', name: 'Pași', area: 1, kind: 'count', unit: 'pași', start: 5000, step: 1000, top: 8000, small: 'Zece minute de mers, dintr-o bucată', cue: 'După fiecare masă, zece minute afară', moment: 'evening', rhythm: DAILY,
    line: 'Pornește de unde ești și urcă cu câte 1.000.',
    why: '7.000 de pași pe zi, față de 2.000, merg împreună cu un risc de deces cu 47% mai mic. Cel mai mult câștigi până pe la 5.000–7.000; nu ai nevoie de 10.000.',
    proof: 2, source: 'Ding și colab., The Lancet Public Health, 2025', link: 'https://pubmed.ncbi.nlm.nih.gov/40713949/',
    how: ['Numărul îl găsești în aplicația Sănătate a telefonului.', 'Când îi faci șase zile din șapte, aplicația îți propune cu 1.000 mai mult.'], aims: ['corp', 'energie'],
  },
  {
    id: 'focus', name: 'Concentrare', area: 0, kind: 'time', unit: 'min', start: 30, step: 15, top: 90, small: 'Zece minute, cu telefonul întors', cue: 'Înainte de mesaje și de rețele', moment: 'morning', rhythm: DAILY, self: 'focus',
    line: 'Un singur lucru, fără telefon, în fiecare zi.',
    why: 'Într-un experiment, două săptămâni fără internet pe telefon au crescut atenția susținută și starea de bine. Timpul petrecut pe telefon a scăzut de la 314 la 161 de minute pe zi.',
    proof: 2, source: 'Castelo și colab., PNAS Nexus, 2025', link: 'https://academic.oup.com/pnasnexus/article/4/2/pgaf017/8016017',
    how: ['Pornești cronograful din pagina Focus, iar minutele se adună singure.', 'Gândurile care te întrerup le parchezi acolo și le citești după.'], aims: ['minte', 'timp'],
  },
  {
    id: 'inchide', name: 'Închide ziua', area: 0, kind: 'check', start: 1, small: 'Scrie un singur lucru pentru mâine', cue: 'După ce pui telefonul la încărcat', moment: 'bed', rhythm: DAILY, self: 'close',
    line: 'Două minute seara: ce a fost bine și cele trei lucruri de mâine.',
    why: 'Tinerii care și-au scris înainte de culcare ce au de făcut au adormit cu vreo nouă minute mai repede decât cei care au scris ce terminaseră. Cu cât lista era mai precisă, cu atât mai repede.',
    proof: 1, source: 'Scullin și colab., Journal of Experimental Psychology: General, 2018', link: 'https://pubmed.ncbi.nlm.nih.gov/29058942/',
    how: ['Apeși pe „Închide ziua” de pe prima pagină sau pe rândul de seară.', 'Ce alegi pentru mâine te așteaptă dimineața pe prima pagină.'], aims: ['timp', 'liniste', 'minte'],
  },
  {
    id: 'antrenament', name: 'Antrenament', area: 1, kind: 'check', start: 1, small: 'Zece minute, o serie din fiecare', cue: 'Cu geanta pregătită de seara', moment: 'afternoon', rhythm: { type: 'week', times: 3 },
    line: 'Exerciții de forță, de trei ori pe săptămână.',
    why: 'Exercițiile de forță merg împreună cu un risc cu 10–17% mai mic de deces, boli de inimă, cancer și diabet. Cel mai mare câștig apare pe la 30–60 de minute pe săptămână.',
    proof: 2, source: 'Momma și colab., British Journal of Sports Medicine, 2022', link: 'https://pubmed.ncbi.nlm.nih.gov/35228201/',
    how: ['Programul de sală rămâne în aplicația ta de antrenament; aici bifezi doar că l-ai făcut.', 'Dacă rămân mai puține zile decât antrenamente, te anunț.'], aims: ['corp', 'energie'],
  },
  {
    id: 'telefon', name: 'Telefonul departe de pat', area: 5, kind: 'check', start: 1, small: 'Fără telefon în ultimele zece minute', cue: 'După ce ai pus alarma', moment: 'bed', rhythm: DAILY,
    line: 'Cu 30 de minute înainte de somn, la încărcat în altă parte.',
    why: 'Studenții care au renunțat la telefon cu 30 de minute înainte de culcare, timp de patru săptămâni, au adormit mai repede, au dormit mai mult și au avut o memorie de lucru mai bună.',
    proof: 1, source: 'He și colab., PLOS ONE, 2020', link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7010281/',
    how: ['Lasă încărcătorul în altă cameră.', 'Dacă îl folosești ca alarmă, pune-l la trei pași de pat.'], aims: ['energie', 'liniste', 'minte'],
  },
  {
    id: 'cafea', name: 'Ultima cafea la timp', area: 5, kind: 'check', start: 1, small: 'O jumătate de cafea în loc de una', cue: 'De la ora asta, doar fără cofeină', moment: 'noon', ahead: 540, rhythm: DAILY, avoid: true,
    line: 'Cu nouă ore înainte de somn, apoi nimic cu cofeină.',
    why: 'În 24 de studii, cofeina a scurtat somnul cu 45 de minute, în medie. Din ele iese că o cafea ar trebui băută cu aproape nouă ore înainte de culcare.',
    proof: 3, source: 'Gardiner și colab., Sleep Medicine Reviews, 2023', link: 'https://pubmed.ncbi.nlm.nih.gov/36870101/',
    how: ['Se numără și energizantele, ceaiul negru și cola.', 'Suplimentele dinaintea antrenamentului au de două ori mai multă cofeină și cer și mai mult timp.', 'O ceașcă mică poate să nu te deranjeze nici mai târziu: uită-te la cum dormi tu.'], aims: ['energie'],
    duty: { line: 'Cu nouă ore înainte de somn. Ora se mută singură după tură.', how: ['În tura de noapte ora cade la începutul ei: atunci ajută cel mai mult, iar dimineața poți adormi.', 'Se numără și energizantele, ceaiul negru și cola.', 'O ceașcă mică poate să nu te deranjeze nici mai târziu: uită-te la cum dormi tu.'] },
  },
  {
    id: 'invatat', name: 'Învățat din memorie', area: 4, kind: 'time', unit: 'min', start: 20, step: 5, top: 45, small: 'Cinci întrebări, cu cartea închisă', cue: 'După cafea', moment: 'morning', rhythm: DAILY, self: 'focus',
    line: 'Te întrebi singur, apoi verifici. Nu recitești.',
    why: 'Cine își pune întrebări în loc să recitească ține minte mai mult: în 61 de studii, diferența a fost în medie de o jumătate de abatere standard. E una dintre cele mai sigure metode de învățat.',
    proof: 3, source: 'Rowland, Psychological Bulletin, 2014', link: 'https://pubmed.ncbi.nlm.nih.gov/25150680/',
    how: ['Citești o pagină, închizi cartea și spui ce ai reținut.', 'Repeți aceeași temă peste o zi, apoi peste o săptămână.'], aims: ['minte', 'timp'],
  },
  {
    id: 'lumina', name: 'Lumină la trezire', area: 5, kind: 'time', unit: 'min', start: 10, step: 5, top: 20, small: 'Două minute la geamul deschis', cue: 'Cu prima cafea sau primul pahar cu apă', moment: 'wake', rhythm: DAILY,
    line: 'Zece minute afară, în prima oră după trezire.',
    why: 'O sinteză a studiilor pe adulți sănătoși leagă lumina puternică de dimineață de un somn mai bun și mai devreme seara.',
    proof: 2, source: 'Dautovich și colab., Sleep Health, 2019', link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6814154/',
    how: ['Afară e mult mai multă lumină decât în casă, chiar și pe nori.'], aims: ['energie'],
    duty: { how: ['Afară e mult mai multă lumină decât în casă, chiar și pe nori.', 'După noapte o cauți abia când te trezești, nu pe drumul spre casă.'] },
  },
  {
    id: 'respiratie', name: 'Respirație', area: 4, kind: 'time', unit: 'min', start: 5, small: 'Cinci respirații cu expirul lung', cue: 'Când ajungi acasă', moment: 'evening', rhythm: DAILY, self: 'breath',
    line: 'Cinci minute: două inspirații scurte, un expir lung.',
    why: '111 oameni au exersat cinci minute pe zi, o lună. Respirația cu expirul lung le-a îmbunătățit starea mai mult decât meditația de aceeași durată.',
    proof: 2, source: 'Balban și colab., Cell Reports Medicine, 2023', link: 'https://pubmed.ncbi.nlm.nih.gov/36630953/',
    how: ['Inspiri pe nas, mai tragi puțin aer deasupra, apoi dai aerul afară încet, pe gură.', 'Aplicația îți ține ritmul pe ecran, cu un cerc care crește și scade.'], aims: ['liniste'],
  },
  {
    id: 'oameni', name: 'Un om drag', area: 3, kind: 'check', start: 1, small: 'Un mesaj în care întrebi ceva anume', cue: 'În drum spre casă', moment: 'evening', rhythm: { type: 'week', times: 3 },
    line: 'Un telefon sau o întâlnire, de trei ori pe săptămână.',
    why: 'În 148 de studii cu 308.849 de oameni, cei cu legături apropiate au avut șanse de supraviețuire cu 50% mai mari. E un efect comparabil cu al unor factori de risc cunoscuți, cum e fumatul.',
    proof: 2, source: 'Holt-Lunstad și colab., PLOS Medicine, 2010', link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2910600/',
    how: ['Alege azi pe cine suni, nu dacă suni.', 'Merge și pe drum, și la plimbarea de după masă.'], aims: ['liniste'],
  },
  {
    id: 'pui', name: 'Pui de somn înaintea nopții', area: 5, kind: 'time', unit: 'min', start: 90, small: 'Douăzeci de minute cu ochii închiși', cue: 'Cu draperiile trase', moment: 'evening', rhythm: { type: 'night' },
    line: 'Apare doar în zilele cu tură de noapte.',
    why: 'În studii mici, cei care au dormit cam o oră și jumătate în după-amiaza dinaintea primei nopți au fost mai vioi în a doua parte a turei.',
    proof: 1, source: 'NIOSH, cursul despre munca în ture', link: 'https://www.cdc.gov/niosh/work-hour-training-for-nurses/longhours/mod7/06.html',
    how: ['Aplicația îi găsește locul între masa de seară și plecare.', 'Lasă-ți 15 minute să te dezmeticești.'], aims: ['energie'],
  },
  {
    id: 'citit', name: 'Citit', area: 4, kind: 'time', unit: 'min', start: 15, step: 5, top: 30, small: 'O singură pagină', cue: 'Când te-ai așezat în pat', moment: 'bed', rhythm: DAILY,
    line: 'O carte, nu un ecran.',
    why: 'Cititorii de cărți au avut un risc de deces cu 20% mai mic în 12 ani. E o legătură, nu o dovadă că lectura e cauza.',
    proof: 1, source: 'Bavishi și colab., Social Science & Medicine, 2016', link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5105607/',
    how: ['Ține cartea pe pernă, ca să dai de ea seara.'], aims: ['minte', 'liniste'],
  },
  {
    id: 'natura', name: 'O oră în natură', area: 5, kind: 'time', unit: 'min', start: 60, small: 'Un sfert de oră în parc', cue: 'În ziua liberă, după micul dejun', moment: 'morning', rhythm: { type: 'week', times: 2 },
    line: 'De două ori pe săptămână, în parc sau în pădure.',
    why: 'Dintre aproape 20.000 de oameni, cei cu cel puțin 120 de minute pe săptămână în natură și-au descris mai des sănătatea ca bună. Nu contează dacă le faci dintr-o dată.',
    proof: 1, source: 'White și colab., Scientific Reports, 2019', link: 'https://www.nature.com/articles/s41598-019-44097-3',
    how: ['Se poate pune peste pași și peste omul drag.'], aims: ['liniste', 'corp'],
  },
  {
    id: 'dupamasa', name: 'Mers după masă', area: 1, kind: 'time', unit: 'min', start: 10, small: 'Două minute prin casă', cue: 'Când te ridici de la masă', moment: 'noon', rhythm: DAILY,
    line: 'Zece minute, ușor, după masa principală.',
    why: 'În șapte studii, pauzele scurte de mers ușor au scăzut glicemia și insulina de după masă mai mult decât statul în picioare, care a fost și el mai bun decât scaunul.',
    proof: 2, source: 'Buffey și colab., Sports Medicine, 2022', link: 'https://pubmed.ncbi.nlm.nih.gov/35147898/',
    how: ['Ajunge un mers în care poți vorbi.'], aims: ['corp', 'energie'],
  },
  {
    id: 'legume', name: 'Legume și fructe', area: 1, kind: 'count', unit: 'porții', start: 3, step: 1, top: 5, small: 'O porție la masa principală', cue: 'Prima dată pui legumele în farfurie', moment: 'evening', rhythm: DAILY,
    line: 'Trei porții de legume și două de fructe.',
    why: 'Cinci porții pe zi, față de două, merg împreună cu un risc de deces cu 13% mai mic. Peste cinci, riscul nu a mai scăzut.',
    proof: 2, source: 'Wang și colab., Circulation, 2021', link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8084888/',
    how: ['Mesele rămân în aplicația ta de nutriție; aici numeri doar porțiile.'], aims: ['corp'],
  },
  {
    id: 'retele', name: 'Rețele cel mult 30 de minute', area: 4, kind: 'check', start: 1, small: 'Scoate-le de pe primul ecran', cue: 'Seara, când te uiți la Timp de utilizare', moment: 'evening', rhythm: DAILY, avoid: true,
    line: 'Pui limita în telefon și bifezi seara că ai ținut-o.',
    why: 'Când oamenii și-au blocat internetul pe telefon, starea lor de bine a crescut și a rămas mai bună și la două săptămâni după ce l-au pornit la loc.',
    proof: 2, source: 'Castelo și colab., PNAS Nexus, 2025', link: 'https://academic.oup.com/pnasnexus/article/4/2/pgaf017/8016017',
    how: ['Pe iPhone: Configurări, Timp de utilizare, Limite apps.'], aims: ['minte', 'timp', 'liniste'],
  },
  {
    id: 'alcool', name: 'Fără alcool', area: 1, kind: 'check', start: 1, small: 'Un singur pahar', cue: 'Când comanzi, cere întâi apă', moment: 'evening', rhythm: DAILY, avoid: true,
    line: 'O bifă pentru fiecare zi fără.',
    why: 'Organizația Mondială a Sănătății spune că nu există o cantitate fără risc: riscul începe de la prima băutură și crește cu fiecare.',
    proof: 3, source: 'Anderson și colab. (OMS Europa), The Lancet Public Health, 2023', link: 'https://pubmed.ncbi.nlm.nih.gov/36603913/',
    how: ['Hotărăște înainte să ieși, nu la masă.'], aims: ['energie', 'corp'],
  },
  {
    id: 'fumat', name: 'Fără țigări', area: 1, kind: 'check', start: 1, small: 'Cu una mai puțin decât ieri', cue: 'Când îți vine, bei un pahar cu apă și mergi cinci minute', moment: 'evening', rhythm: DAILY, avoid: true,
    line: 'O bifă pentru fiecare zi fără.',
    why: 'Cine se lasă înainte de 40 de ani scapă de aproape 90% din riscul de deces pe care îl aduce fumatul continuat. Câștigi ani la orice vârstă.',
    proof: 3, source: 'Jha și colab., The New England Journal of Medicine, 2013', link: 'https://www.eurekalert.org/news-releases/773723',
    how: ['Vorbește cu medicul de familie: există tratamente care te ajută să te lași.'], aims: ['corp', 'energie'],
  },
  {
    id: 'bine', name: 'Trei lucruri bune', area: 4, kind: 'check', start: 1, small: 'Unul singur', cue: 'Când închizi ziua', moment: 'bed', rhythm: DAILY,
    line: 'Le scrii seara, cu un cuvânt despre de ce s-au întâmplat.',
    why: 'În 145 de lucrări cu 24.804 oameni, exercițiile de recunoștință au crescut starea de bine, dar puțin.',
    proof: 3, source: 'Choi și colab., PNAS, 2025', link: 'https://www.nature.com/nature-index/article/10.1073/pnas.2425193122',
    how: ['Primul îl poți scrie direct la „Închide ziua”.'], aims: ['liniste'],
  },
  {
    id: 'bani', name: 'Zece minute de bani', area: 2, kind: 'time', unit: 'min', start: 10, small: 'Te uiți doar la sold', cue: 'Duminica, după cafea', moment: 'morning', rhythm: { type: 'days', days: [6] },
    line: 'O dată pe săptămână: ce a intrat, ce a ieșit, cât pui deoparte.',
    why: 'În trei experimente cu clienți ai unor bănci, un memento lunar a crescut economiile cu 6%.',
    proof: 2, source: 'Karlan și colab., Management Science, 2016', link: 'https://www.nber.org/papers/w16205',
    how: ['Pune un scop cu nume: „vacanța din iulie”, nu „economii”.'], aims: ['timp'],
  },
  {
    id: 'ordine', name: 'Zece minute de ordine', area: 2, kind: 'time', unit: 'min', start: 10, small: 'Strângi o singură masă', cue: 'După cină', moment: 'evening', rhythm: DAILY,
    line: 'Pui cronometrul și strângi până sună.',
    why: 'Nu am găsit dovezi bune că îți schimbă sănătatea. E aici pentru că zece minute pe zi te scapă de o sâmbătă de curățenie.',
    proof: 0, source: '', link: '', how: ['Începi mereu cu aceeași cameră.'], aims: ['timp'],
  },
  {
    id: 'culcare', name: 'Culcare la ora ta', area: 5, kind: 'check', start: 1, small: 'În pat cu cel mult o oră după ora ta', cue: 'Când sună alarma de culcare', moment: 'bed', rhythm: DAILY,
    line: 'Te culci la ora din care ies cel puțin șapte ore de somn.',
    why: 'Medicii de somn din Statele Unite au trecut prin studiile despre durata somnului și au ajuns la aceeași concluzie: un adult are nevoie de cel puțin șapte ore pe noapte, în mod regulat. Mai puțin, pe termen lung, merge împreună cu kilograme în plus, diabet, tensiune mare și mai multe greșeli.',
    proof: 2, source: 'Watson și colab., Journal of Clinical Sleep Medicine, 2015', link: 'https://doi.org/10.5664/jcsm.4758',
    how: ['Ora de culcare o calculează aplicația din ora de trezire și din cât vrei să dormi.', 'Pune o alarmă de culcare, nu doar una de trezire.'], aims: ['energie', 'corp'],
    duty: { line: 'Ora iese din tură și se mută singură cu ea.', how: ['Aplicația îți dă ora de culcare după fiecare tură.', 'După noapte, somnul de zi se numără și el: camera întunecată, telefonul pe mut.'] },
  },
  {
    id: 'seara', name: 'Lumini slabe seara', area: 5, kind: 'check', start: 1, small: 'Doar veioza în ultima jumătate de oră', cue: 'Când se face întuneric afară', moment: 'evening', ahead: 120, rhythm: DAILY,
    line: 'În ultimele două ore înainte de somn, lumini mici și calde.',
    why: 'La 55 de oameni, lumina obișnuită dintr-o casă, aprinsă seara, a încetinit hormonul care pregătește somnul. Unii au fost de peste 50 de ori mai sensibili decât alții.',
    proof: 1, source: 'Phillips și colab., PNAS, 2019', link: 'https://doi.org/10.1073/pnas.1901824116',
    how: ['Stinge plafoniera și lasă o veioză.', 'Pe telefon, luminozitatea mică și culorile calde de seară.'], aims: ['energie', 'liniste'],
    duty: { how: ['Stinge plafoniera și lasă o veioză.', 'Înaintea somnului de după noapte, aceeași regulă: draperiile trase și lumina mică.'] },
  },
  {
    id: 'meditatie', name: 'Meditație', area: 4, kind: 'time', unit: 'min', start: 5, step: 5, top: 20, small: 'Un minut cu ochii închiși, atent la respirație', cue: 'După ce te speli pe dinți dimineața', moment: 'morning', rhythm: DAILY,
    line: 'Câteva minute în care doar observi respirația și gândurile.',
    why: 'În 47 de studii cu 3.515 oameni, programele de meditație au scăzut anxietatea, tristețea și durerea, cu un efect mic spre mediu. Pentru atenție și somn nu s-a văzut un efect clar.',
    proof: 3, source: 'Goyal și colab., JAMA Internal Medicine, 2014', link: 'https://doi.org/10.1001/jamainternmed.2013.13018',
    how: ['Stai drept, pe un scaun, cu ochii închiși.', 'Când mintea pleacă, o aduci înapoi la respirație, fără să te cerți.', 'Pornești cronograful de pe rând, iar minutele se adună singure.'], aims: ['liniste', 'minte'],
  },
  {
    id: 'scris', name: 'Scris despre ce te apasă', area: 4, kind: 'check', start: 1, small: 'Trei rânduri despre ziua de azi', cue: 'După ce închizi ziua', moment: 'bed', rhythm: { type: 'week', times: 3 }, self: 'journal',
    line: 'Un sfert de oră în jurnal, despre ce gândești și simți cu adevărat.',
    why: 'În 146 de experimente, oamenii puși să scrie despre gândurile și trăirile lor au stat ceva mai bine cu sănătatea, și cu cea psihică, și cu cea fizică. Efectul a fost mic, dar a apărut din nou și din nou.',
    proof: 3, source: 'Frattaroli, Psychological Bulletin, 2006', link: 'https://doi.org/10.1037/0033-2909.132.6.823',
    how: ['Scrii în pagina Jurnal; bifa se pune singură după câteva rânduri.', 'Nu contează cum scrii. Nimeni altcineva nu citește.'], aims: ['liniste', 'minte'],
  },
  {
    id: 'mesaje', name: 'Mesajele de trei ori pe zi', area: 0, kind: 'check', start: 1, small: 'Fără mesaje în prima oră de lucru', cue: 'La început, la mijloc și la sfârșitul zilei de lucru', moment: 'morning', rhythm: DAILY,
    line: 'Le citești la ore alese, nu de fiecare dată când sună.',
    why: 'Timp de o săptămână, 124 de adulți și-au citit e-mailul de trei ori pe zi, apoi oricât au vrut. În săptămâna cu trei verificări au simțit mai puțin stres.',
    proof: 1, source: 'Kushlev și Dunn, Computers in Human Behavior, 2015', link: 'https://doi.org/10.1016/j.chb.2014.11.005',
    how: ['Oprește notificările de la e-mail și de la grupuri.', 'Alege trei ore fixe în care le citești pe toate.'], aims: ['liniste', 'timp'],
  },
  {
    id: 'saptamana', name: 'Planul săptămânii', area: 0, kind: 'check', start: 1, small: 'Alegi doar cele trei lucruri ale săptămânii', cue: 'Duminică seara, după cină', moment: 'evening', rhythm: { type: 'days', days: [6] },
    line: 'Un sfert de oră: te uiți la săptămâna trecută și o așezi pe următoarea.',
    why: 'În 138 de studii cu aproape 20.000 de oameni, cei care și-au urmărit progresul au ajuns mai des la ce și-au propus. Efectul a fost mai mare când progresul era scris undeva.',
    proof: 3, source: 'Harkin și colab., Psychological Bulletin, 2016', link: 'https://doi.org/10.1037/bul0000025',
    how: ['Deschizi Bilanțul săptămânii, apoi Planul pentru săptămâna care vine.', 'Pui întâi turele, apoi lucrurile care contează.'], aims: ['timp', 'minte'],
  },
  {
    id: 'bunatate', name: 'O faptă bună', area: 3, kind: 'check', start: 1, small: 'Un mesaj în care spui ce apreciezi', cue: 'Sâmbăta, când ai timp', moment: 'afternoon', rhythm: { type: 'week', times: 2 },
    line: 'Ceva bun pentru cineva, fără să ți se ceară.',
    why: 'În 27 de experimente, cei puși să facă fapte bune pentru alții s-au simțit apoi mai bine ei înșiși, cu un efect mic spre mediu.',
    proof: 2, source: 'Curry și colab., Journal of Experimental Social Psychology, 2018', link: 'https://doi.org/10.1016/j.jesp.2018.02.014',
    how: ['Poate fi mică: o cafea, un ajutor, un mesaj de mulțumire.'], aims: ['liniste'],
  },
  {
    id: 'dulce', name: 'Fără băuturi îndulcite', area: 1, kind: 'check', start: 1, small: 'Jumătate de pahar, apoi apă', cue: 'Când ți-e sete, întâi un pahar cu apă', moment: 'evening', rhythm: DAILY, avoid: true,
    line: 'O bifă pentru fiecare zi fără sucuri, energizante sau ceai îndulcit.',
    why: 'În 17 studii care au urmărit oamenii ani la rând, fiecare băutură îndulcită pe zi a mers împreună cu un risc de diabet de tip 2 cu 13–18% mai mare.',
    proof: 2, source: 'Imamura și colab., BMJ, 2015', link: 'https://doi.org/10.1136/bmj.h3576',
    how: ['Mesele rămân în aplicația ta de nutriție; aici bifezi doar ziua fără.', 'Ține apă rece la vedere.'], aims: ['corp', 'energie'],
  },
];
export const seedOf = (id: string | null) => CATALOGUE.find((s) => s.id === id);
/** The same habit, in the words that fit someone who works in shifts. */
export const told = (s: Seed, duty: boolean): Seed => (duty && s.duty ? { ...s, ...s.duty } : s);

/** What is talked about a lot, and why it is not on the list. */
export const LEFT_OUT: [string, string][] = [
  ['Trezitul la 5', 'Contează să fie aceeași oră, nu una devreme.'],
  ['Dușul rece', 'Un studiu cu 3.018 oameni a găsit mai puține absențe de la muncă, dar nu și mai puține zile de boală.'],
  ['Doi litri de apă', 'La un om sănătos ajunge setea. Bei mai mult la antrenament și pe căldură.'],
  ['Detoxul de dopamină', 'Partea folositoare e mai puțin telefon, iar pe aceea o ai mai sus.'],
];

/** The order in which they matter when nothing else is known, and the ones that make the first ten. */
const BASE = ['somn', 'pasi', 'focus', 'inchide', 'antrenament', 'telefon', 'cafea', 'invatat', 'lumina', 'respiratie', 'oameni', 'dupamasa', 'citit', 'natura', 'legume', 'retele', 'bine', 'bani', 'ordine', 'culcare', 'meditatie', 'saptamana', 'mesaje', 'seara', 'scris', 'bunatate', 'dulce'];
export const TEN = 10, FIRST = 5;
/** The ten for this person: what they want to change comes first, the rest by weight. The two that open and close the day
 *  are always among those that begin at once, because the others lean on them. */
export function chosen(aims: Aim[]): string[] {
  const weight = (id: string, i: number) => { const s = seedOf(id); return BASE.length - i + (s ? aims.reduce((sum, a) => sum + (s.aims.includes(a) ? 8 - s.aims.indexOf(a) * 2 : 0), 0) : 0); };
  const ten = BASE.map((id, i) => ({ id, w: weight(id, i) })).sort((a, b) => b.w - a.w).slice(0, TEN).map((x) => x.id);
  for (const id of ['somn', 'inchide']) { const at = ten.indexOf(id); if (at >= FIRST) { ten.splice(at, 1); ten.splice(FIRST - 1, 0, id); } }
  return ten;
}

export function plant(seed: Seed, id: string, since: DayKey, start = seed.start): Habit {
  return {
    id, seed: seed.id, name: seed.name, area: seed.area, kind: seed.kind, unit: seed.unit ?? '', goals: [[since, start]], small: seed.small, cue: seed.cue,
    moment: seed.moment, at: null, ahead: seed.ahead ?? null, rhythm: seed.rhythm, avoid: seed.avoid ?? false, since, until: null, paused: [],
  };
}
