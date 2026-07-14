# Gesso & Drywall Manager

Aplicativo profissional para gestão de serviços de gesso e drywall: orçamentos, agenda de obras, equipe e fluxo financeiro. PWA, mobile-first, dark mode com destaques em verde-limão neon.

100% client-side: todos os dados ficam salvos no `localStorage`/IndexedDB do próprio navegador (com opção de sincronizar com uma pasta local do computador via File System Access API, e backup manual em JSON). Não depende de nenhum servidor ou API externa.

## Rodando localmente

**Pré-requisitos:** Node.js 18+

```bash
npm install
npm run dev
```

O app abrirá em `http://localhost:5173` (porta padrão do Vite).

## Build de produção

```bash
npm run build
```

Os arquivos finais ficam em `dist/`.

## Deploy

O projeto é uma SPA estática — pode ser publicado direto na **Vercel**, **Netlify** ou qualquer hospedagem de arquivos estáticos:

- **Vercel**: importe o repositório, framework preset "Vite", build command `npm run build`, output directory `dist`.
- **Netlify**: build command `npm run build`, publish directory `dist`.

Não é necessária nenhuma variável de ambiente.
