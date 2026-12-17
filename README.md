# Garagem 46 · site de agendamento (demo)

Demo do site de um lava-jato especializado em motos, em Fortaleza: catálogo com preços, agendamento online pensado para o celular e área da equipe (painel) no fim da página. Base visual: template Positivus, adaptado à identidade da Garagem 46.

> Demonstração: não há backend. Agendamentos, bloqueios e preços ficam no `localStorage` do navegador, com dados de exemplo. Login do painel: `equipe@garagem46.demo` / `demonstracao`.

## Rodar

É um site estático. Abra o `index.html` no navegador, ou sirva a pasta:

```bash
npx serve .
```

## Editar

Não edite o `index.html` da raiz: ele é gerado. Cada parte da página tem a própria pasta em `src/partes/<parte>/` com `<parte>.html`, `<parte>.css` e `<parte>.js`.

```bash
node build.js          # gera o index.html
node build.js --watch  # gera de novo a cada arquivo salvo
```

Regras de negócio, histórias e pendências: [BACKLOG.md](BACKLOG.md).

## Marca e flyers

A logo é a **moto esportiva** com o "46" na carenagem + o nome GARAGEM [46] / MOTORCYCLE WASH.
Os desenhos ficam em um lugar só:

| Arquivo | O que é |
|---|---|
| `assets/marca/moto-esportiva.svg` | a moto da logo (site, painel, flyer +500cc) |
| `assets/marca/moto-street.svg` | moto naked do flyer da Lavagem Simples |
| `assets/marca/emblema.svg` | emblema redondo (favicon), **gerado** |

`ferramentas/sincronizar-marca.js` copia esses SVGs para o sprite do site e para as ferramentas (roda sozinho no `node build.js`).
`ferramentas/marca.html` e `ferramentas/flyer.html` geram os PNGs de `assets/marca/` (logos, avatar do Instagram, emblema 1024) e `assets/flyers/`:

```bash
npm i -D playwright && npx playwright install chromium
node ferramentas/gerar-imagens.js
```

As artes originais do cliente estão em `assets/originais/`.

## Vídeo de demonstração

`ferramentas/video/gravar-video.js` grava um vídeo de ~70 s (1920 × 1080, 30 fps, MP4) usando o site de verdade:
um cliente agenda pelo celular e a equipe confirma, agenda pelo balcão e vê os relatórios no painel.

```bash
FFMPEG=/caminho/do/ffmpeg node ferramentas/video/gravar-video.js   # → video/garagem46-demo.mp4 (fora do git)
```

Precisa do Playwright e de um ffmpeg com libx264. O roteiro (textos e cliques) fica no próprio script; o palco, em `ferramentas/video/palco.html`.

## Publicar no Cloudflare Pages

Workers & Pages → Create → Pages → Connect to Git → escolha este repositório.

| Campo | Valor |
|---|---|
| Framework preset | None |
| Build command | `node build.js` (ou vazio: o `index.html` gerado já está no repositório) |
| Build output directory | `/` |

Cada push na `main` publica de novo.
