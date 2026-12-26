# Cadran

Obiceiuri, plan și concentrare pe un singur cadran de 24 de ore. O aplicație web care se pune pe ecranul principal al
telefonului și merge fără internet. Datele rămân pe telefon.

## Cum e gândită

- **Azi** e cadranul întreg: arcurile sunt planul, mărgelele sunt obiceiurile, porțiunea cu stele e somnul.
- **Plan** e același inel, desfășurat pe ore. Lucrurile se trag cu degetul, iar ziua se poate așeza singură.
- **Obiceiuri** arată săptămâna ca un șir de perle și jumătatea de an în pătrate.
- **Focus** e un cronograf: un tur înseamnă o oră.
- **Turele** mută tot restul: ora de trezire, somnul, ultima cafea și momentul fiecărui obicei se calculează din tură.

Obiceiurile propuse sunt alese după dovezi. Fiecare are studiul lui, cu link, în `src/logic/catalogue.ts`; unul singur nu
are, iar aplicația o spune.

## Cum e făcută

TypeScript fără framework, construit cu Vite.

| Unde | Ce |
|---|---|
| `src/logic` | regulile, fără nimic din ecran, cu teste |
| `src/dial` | cadranul desenat în WebGL2: `glsl.ts` cadranul, `movement.ts` filmul de deschidere, `stage.ts` camera |
| `src/ui` | paginile și fișele |
| `design` | icoana, desenată de același shader ca și cadranul |

```
npm install
npm run dev     # http://localhost:5173/cadran/
npm test
npm run build   # verifică tipurile, construiește și scrie service worker-ul
npm run icons   # icoanele și imaginile de pornire, din design/
```

Fontul e League Spartan, sub licența SIL Open Font (`public/fonts/OFL.txt`).
