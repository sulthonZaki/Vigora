import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { currentAccount } from "../stores/session";
import { notificationDay, readWeek } from "./planner";

const channel = "vigora-workout";
const prefix = channel + "-";
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function permission(prompt = false) {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(channel, {
      name: "Pengingat latihan",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    const settings = await Notifications.getNotificationChannelAsync(channel);
    if (settings?.importance === Notifications.AndroidImportance.NONE)
      return false;
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!prompt || !current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

let queue = Promise.resolve();
export function reconcile() {
  const next = queue.then(async () => {
    const owner = currentAccount()?.id;
    const days = owner
      ? (await readWeek(owner)).filter((row) => row.title && row.reminder)
      : [];
    const allowed = !days.length || (await permission());
    const wanted = new Map(
      (allowed ? days : []).map((row) => [
        prefix + row.weekday + "-" + row.reminder!.replace(":", ""),
        row,
      ]),
    );
    for (const request of await Notifications.getAllScheduledNotificationsAsync()) {
      if (!request.identifier.startsWith(prefix)) continue;
      if (wanted.delete(request.identifier)) continue;
      await Notifications.cancelScheduledNotificationAsync(request.identifier);
    }
    for (const [identifier, row] of wanted) {
      if (owner !== currentAccount()?.id) break;
      const [hour, minute] = row.reminder!.split(":").map(Number);
      await Notifications.scheduleNotificationAsync({
        identifier,
        content: {
          title: "Waktunya latihan",
          body: "Buka Vigora untuk melihat sesi hari ini.",
          sound: "default",
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: notificationDay(row.weekday),
          hour,
          minute,
          channelId: channel,
        },
      });
    }
    return allowed;
  });
  queue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}
