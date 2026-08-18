# Rent a Car Manager

Aplicatie privata pentru administrarea unei firme de inchirieri auto: flota, rezervari, clienti,
contracte, cheltuieli, amenzi, rapoarte de profitabilitate si alerte de scadenta pe email.

Rulează pe **Vercel** (interfata) + **Google Apps Script cu Google Sheets** (baza de date).
Ambele sunt gratuite pentru volumul unei firme mici.

---

## Ce face

| Modul | Ce rezolva |
| --- | --- |
| **Panou** | Situatia zilei: masini disponibile, venit si profit pe luna curenta, bani de incasat, predarile si returnarile de azi. |
| **Rezervari** | Lista + calendar lunar pe masina. Calculeaza automat zilele si totalul, avertizeaza cand masina e deja rezervata in perioada aleasa, iar butoanele **Preda** / **Finalizeaza** muta si statusul masinii si actualizeaza kilometrajul. |
| **Flota** | Fisa completa a masinii, cu scadentele ITP / RCA / CASCO / rovinieta / revizie colorate dupa urgenta. Fiecare masina poate avea o poza, facuta pe loc cu camera telefonului sau aleasa din galerie. Pretul de achizitie se poate tine in RON sau EUR, independent de moneda de inchiriere. |
| **Clienti** | Date de identificare, permis, istoric de inchirieri si valoare generata, marcaj blacklist. |
| **Contracte** | Contract de inchiriere + proces verbal de predare-primire, gata de printat sau salvat ca PDF. |
| **Cheltuieli** | Costuri pe masina si pe categorie (service, piese, RCA, leasing etc.). |
| **Amenzi** | Cand introduci data contraventiei, aplicatia gaseste singura ce client avea masina atunci si i-o atribuie. Urmareste cat ai recuperat si cat a ramas in sarcina firmei. |
| **Rapoarte** | Venit, cheltuieli, amenzi nerecuperate, profit si grad de utilizare, defalcate pe fiecare masina. |
| **Alerte** | Email zilnic cu tot ce expira in urmatoarele 30 de zile. |

Accesul este protejat cu parola. Nu exista pagina publica — este un instrument intern.

Interfata este gandita sa functioneze la fel de bine pe telefon ca pe calculator: pe ecran mic
tabelele arata doar coloanele dupa care cauti, campurile au dimensiunea la care iOS nu mai
mareste pagina la fiecare atingere, iar ferestrele de editare ocupa tot ecranul. Adaugata pe
ecranul principal al telefonului, se deschide ca o aplicatie obisnuita.

### Pozele masinilor

Pozele sunt micsorate in browser inainte de trimitere, deci o fotografie de 8 MB facuta cu
telefonul ajunge la cateva sute de kiloocteti. Fisierul se salveaza in Google Drive-ul tau,
intr-un folder creat automat, iar in Sheets ramane doar identificatorul lui plus o miniatura
foarte mica, folosita in lista flotei.

Nicio poza nu devine publica: sunt servite printr-o ruta a aplicatiei, protejata de aceeasi
parola. Motivul pentru care nu stau direct in Sheets este simplu — o celula accepta maximum
50.000 de caractere, sub dimensiunea oricarei fotografii.

---

## Ce iti trebuie

- Un cont Google (pentru Sheets + Apps Script)
- Un cont GitHub (gratuit)
- Un cont Vercel (gratuit, se poate crea direct cu contul GitHub)
- Node.js 18 sau mai nou, doar daca vrei sa rulezi si local

---

## Instalare — partea 1: baza de date pe Google

Urmeaza pasii din **[google-apps-script/INSTRUCTIUNI.md](google-apps-script/INSTRUCTIUNI.md)**.

La final ai doua valori, de care ai nevoie mai jos:

- `GAS_URL` — adresa aplicatiei web, se termina cu `/exec`
- `GAS_SECRET` — secretul lung generat de script

---

## Instalare — partea 2: interfata pe Vercel

### 1. Urca proiectul pe GitHub

Din folderul proiectului:

```bash
git init && git add . && git commit -m "Rent a Car Manager"
```

Creeaza un repository **privat** pe <https://github.com/new>, apoi leaga-l si trimite codul
(inlocuieste `utilizator` si `nume-repo`):

```bash
git remote add origin https://github.com/utilizator/nume-repo.git && git branch -M main && git push -u origin main
```

Fisierul `.env.local`, cu parolele tale, este ignorat de git si nu ajunge pe GitHub.

### 2. Importa proiectul in Vercel

1. Intra pe <https://vercel.com/new>.
2. Conecteaza contul GitHub si alege repository-ul creat mai sus.
3. Vercel detecteaza singur Next.js — nu schimba nimic la Build Command sau Output Directory.
4. **Inainte de a apasa Deploy**, deschide sectiunea **Environment Variables** si adauga patru
   variabile:

| Nume | Valoare |
| --- | --- |
| `GAS_URL` | URL-ul care se termina cu `/exec`, de la pasul 6 din instructiunile Google |
| `GAS_SECRET` | Exact acelasi secret pe care l-ai salvat in Apps Script |
| `ADMIN_PASSWORD` | Parola cu care intri in aplicatie |
| `AUTH_SECRET` | Alt sir lung si aleator, diferit de `GAS_SECRET`, folosit pentru semnarea sesiunii |

Pentru `AUTH_SECRET` poti folosi orice sir de 40+ caractere aleatoare; il poti genera cu:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

5. Apasa **Deploy**. Dupa aproximativ un minut primesti adresa aplicatiei,
   de forma `https://nume-repo.vercel.app`.

### 3. Prima intrare

Deschide adresa, introdu parola din `ADMIN_PASSWORD`, apoi mergi la **Setari** si completeaza
datele firmei (denumire, CUI, reg. com., sediu, reprezentant, IBAN). Acestea apar automat pe
contracte si pe procesele verbale.

> Daca modifici mai tarziu o variabila de mediu in Vercel, trebuie sa redeployezi:
> **Deployments → ultimul deployment → ... → Redeploy**.

---

## Rulare locala (optional)

```bash
npm install
```

Creeaza un fisier `.env.local` pornind de la `.env.example`. Daca **omiti** `GAS_URL`, aplicatia
porneste in **mod demo**: datele se salveaza intr-un fisier local, `.data/demo.json`, si nu ai
nevoie de niciun cont Google ca sa te joci cu ea.

```bash
npm run dev
```

Apoi deschide <http://localhost:3000>.

> Modul demo este doar pentru testare pe calculatorul tau. Pe Vercel fisierele nu se pastreaza
> intre cereri, deci acolo `GAS_URL` este obligatoriu.

---

## Contracte in PDF

Din lista de rezervari, apasa **Contract**. Se deschide o pagina cu contractul si procesul verbal,
formatate pentru A4. Apasa **Printeaza** si, in fereastra de printare, alege
**Destination → Save as PDF**. Nu e nevoie de niciun program suplimentar.

---

## Cum e construita

```
src/
  app/
    (app)/            paginile protejate: panou, rezervari, masini, clienti,
                      cheltuieli, amenzi, rapoarte, setari
    api/data/         singurul punct prin care trec datele catre Google
    api/login/        autentificare
    documente/[id]/   contract + proces verbal, pentru printare
    login/
  lib/
    auth.ts           sesiune semnata HMAC-SHA256, in cookie httpOnly
    gas.ts            comunicarea cu Apps Script (sau cu modul demo)
    demo.ts           baza de date locala pentru dezvoltare
    store.tsx         starea aplicatiei in browser
    utils.ts          calcule de zile, bani, rapoarte
  middleware.ts       blocheaza orice ruta pentru vizitatorii nelogati
google-apps-script/
  Cod.gs              backendul: CRUD, disponibilitate, alerte, email
```

Cateva decizii care conteaza:

- `GAS_URL` si `GAS_SECRET` sunt citite **doar pe server**. Browserul nu le vede niciodata:
  toate cererile trec prin `/api/data`, care verifica sesiunea si accepta doar actiuni si tabele
  dintr-o lista fixa.
- Parola si secretele sunt comparate in **timp constant**, iar la parola gresita raspunsul este
  intarziat intentionat, ca sa nu poata fi ghicita prin incercari repetate.
- Cookie-ul de sesiune este `httpOnly` si semnat criptografic, valabil 14 zile.
- In Sheets, coloanele cu date calendaristice sunt formatate ca text, ca sa nu fie mutate de
  fusul orar.
- Scrierile in Sheets folosesc `LockService`, ca doua salvari simultane sa nu primeasca acelasi id.

---

## Intretinere

- **Backup**: in Google Sheets, `Fisier → Descarcare → Microsoft Excel`. Merita facut lunar.
- **Schimbarea parolei**: modifica `ADMIN_PASSWORD` in Vercel si redeployeaza.
- **Mai multi utilizatori**: toata echipa foloseste aceeasi parola. Daca pleaca cineva, schimba
  parola.
- **Limite Google**: cota gratuita acopera cu mult o firma cu zeci de masini si sute de rezervari
  pe luna.
