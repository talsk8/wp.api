import {
  Controller,
  Get,
  Post,
  Headers,
  UnauthorizedException,
  BadRequestException,
  InternalServerErrorException
} from '@nestjs/common';
import * as crypto from 'crypto';
import { WhatsappService } from './whatsapp.service';

interface AuthHeaders {
  'x-public-key'?: string;
  'x-signature'?: string;
  'x-timestamp'?: string;
}

@Controller('whatsapp')
export class WhatsappController {
  private readonly expectedPublicKey = process.env.PUBLIC_KEY;
  private readonly secretKey = process.env.SECRET_KEY;
  private readonly maxSkewMs = 60_000; // 60s

  constructor(private readonly whatsappService: WhatsappService) {}

  @Get('status')
  status() {
    return this.whatsappService.getStatus();
  }

  @Get('qr')
  qr() {
    return this.whatsappService.getQr();
  }

  @Post('send')
  async send(@Headers() headers: AuthHeaders) {
    this.validateAuth(headers);
    await this.whatsappService.sendHello();
    return { ok: true };
  }

  private validateAuth(headers: AuthHeaders) {
    const publicKey = headers['x-public-key'];
    const signature = headers['x-signature'];
    const timestamp = headers['x-timestamp'];

    if (!publicKey || !signature || !timestamp) {
      throw new UnauthorizedException('Cabeçalhos de autenticação ausentes.');
    }

    if (!this.expectedPublicKey || !this.secretKey) {
      throw new InternalServerErrorException(
        'PUBLIC_KEY/SECRET_KEY não configurados no servidor.'
      );
    }

    if (publicKey !== this.expectedPublicKey) {
      throw new UnauthorizedException('Public key inválida.');
    }

    const ts = Number(timestamp);
    if (!Number.isFinite(ts)) {
      throw new BadRequestException('Timestamp inválido.');
    }

    const now = Date.now();
    if (Math.abs(now - ts) > this.maxSkewMs) {
      throw new UnauthorizedException('Timestamp fora da janela permitida.');
    }

    const computed = crypto
      .createHmac('sha256', this.secretKey)
      .update(`${publicKey}:${timestamp}`)
      .digest('hex');

    const valid = crypto.timingSafeEqual(
      Buffer.from(computed, 'utf8'),
      Buffer.from(signature, 'utf8')
    );

    if (!valid) {
      throw new UnauthorizedException('Assinatura inválida.');
    }
  }
}

