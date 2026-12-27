/* Goals worth having, each cut into steps and tied to the habits that carry it. The steps are a start that the person
   changes as they like; the habits begin only when asked. */
import type { Area } from './types.ts';

export interface Template {
  id: string; name: string; area: Area; line: string; why: string; source: string; link: string;
  /** The guide that explains the way up. */
  guide: string;
  weeks: number;
  measure?: { unit: string; from: number; to: number };
  steps: string[];
  /** Habits of the catalogue that carry it. */
  habits: string[];
  /** Only for someone who works in shifts. */
  duty?: boolean;
}

export const TEMPLATES: Template[] = [
  {
    id: 'proiect', name: 'Un proiect important, dus la capăt', area: 0, guide: 'obiective', weeks: 8,
    line: 'Îl împarți în pași mici și lucrezi la el de trei ori pe săptămână.',
    why: 'Un obiectiv precis și greu duce mai departe decât „fac cât pot”: așa arată sute de studii adunate în 35 de ani.',
    source: 'Locke și Latham, American Psychologist, 2002', link: 'https://doi.org/10.1037/0003-066X.57.9.705',
    steps: ['Scrie cum arată „gata”', 'Împarte-l în pași de cel mult o oră', 'Primul pas, făcut', 'O săptămână cu trei reprize de lucru', 'Jumătate e gata', 'Ultima verificare', 'Gata, predat'],
    habits: ['focus', 'saptamana'],
  },
  {
    id: 'concentrare', name: 'Concentrare de 90 de minute', area: 0, guide: 'concentrare', weeks: 8,
    line: 'De la 25 de minute la 90, fără telefon, crescând câte puțin.',
    why: 'Într-un experiment, două săptămâni fără internet pe telefon au crescut atenția susținută. Timpul pe telefon a scăzut de la 314 la 161 de minute pe zi.',
    source: 'Castelo și colab., PNAS Nexus, 2025', link: 'https://academic.oup.com/pnasnexus/article/4/2/pgaf017/8016017',
    measure: { unit: 'min dintr-o bucată', from: 25, to: 90 },
    steps: ['Telefonul în altă cameră când lucrezi', 'O săptămână cu 25 de minute zilnic', 'Cincizeci de minute dintr-o bucată', 'Gândurile care te întrerup, parcate în aplicație', 'Nouăzeci de minute dintr-o bucată'],
    habits: ['focus', 'mesaje'],
  },
  {
    id: 'telefon', name: 'Mai puțin timp pe telefon', area: 4, guide: 'concentrare', weeks: 6,
    line: 'Cobori timpul de ecran pas cu pas, cu limite puse chiar în telefon.',
    why: 'Două săptămâni fără internet pe telefon au crescut atenția și starea de bine, iar timpul de ecran a scăzut aproape la jumătate.',
    source: 'Castelo și colab., PNAS Nexus, 2025', link: 'https://academic.oup.com/pnasnexus/article/4/2/pgaf017/8016017',
    measure: { unit: 'min pe zi', from: 240, to: 120 },
    steps: ['Vezi cât stai acum, în Timp de utilizare', 'Limită de 30 de minute la rețele', 'Rețelele scoase de pe primul ecran', 'Telefonul în altă cameră la culcare', 'O seară pe săptămână fără ecran'],
    habits: ['retele', 'telefon', 'mesaje'],
  },
  {
    id: 'abilitate', name: 'O abilitate nouă', area: 4, guide: 'invatat', weeks: 12,
    line: 'Un curs sau o carte de specialitate, în reprize scurte și dese.',
    why: 'Dintre zece feluri de a învăța, două au ieșit cele mai folositoare: să te testezi singur și să împarți învățatul în reprize.',
    source: 'Dunlosky și colab., Psychological Science in the Public Interest, 2013', link: 'https://doi.org/10.1177/1529100612453266',
    measure: { unit: 'lecții', from: 0, to: 24 },
    steps: ['Alege cursul sau cartea', 'Prima lecție', 'O lună fără pauze mai lungi de două zile', 'Jumătate din lecții', 'Un proiect mic cu ce ai învățat', 'Ultima lecție'],
    habits: ['invatat', 'focus'],
  },
  {
    id: 'limba', name: 'O limbă străină', area: 4, guide: 'invatat', weeks: 26,
    line: 'Douăzeci de minute pe zi, cu întrebări și repetări la distanță.',
    why: 'În 317 experimente, aceeași materie învățată în reprize distanțate s-a ținut minte mai bine decât învățată dintr-o dată.',
    source: 'Cepeda și colab., Psychological Bulletin, 2006', link: 'https://doi.org/10.1037/0033-2909.132.3.354',
    measure: { unit: 'lecții', from: 0, to: 60 },
    steps: ['Alege cursul', 'Primele 100 de cuvinte', 'O conversație de cinci minute', 'Un episod fără subtitrare', 'Un text citit fără dicționar'],
    habits: ['invatat'],
  },
  {
    id: 'carti', name: 'Douăsprezece cărți într-un an', area: 4, guide: 'invatat', weeks: 52,
    line: 'O carte pe lună, câteva pagini în fiecare seară.',
    why: 'Cititorii de cărți au avut un risc de deces cu 20% mai mic în 12 ani. E o legătură, nu o dovadă că lectura e cauza.',
    source: 'Bavishi și colab., Social Science & Medicine, 2016', link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5105607/',
    measure: { unit: 'cărți', from: 0, to: 12 },
    steps: ['Alege prima carte', 'Cartea pe pernă, în fiecare seară', 'Prima carte terminată', 'Șase cărți', 'Douăsprezece cărți'],
    habits: ['citit'],
  },
  {
    id: 'liniste', name: 'O minte mai liniștită', area: 4, guide: 'liniste', weeks: 8,
    line: 'Respirație, meditație și scris, câteva minute pe zi.',
    why: 'În 47 de studii cu 3.515 oameni, programele de meditație au scăzut anxietatea, tristețea și durerea, cu un efect mic spre mediu.',
    source: 'Goyal și colab., JAMA Internal Medicine, 2014', link: 'https://doi.org/10.1001/jamainternmed.2013.13018',
    steps: ['O săptămână cu cinci minute de respirație', 'Meditație de zece minute', 'Scrisul de seară, de trei ori pe săptămână', 'Trei lucruri bune, în fiecare seară'],
    habits: ['respiratie', 'meditatie', 'scris', 'bine'],
  },
  {
    id: 'pasi', name: 'Mai mulți pași pe zi', area: 1, guide: 'miscare', weeks: 10,
    line: 'De la pașii de acum, cu câte 1.000 în plus la două săptămâni.',
    why: '7.000 de pași pe zi, față de 2.000, merg împreună cu un risc de deces cu 47% mai mic. Cel mai mult câștigi până pe la 7.000.',
    source: 'Ding și colab., The Lancet Public Health, 2025', link: 'https://pubmed.ncbi.nlm.nih.gov/40713949/',
    measure: { unit: 'pași pe zi', from: 4000, to: 7000 },
    steps: ['Află media de acum, din Sănătate', 'Zece minute de mers după masa principală', 'Plus 1.000 de pași', 'Încă 1.000', 'Patru săptămâni la ținta ta'],
    habits: ['pasi', 'dupamasa'],
  },
  {
    id: 'antrenament', name: 'Antrenament fără pauze lungi', area: 1, guide: 'miscare', weeks: 8,
    line: 'Trei antrenamente pe săptămână, opt săptămâni la rând.',
    why: 'Exercițiile de forță merg împreună cu un risc cu 10–17% mai mic de deces și de boli de inimă, cancer și diabet.',
    source: 'Momma și colab., British Journal of Sports Medicine, 2022', link: 'https://pubmed.ncbi.nlm.nih.gov/35228201/',
    steps: ['Alege cele trei zile', 'Geanta pregătită de seara', 'Prima săptămână completă', 'Patru săptămâni la rând', 'Opt săptămâni la rând'],
    habits: ['antrenament'],
  },
  {
    id: 'mancare', name: 'Mai multe legume, mai puțin zahăr', area: 1, guide: 'renunt', weeks: 8,
    line: 'Cinci porții de legume și fructe pe zi, fără băuturi îndulcite.',
    why: 'Cinci porții pe zi, față de două, merg împreună cu un risc de deces cu 13% mai mic.',
    source: 'Wang și colab., Circulation, 2021', link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8084888/',
    steps: ['Legumele, primele în farfurie', 'Fructe la vedere, pe masă', 'O săptămână fără băuturi îndulcite', 'Patru săptămâni cu cinci porții'],
    habits: ['legume', 'dulce'],
  },
  {
    id: 'fumat', name: 'Fără țigări', area: 1, guide: 'renunt', weeks: 12,
    line: 'O zi aleasă, un plan pentru poftă și ajutor de la medic.',
    why: 'Cine se lasă înainte de 40 de ani scapă de aproape 90% din riscul de deces adus de fumatul continuat. Câștigi ani la orice vârstă.',
    source: 'Jha și colab., The New England Journal of Medicine, 2013', link: 'https://www.eurekalert.org/news-releases/773723',
    steps: ['Alege ziua în care te lași', 'Vorbește cu medicul despre tratamente', 'Țigările și brichetele, scoase din casă', 'Un plan dacă–atunci pentru poftă', 'Prima săptămână', 'Prima lună', 'Trei luni'],
    habits: ['fumat'],
  },
  {
    id: 'alcool', name: 'Mai puțin alcool', area: 1, guide: 'renunt', weeks: 8,
    line: 'Zile fără alcool alese dinainte și apă la fiecare ieșire.',
    why: 'Organizația Mondială a Sănătății spune că nu există o cantitate fără risc: riscul începe de la prima băutură și crește cu fiecare.',
    source: 'Anderson și colab. (OMS Europa), The Lancet Public Health, 2023', link: 'https://pubmed.ncbi.nlm.nih.gov/36603913/',
    steps: ['Numără paharele dintr-o săptămână obișnuită', 'Alege dinainte zilele fără', 'Întâi apă, la fiecare ieșire', 'Patru săptămâni cu cel mult două zile cu alcool'],
    habits: ['alcool'],
  },
  {
    id: 'fond', name: 'Un fond pentru neprevăzut', area: 2, guide: 'bani', weeks: 26,
    line: 'Bani puși deoparte singuri, la fiecare salariu, într-un cont separat.',
    why: 'Angajații care s-au hotărât dinainte să pună deoparte o parte din viitoarele măriri și-au crescut economiile de la 3,5% la 13,6% din salariu, în 40 de luni.',
    source: 'Thaler și Benartzi, Journal of Political Economy, 2004', link: 'https://doi.org/10.1086/380085',
    measure: { unit: 'lei', from: 0, to: 5000 },
    steps: ['Află cât cheltui într-o lună', 'Un cont separat, doar pentru asta', 'Primii 500 de lei', 'Transfer automat în ziua salariului', 'O lună de cheltuieli', 'Trei luni de cheltuieli'],
    habits: ['bani'],
  },
  {
    id: 'buget', name: 'Bugetul pe o lună', area: 2, guide: 'bani', weeks: 5,
    line: 'Treizeci de zile în care vezi unde se duc banii.',
    why: 'În trei experimente cu clienți ai unor bănci, un simplu memento lunar a crescut economiile cu 6%.',
    source: 'Karlan și colab., Management Science, 2016', link: 'https://www.nber.org/papers/w16205',
    steps: ['Notează fiecare cheltuială, 30 de zile', 'Împarte-le pe categorii', 'Alege o singură categorie de redus', 'Verificarea de duminică, patru săptămâni la rând'],
    habits: ['bani'],
  },
  {
    id: 'casa', name: 'Casa în ordine', area: 2, guide: 'obicei', weeks: 6,
    line: 'O cameră pe săptămână, apoi zece minute pe seară.',
    why: 'Nu am găsit studii bune care să lege ordinea de sănătate. E aici pentru că zece minute pe zi te scapă de o sâmbătă de curățenie.',
    source: '', link: '',
    steps: ['O cameră pe săptămână', 'Zece lucruri date sau aruncate', 'Un loc pentru fiecare lucru', 'Trei săptămâni cu zece minute pe seară'],
    habits: ['ordine'],
  },
  {
    id: 'oameni', name: 'Mai aproape de oamenii dragi', area: 3, guide: 'oameni', weeks: 8,
    line: 'Un telefon, o întâlnire, o faptă bună, în fiecare săptămână.',
    why: 'În 148 de studii cu 308.849 de oameni, cei cu legături apropiate au avut șanse de supraviețuire cu 50% mai mari.',
    source: 'Holt-Lunstad și colab., PLOS Medicine, 2010', link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2910600/',
    steps: ['Scrie cinci oameni la care ții', 'Un telefon fiecăruia, luna asta', 'O întâlnire față în față', 'O faptă bună pentru fiecare'],
    habits: ['oameni', 'bunatate'],
  },
  {
    id: 'somn', name: 'Somn regulat', area: 5, guide: 'somn', weeks: 6,
    line: 'Aceeași oră de trezire și o seară care te pregătește de somn.',
    why: 'La 60.977 de oameni, cei cu somnul cel mai regulat au avut un risc de deces cu 20–48% mai mic decât cei cu somnul cel mai haotic.',
    source: 'Windred și colab., Sleep, 2024', link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10782501/',
    steps: ['Aceeași oră de trezire, două săptămâni', 'Culcare la ora ta', 'Ultima cafea la timp', 'Lumini slabe în ultimele două ore', 'Telefonul departe de pat'],
    habits: ['somn', 'culcare', 'cafea', 'seara', 'telefon'],
  },
  {
    id: 'ture', name: 'Somn bun pe ture', area: 5, guide: 'ture', weeks: 6, duty: true,
    line: 'Somnul, cafeaua și lumina, așezate după fiecare tură.',
    why: 'Pentru cine lucrează noaptea, un pui de somn înaintea turei și cafeaua doar în prima ei parte țin omul mai vioi spre dimineață.',
    source: 'NIOSH, cursul despre munca în ture', link: 'https://www.cdc.gov/niosh/work-hour-training-for-nurses/longhours/mod9/05.html',
    steps: ['Turele puse pe trei luni', 'Pui de somn înaintea primei nopți', 'Cafeaua doar în prima parte a turei', 'Camera întunecată pentru somnul de zi', 'Două săptămâni cu ora de trezire ținută'],
    habits: ['somn', 'pui', 'cafea', 'seara'],
  },
];
export const templateOf = (id: string | null) => TEMPLATES.find((t) => t.id === id);
