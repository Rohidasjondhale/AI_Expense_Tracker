# AI Expense Tracker (React + Express + Gemini)

## Features
- Add expenses manually (title, description, amount, date).
- Type a natural-language expense such as "I spent 250 rupees on lunch today".
- Use browser voice recognition to fill the AI input.
- Gemini extracts title, description, amount, category and date.
- Review the extracted details and add them to the expense list.
- Expenses persist in browser localStorage.

## Requirements
- Node.js 20.19+ or 22.12+ recommended.
- A Gemini API key from https://aistudio.google.com/app/apikey
- Chrome or Edge recommended for speech recognition.

## 1. Start the backend
Open a terminal in the `server` folder:

```bash
npm install
```

Create `server/.env` using `.env.example` and paste your Gemini API key.

```bash
npm run dev
```

Backend runs at http://localhost:5000.

## 2. Start the frontend
Open a second terminal in the `client` folder:

```bash
npm install
npm run dev
```

Open the URL printed by Vite, normally http://localhost:5173.

## Example AI inputs
- I spent 350 rupees on dinner today.
- Yesterday I paid 120 for an auto ride.
- Bought groceries for 850 rupees on 2026-12-15.

## Notes
- The Gemini key belongs only in `server/.env`. Never put it in a Vite `VITE_` variable or commit it to Git.
- Voice recognition is provided by the browser SpeechRecognition API. It may require microphone permission and may not be supported in every browser.
- This is a standalone tutorial version: expenses are saved in localStorage, not MongoDB. You can later connect the `/api/expenses/extract` endpoint and save confirmed expenses through your existing MongoDB/Mongoose API.
