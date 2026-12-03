# 🔑 Password Secure Generator

Aplicação web para **gerar senhas no navegador e compartilhar por um link temporário**. O compartilhamento usa uma API do Next.js e uma chave secreta no servidor. A aplicação funciona sem banco de dados.

## Como funciona

1. Você preenche empresa/tamanho/opções e clica em **"Gerar senha"**.
2. Clica em **Criar link**. O servidor cifra a senha, os metadados e o horário de expiração com AES-256-GCM e um nonce aleatório de 96 bits por token. O link mantém o formato `/view#TOKEN`.
3. Você copia e envia o link para outra pessoa.
4. Essa pessoa abre o link, vê a empresa e a senha oculta, e clica em **"👁 Mostrar senha"** para revelar (sem precisar de senha ou chave extra).
5. A visualização no site fica disponível pelo prazo selecionado na criação do link. O padrão é **24 horas**. As opções são 15 minutos, 1 hora, 6 horas, 12 horas, 24 horas e 7 dias. Nos links novos, o servidor autentica o token e verifica o prazo pelo próprio relógio a cada consulta. Após vencer, a API responde com HTTP 410.

O link novo leva apenas o token cifrado. A chave fica no servidor. A senha é enviada ao servidor ao criar o link e devolvida ao revelar, enquanto o prazo estiver ativo. A API recebe o token no corpo da requisição e envia respostas com `Cache-Control: no-store`.

## Tecnologias

- [Next.js](https://nextjs.org/) (App Router) + React + TypeScript
- [Tailwind CSS](https://tailwindcss.com/)
- Web Crypto API para gerar senhas e abrir links legados no navegador
- AES-256-GCM no runtime Node.js do Next.js para novos links

## Estrutura de pastas

```
src/
  app/
    layout.tsx        # layout raiz (tema escuro)
    page.tsx           # página inicial (gerador)
    globals.css
    api/share/route.ts  # criação e consulta com prazo no servidor
    view/
      page.tsx         # página de visualização (/view#TOKEN)
  components/
    PasswordGenerator.tsx
    PasswordViewer.tsx
    Toast.tsx
  lib/
    crypto.ts           # links legados, prazos e utilitários
    share.ts            # cliente da API de compartilhamento
    password.ts          # geração de senha
```

## Rodando localmente

Pré-requisitos: [Node.js](https://nodejs.org/) 18.18+ instalado.

```bash
npm ci
npm run dev
```

Para testar compartilhamento, configure no `.env.local` a variável `SHARE_TOKEN_KEY` conforme a seção abaixo.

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
4. A Vercel detecta o Next.js. Configure a chave abaixo antes do deploy.
5. Clique em **Deploy**. Em poucos minutos você recebe uma URL pública (`https://seu-projeto.vercel.app`).

### Opção 2 — via CLI da Vercel

```bash
npm install -g vercel
vercel login
vercel --prod
```

### Chave de compartilhamento

Configure `SHARE_TOKEN_KEY` no ambiente **Production** do Vercel e em **Preview** se precisar testar nesse ambiente. Para desenvolvimento local, use `SHARE_TOKEN_KEY=<chave hexadecimal>` no arquivo `.env.local` e reinicie o servidor. O valor deve ser uma chave aleatória de 32 bytes representada por 64 caracteres hexadecimais. Você pode gerá-la localmente com `openssl rand -hex 32`.

Use uma chave própria por ambiente. Guarde-a como segredo e mantenha o mesmo valor entre deploys que devam aceitar os links já emitidos. Trocar a chave invalida todos os links emitidos com a anterior. Mantenha a chave fora de `NEXT_PUBLIC_*`, do Git e dos canais de log. Mantenha desabilitada a captura de corpos de requisição e resposta em `/api/share` e de fragmentos de URL em analytics.

## Funções principais (`lib/`)

| Função | Arquivo | Descrição |
|---|---|---|
| `generatePassword()` | `lib/password.ts` | Gera senha aleatória respeitando categorias e tamanho |
| `createShareLink()` | `lib/share.ts` | Solicita à API um token cifrado com o prazo escolhido |
| `revealSharedPassword()` | `lib/crypto.ts` | Descriptografa links legados e verifica o prazo de visualização no navegador |
| `copyClipboard()` | `lib/crypto.ts` | Copia texto para a área de transferência |

## Aviso importante

**Trate o link completo como uma credencial.** Depois do prazo, o servidor para de fornecer a senha para links novos (prefixo `s2_`). A expiração não apaga senhas já copiadas ou salvas.

- **Links do Upstash (`s1_`).** Deixam de funcionar com a troca para o formato sem banco. Emita novos links para substituí-los.
- **Links legados com a chave embutida.** A interface conserva o comportamento anterior, com o prazo gravado no link ou o padrão legado de 24 horas. Quem guardou o link completo ainda pode recuperar a senha. Para proteger essa senha, substitua-a no serviço original e compartilhe a nova por um link novo.
