/* The four lacquers. The style sheet takes every colour from this table, so a whole page changes with one choice. */
export type Theme = 'smarald' | 'miez' | 'argint' | 'onix';
export const THEMES: Theme[] = ['smarald', 'miez', 'argint', 'onix'];
export const isTheme = (v: unknown): v is Theme => THEMES.some((t) => t === v);

export interface Lacquer {
  name: string; line: string; pale: boolean;
  page: string; deep: string; mid: string; hi: string; ink: string; metal: string; hand: string; accent: string; night: string;
  /** Work, movement, home, people, mind, rest, shift. */
  areas: [string, string, string, string, string, string, string];
}

export const LACQUERS: Record<Theme, Lacquer> = {
  smarald: {
    name: 'Smarald', line: 'Verde adânc, cu accente de coral', pale: false,
    page: '#041c17', deep: '#04251d', mid: '#0d5c48', hi: '#5fdcb0', ink: '#f5f0e4', metal: '#dfe6e3', hand: '#eef2f0', accent: '#ff9e80', night: '#03101f',
    areas: ['#6fb1ff', '#ff8f6b', '#f6c859', '#f48fb8', '#b9a2ff', '#7fe3cf', '#c9d3cf'],
  },
  miez: {
    name: 'Miezul nopții', line: 'Albastru de cerneală, cu galben', pale: false,
    page: '#07111f', deep: '#081a33', mid: '#1b4f93', hi: '#7fb8ff', ink: '#f0f3f8', metal: '#dde3ec', hand: '#eef2f8', accent: '#ffd166', night: '#02060f',
    areas: ['#6fb1ff', '#ff8f6b', '#f6c859', '#f48fb8', '#b9a2ff', '#7fe3cf', '#c7cfdb'],
  },
  argint: {
    name: 'Argint', line: 'Deschis, cu albastru și roșu', pale: true,
    page: '#d9dbd7', deep: '#c9ccca', mid: '#e3e4e0', hi: '#ffffff', ink: '#1a2430', metal: '#5f6b78', hand: '#2b55b0', accent: '#d2472b', night: '#1c2a45',
    areas: ['#2e6fd6', '#d9532c', '#c98a00', '#c93d7c', '#7350d6', '#16897a', '#66717d'],
  },
  onix: {
    name: 'Onix', line: 'Negru lucios, cu roșu', pale: false,
    page: '#0b0b0d', deep: '#0d0d10', mid: '#34353b', hi: '#c3c7d2', ink: '#f6f5f2', metal: '#dcdde0', hand: '#f0f1f3', accent: '#ff5a48', night: '#04050a',
    areas: ['#6fb1ff', '#ff8f6b', '#f6c859', '#f48fb8', '#b9a2ff', '#7fe3cf', '#c6c8ce'],
  },
};
