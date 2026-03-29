import IntaSend from 'intasend-node';
import axios from 'axios';

export interface MpesaStkPushPayload {
  first_name: string;
  last_name: string;
  email: string;
  host: string;
  amount: number;
  phone_number: string;
  api_ref: string;
}

const intasend = new IntaSend(
  process.env.INTASEND_PUBLISHABLE_KEY!,
  process.env.INTASEND_SECRET_KEY!,
  true, // Always use test mode
);
const intasendCollection = intasend.collection();

export interface MpesaStkPushResponse {
  status: string;
  [key: string]: unknown;
}

export const collection = {
  async mpesaStkPush(payload: MpesaStkPushPayload): Promise<MpesaStkPushResponse> {
    try {
      const resp: unknown = await intasendCollection.mpesaStkPush(payload);
      if (
        resp &&
        typeof resp === 'object' &&
        'status' in resp &&
        typeof (resp as { status: unknown }).status === 'string'
      ) {
        return resp as MpesaStkPushResponse;
      }
      throw new Error('Invalid response from mpesaStkPush');
    } catch (err) {
      // Log and rethrow for controller to handle
      console.error('IntaSend STK Push error:', err);
      throw err;
    }
  },
};

const isProd = process.env.NODE_ENV === 'production';

const BASE_URL = isProd ? process.env.INTASEND_LIVE_URL : process.env.INTASEND_SANDBOX_URL;

const SECRET = isProd ? process.env.INTASEND_LIVE_SECRET : process.env.INTASEND_SANDBOX_SECRET;

export interface CheckoutPayload {
  // Define the expected fields for checkout payload
  [key: string]: unknown;
}
export interface CheckoutResponse {
  // Define the expected fields for checkout response
  [key: string]: unknown;
}

export async function checkout(payload: CheckoutPayload): Promise<CheckoutResponse> {
  const res = await axios.post(`${BASE_URL}/checkout/`, payload, {
    headers: {
      Authorization: `Bearer ${SECRET}`,
      'Content-Type': 'application/json',
    },
  });
  if (
    res &&
    typeof res === 'object' &&
    'data' in res &&
    typeof res.data === 'object' &&
    res.data !== null
  ) {
    return res.data as CheckoutResponse;
  }
  throw new Error('Invalid response from checkout API');
}
