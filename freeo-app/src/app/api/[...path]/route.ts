import { env } from 'cloudflare:workers';
import { getAuth } from '@/server/auth';
import { handleApi } from '@/server/api';

async function handler(request: Request): Promise<Response> {
  if (new URL(request.url).pathname.startsWith('/api/auth/')) {
    return getAuth().handler(request);
  }
  return handleApi(request, {
    db: env.DB,
    photos: env.PHOTOS,
    getUserId: async () => (await getAuth().api.getSession({ headers: request.headers }))?.user.id ?? null,
  });
}

export { handler as GET, handler as POST, handler as PATCH, handler as DELETE };
