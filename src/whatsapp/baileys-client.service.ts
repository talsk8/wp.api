import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import type { WASocket, ConnectionState } from 'baileys';
import * as path from 'path';
import * as fs from 'fs';
import * as QRCode from 'qrcode';

export type ConnectionStatus = 'close' | 'connecting' | 'open';

@Injectable()
export class BaileysClientService implements OnModuleInit, OnModuleDestroy {
  private sock: WASocket | null = null;
  private qrBase64: string | null = null;
  private connectionStatus: ConnectionStatus = 'close';
  private authFolder: string;

  constructor() {
    const dir = process.env.WHATSAPP_AUTH_FOLDER || path.join(process.cwd(), 'data', 'auth');
    this.authFolder = path.isAbsolute(dir) ? dir : path.join(process.cwd(), dir);
  }

  async onModuleInit() {
    this.connect().catch(() => {});
  }

  async onModuleDestroy() {
    await this.disconnect();
  }

  getStatus(): ConnectionStatus {
    return this.connectionStatus;
  }

  getQrBase64(): string | null {
    return this.qrBase64;
  }

  isConnected(): boolean {
    return this.connectionStatus === 'open' && this.sock !== null;
  }

  private ensureAuthDir() {
    if (!fs.existsSync(this.authFolder)) {
      fs.mkdirSync(this.authFolder, { recursive: true });
    }
  }

  async connect(): Promise<void> {
    if (this.sock) {
      return;
    }

    const baileys = await import('baileys');
    const pino = await import('pino');
    const logger = pino.default({ level: 'silent' });

    this.ensureAuthDir();
    const { state, saveCreds } = await baileys.useMultiFileAuthState(this.authFolder);
    const { version } = await baileys.fetchLatestBaileysVersion();

    this.connectionStatus = 'connecting';
    this.qrBase64 = null;

    this.sock = baileys.default({
      version,
      auth: {
        creds: state.creds,
        keys: state.keys,
      },
      logger,
      printQRInTerminal: true,
      qrTimeout: 60_000,
    });

    this.sock.ev.on('creds.update', saveCreds);

    this.sock.ev.on('connection.update', (update: Partial<ConnectionState>) => {
      const { qr, connection, lastDisconnect } = update;

      if (qr) {
        this.qrBase64 = null;
        QRCode.toDataURL(qr, { margin: 1, width: 300 }, (err, url) => {
          if (!err) this.qrBase64 = url;
        });
      }

      if (connection === 'open') {
        this.connectionStatus = 'open';
        this.qrBase64 = null;
      }

      if (connection === 'close') {
        this.connectionStatus = 'close';
        this.qrBase64 = null;
        const statusCode = (lastDisconnect?.error as any)?.output?.statusCode;
        const shouldReconnect = statusCode !== baileys.DisconnectReason.loggedOut;
        if (shouldReconnect) {
          this.sock = null;
          setTimeout(() => this.connect(), 3000);
        } else {
          this.sock = null;
        }
      }
    });
  }

  async disconnect(): Promise<void> {
    if (this.sock) {
      this.sock.end(undefined);
      this.sock = null;
    }
    this.connectionStatus = 'close';
    this.qrBase64 = null;
  }

  /**
   * Formata número para JID WhatsApp (ex: 5544988022329 -> 5544988022329@s.whatsapp.net)
   */
  private toJid(number: string): string {
    if (number.includes('@')) return number;
    const cleaned = number.replace(/\s/g, '').replace(/\+/g, '').replace(/\D/g, '').split(':')[0];
    if (cleaned.length >= 18) return `${cleaned}@g.us`;
    return `${cleaned}@s.whatsapp.net`;
  }

  async sendText(toNumber: string, text: string): Promise<void> {
    if (!this.sock || this.connectionStatus !== 'open') {
      throw new Error('WhatsApp não está conectado. Escaneie o QR code em GET /whatsapp/qr');
    }

    const jid = this.toJid(toNumber);
    await this.sock.sendMessage(jid, { text });
  }
}
