import type { InitiateCallParams, CallTokenParams } from './types';

const NOT_INSTALLED = new Error('Voice call plugin is not installed');

export async function provisionPhoneNumber(
  _teamId: number,
  _phoneNumber: string,
  _stripeSubscriptionId: string | null,
): Promise<any> {
  throw NOT_INSTALLED;
}

export async function initiateCall(_params: InitiateCallParams): Promise<any> {
  throw NOT_INSTALLED;
}

export async function generateClientToken(
  _params: CallTokenParams,
): Promise<{ token: string; identity: string }> {
  throw NOT_INSTALLED;
}

export async function debitCredits(
  _teamId: number,
  _callLogId: number,
  _durationMinutes: number,
): Promise<number> {
  throw NOT_INSTALLED;
}

export async function addCredits(
  _teamId: number,
  _amount: number,
  _stripePaymentIntentId?: string,
  _description?: string,
): Promise<number> {
  throw NOT_INSTALLED;
}

export async function handleCallStatusUpdate(
  _callSid: string,
  _status: string,
  _duration?: number,
  _recordingUrl?: string,
  _recordingSid?: string,
): Promise<any> {
  throw NOT_INSTALLED;
}

export async function getCallHistory(
  _teamId: number,
  _chatId?: number,
  _page: number = 1,
  _limit: number = 20,
): Promise<any[]> {
  throw NOT_INSTALLED;
}

export async function getCreditsBalance(_teamId: number): Promise<number> {
  throw NOT_INSTALLED;
}
