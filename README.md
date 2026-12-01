# Contract Review

A simple web app for reviewing a contract with a chat assistant. Upload a PDF, read it on the left, and ask questions about it on the right. Built with plain HTML, CSS and JavaScript: no frameworks, no npm, no build step.

## Features

- **PDF upload:** drag and drop a PDF or click to browse.
- **Contract preview:** the PDF displays in the left panel using the browser's built-in viewer.
- **Chat panel:** ask questions about the contract and see answers on the right.
- **Independent scrolling:** the contract and the chat scroll separately, so you can read while you ask.
- **Cited answers:** each reply shows the answer, the supporting contract clauses (citations), and a short reasoning note.
- **Webhook integration:** on Send, the uploaded PDF and your message go to your webhook, which returns the answer.
- **Responsive layout:** two columns on desktop, stacked on small screens.

## Run locally

1. Download or clone this folder.
2. Open `index.html` in your browser (double-click it).

That's all you need to see the interface. To use the chat, connect your webhook:

1. Open `app.js`.
2. Set `WEBHOOK_URL` at the top to your webhook URL.

If you serve the folder locally instead of opening the file directly, this also works:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Webhook contract

The app sends a `multipart/form-data` POST with two fields:

| Field | Value |
| --- | --- |
| `file` | the uploaded PDF |
| `message` | the user's question |

It expects a JSON object back:

```json
{
  "response": "Final answer based only on the contract",
  "citation": ["Section 2: exact clause text"],
  "reasoning": "1-2 sentences on how the citations support the answer"
}
```

If the contract doesn't contain the answer, `response` should be `"This information is not mentioned in the contract."`, `citation` should be `[]`, and `reasoning` should be `""`.

**CORS:** your webhook must allow requests from the page's origin, or the browser will block the call.

## Files

- `index.html` — page structure
- `styles.css` — navy and orange styling
- `app.js` — upload, PDF preview, chat and webhook logic
