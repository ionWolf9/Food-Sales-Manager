Σύστημα εσωτερικής διαχείρισης παραγγελιών για εταιρείες εμπορίας αγροτικών προϊόντων.

---

## Τεχνολογίες

| Επίπεδο | Τεχνολογία |
|---|---|
| Desktop Shell | Electron |
| UI Framework | React 18 + Vite |
| Βάση Δεδομένων | SQLite (better-sqlite3) |
| Επικοινωνία | Electron IPC + Preload |
| Styling | Custom CSS (inline styles) |
| Build | electron-builder |

---

## Δομή Project

```
AgroManager/
├── main.js                  # Electron Main Process — παράθυρο, IPC handlers
├── preload.js               # Bridge UI ↔ βάση (Context Isolation)
├── package.json
├── database/
│   └── db.js                # SQLite schema, queries, migrations
└── agroManager/
    └── renderer/            # React app (Vite)
        ├── index.html
        └── src/
            ├── App.jsx              # Router / navigation history
            ├── main.jsx
            ├── index.css            # Global styles
            ├── components/
            │   ├── EntityImage.jsx  # Εικόνα οντότητας (προϊόν/πελάτης/προμηθευτής)
            │   ├── LoginLogo.jsx    # Logo οθόνης εισόδου
            │   ├── LogoUpload.jsx   # Logo dashboard
            │   └── OrderFiles.jsx   # Αρχεία/έγγραφα παραγγελίας
            └── screens/
                ├── Login.jsx        # Οθόνη εισόδου με κωδικό
                ├── Dashboard.jsx    # Αρχική σελίδα
                ├── Suppliers.jsx    # Προμηθευτές (παραγωγοί)
                ├── Clients.jsx      # Πελάτες
                ├── Products.jsx     # Προϊόντα + ιστορικό τιμών
                ├── Orders.jsx       # Παραγγελίες τρέχουσας χρονιάς
                └── History.jsx      # Ιστορικό προηγούμενων χρονιών
```

---

## Βάση Δεδομένων

```
settings          → κωδικός, logo paths, login background
producers         → προμηθευτές (παραγωγοί)
clients           → πελάτες
products          → κατάλογος προϊόντων
product_prices    → ιστορικό τιμών ανά προϊόν
orders            → παραγγελίες (ανά χρονιά)
order_items       → γραμμές παραγγελίας (προϊόν + ποσότητα)
order_files       → συνημμένα αρχεία παραγγελίας
```

Η βάση αποθηκεύεται τοπικά στο:
```
Windows: C:\Users\{user}\AppData\Roaming\agromanager\agromanager.db
```

Φωτογραφίες και αρχεία αποθηκεύονται στο:
```
C:\Users\{user}\AppData\Roaming\agromanager\photos\
C:\Users\{user}\AppData\Roaming\agromanager\order_files\
```

---

## Εγκατάσταση & Εκτέλεση

### Προαπαιτούμενα
- Node.js v18+
- npm v9+

### Πρώτη εκτέλεση

```bash
# 1. Αποσυμπίεση του project
cd AgroManager

# 2. Εγκατάσταση βασικών dependencies
npm install

# 3. Εγκατάσταση renderer dependencies
cd agroManager/renderer
npm install
cd ../..

# 4. Rebuild του better-sqlite3 για το Electron
npx electron-rebuild -f -w better-sqlite3

# 5. Εκτέλεση σε development mode
npm run dev
```

### Scripts

| Script | Περιγραφή |
|---|---|
| `npm run dev` | Development mode (Vite + Electron παράλληλα) |
| `npm run build` | Build για παραγωγή (.exe) |
| `npm start` | Εκτέλεση χωρίς Vite dev server |

---

## Λειτουργίες

### Dashboard
- Ζωντανό ρολόι και ημερομηνία
- Shortcuts για όλες τις ενότητες
- Παραγγελίες που αποστέλλονται αυτή την εβδομάδα ή τον μήνα
- Προϊόντα με επικείμενη λήξη τιμής
- Προσαρμόσιμο background header και logo εταιρείας

### Προμηθευτές
- Λίστα προμηθευτών (master-detail layout)
- Inline επεξεργασία στοιχείων
- Φωτογραφία προμηθευτή
- Σύνδεση με προϊόντα

### Πελάτες
- Λίστα πελατών με ιστορικό παραγγελιών
- Inline επεξεργασία
- Φωτογραφία πελάτη
- Αυτόματη διαγραφή παραγγελιών κατά τη διαγραφή πελάτη

### Προϊόντα
- Κατάλογος με φωτογραφία, κωδικό, κατηγορία
- Ιστορικό τιμών με ημερομηνία ισχύος
- Γράφημα εξέλιξης τιμής
- Σύνδεση με προμηθευτή και πελάτες

### Παραγγελίες
- Οργάνωση ανά μήνα
- Φίλτρα: Εβδομάδα / Μήνας / Εκκρεμείς / Όλες
- Χρωματική κωδικοποίηση επείγουσας αποστολής
- Καρτέλα παραγγελίας με πλήρη στοιχεία:
  - Πελάτης, ημερομηνίες, κατάσταση
  - Όροι παράδοσης (FOB / CIF / Ex Works / DAP)
  - Προμήθεια %
  - Αριθμός προτιμολογίου
  - Προϊόντα με ποσότητα και παραγωγό
  - Συνημμένα αρχεία (PDF, Excel, Word, εικόνες)
- Αρίθμηση παραγγελιών ανά χρονιά (#1, #2, ...)
- Αυτόματη μεταφορά στο Ιστορικό με αλλαγή χρονιάς

### Ιστορικό
- Φάκελοι ανά χρονιά
- Πλήρης πρόσβαση σε παλαιές παραγγελίες
- Επεξεργασία, διαγραφή, αρχεία
- Οργάνωση ανά μήνα

### Ασφάλεια
- Προστασία με κωδικό κατά την είσοδο
- Ο κωδικός αποθηκεύεται τοπικά στη βάση
-  Σε μελλοντική έκδοση μπορεί να προστεθεί UI για αλλαγή κωδικού μέσα από την εφαρμογή.

---

## Αποθήκευση & Ασφάλεια Δεδομένων

Όλα τα δεδομένα αποθηκεύονται **τοπικά** στον υπολογιστή. Δεν υπάρχει σύνδεση με internet και δεν αποστέλλονται δεδομένα πουθενά. Για backup αρκεί να αντιγράψεις τον φάκελο:

```
C:\Users\{user}\AppData\Roaming\agromanager\
```

---

## Γνωστά Θέματα & Μελλοντικές Βελτιώσεις

- [ ] UI για αλλαγή κωδικού μέσα από την εφαρμογή
- [ ] Export παραγγελιών σε PDF / Excel
- [ ] Backup & restore της βάσης μέσα από την εφαρμογή
- [ ] Στατιστικά πωλήσεων ανά πελάτη / προϊόν / περίοδο
- [ ] Προσθήκη πολλαπλών χρηστών με διαφορετικά δικαιώματα
- [ ] Αναζήτηση σε όλες τις ενότητες

---

## Ανάπτυξη

Το project αναπτύχθηκε με τη βοήθεια του Claude (Anthropic).

Η τεχνολογική στοίβα επιλέχθηκε για:
- **Offline λειτουργία** — δεν απαιτείται σύνδεση internet
- **Απλή εγκατάσταση** — ένα .exe αρχείο για τον τελικό χρήστη
- **Επεκτασιμότητα** — εύκολη προσθήκη νέων λειτουργιών
- **Φορητότητα** — δυνατότητα μετατροπής σε web app στο μέλλον
