# wp.api

API mínima em NestJS para enviar uma mensagem de WhatsApp via **Evolution API** (conexão por QR code no celular; não usa Meta Developer / WhatsApp Cloud).

## Pré-requisito: Evolution API

É necessário ter uma instância da [Evolution API](https://github.com/EvolutionAPI/evolution-api) rodando:

1. Suba a Evolution API (ex.: Docker ou `npm run start` no projeto evolution-api).
2. Crie uma **instância** e conecte escaneando o QR code com o WhatsApp (número que enviará as mensagens).
3. Anote a **URL base**, o **nome da instância** e a **API Key** configurada na Evolution.

## Endpoint

- `POST /whatsapp/send`

Headers obrigatórios:

- `x-public-key`: chave pública
- `x-signature`: HMAC SHA256 de `publicKey:timestamp` usando `SECRET_KEY`
- `x-timestamp`: timestamp em milissegundos (`Date.now()`), com tolerância de ±60s

Respostas:

- `200 { "ok": true }` se a mensagem "Oi!" for enviada com sucesso
- `401`/`400` em caso de falha de autenticação/validação
- `500` se a Evolution API falhar ou não estiver configurada

## Variáveis de ambiente

Configurar em `.env` ou no ambiente:

| Variável | Obrigatório | Descrição |
|----------|-------------|-----------|
| `PORT` | Não | Porta do servidor (padrão `3001`) |
| `PUBLIC_KEY` | Sim | Chave pública que o cliente envia em `x-public-key` |
| `SECRET_KEY` | Sim | Chave secreta usada para gerar/validar o HMAC |
| `EVOLUTION_API_URL` | Sim | URL base da Evolution API (ex: `http://localhost:8080`) |
| `EVOLUTION_API_KEY` | Sim | API Key configurada na Evolution (`AUTHENTICATION_API_KEY`) |
| `EVOLUTION_INSTANCE_NAME` | Sim | Nome da instância criada na Evolution (ex: `wp-instance`) |
| `WHATSAPP_TO` | Não | Número destino em formato internacional (padrão `5544988022329`) |

## Geração da assinatura no cliente (exemplo em Node)

```ts
import crypto from 'crypto';

const PUBLIC_KEY = process.env.PUBLIC_KEY!;
const SECRET_KEY = process.env.SECRET_KEY!;
const timestamp = Date.now().toString();

const signature = crypto
  .createHmac('sha256', SECRET_KEY)
  .update(`${PUBLIC_KEY}:${timestamp}`)
  .digest('hex');

// enviar POST /whatsapp/send com headers:
// x-public-key: PUBLIC_KEY
// x-signature: signature
// x-timestamp: timestamp
```

## Scripts

- `npm install`
- `npm run start:dev` para desenvolvimento
- `npm run build` + `npm run start:prod` para produção
