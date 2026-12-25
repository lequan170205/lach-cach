import { existsSync } from 'node:fs';
import { z } from 'zod';

const envSchema = z
  .object({
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    /** The commit that the image was built from. */
    VERSION: z.string().default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    /**
     * Shared with the web server. Set it wherever anyone else can reach the API;
     * without it, every request is accepted.
     */
    API_KEY: z.string().min(32).optional(),
    /** Shared with the bank. Proves that a payment report is genuine. */
    BANK_WEBHOOK_SECRET: z.string().min(32),
    /**
     * Makes `db:seed` add accounts and orders to try the admin pages with.
     * Never set it for a shop with real customers.
     */
    DEMO_PASSWORD: z.string().min(8).optional(),
    /** The real account. Leave all three out to use the simulated bank. */
    BANK_BIN: z
      .string()
      .regex(/^\d{6}$/)
      .optional(),
    BANK_ACCOUNT_NUMBER: z
      .string()
      .regex(/^[0-9A-Z]{4,19}$/)
      .optional(),
    BANK_ACCOUNT_NAME: z.string().min(1).optional(),
    /** From VNPay. Without these two, buyers cannot choose to pay there. */
    VNPAY_TMN_CODE: z
      .string()
      .regex(/^[0-9A-Z]{4,20}$/)
      .optional(),
    VNPAY_HASH_SECRET: z.string().min(16).optional(),
    /** Where buyers pay. VNPay's sandbox, unless told otherwise. */
    VNPAY_URL: z
      .url({ protocol: /^https?$/ })
      .default('https://sandbox.vnpayment.vn/paymentv2/vpcpay.html'),
  })
  .refine(
    (env) =>
      new Set(
        [env.BANK_BIN, env.BANK_ACCOUNT_NUMBER, env.BANK_ACCOUNT_NAME].map(
          (value) => value === undefined,
        ),
      ).size === 1,
    {
      message:
        'Set BANK_BIN, BANK_ACCOUNT_NUMBER and BANK_ACCOUNT_NAME together, or none of them',
    },
  )
  .refine((env) => !env.VNPAY_TMN_CODE === !env.VNPAY_HASH_SECRET, {
    message: 'Set VNPAY_TMN_CODE and VNPAY_HASH_SECRET together, or neither',
  });

export type Env = z.infer<typeof envSchema>;

/** Fails at startup, naming the bad variable, instead of on the first request. */
export function loadEnv(): Env {
  // Variables that are already set win over the ones in the file.
  if (existsSync('.env')) process.loadEnvFile('.env');

  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
