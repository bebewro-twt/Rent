# Instalarea backendului pe Google

Backendul aplicatiei este un script Google Apps Script care foloseste un Google Sheet ca baza de
date. Nu ai nevoie de niciun server si totul incape in cota gratuita a unui cont Google obisnuit.

Parcurge pasii in ordine. Dureaza aproximativ 10 minute.

---

## Pasul 1 — Creeaza documentul Google Sheets

1. Intra pe <https://sheets.new> (se creeaza un document nou, gol).
2. Redenumeste documentul, de exemplu `Rent a Car - baza de date`.
3. Lasa tabul deschis, vei lucra tot de aici.

Nu trebuie sa creezi manual niciun tabel sau cap de tabel — le genereaza scriptul la pasul 4.

---

## Pasul 2 — Deschide editorul de script

In documentul Sheets, din meniu: **Extensions → Apps Script**.

Se deschide un tab nou cu un fisier `Cod.gs` care contine ceva de genul
`function myFunction() { }`.

---

## Pasul 3 — Copiaza codul

1. Sterge tot ce este in editor (Ctrl+A, apoi Delete).
2. Deschide fisierul `google-apps-script/Cod.gs` din acest proiect, selecteaza tot continutul si
   copiaza-l.
3. Lipeste-l in editorul Apps Script.
4. Salveaza cu **Ctrl+S**.

Optional, redenumeste proiectul din stanga sus (de exemplu `Rent a Car API`).

---

## Pasul 4 — Ruleaza `setup()`

1. In bara de sus a editorului este un dropdown cu numele functiilor. Alege **`setup`**.
2. Apasa **Run**.
3. Prima rulare cere permisiuni:
   - **Review permissions** → alege contul tau Google.
   - Apare ecranul "Google hasn't verified this app". Este normal, aplicatia este a ta.
     Apasa **Advanced** → **Go to ... (unsafe)** → **Allow**.

Cand se termina, intoarce-te in Google Sheets. Vei vedea 6 foi noi: `Masini`, `Clienti`,
`Rezervari`, `Cheltuieli`, `Amenzi`, `Setari`, fiecare cu capul de tabel completat.

> Poti sterge linistit foaia implicita `Sheet1` / `Foaie1`.

---

## Pasul 5 — Genereaza si seteaza secretul

Secretul este o parola lunga care se afla **doar** intre Vercel si Apps Script. Fara ea, oricine
ar putea scrie in baza ta de date, pentru ca aplicatia web trebuie publicata public.

1. Alege functia **`genereazaSecret`** din dropdown si apasa **Run**.
2. Deschide **View → Logs** (sau Ctrl+Enter). Vei vedea o linie de forma
   `Secret generat (copiaza-l): a1b2c3...`. Copiaza acel sir.
3. In cod, gaseste functia `seteazaSecret()` (aproximativ linia 247) si inlocuieste

   ```js
   var SECRET = 'PUNE-AICI-SECRETUL-TAU-LUNG-SI-ALEATOR';
   ```

   cu secretul copiat:

   ```js
   var SECRET = 'a1b2c3...';
   ```

4. Salveaza (Ctrl+S), alege functia **`seteazaSecret`** si apasa **Run**.

**Pastreaza secretul intr-un loc sigur** — il vei pune identic pe Vercel, in variabila
`GAS_SECRET`.

> **Modifica doar linia `var SECRET = ...`.** Textul `PUNE-AICI` mai apare o data, mai jos, in
> linia cu `if` — aceea este verificarea care te anunta daca ai uitat sa pui secretul. Daca o
> modifici si pe ea, verificarea se compara cu ea insasi si functia da eroare la nesfarsit.
>
> Daca uiti complet sa inlocuiesti textul, functia arunca intentionat o eroare, ca sa nu ramai cu
> un secret public.

---

## Pasul 6 — Publica aplicatia web

1. Dreapta sus: **Deploy → New deployment**.
2. La stanga, langa "Select type", apasa roata dintata → alege **Web app**.
3. Completeaza:
   - **Description**: `v1`
   - **Execute as**: **Me (adresa ta)**
   - **Who has access**: **Anyone**
4. Apasa **Deploy** si aproba eventualele permisiuni.
5. Copiaza **Web app URL**. Arata asa:

   ```
   https://script.google.com/macros/s/AKfycb....../exec
   ```

Aceasta este valoarea pentru variabila `GAS_URL` pe Vercel.

> **"Anyone" nu inseamna ca datele sunt publice.** Scriptul refuza orice cerere care nu contine
> secretul de la pasul 5. Setarea este necesara doar pentru ca serverul Vercel sa poata apela
> scriptul fara sa fie logat cu contul tau Google.

---

## Pasul 7 — Activeaza alertele zilnice pe email

1. Alege functia **`instaleazaTriggere`** din dropdown si apasa **Run**.
2. Aproba permisiunile pentru trimiterea de email, daca sunt cerute.

De acum, in fiecare zi la ora 08:00 primesti pe email un tabel cu:

- ITP, RCA, CASCO, rovinieta si revizie care expira in urmatoarele 30 de zile (sau au expirat deja);
- amenzi al caror termen de plata se apropie;
- masini care trebuie returnate.

Adresa de email si numarul de zile se schimba din aplicatie, in pagina **Setari**. Daca lasi
campul de email gol, alertele ajung la contul Google pe care ai instalat scriptul.

---

## Cum modifici scriptul mai tarziu

Dupa orice modificare a codului trebuie sa republici, altfel Vercel foloseste in continuare
versiunea veche:

**Deploy → Manage deployments** → apasa creionul (Edit) → **Version: New version** → **Deploy**.

URL-ul ramane acelasi, deci nu trebuie sa schimbi nimic pe Vercel.

---

## Actualizarea la versiunea cu poze

Versiunea care permite atasarea unei poze la fiecare masina are nevoie de trei lucruri in plus.
Parcurge-le in ordine.

1. **Inlocuieste codul.** Copiaza din nou tot continutul fisierului `Cod.gs` din proiect si
   lipeste-l peste cel din editor (Ctrl+A, Ctrl+V), apoi salveaza.

   > Daca ai personalizat `seteazaSecret()` cu secretul tau, nu-l pierzi: secretul este salvat
   > separat, in proprietatile scriptului, si ramane acolo. Nu trebuie sa il pui din nou.

2. **Ruleaza `setup()` inca o data.** Adauga cele trei coloane noi in foaia `Masini`
   (`pozaId`, `pozaThumb`, `monedaAchizitie`) fara sa atinga datele existente.

   La aceasta rulare, Google iti va cere o **permisiune noua, pentru Google Drive**. Este
   normala si necesara: acolo se salveaza pozele. Aproba la fel ca prima data:
   **Advanced** → **Go to ... (unsafe)** → **Allow**.

3. **Republica aplicatia web**, ca la sectiunea de mai sus. Fara acest pas, aplicatia de pe
   Vercel continua sa foloseasca versiunea veche si iti va spune ca actiunea nu este cunoscuta.

### Unde ajung pozele

La prima poza incarcata, scriptul creeaza in Google Drive-ul tau un folder numit
**"Rent a Car - Poze masini"**. Fisierele raman private: nu sunt partajate cu nimeni, iar
aplicatia le afiseaza doar dupa ce te-ai autentificat cu parola.

In foaia `Masini`, coloana `pozaId` retine identificatorul fisierului, iar `pozaThumb` o
miniatura foarte mica, folosita in lista flotei. Nu le modifica manual.

Cand stergi poza din aplicatie sau stergi masina, fisierul din Drive este mutat la gunoi
automat, deci nu se aduna fisiere orfane.

---

## Verificare rapida

Deschide in browser `GAS_URL` cu `?action=ping` la final, adica:

```
https://script.google.com/macros/s/AKfycb....../exec?action=ping
```

Trebuie sa primesti exact:

```json
{"ok":true,"mesaj":"API Rent a Car functioneaza","versiune":"1.0.0"}
```

Daca deschizi adresa fara `?action=ping`, primesti in schimb:

```json
{"ok":true,"mesaj":"Foloseste POST pentru operatiuni."}
```

Si acesta este un raspuns corect. Ce conteaza in ambele cazuri este `"ok":true` — inseamna ca
Google iti executa scriptul.

Vei observa ca adresa din bara de browser se schimba in `script.googleusercontent.com/macros/echo`.
Este normal: Google ruleaza scriptul pe `/exec` si apoi afiseaza rezultatul de pe alt domeniu.
Adresa pe care o pui in `GAS_URL` ramane cea care se termina cu `/exec`.

Daca primesti in schimb o pagina de eroare Google sau un ecran de login, reia pasul 6 si verifica
**Execute as: Me** si **Who has access: Anyone**.

Nu iti face griji ca adresa raspunde fara secret: prin `GET` nu se poate citi si nu se poate
modifica nimic. Toate operatiunile reale merg pe `POST` si sunt respinse fara secretul corect.

---

## Probleme frecvente

| Simptom | Cauza si rezolvare |
| --- | --- |
| `Neautorizat: secret invalid.` | Valoarea din `GAS_SECRET` pe Vercel nu e identica cu cea salvata la pasul 5. Ruleaza din nou `seteazaSecret` si copiaza exact acelasi text pe Vercel (fara spatii in plus). |
| `Foaia "..." nu exista. Ruleaza setup().` | Nu a rulat `setup()` sau ai redenumit o foaie. Ruleaza din nou `setup()`. |
| Modificarile din cod nu se vad | Nu ai republicat. Vezi sectiunea "Cum modifici scriptul mai tarziu". |
| Datele calendaristice apar decalate cu o zi | Verifica fusul orar al proiectului: **Project Settings → Time zone** trebuie sa fie `(GMT+02:00) Bucharest`. |
| Nu primesti emailuri | Ruleaza manual `trimiteAlerteZilnice` si vezi logurile. Verifica si folderul Spam. Un cont Gmail gratuit poate trimite ~100 emailuri/zi, mai mult decat suficient. |
