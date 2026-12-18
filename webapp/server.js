const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
app.use(express.urlencoded({ extended: true }));

const CAP_INTERNAL_URL = process.env.CAP_INTERNAL_URL;
const CAP_SITE_KEY = process.env.CAP_SITE_KEY;
const CAP_SECRET = process.env.CAP_SECRET;

app.get('/', (req, res) => {
  const nonce = crypto.randomBytes(16).toString('base64');

  res.setHeader(
    'Content-Security-Policy',
    `default-src 'self'; script-src 'self' 'nonce-${nonce}' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; connect-src 'self'; style-src 'self' 'nonce-${nonce}'; img-src 'self' data:; frame-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self';`
    
  );

  let html = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
  html = html.replace('<VOTRE_SITE_KEY>', CAP_SITE_KEY);
  html = html.replaceAll('<CSP_NONCE>', nonce);

  res.setHeader('Content-Type', 'text/html; charset=UTF-8');
  res.send(html);
});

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
