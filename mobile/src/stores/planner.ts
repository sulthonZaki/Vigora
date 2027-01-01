import { create } from "zustand";
import { currentAccount } from "./session";
import { readWeek, saveDay, syncWeek, type Day } from "../services/planner";
import { reconcile } from "../services/reminders";

type State = {
  owner?: string;
  week: Day[];
  ready: boolean;
  message: string;
  blocked: boolean;
};
const initial: State = { week: [], ready: false, message: "", blocked: false };
export const usePlanner = create<State>(() => initial);
let attempt = 0;
export async function refreshWeek() {
  const owner = currentAccount()?.id;
  const id = ++attempt;
  if (usePlanner.getState().owner !== owner)
    usePlanner.setState({ ...initial, owner });
  if (!owner) {
    await reconcile().catch(() => undefined);
    return;
  }
  const active = () => id === attempt && currentAccount()?.id === owner;
  try {
    const local = await readWeek(owner);
    if (!active()) return;
    usePlanner.setState({
      week: local,
      ready: true,
      message: "Menyinkronkan…",
    });
    void reconcile()
      .then((ok) => {
        if (active()) usePlanner.setState({ blocked: !ok });
      })
      .catch(() => {
        if (active()) usePlanner.setState({ blocked: true });
      });
    await syncWeek(owner);
    const week = await readWeek(owner);
    if (!active()) return;
    usePlanner.setState({ week, message: "" });
    const ok = await reconcile().catch(() => false);
    if (active()) usePlanner.setState({ blocked: !ok });
  } catch {
    if (active())
      usePlanner.setState({
        message: usePlanner.getState().ready
          ? "Jadwal lokal tersedia. Sinkronisasi tertunda."
          : "Jadwal gagal dimuat.",
      });
  }
}
export async function updateDay(owner: string, day: Day, remove = false) {
  await saveDay(owner, day, remove);
  void refreshWeek();
}
