# React Encryption App (Vite + React)

This project is a React conversion of your original `index.html` encryption demo.
It is a **single-component** app (`src/App.jsx`) that implements:
- Key generation using prime exponentiation modulo 95.
- Encryption producing cipher numbers and Y values.
- Decryption using the modular inverse key.

## Run locally

1. Unzip the project and navigate into the folder
2. Install dependencies
```bash
npm install
```
3. Run the dev server
```bash
npm run dev
```
4. Open the browser at the printed URL (usually http://localhost:5173)

## Notes
- The character set uses 95 characters (A-Z, a-z, 0-9 and selected symbols).
- Keep P1 and P2 as prime numbers >= 10 for this demo.
- This is educational code — do not use for production cryptography.
