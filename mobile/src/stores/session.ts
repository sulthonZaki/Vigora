import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { z } from "zod";

const key = "vigora.session.v1";
export const sessionSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]+$/),
  name: z.string(),
  token: z.string().min(1),
  expiresAt: z.string().datetime(),
  server: z.string(),
});
export type Session = z.infer<typeof sessionSchema>;
export const useSession = create<{ account: Session | null }>(() => ({
  account: null,
}));
export const currentAccount = () => useSession.getState().account;

export async function readSession() {
  const saved = await SecureStore.getItemAsync(key);
  if (!saved) return null;
  const parsed = sessionSchema.safeParse(JSON.parse(saved));
  if (!parsed.success || Date.parse(parsed.data.expiresAt) <= Date.now()) {
    await clearSession();
    return null;
  }
  return parsed.data;
}

export async function saveSession(account: Session) {
  await SecureStore.setItemAsync(key, JSON.stringify(account));
  useSession.setState({ account });
}

export async function clearSession() {
  useSession.setState({ account: null });
  await SecureStore.deleteItemAsync(key);
}
