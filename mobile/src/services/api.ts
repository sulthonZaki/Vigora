import axios from 'axios';
import { QueryClient } from '@tanstack/react-query';
import { z } from 'zod';

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30000, retry: 1 } },
});

const url = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');
const api = axios.create({
  baseURL: url,
  timeout: 8000,
  headers: { Accept: 'application/json' },
});

api.interceptors.request.use(config => {
  if (!url || !/^https?:\/\//i.test(url)) {
    throw new Error('Atur EXPO_PUBLIC_API_URL di mobile/.env lalu jalankan ulang Expo.');
  }
  return config;
});

export default api;

const health = z.object({ status: z.literal('ok'), version: z.literal('v1') });

export async function checkHealth() {
  try {
    const response = await api.get<unknown>('health');
    return health.parse(response.data);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.status === 503
        ? 'API terhubung, database belum siap.'
        : 'Gagal menghubungi API. Periksa alamat server dan jaringan.');
    }
    if (error instanceof z.ZodError) throw new Error('Respons API tidak sesuai versi v1.');
    throw error;
  }
}
