/* One line a day from what the studies found, in plain words, with the study beside it. */
import { between, type DayKey } from './time.ts';

export interface Tip { text: string; source: string; link: string }
const t = (text: string, source: string, link: string): Tip => ({ text, source, link });

export const TIPS: Tip[] = [
  t('O zi ratată nu strică un obicei. Abia două la rând încep să se simtă.', 'Lally și colab., 2010', 'https://doi.org/10.1002/ejsp.674'),
  t('Un plan de forma „dacă se întâmplă asta, atunci fac aia” te duce mult mai des la ce ți-ai propus.', 'Gollwitzer și Sheeran, 2006', 'https://doi.org/10.1016/S0065-2601(06)38002-1'),
  t('Un obiectiv precis și greu te duce mai departe decât „fac cât pot”.', 'Locke și Latham, 2002', 'https://doi.org/10.1037/0003-066X.57.9.705'),
  t('Progresul notat undeva te apropie de obiectiv mai mult decât cel ținut în minte.', 'Harkin și colab., 2016', 'https://doi.org/10.1037/bul0000025'),
  t('Aceeași materie, învățată în reprize distanțate, se ține minte mai bine decât dintr-o dată.', 'Cepeda și colab., 2006', 'https://doi.org/10.1037/0033-2909.132.3.354'),
  t('Te întrebi singur în loc să recitești: așa ții minte mai mult.', 'Rowland, 2014', 'https://pubmed.ncbi.nlm.nih.gov/25150680/'),
  t('Mesajele citite de trei ori pe zi, nu mereu, au adus mai puțin stres.', 'Kushlev și Dunn, 2015', 'https://doi.org/10.1016/j.chb.2014.11.005'),
  t('Alegem urgentul în locul importantului chiar când importantul aduce mai mult. Uită-te întâi la ce contează.', 'Zhu și colab., 2018', 'https://doi.org/10.1093/jcr/ucy008'),
  t('Un plan scris pentru ce nu ai terminat îți eliberează mintea.', 'Masicampo și Baumeister, 2011', 'https://doi.org/10.1037/a0024192'),
  t('Lucrurile durează mai mult decât credem. Lasă-le loc în plan.', 'Buehler și colab., 1994', 'https://doi.org/10.1037/0022-3514.67.3.366'),
  t('Când te întrerupi, scrie unde ai rămas: te întorci mai ușor și ești mai atent la ce urmează.', 'Leroy și Glomb, 2018', 'https://doi.org/10.1287/orsc.2017.1184'),
  t('Somnul regulat a prezis riscul pentru sănătate mai bine decât numărul de ore.', 'Windred și colab., 2024', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10782501/'),
  t('Un adult are nevoie de cel puțin șapte ore de somn, cu regularitate.', 'Watson și colab., 2015', 'https://doi.org/10.5664/jcsm.4758'),
  t('Lumina obișnuită din casă, aprinsă seara, poate amâna somnul. Lasă doar o veioză.', 'Phillips și colab., 2019', 'https://doi.org/10.1073/pnas.1901824116'),
  t('Lumina puternică de dimineață merge împreună cu un somn mai bun seara.', 'Dautovich și colab., 2019', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6814154/'),
  t('Ultima cafea, cu vreo nouă ore înainte de somn.', 'Gardiner și colab., 2023', 'https://pubmed.ncbi.nlm.nih.gov/36870101/'),
  t('Cinci minute de respirație cu expirul lung au îmbunătățit starea mai mult decât meditația la fel de lungă.', 'Balban și colab., 2023', 'https://pubmed.ncbi.nlm.nih.gov/36630953/'),
  t('Oamenii cu legături apropiate trăiesc, în medie, mai mult.', 'Holt-Lunstad și colab., 2010', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2910600/'),
  t('O faptă bună pentru altcineva te face să te simți mai bine și pe tine.', 'Curry și colab., 2018', 'https://doi.org/10.1016/j.jesp.2018.02.014'),
  t('Cei care și-au notat săptămânal lucrurile pentru care erau recunoscători s-au simțit mai bine cu viața lor.', 'Emmons și McCullough, 2003', 'https://doi.org/10.1037/0022-3514.84.2.377'),
  t('Scrisul despre ce te apasă ajută puțin, dar ajută iar și iar.', 'Frattaroli, 2006', 'https://doi.org/10.1037/0033-2909.132.6.823'),
  t('Lista de mâine, scrisă seara, te ajută să adormi mai repede.', 'Scullin și colab., 2018', 'https://pubmed.ncbi.nlm.nih.gov/29058942/'),
  t('Cam 7.000 de pași pe zi aduc aproape tot câștigul. Nu ai nevoie de 10.000.', 'Ding și colab., 2025', 'https://pubmed.ncbi.nlm.nih.gov/40713949/'),
  t('Economisirea care pleacă singură în ziua salariului se ține mult mai ușor.', 'Thaler și Benartzi, 2004', 'https://doi.org/10.1086/380085'),
  t('Zece minute de mers ușor după masă scad zahărul din sânge mai mult decât statul pe scaun.', 'Buffey și colab., 2022', 'https://pubmed.ncbi.nlm.nih.gov/35147898/'),
  t('Gândește-te la ce vrei, apoi la ce din tine te-ar opri, apoi la planul pentru momentul acela.', 'Oettingen și colab., 2015', 'https://doi.org/10.1002/ejsp.2090'),
];
/** The same line all day, another one tomorrow. */
export const tipOf = (k: DayKey): Tip => TIPS[((between('2026-01-01', k) % TIPS.length) + TIPS.length) % TIPS.length] ?? TIPS[0] ?? t('', '', '');
