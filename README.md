# Cadran

Un panou pentru ziua ta: sarcini, obiceiuri, obiective, jurnal, notițe și concentrare, așezate după somn și după ture. O
aplicație web care se pune pe ecranul principal al telefonului și merge fără internet. Datele rămân pe telefon.

## Ce are

Aplicația are patru locuri, în bara de jos: **Azi**, **Obiceiuri**, **Focus** și **Eu**. Fiecare loc are sus filele lui.

- **Azi → Azi**: data, ce încape până la următorul lucru, un singur sfat, trei cifre (sarcini, obiceiuri, focus) și
  lista zilei pe ore, cu obiceiurile printre lucruri.
- **Azi → Plan** arată săptămâna ca o fâșie de zile și ziua pe ore. Lucrurile se trag cu degetul, iar ziua se poate
  așeza singură.
- **Azi → Sarcini** pe zile sau în cele patru cutii Urgent și important.
- **Obiceiuri → Obiceiuri**: săptămâna ca un șir de cercuri, treapta pe care a ajuns fiecare obicei și jumătatea de an
  în pătrate.
- **Obiceiuri → Obiective**: 18 gata împărțite în pași sau unul al tău, cu un număr de urmărit, ritmul față de dată,
  planuri dacă–atunci și WOOP.
- **Obiceiuri → Ghiduri**: 12 drumuri pe trepte, fiecare cu semnul după care știi că e timpul pentru treapta următoare.
- **Focus → Cronometru** pentru un singur lucru; **Focus → Unelte**: 14 metode scurte.
- **Eu**: **Jurnal** cu starea și energia zilei și o întrebare pe zi, **Notițe** cu căutare, **Bilanț** și **Setări**.
- **Turele** mută tot restul: ora de trezire, somnul, ultima cafea și momentul fiecărui obicei se calculează din tură.

Arată ca o agendă de hârtie, în patru culori deschise (Hârtie, Cerneală, Salvie, Nisip), și are două locuri pentru pozele tale, care nu pleacă de pe telefon.

Obiceiurile, obiectivele, ghidurile și uneltele sunt alese după dovezi. Fiecare are studiul lui, cu link, în `src/logic`
(`catalogue.ts`, `goalbook.ts`, `guides.ts`, `tips.ts`); un singur obicei nu are, iar aplicația o spune.

## Cum e făcută

TypeScript fără framework, construit cu Vite.

| Unde | Ce |
|---|---|
| `src/logic` | regulile, fără nimic din ecran, cu teste |
| `src/ui` | paginile și fișele |
| `design` | icoana aplicației |

```
npm install
npm run dev     # http://localhost:5173/cadran/
npm test
npm run build   # verifică tipurile, construiește și scrie service worker-ul
npm run icons   # icoanele și imaginile de pornire, din design/
```

Fontul e League Spartan, sub licența SIL Open Font (`public/fonts/OFL.txt`).
