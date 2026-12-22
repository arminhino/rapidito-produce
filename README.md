# Rapidito Produce

Static site plus one function. Pushing to `main` deploys to Vercel.

- `index.html`, `404.html`, `assets/`: the site
- `api/quote.js`: emails quote requests through Resend

## Turn on direct quote emails
1. Create a Resend account with rapidito.produce@gmail.com.
2. Add the key in Vercel as `RESEND_API_KEY` (Settings > Environment Variables), then redeploy.

Until the key is set, the form opens the visitor's email app with the request filled in.
