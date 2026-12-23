# cashflow-app 

## Sicherheit
- `index.html` enthält eine Content-Security-Policy: Skripte nur aus der App selbst, Netzverbindungen nur zu den eingetragenen Diensten.
- Neuer Dienst oder neues Inline-Skript: CSP anpassen (Hash neu berechnen), sonst schlägt der Block „Sicherheit“ in `tools/plausi.js` an.
- Die CSP schützt vor eingeschleustem Code, nicht vor einem übernommenen GitHub-Konto. Dafür: Passkey/2FA und Regelwerk für `main` (nur über Pull Requests, kein Force-Push).
