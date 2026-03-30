/**
 * billing.utils.ts — IntaSend SDK wrapper.
 *
 * Key design choices:
 * - In production (NODE_ENV=production) uses live keys (INTASEND_LIVE_*).
 * - In all other environments uses sandbox keys (INTASEND_*) in test mode.
 * - The intasend-node library ships no TypeScript types. We narrow the
 *   constructor and collection types once here so all callers get type safety.
 *   The @ts-expect-error suppresses the missing-types error on the bare import;
 *   a global shims.d.ts is intentionally not used for a single internal file.
 */

// @ts-expect-error – intasend-node ships no type declarations
import IntaSendRaw from 'intasend-node';
import { env } from '../../env.ts';

// ─── Type-narrowing for the untyped library ───────────────────────────────────

export interface MpesaStkPushPayload {
  first_name: string;
  last_name: string;
  email: string;
  host: string;
  amount: number;
  phone_number: string;
  api_ref: string;
}

export interface MpesaStkPushResponse {
  status: string;
  [key: string]: unknown;
}

type IntaSendCollection = {
  mpesaStkPush: (p: MpesaStkPushPayload) => Promise<unknown>;
};

type IntaSendCtor = new (
  publishableKey: string,
  secretKey: string,
  testMode: boolean,
) => {
  collection: () => IntaSendCollection;
};

// ─── Env-driven client initialisation ────────────────────────────────────────

const isProd = env.NODE_ENV === 'production';

// In production: use INTASEND_LIVE_* keys (real money).
// In development/testing: use INTASEND_* sandbox keys (test mode).
const publishableKey = isProd
  ? (env.INTASEND_LIVE_PUBLISHABLE_KEY ?? '')
  : (env.INTASEND_PUBLISHABLE_KEY ?? '');

const secretKey = isProd
  ? (env.INTASEND_LIVE_SECRET_KEY ?? '')
  : (env.INTASEND_SECRET_KEY ?? '');

const IntaSend = IntaSendRaw as unknown as IntaSendCtor;
const intasendCollection = new IntaSend(publishableKey, secretKey, !isProd).collection();

// ─── M-Pesa STK Push 
export async function mpesaStkPush(payload: MpesaStkPushPayload): Promise<MpesaStkPushResponse> {
  const resp: unknown = await intasendCollection.mpesaStkPush(payload);

  if (
    resp &&
    typeof resp === 'object' &&
    'status' in resp &&
    typeof (resp as { status: unknown }).status === 'string'
  ) {
    return resp as MpesaStkPushResponse;
  }

  throw new Error('Unexpected response shape from IntaSend STK push');
}
