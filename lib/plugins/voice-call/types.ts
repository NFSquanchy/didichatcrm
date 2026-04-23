export type CallDirection = 'outbound' | 'inbound';
export type CallStatus = 'initiated' | 'ringing' | 'in-progress' | 'completed' | 'busy' | 'no-answer' | 'canceled' | 'failed';

export interface TwilioConfigData {
  accountSid: string;
  authToken: string;
  apiKeySid: string;
  apiKeySecret: string;
  twimlAppSid: string | null;
}

export interface InitiateCallParams {
  teamId: number;
  userId: number;
  chatId?: number;
  toNumber: string;
}

export interface CallTokenParams {
  teamId: number;
  userId: number;
}
