# Mutarea proiectului pe Mac, cu conturi noi

Ghid pentru un start curat: cod pe Mac, conturi noi de GitHub, Google si Vercel.
Datele vechi (masina de test, clientul, rezervarea) nu se transfera — pornim de la zero.

Parcurge sectiunile in ordine. Ordinea conteaza: Vercel are nevoie de GitHub si de Google
gata configurate.

---

## Inainte de toate: conturile

Cele trei conturi le creezi tu, cu datele tale:

| Cont | Unde | La ce foloseste |
| --- | --- | --- |
| GitHub | <https://github.com/signup> | Pastreaza codul |
| Google | <https://accounts.google.com/signup> | Baza de date (Sheets) si backendul (Apps Script) |
| Vercel | <https://vercel.com/signup> | Ruleaza aplicatia; te poti inregistra direct cu noul GitHub |

Cand ai cele trei conturi, continua mai jos.

---

## Pasul 1 — Pregatirea Mac-ului

1. **Node.js**, versiunea LTS, de pe <https://nodejs.org>. Verifica in Terminal:

   ```bash
   node --version
   ```

   Orice de la `v20` in sus este bine.

2. **Uneltele de linie de comanda** (contin Git):

   ```bash
   xcode-select --install
   ```

3. **GitHub CLI**, cel mai simplu mod de a te autentifica la GitHub. Daca ai Homebrew:

   ```bash
   brew install gh
   ```

---

## Pasul 2 — Aducerea codului

Copiaza pe Mac folderul `claude-mutare-mac` (stick USB sau Google Drive). Contine fisierul
`Rent.bundle`, care are tot proiectul si tot istoricul de commit-uri intr-un singur fisier.

Din Terminal, in locul unde vrei proiectul:

```bash
git clone ~/Desktop/claude-mutare-mac/Rent.bundle Rent
```

Apoi intri in folder si instalezi dependintele:

```bash
cd Rent && npm install
```

Sterge legatura catre repository-ul vechi, care apartine contului de care te desparti:

```bash
git remote remove origin
```

---

## Pasul 3 — Contul nou de GitHub

1. Autentifica-te:

   ```bash
   gh auth login
   ```

   Alege *GitHub.com* → *HTTPS* → *Login with a web browser* si intra cu **contul nou**.

2. Pune identitatea pe care o vor purta commit-urile (inlocuieste `UTILIZATOR-NOU`):

   ```bash
   git config user.name "UTILIZATOR-NOU"
   ```

   ```bash
   git config user.email "UTILIZATOR-NOU@users.noreply.github.com"
   ```

   Adresa `@users.noreply.github.com` este cea mascata oferita de GitHub, deci adresa ta reala
   nu apare in istoric.

3. Creeaza repository-ul **privat** si trimite codul, dintr-o singura comanda:

   ```bash
   gh repo create Rent --private --source=. --remote=origin --push
   ```

Verifica pe <https://github.com> ca vezi fisierele in noul cont.

---

## Pasul 4 — Contul nou de Google

Parcurge integral fisierul [google-apps-script/INSTRUCTIUNI.md](google-apps-script/INSTRUCTIUNI.md),
logat cu **contul Google nou**. Pe scurt, cei sapte pasi de acolo:

1. Creezi un Google Sheet gol
2. **Extensii → Apps Script**
3. Lipesti continutul fisierului `google-apps-script/Cod.gs`
4. Rulezi `setup()` — creeaza cele sase foi si cere permisiunile, inclusiv cea pentru Drive
5. Rulezi `genereazaSecret()`, pui secretul in `seteazaSecret()` si rulezi si aceasta functie
6. **Deploy → New deployment → Web app**, cu *Execute as: Me* si *Who has access: Anyone*
7. Rulezi `instaleazaTriggere()` pentru alertele zilnice pe email

La final ai doua valori de care ai nevoie la pasul urmator:

- **`GAS_URL`** — adresa care se termina cu `/exec`
- **`GAS_SECRET`** — secretul lung, generat la pasul 5

> Secretul vechi nu mai este valabil: apartine celuilalt cont Google. Genereaza unul nou.

---

## Pasul 5 — Contul nou de Vercel

1. Intra pe <https://vercel.com/new>, autentificat cu **contul nou**, si conecteaza noul cont
   de GitHub.
2. Alege repository-ul `Rent` si apasa **Import**.
3. Inainte de **Deploy**, deschide **Environment Variables** si adauga patru variabile:

   | Name | Valoare |
   | --- | --- |
   | `GAS_URL` | adresa care se termina cu `/exec`, de la pasul 4 |
   | `GAS_SECRET` | secretul generat la pasul 4 |
   | `ADMIN_PASSWORD` | parola cu care intri in aplicatie, o alegi tu |
   | `AUTH_SECRET` | alt sir lung si aleator, diferit de `GAS_SECRET` |

   Pentru `AUTH_SECRET` poti genera unul in Terminal:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. **Deploy**. Dupa aproximativ un minut primesti noua adresa `.vercel.app`.

---

## Pasul 6 — Rularea locala pe Mac

Creeaza fisierul `.env.local` in radacina proiectului, cu doua randuri:

```
ADMIN_PASSWORD=parola-ta-locala
AUTH_SECRET=orice-sir-lung-si-aleator
```

Apoi:

```bash
npm run dev
```

Fara `GAS_URL`, aplicatia porneste in **mod demo**, cu date salvate local in `.data/`. Asa e
bine pentru dezvoltare: testezi fara sa atingi datele reale din Sheets.

> `.env.local` nu ajunge niciodata pe GitHub. Este singurul fisier pe care il scrii manual pe
> fiecare calculator.

---

## Pasul 7 — Curatenie, dupa ce totul merge

Fa asta **numai dupa** ce ai verificat ca noua aplicatie functioneaza: te loghezi, adaugi o
masina si o vezi aparand in noul Google Sheet.

- Sterge proiectul vechi din Vercel (Settings → Advanced → Delete Project)
- Sterge repository-ul vechi `bebewro-twt/Rent` de pe GitHub
- In contul Google vechi poti sterge Sheet-ul, proiectul Apps Script si folderul
  "Rent a Car - Poze masini" din Drive

---

## Verificare finala

Aplicatia este complet mutata cand toate raspunsurile sunt "da":

- [ ] `git remote -v` arata repository-ul din contul nou de GitHub
- [ ] Adresa `.vercel.app` cere parola si te lasa sa intri
- [ ] Nu apare bannerul albastru "Mod demo activ" — semn ca legatura cu Google functioneaza
- [ ] Adaugi o masina si o vezi in foaia `Masini` din noul Sheet
- [ ] Adaugi o poza si apare un folder "Rent a Car - Poze masini" in noul Drive
- [ ] Completezi datele firmei la **Setari** si contractul le afiseaza corect
