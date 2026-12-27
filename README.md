# Cadran

Un panou pentru ziua ta: sarcini, obiceiuri, obiective, jurnal, notițe și concentrare, așezate după somn și după ture. O
aplicație web care se pune pe ecranul principal al telefonului și merge fără internet. Datele rămân pe telefon.

## Ce are

- **Acasă** strânge ziua într-un singur loc: cerul de acum sau poza ta, ce încape până la următorul lucru, patru cifre
  (sarcini, obiceiuri, obiective, focus), lista de azi, obiceiurile săptămânii, obiectivele, inelele săptămânii,
  jurnalul, notițele, luna, câteva unelte și ideea zilei.
- **Plan** arată săptămâna ca o fâșie de zile și ziua pe ore. Lucrurile se trag cu degetul, iar ziua se poate așeza singură.
- **Sarcini** pe zile sau în cele patru cutii Urgent și important.
- **Obiceiuri**: săptămâna ca un șir de perle, treapta pe care a ajuns fiecare obicei și jumătatea de an în pătrate.
- **Obiective**: 18 gata împărțite în pași sau unul al tău, cu un număr de urmărit, ritmul față de dată, planuri
  dacă–atunci și WOOP.
- **Ghiduri**: 12 drumuri pe trepte, fiecare cu semnul după care știi că e timpul pentru treapta următoare.
- **Unelte**: 14 metode scurte, de la respirație și „Golește-ți mintea” la bilanțul săptămânii.
- **Jurnal** cu starea și energia zilei și o întrebare pe zi; **Notițe** cu căutare.
- **Focus** e un cronograf pentru un singur lucru.
- **Turele** mută tot restul: ora de trezire, somnul, ultima cafea și momentul fiecărui obicei se calculează din tură.

Are patru teme și două locuri pentru pozele tale, care nu pleacă de pe telefon.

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
