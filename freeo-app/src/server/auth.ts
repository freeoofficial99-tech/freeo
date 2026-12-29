import { env } from 'cloudflare:workers';
import { betterAuth } from 'better-auth';

function createAuth() {
  return betterAuth({
    appName: 'Freeo',
    database: env.DB,
    secret: env.BETTER_AUTH_SECRET,
    emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 128 },
    rateLimit: {
      enabled: true,
      storage: 'database',
      customRules: {
        '/sign-in/email': { window: 60, max: 10 },
        // Generous because many homes and mobile networks share one address.
        '/sign-up/email': { window: 3600, max: 30 },
      },
    },
    advanced: { ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] } },
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  instance ??= createAuth();
  return instance;
}
