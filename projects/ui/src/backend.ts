import { Injectable } from '@angular/core';
import { Action, Input, LoginRequiredError, Result, UserError } from '@core';
import { BACKEND_URL, IS_DEMO } from './backend-url';

const TIMEOUT_MS = 40_000;

interface Reply<T> {
  result?: T;
  error?: string;
  loginRequired?: boolean;
}

@Injectable({ providedIn: 'root' })
export class Backend {
  async send<A extends Action>(action: A, input: Input<A>): Promise<Result<A>> {
    if (IS_DEMO) {
      const { demoHandler } = await import('./demo-handler');
      return demoHandler.handle(action, input);
    }
    return this.post(action, input);
  }

  private async post<A extends Action>(action: A, input: Input<A>): Promise<Result<A>> {
    let reply: Reply<Result<A>>;
    try {
      // A text body avoids the CORS pre-check, which Google Apps Script cannot answer.
      const response = await fetch(BACKEND_URL, {
        method: 'POST',
        body: JSON.stringify({ action, input }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      reply = await response.json();
    } catch {
      throw new UserError('Cannot reach the order service. Check your connection and try again.');
    }

    if (reply.loginRequired) throw new LoginRequiredError();
    if (reply.error) throw new UserError(reply.error);
    return reply.result as Result<A>;
  }
}

export function toMessage(error: unknown): string {
  return error instanceof UserError ? error.message : 'Something went wrong. Please try again.';
}
