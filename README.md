# 🔑 Password Secure Generator

Aplicação web simples para **gerar uma senha e compartilhar por link**, sem banco de dados, sem login e sem painel administrativo. A criptografia acontece no navegador com a **Web Crypto API** nativa.

## Como funciona

1. Você preenche empresa/tamanho/opções e clica em **"Gerar senha"**.
2. Clica em **"Criar link"** — a senha (empresa, senha e data de criação) é criptografada no navegador com **AES-256-GCM** e vira um token na URL: `/view#TOKEN`.
3. Você copia e envia o link para outra pessoa.
4. Essa pessoa abre o link, vê a empresa e a senha oculta, e clica em **"👁 Mostrar senha"** para revelar (sem precisar de senha ou chave extra).
5. A visualização no site fica disponível pelo prazo selecionado na criação do link. O padrão é **24 horas**. As opções são 15 minutos, 1 hora, 6 horas, 12 horas, 24 horas e 7 dias. Links antigos continuam com 24 horas.

Não há backend, banco de dados, login ou API: o token do link contém a senha cifrada e a chave para recuperá-la.

## O que foi removido na simplificação

Este projeto já teve uma versão com chave de proteção manual (PBKDF2 + senha de confirmação) e QR Code. Essa camada extra foi removida a pedido para deixar o fluxo direto: **gerar senha → criar link → abrir → mostrar senha**, sem etapas de configuração de chave.

## Tecnologias

- [Next.js](https://nextjs.org/) (App Router) + React + TypeScript
- [Tailwind CSS](https://tailwindcss.com/)
- Web Crypto API (nativa do navegador) — AES-256-GCM

## Estrutura de pastas

```
src/
  app/
    layout.tsx        # layout raiz (tema escuro)
    page.tsx           # página inicial (gerador)
    globals.css
    view/
      page.tsx         # página de visualização (/view#TOKEN)
  components/
    PasswordGenerator.tsx
    PasswordViewer.tsx
    Toast.tsx
  lib/
    crypto.ts           # AES-256-GCM + prazo de visualização
    password.ts          # geração de senha
```

## Rodando localmente

Pré-requisitos: [Node.js](https://nodejs.org/) 18.18+ instalado.

```bash
npm install
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

Para gerar o build de produção localmente:

```bash
npm run build
npm run start
```

## Publicando gratuitamente na Vercel

### Opção 1 — via site da Vercel (mais simples)

1. Suba este projeto para um repositório no GitHub, GitLab ou Bitbucket.
2. Acesse [vercel.com](https://vercel.com/) e crie uma conta gratuita (pode usar login com GitHub).
3. Clique em **"Add New… → Project"** e selecione o repositório.
4. A Vercel detecta automaticamente que é um projeto Next.js — não é necessário configurar nada.
5. Clique em **Deploy**. Em poucos minutos você recebe uma URL pública (`https://seu-projeto.vercel.app`).

### Opção 2 — via CLI da Vercel

```bash
npm install -g vercel
vercel login
vercel --prod
```

Nenhuma variável de ambiente, banco de dados ou serviço adicional é necessário.

## Funções principais (`lib/`)

| Função | Arquivo | Descrição |
|---|---|---|
| `generatePassword()` | `lib/password.ts` | Gera senha aleatória respeitando categorias e tamanho |
| `createShareLink()` | `lib/crypto.ts` | Criptografa empresa, identificação, senha, data e duração com AES-256-GCM e retorna o token do link |
| `revealSharedPassword()` | `lib/crypto.ts` | Descriptografa o token e verifica o prazo de visualização no site |
| `copyClipboard()` | `lib/crypto.ts` | Copia texto para a área de transferência |

## Aviso importante

**Trate o link completo como uma credencial.** Mesmo após o prazo de visualização no site, uma cópia do link completo permite recuperar a senha. Compartilhe o link e o QR Code somente com quem deve ter acesso.
