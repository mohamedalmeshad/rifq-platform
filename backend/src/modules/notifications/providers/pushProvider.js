import { env } from '../../../config/env.js';

/**
 * Abstract Push Provider contract (Open/Closed & Dependency Inversion Principles).
 * Swap with a Firebase FCM adapter implementing `async sendPush(tokens, payload)`
 * without modifying `notification.service.js`.
 */
export class PushProvider {
  // eslint-disable-next-line no-unused-vars
  async sendPush(tokens, payload) {
    throw new Error('PushProvider.sendPush(tokens, payload) must be implemented by subclasses');
  }
}

export class ConsolePushAdapter extends PushProvider {
  async sendPush(tokens = [], payload = {}) {
    const validTokens = (Array.isArray(tokens) ? tokens : [])
      .map((entry) => (typeof entry === 'string' ? entry : entry?.token))
      .filter(Boolean);

    if (validTokens.length === 0) {
      return {
        provider: 'CONSOLE_FALLBACK',
        deliveredCount: 0,
        skipped: true,
      };
    }

    if (env.NODE_ENV !== 'test') {
      console.info(
        `[PushAdapter:Console] Dispatched push "${payload.title || 'Notification'}" to ${validTokens.length} device token(s)`
      );
    }

    return {
      provider: 'CONSOLE_FALLBACK',
      deliveredCount: validTokens.length,
      skipped: false,
    };
  }
}

export const pushProvider = new ConsolePushAdapter();
export default pushProvider;
