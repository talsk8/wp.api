import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { BaileysClientService } from './baileys-client.service';

@Injectable()
export class WhatsappService {
  private readonly toNumber = process.env.WHATSAPP_TO || '5544988022329';

  constructor(private readonly baileys: BaileysClientService) {}

  async sendHello(): Promise<void> {
    if (!this.baileys.isConnected()) {
      throw new InternalServerErrorException(
        'WhatsApp não está conectado. Abra GET /whatsapp/qr e escaneie o QR code com o app WhatsApp.'
      );
    }

    try {
      await this.baileys.sendText(this.toNumber, 'Oi!');
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Falha ao enviar mensagem.';
      throw new InternalServerErrorException(msg);
    }
  }

  getStatus() {
    return { status: this.baileys.getStatus(), connected: this.baileys.isConnected() };
  }

  getQr(): { qr: string } | { status: string } {
    const qr = this.baileys.getQrBase64();
    if (qr) return { qr };
    if (this.baileys.isConnected()) return { status: 'already_connected' };
    return { status: 'waiting_for_qr' };
  }
}
