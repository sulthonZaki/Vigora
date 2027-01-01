import { GoogleSignin } from "@react-native-google-signin/google-signin";
import axios from "axios";
import { z } from "zod";
import { cacheProfile, getProfile, type Profile } from "../data/profile";
import {
  clearSession,
  currentAccount,
  readSession,
  saveSession,
  sessionSchema,
} from "../stores/session";
import api, { queryClient, server } from "./api";

const accountSchema = z.object({
  owner_id: sessionSchema.shape.id,
  name: z.string(),
  profile: z
    .object({
      age: z.number(),
      experience: z.string(),
      height_cm: z.number(),
      weight_kg: z.number(),
      goal: z.string().nullable(),
      workout_program: z.string().nullable(),
      workout_days: z.number().nullable(),
      equipment: z.string().nullable(),
      calorie_target: z.number().nullable(),
      protein_target: z.number().nullable(),
      carb_target: z.number().nullable(),
      fat_target: z.number().nullable(),
    })
    .nullable(),
});

async function hydrate(input: unknown, token: string, expiresAt: string) {
  const data = accountSchema.parse(input);
  const session = sessionSchema.parse({
    id: data.owner_id,
    name: data.name,
    token,
    expiresAt,
    server,
  });
  if (data.profile) {
    await cacheProfile({
      ...data.profile,
      owner_id: data.owner_id,
      name: data.name,
    });
  }
  await saveSession(session);
  return nextRoute(await getProfile(session.id));
}

export function nextRoute(profile: Profile | null) {
  if (!profile?.age || !profile.experience) return "/profile-setup";
  if (!profile.goal) return "/goal";
  if (!profile.workout_program) return "/workout-preferences";
  if (profile.calorie_target == null) return "/nutrition-target";
  return "/home";
}

export async function authenticate(
  method: "login" | "register" | "google",
  body: Record<string, string>,
) {
  const { data } = await api.post("auth/" + method, body);
  return hydrate(data.data, data.token, data.expires_at);
}

export async function googleLogin() {
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();
  if (response.type !== "success") return null;
  if (!response.data.idToken)
    throw new Error(
      "Google tidak memberikan token. Periksa konfigurasi OAuth.",
    );
  return authenticate("google", { id_token: response.data.idToken });
}

export async function restoreSession() {
  const saved = await readSession();
  if (!saved || saved.server !== server) return "/welcome";
  try {
    const { data } = await api.get("auth/me", {
      headers: { Authorization: "Bearer " + saved.token },
    });
    if (data.data.owner_id !== saved.id) throw new Error("Identitas berubah.");
    return await hydrate(data.data, saved.token, saved.expiresAt);
  } catch (error) {
    if (
      axios.isAxiosError(error) &&
      (!error.response || error.response.status >= 500)
    ) {
      const local = await getProfile(saved.id);
      if (local) {
        await saveSession(saved);
        return nextRoute(local);
      }
    }
    if (axios.isAxiosError(error) && error.response?.status === 401)
      await clearSession();
    return "/login";
  }
}

export async function logout(revoke = true) {
  let revoked = true;
  const google = !currentAccount()?.id.startsWith("email-");
  try {
    if (revoke) await api.post("auth/logout");
  } catch {
    revoked = false;
  }
  await clearSession();
  queryClient.clear();
  if (google) await GoogleSignin.signOut().catch(() => undefined);
  return revoked;
}
