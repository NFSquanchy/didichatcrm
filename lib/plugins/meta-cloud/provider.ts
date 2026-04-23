import type {
  WhatsAppProvider,
  WhatsAppInstanceConfig,
  SendTextPayload,
  SendMediaPayload,
  SendAudioPayload,
  SendReactionPayload,
  SendInteractivePayload,
  SendTemplatePayload,
  SendResult,
  ConnectionStatus,
} from '@/lib/whatsapp/types';

const NOT_INSTALLED = new Error('Meta Cloud plugin is not installed');

export class MetaCloudProvider implements WhatsAppProvider {
  readonly providerType = 'meta-cloud' as const;

  constructor(_config: WhatsAppInstanceConfig) {
    throw NOT_INSTALLED;
  }

  async sendText(_remoteJid: string, _payload: SendTextPayload): Promise<SendResult> {
    throw NOT_INSTALLED;
  }

  async sendMedia(_remoteJid: string, _payload: SendMediaPayload): Promise<SendResult> {
    throw NOT_INSTALLED;
  }

  async sendAudio(_remoteJid: string, _payload: SendAudioPayload): Promise<SendResult> {
    throw NOT_INSTALLED;
  }

  async sendReaction(_remoteJid: string, _payload: SendReactionPayload): Promise<SendResult> {
    throw NOT_INSTALLED;
  }

  async sendInteractive(_remoteJid: string, _payload: SendInteractivePayload): Promise<SendResult> {
    throw NOT_INSTALLED;
  }

  async sendTemplate(_remoteJid: string, _payload: SendTemplatePayload): Promise<SendResult> {
    throw NOT_INSTALLED;
  }

  async getConnectionStatus(): Promise<ConnectionStatus> {
    throw NOT_INSTALLED;
  }

  async disconnect(): Promise<void> {
    throw NOT_INSTALLED;
  }
}
