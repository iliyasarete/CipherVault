# 🔐 CipherVault — AES-256 Encryption Lab

<div align="center">
<img src="assets/demo.svg" alt="CipherVault — animated demo" width="100%"/>
</div>


> Bank-grade encryption that runs 100% in your browser. Encrypt a file, share the `.vault` anywhere — only your password opens it.

**▶ Live demo:** https://iliyasarete.github.io/CipherVault/ (enable Pages on this repo, or open `index.html`)

## ✨ Features
- 📁 **File encryption** — drag & drop any file → real **AES-256-GCM** (Web Crypto API), **PBKDF2-HMAC-SHA256 ×210,000 iterations**, per-file random salt + IV → downloadable `.vault` JSON
- 🔓 **Decryption** — AES-GCM authenticity tag rejects wrong passwords *and* tampered files (try flipping a character!)
- 💬 **Text cipher** — encrypt/decrypt shareable cipher blocks
- 🏺 **Caesar Lab** — encode/decode + an **automatic cracker** (letter-frequency scoring over all 25 keys)
- 🗄️ **Secret Locker** — master-password vault; entries stored AES-GCM-encrypted in `localStorage`, key wiped on lock
- 📊 Live password-strength meter (entropy bits)

## 🧪 Try this demo (it shocks people)
1. Encrypt a photo with a password → send yourself the `.vault` file.
2. Decrypt with a wrong password → fails. Edit one byte → fails. Right password → perfect original.
3. Type a Caesar message → hit **Auto-Crack** → broken instantly. Then reflect: AES-256 has 2²⁵⁶ keys.

## 🔒 Security notes (honest)
- Uses your browser's built-in Web Crypto (AES-GCM + PBKDF2) — no homebrew crypto.
- Nothing ever leaves your device; no server exists.
- **Lose the password = lose the data.** By design. Use a strong passphrase.

## 🚀 Run
Open `index.html` (encryption APIs need a secure context: `https://` GitHub Pages works, or `http://localhost`).

## ❤️ Author
Made by [@iliyasarete](https://github.com/iliyasarete) · MIT License
