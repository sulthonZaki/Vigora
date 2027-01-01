import { currentAccount, clearSession } from "../stores/session";
import axios from "axios";
import { QueryClient } from "@tanstack/react-query";
import { z } from "zod";

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30000, retry: 1 } },
});

export const server = process.env.EXPO_PUBLIC_API_URL?.trim().replace(
  /\/+$/,
  "",
);
const api = axios.create({
  baseURL: server,
  timeout: 8000,
  headers: { Accept: "application/json" },
});

api.interceptors.request.use((config) => {
  if (!server || !/^https?:\/\//i.test(server)) {
    throw new Error(
      "Atur EXPO_PUBLIC_API_URL di mobile/.env lalu jalankan ulang Expo.",
    );
  }
  if (!__DEV__ && !server.startsWith("https://"))
    throw new Error("Server harus menggunakan HTTPS.");
  const account = currentAccount();
  if (
    account &&
    account.server === server &&
    !config.headers.Authorization &&
    (!config.url?.startsWith("auth/") ||
      config.url === "auth/logout" ||
      config.url === "auth/me")
  ) {
    config.headers.Authorization = "Bearer " + account.token;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const account = currentAccount();
    if (
      account &&
      error.response?.status === 401 &&
      error.config?.headers?.Authorization === "Bearer " + account.token
    ) {
      await clearSession();
      queryClient.clear();
    }
    throw error;
  },
);

export default api;

const health = z.object({ status: z.literal("ok"), version: z.literal("v1") });

export async function checkHealth() {
  try {
    const response = await api.get<unknown>("health");
    return health.parse(response.data);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
        error.response?.status === 503
          ? "API terhubung, database belum siap."
          : "Gagal menghubungi API. Periksa alamat server dan jaringan.",
      );
    }
    if (error instanceof z.ZodError)
      throw new Error("Respons API tidak sesuai versi v1.");
    throw error;
  }
}

export function apiMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (!error.response)
      return "Server belum terhubung. Periksa jaringan dan alamat API, lalu coba lagi.";
    const { status, data } = error.response;
    if (status === 429) return "Terlalu banyak percobaan. Coba lagi sebentar.";
    if (status === 401)
      return data?.message === "Unauthenticated."
        ? "Sesi berakhir. Masuk kembali."
        : "Email atau kata sandi salah.";
    if (status === 422) return data?.message || "Periksa kembali isianmu.";
    if (status === 503)
      return "Layanan sementara tidak tersedia. Coba lagi nanti.";
    return "Permintaan belum berhasil. Coba lagi.";
  }
  if (
    error instanceof Error &&
    /^(Atur EXPO|Server harus|Google tidak)/.test(error.message)
  )
    return error.message;
  return "Proses belum berhasil. Periksa koneksi dan coba lagi.";
}
