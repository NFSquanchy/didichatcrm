import type { MetaWebhookEntry } from './types';

const NOT_INSTALLED = new Error('Meta Cloud plugin is not installed');

export async function processMetaWebhook(_entries: MetaWebhookEntry[]): Promise<void> {
  throw NOT_INSTALLED;
}
