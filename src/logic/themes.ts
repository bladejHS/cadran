/* The four papers. The style sheet takes every colour from this table, so a whole page changes with one choice. */
export type Theme = 'hartie' | 'cerneala' | 'salvie' | 'nisip';
export const THEMES: Theme[] = ['hartie', 'cerneala', 'salvie', 'nisip'];
export const isTheme = (v: unknown): v is Theme => THEMES.some((t) => t === v);

export interface Lacquer {
  name: string; line: string; pale: boolean;
  page: string; deep: string; mid: string; hi: string; ink: string; metal: string; hand: string; accent: string; night: string;
  /** Work, movement, home, people, mind, rest, shift. */
  areas: [string, string, string, string, string, string, string];
}

/** The colours of the areas are the same on every paper: only the page, the ink and the one accent change. */
const AREAS: Lacquer['areas'] = ['#3b62b5', '#c4603b', '#a9821a', '#b44f78', '#6a55b5', '#2c8573', '#7b8088'];

export const LACQUERS: Record<Theme, Lacquer> = {
  hartie: {
    name: 'Hârtie', line: 'Crem, cu cerneală neagră și roșu', pale: true,
    page: '#f5f1e8', deep: '#ebe5d8', mid: '#fffdf8', hi: '#ffffff', ink: '#1d1b17', metal: '#6c665c', hand: '#1d1b17', accent: '#c4432a', night: '#2a3146',
    areas: AREAS,
  },
  cerneala: {
    name: 'Cerneală', line: 'Alb rece, cu albastru de stilou', pale: true,
    page: '#f2f3f1', deep: '#e4e7e6', mid: '#ffffff', hi: '#ffffff', ink: '#17202b', metal: '#5f6874', hand: '#17202b', accent: '#2848a8', night: '#24304a',
    areas: AREAS,
  },
  salvie: {
    name: 'Salvie', line: 'Verde pal, cu verde de pădure', pale: true,
    page: '#eef0e8', deep: '#e1e5da', mid: '#fcfdf9', hi: '#ffffff', ink: '#1a221c', metal: '#5e685f', hand: '#1a221c', accent: '#2f7652', night: '#26333a',
    areas: AREAS,
  },
  nisip: {
    name: 'Nisip', line: 'Bej cald, cu teracotă', pale: true,
    page: '#f3ece1', deep: '#e8dfd1', mid: '#fffcf7', hi: '#ffffff', ink: '#2a2118', metal: '#6e6253', hand: '#2a2118', accent: '#b25a1c', night: '#2f2c3c',
    areas: AREAS,
  },
};
