import { Module } from '@nestjs/common';
import { BaileysClientService } from './baileys-client.service';
import { WhatsappService } from './whatsapp.service';
import { WhatsappController } from './whatsapp.controller';

@Module({
  controllers: [WhatsappController],
  providers: [BaileysClientService, WhatsappService]
})
export class WhatsappModule {}

