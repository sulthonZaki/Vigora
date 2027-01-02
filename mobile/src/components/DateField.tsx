import { useState } from "react";
import {
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { localDay } from "../services/dashboard";
import { useColors } from "../theme/tokens";
import { VigoraIcon } from "./VigoraIcon";

const format = (day: string) =>
  new Date(day + "T12:00:00").toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
export function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (day: string) => void;
}) {
  const c = useColors();
  const [month, setMonth] = useState<Date | null>(null);
  const today = localDay();
  const first = month ?? new Date(value.slice(0, 7) + "-01T12:00:00");
  const year = first.getFullYear(),
    m = first.getMonth(),
    offset = (first.getDay() + 6) % 7;
  const length = new Date(year, m + 1, 0).getDate();
  function pick(day: string) {
    setMonth(null);
    onChange(day);
  }
  function arrow(step: number) {
    const next = new Date(year, m + step, 1, 12);
    const disabled = next.getFullYear() < 1900 || localDay(next) > today;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={step < 0 ? "Bulan sebelumnya" : "Bulan berikutnya"}
        disabled={disabled}
        onPress={() => setMonth(next)}
        style={{
          padding: 12,
          opacity: disabled ? 0.25 : 1,
          transform: [{ rotate: step < 0 ? "180deg" : "0deg" }],
        }}
      >
        <VigoraIcon name="chevron" color={c.tealText} />
      </Pressable>
    );
  }
  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          Keyboard.dismiss();
          setMonth(first);
        }}
        style={{
          backgroundColor: c.background,
          borderRadius: 12,
          padding: 12,
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
        }}
      >
        <VigoraIcon name="calendar" color={c.tealText} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: c.textSecondary, fontSize: 12 }}>{label}</Text>
          <Text style={{ fontWeight: "700", color: c.ink }}>
            {value === today ? "Hari ini · " : ""}
            {format(value)}
          </Text>
        </View>
        <VigoraIcon name="chevron" color={c.textSecondary} size={18} />
      </Pressable>
      <Modal
        visible={!!month}
        transparent
        animationType="fade"
        onRequestClose={() => setMonth(null)}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: "#0008",
            padding: 10,
          }}
        >
          <Pressable
            accessibilityLabel="Tutup kalender"
            onPress={() => setMonth(null)}
            style={{ position: "absolute", inset: 0 }}
          />
          <ScrollView
            style={{
              flexGrow: 0,
              maxHeight: "90%",
              width: "100%",
              maxWidth: 420,
              borderRadius: 20,
              backgroundColor: c.surface,
            }}
            contentContainerStyle={{ padding: 10 }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              {arrow(-1)}
              <Text
                accessibilityLiveRegion="polite"
                style={{ color: c.ink, fontSize: 18, fontWeight: "700" }}
              >
                {first.toLocaleDateString("id-ID", {
                  month: "long",
                  year: "numeric",
                })}
              </Text>
              {arrow(1)}
            </View>
            <View style={{ flexDirection: "row" }}>
              {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
                <Text
                  key={d}
                  style={{
                    flex: 1,
                    textAlign: "center",
                    color: c.textSecondary,
                    paddingVertical: 10,
                    fontSize: 12,
                  }}
                >
                  {d}
                </Text>
              ))}
            </View>
            {Array.from(
              { length: Math.ceil((offset + length) / 7) },
              (_, week) => (
                <View key={week} style={{ flexDirection: "row" }}>
                  {Array.from({ length: 7 }, (_, i) => {
                    const n = week * 7 + i - offset + 1;
                    if (n < 1 || n > length)
                      return <View key={i} style={{ flex: 1 }} />;
                    const day = localDay(new Date(year, m, n, 12)),
                      active = day === value;
                    return (
                      <Pressable
                        key={i}
                        accessibilityRole="button"
                        accessibilityLabel={format(day)}
                        accessibilityState={{
                          selected: active,
                          disabled: day > today,
                        }}
                        disabled={day > today}
                        onPress={() => pick(day)}
                        style={{
                          flex: 1,
                          minHeight: 46,
                          alignItems: "center",
                          justifyContent: "center",
                          borderRadius: 14,
                          opacity: day > today ? 0.32 : 1,
                          backgroundColor: active
                            ? c.primary
                            : day === today
                              ? c.tint
                              : "transparent",
                        }}
                      >
                        <Text
                          style={{
                            color: active ? c.onPrimary : c.ink,
                            fontWeight: active ? "800" : "500",
                          }}
                        >
                          {n}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ),
            )}
            <View
              style={{ flexDirection: "row", justifyContent: "space-between" }}
            >
              <Pressable onPress={() => setMonth(null)}>
                <Text style={{ color: c.textSecondary, padding: 16 }}>
                  Batal
                </Text>
              </Pressable>
              <Pressable onPress={() => pick(today)}>
                <Text
                  style={{ color: c.tealText, fontWeight: "700", padding: 16 }}
                >
                  Hari ini
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}
