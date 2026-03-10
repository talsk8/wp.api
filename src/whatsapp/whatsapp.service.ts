import { Injectable, InternalServerErrorException } from '@nestjs/common';
import axios from 'axios';

/**
 * Envia mensagem via Evolution API (conexão por QR code no WhatsApp).
 * Não usa Meta Developer / WhatsApp Cloud API.
 */
@Injectable()
export class WhatsappService {
  private readonly evolutionBaseUrl: string;
  private readonly evolutionApiKey: string;
  private readonly instanceName: string;
  private readonly toNumber: string;

  constructor() {
    this.evolutionBaseUrl = (process.env.EVOLUTION_API_URL || '').replace(/\/$/, '');
    this.evolutionApiKey = process.env.EVOLUTION_API_KEY || '';
    this.instanceName = process.env.EVOLUTION_INSTANCE_NAME || '';
    this.toNumber = process.env.WHATSAPP_TO || '5544988022329';
  }

  async sendHello(): Promise<void> {
    if (!this.evolutionBaseUrl || !this.evolutionApiKey || !this.instanceName) {
      throw new InternalServerErrorException(
        'Evolution API não configurada. Defina EVOLUTION_API_URL, EVOLUTION_API_KEY e EVOLUTION_INSTANCE_NAME.'
      );
    }

    const url = `${this.evolutionBaseUrl}/message/sendText/${this.instanceName}`;

    try {
      const { status, data } = await axios.post(
        url,
        {
          number: this.toNumber,
          text: 'Oi!'
        },
        {
          headers: {
            apikey: this.evolutionApiKey,
            'Content-Type': 'application/json'
          },
          timeout: 15_000,
          validateStatus: () => true
        }
      );

      if (status < 200 || status >= 300) {
        const msg = data?.message || data?.error || `HTTP ${status}`;
        throw new Error(String(msg));
      }
    } catch (error: unknown) {
      if (error instanceof Error) throw new InternalServerErrorException(error.message);
      if (axios.isAxiosError(error)) {
        const msg = error.response?.data?.message ?? error.response?.data?.error ?? error.message;
        throw new InternalServerErrorException(String(msg));
      }
      throw new InternalServerErrorException('Falha ao enviar mensagem pelo WhatsApp.');
    }
  }
}
