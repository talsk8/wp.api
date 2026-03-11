# wp.api

API mínima em NestJS para enviar mensagem de WhatsApp **sem Meta Developer**: usa **Baileys** (conexão por QR code no celular), igual à ideia do Evolution API, mas embutido neste projeto.

## Como conectar (QR code)

1. Suba a API: `npm run start:dev`
2. Abra no navegador: **GET** `http://localhost:3001/whatsapp/qr`
3. Se aparecer um objeto com `qr` (imagem em base64), abra a imagem ou use um leitor de QR e escaneie com **WhatsApp** (Dispositivos conectados → Conectar um dispositivo).
4. Quando estiver conectado, `GET /whatsapp/status` retorna `"status": "open"` e você pode usar `POST /whatsapp/send`.

O QR também é impresso no **terminal** onde o servidor está rodando.

## Endpoints

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/whatsapp/status` | Status da conexão: `close`, `connecting`, `open` |
| GET | `/whatsapp/qr` | QR code em base64 (quando aguardando login) ou `already_connected` |
| POST | `/whatsapp/send` | Envia a mensagem "Oi!" para o número configurado (requer auth por headers) |

### Autenticação do POST /whatsapp/send

Headers obrigatórios:

- `x-public-key`: chave pública
- `x-signature`: HMAC SHA256 de `publicKey:timestamp` usando `SECRET_KEY`
- `x-timestamp`: timestamp em ms (`Date.now()`), tolerância ±60s

## Variáveis de ambiente

| Variável | Obrigatório | Descrição |
|----------|-------------|-----------|
| `PORT` | Não | Porta do servidor (padrão `3001`) |
| `PUBLIC_KEY` | Sim (para /send) | Chave pública para HMAC |
| `SECRET_KEY` | Sim (para /send) | Chave secreta para HMAC |
| `WHATSAPP_TO` | Não | Número que recebe a mensagem (padrão `5544988022329`) |
| `WHATSAPP_AUTH_FOLDER` | Não | Pasta para salvar sessão Baileys (padrão `./data/auth`) |

A sessão fica salva em `WHATSAPP_AUTH_FOLDER`; na próxima subida do servidor, pode reconectar sem escanear o QR de novo (até o WhatsApp invalidar a sessão).

## Geração da assinatura (cliente)

```ts
import crypto from 'crypto';

const PUBLIC_KEY = process.env.PUBLIC_KEY!;
const SECRET_KEY = process.env.SECRET_KEY!;
const timestamp = Date.now().toString();

const signature = crypto
  .createHmac('sha256', SECRET_KEY)
  .update(`${PUBLIC_KEY}:${timestamp}`)
  .digest('hex');

// POST /whatsapp/send com headers:
// x-public-key, x-signature, x-timestamp
```

## Scripts

- `npm install`
- `npm run start:dev` — desenvolvimento
- `npm run build` e `npm run start:prod` — produção
