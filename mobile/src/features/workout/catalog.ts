import bundled from "../../data/exercises.json";
import api from "../../services/api";
import { useQuery } from "@tanstack/react-query";

export type Exercise = (typeof bundled)[number];
export function useCatalog() {
  const query = useQuery({
    queryKey: ["exercises"],
    queryFn: async () => {
      const { data } = await api.get<{ data: Exercise[] }>("exercises");
      return data.data;
    },
    staleTime: 3600000,
    retry: false,
  });
  return query.data?.length ? query.data : bundled;
}

const day = (title: string, items: string) => ({
  id: "preset-" + title,
  title,
  exercises: items.split(" "),
});
export const routines = [
  {
    title: "Full Body",
    days: [
      day(
        "Full Body",
        "bodyweight-squat push-up one-arm-dumbbell-row glute-bridge dead-bug",
      ),
    ],
  },
  {
    title: "Push Pull Legs",
    days: [
      day("Push", "bench-press dumbbell-shoulder-press lateral-raise pushdown"),
      day("Pull", "lat-pulldown seated-row curl hammer-curl"),
      day("Legs", "squat romanian-deadlift glute-bridge calf-raise"),
    ],
  },
  {
    title: "Upper Lower",
    days: [
      day(
        "Upper Body",
        "push-up dumbbell-bench-press one-arm-dumbbell-row dumbbell-shoulder-press",
      ),
      day(
        "Lower Body",
        "bodyweight-squat glute-bridge reverse-lunge calf-raise",
      ),
    ],
  },
  {
    title: "Bro Split",
    days: [
      day("Dada", "bench-press dumbbell-bench-press push-up"),
      day("Punggung", "deadlift lat-pulldown seated-row"),
      day("Bahu", "dumbbell-shoulder-press lateral-raise"),
      day("Lengan", "curl pushdown wrist-curl"),
      day("Kaki", "squat reverse-lunge calf-raise"),
    ],
  },
];
