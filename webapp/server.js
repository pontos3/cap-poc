const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
app.use(express.urlencoded({ extended: true }));

const CAP_INTERNAL_URL = process.env.CAP_INTERNAL_URL;
const CAP_SITE_KEY = process.env.CAP_SITE_KEY;
const CAP_SECRET = process.env.CAP_SECRET;

function renderHtmlPage(filename, res) {
  const nonce = crypto.randomBytes(16).toString('base64');

  res.setHeader(
    'Content-Security-Policy',
    `default-src 'self'; script-src 'self' 'nonce-${nonce}' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; connect-src 'self'; style-src 'self' 'nonce-${nonce}'; img-src 'self' data:; frame-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self';`
  );

  let html = fs.readFileSync(path.join(__dirname, 'public', filename), 'utf8');
  html = html.replaceAll('<VOTRE_SITE_KEY>', CAP_SITE_KEY);
  html = html.replaceAll('<CSP_NONCE>', nonce);

  res.setHeader('Content-Type', 'text/html; charset=UTF-8');
  res.send(html);
}

app.get('/', (req, res) => renderHtmlPage('index.html', res));
app.get('/action.html', (req, res) => renderHtmlPage('action.html', res));
app.get('/automatique.html', (req, res) => renderHtmlPage('automatique.html', res));
app.get('/invisible.html', (req, res) => renderHtmlPage('invisible.html', res));

app.post('/contact', async (req, res) => {
  const { nom, email, message, 'cap-token': token } = req.body;

  if (!token) {
    return res.status(400).send('Erreur : Jeton anti-bot manquant. Résolvez le défi avant d\'envoyer.');
  }

  try {
    const verifyRes = await fetch(`${CAP_INTERNAL_URL}/${CAP_SITE_KEY}/siteverify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: CAP_SECRET,
        response: token
      })
    });

    const data = await verifyRes.json();

    if (!data.success) {
      return res.status(403).send(`Échec de la vérification anti-bot : ${JSON.stringify(data)}`);
    }

    res.send(`Succès ! Message de ${nom} (${email}) accepté en HTTPS. Jeton validé par Cap.`);
  } catch (err) {
    res.status(500).send('Erreur serveur lors de la vérification Cap.');
  }
});

app.listen(4000, () => console.log('Webapp démarrée sur le port 4000'));
