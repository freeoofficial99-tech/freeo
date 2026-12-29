// Browser client for the Cloudflare-backed API in src/server/api.ts.
import type {
  AdminData,
  CreateItemData,
  CreateReportData,
  CreateRequestData,
  Item,
  Profile,
  Request,
} from '../types';

class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function call<T>(path: string, method = 'GET', body?: FormData | object): Promise<T> {
  const isForm = body instanceof FormData;
  const response = await fetch(`/api/${path}`, {
    method,
    headers: method === 'GET' || isForm ? undefined : { 'content-type': 'application/json' },
    // Writes always carry a body so the browser sends a content-length.
    body: isForm ? body : method === 'GET' ? undefined : JSON.stringify(body ?? {}),
  });
  const data = (await response.json().catch(() => null)) as { error?: string; message?: string } | null;
  if (!response.ok) {
    throw new ApiError(data?.error ?? data?.message ?? 'Something went wrong. Please try again.', response.status);
  }
  return data as T;
}

const segment = encodeURIComponent;

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  return (await fetch(dataUrl)).blob();
}

export const apiAuth = {
  getCurrentUser: async (): Promise<string | null> => (await call<Profile | null>('me'))?.id ?? null,
  signIn: async (email: string, password: string): Promise<void> => {
    await call('auth/sign-in/email', 'POST', { email, password });
  },
  signUp: async (name: string, email: string, password: string): Promise<void> => {
    await call('auth/sign-up/email', 'POST', { name, email, password });
  },
  signOut: async (): Promise<void> => {
    await call('auth/sign-out', 'POST');
  },
};

export const apiProfiles = {
  /** Only the signed-in member's own profile is available; others arrive with items and requests. */
  getProfile: async (id: string): Promise<Profile | null> => {
    const me = await call<Profile | null>('me');
    return me?.id === id ? me : null;
  },
  updateProfile: (_id: string, updates: Partial<Profile>) => call<Profile | null>('me', 'PATCH', updates),
};

export const apiItems = {
  getAll: (filters?: { category?: string }) =>
    call<Item[]>(`items${filters?.category ? `?category=${segment(filters.category)}` : ''}`),
  /** Null when the listing is gone; throws when it could not be loaded. */
  getById: (id: string): Promise<Item | null> =>
    call<Item>(`items/${segment(id)}`).catch((error: unknown) => {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }),
  getByGiverId: (_giverId: string) => call<Item[]>('items?mine=1'),
  create: async ({ images, ...data }: CreateItemData, _userId: string): Promise<Item> => {
    const form = new FormData();
    form.set('item', JSON.stringify(data));
    for (const image of images) form.append('photos', await dataUrlToBlob(image), 'photo');
    return call<Item>('items', 'POST', form);
  },
  delete: async (id: string): Promise<boolean> => {
    await call(`items/${segment(id)}`, 'DELETE');
    return true;
  },
  passOn: async (id: string): Promise<void> => {
    await call(`items/${segment(id)}/pass-on`, 'POST');
  },
};

export const apiRequests = {
  getByItemId: (itemId: string) => call<Request[]>(`items/${segment(itemId)}/requests`),
  getByRequesterId: (_requesterId: string) => call<Request[]>('requests'),
  countPendingByRequester: async (_requesterId: string): Promise<number> =>
    (await call<Request[]>('requests')).filter((request) => request.status === 'pending').length,
  create: ({ item_id, ...data }: CreateRequestData, _requesterId: string) =>
    call<Request>(`items/${segment(item_id)}/requests`, 'POST', data),
  delete: async (id: string): Promise<boolean> => {
    await call(`requests/${segment(id)}`, 'DELETE');
    return true;
  },
  approveRequest: async (requestId: string, itemId: string): Promise<void> => {
    await call(`items/${segment(itemId)}/approve`, 'POST', { request_id: requestId });
  },
  cancelApproval: async (itemId: string): Promise<void> => {
    await call(`items/${segment(itemId)}/cancel-approval`, 'POST');
  },
};

export const apiReports = {
  create: async (data: CreateReportData, _reporterId: string): Promise<void> => {
    await call('reports', 'POST', data);
  },
};

export const apiVisits = {
  /** Also records the member's active day. Analytics must never break a page. */
  track: async (page: string, itemId?: string, _userId?: string): Promise<void> => {
    await call('visits', 'POST', { page, item_id: itemId }).catch(() => undefined);
  },
};

export const apiAdmin = {
  load: () => call<AdminData>('admin'),
  hideReportedItem: async (reportId: string, _itemId: string): Promise<void> => {
    await call(`admin/${segment(reportId)}/hide`, 'POST');
  },
  dismissReport: async (reportId: string): Promise<void> => {
    await call(`admin/${segment(reportId)}/dismiss`, 'POST');
  },
};
