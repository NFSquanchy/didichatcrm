import type { TwilioConfigData } from './types';

const NOT_INSTALLED = new Error('Voice call plugin is not installed');

export function createTwilioClient(_config: TwilioConfigData): any {
  throw NOT_INSTALLED;
}

export async function initiateOutboundCall(
  _config: TwilioConfigData,
  _from: string,
  _to: string,
  _statusCallbackUrl: string,
  _record: boolean = false,
): Promise<any> {
  throw NOT_INSTALLED;
}

export function generateAccessToken(
  _config: TwilioConfigData,
  _identity: string,
): string {
  throw NOT_INSTALLED;
}

export async function downloadRecording(
  _config: TwilioConfigData,
  _recordingSid: string,
): Promise<string> {
  throw NOT_INSTALLED;
}
