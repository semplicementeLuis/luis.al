# luis.al

Home page of the luis.al motion-arcade series (Paper Plane, Prism Cleave). Static: `site/` + a
dependency-free Node server (`server.mjs`, port 8446) behind the same Cloudflare tunnel as
`plane.luis.al` / `prism.luis.al`.

- Local preview: `node server.mjs` → http://127.0.0.1:8446
- Publish changes: `deploy/publish.sh` (copies into `/opt/luisal`, no restart)
- First-time setup: `sudo deploy/install.sh`, then
  `cloudflared tunnel route dns --overwrite-dns 08699f4d-500e-4e17-8155-4dd19fa9f944 luis.al` (and `www.luis.al`)

`site/og.png` is a 1200×630 screenshot of the hero (headless Chrome).

## Cantiere (home provvisoria)

`site/index.html` + `site/cantiere.js` sono la pagina "work in progress". La home vera è in
`home-precedente/` (non pubblicata). Per rimetterla online: copiare il suo contenuto in `site/`,
in `tools/build.mjs` rimettere `["style.css", "sky.js"]` al posto di `["cantiere.js"]`, poi `deploy/publish.sh`.
