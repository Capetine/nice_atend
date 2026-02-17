# Nice (Gemini) + Cloudflare Pages/Functions

## Rotas
- POST /api/chat
- GET  /api/media?kind=livro
- POST /api/quote
- GET  /api/health

## Deploy no Cloudflare Pages (sem build)
Build output directory: /public
Build command: (vazio)

## Variáveis (Pages -> Settings -> Variables and Secrets)
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-3-flash-preview

CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...

## Cloudinary
Coloque mídias em: equipamentos/livro/
Depois clique no botão: 🎁 Ver bônus: Livro
