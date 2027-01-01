import { useCallback, useEffect, useState } from "react";
import { Alert, Image, Text, TextInput, View } from "react-native";
import * as Picker from "expo-image-picker";
import {
  Action,
  Card,
  Row,
  Section,
  useDashboardStyles,
} from "../../components/Dashboard";
import { useColors } from "../../theme/tokens";
import { localDay } from "../../services/dashboard";
import { validDate } from "../../services/progress";
import { checkOwner } from "../../services/training";
import api, { server, apiMessage } from "../../services/api";

type Photo = { id: number; day: string };
function Preview({ photo, owner }: { photo: Photo; owner: string }) {
  const s = useDashboardStyles();
  const [failed, setFailed] = useState(false);
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Text style={s.rowTitle}>{photo.day}</Text>
      {failed ? (
        <Text style={s.secondary}>Foto gagal dimuat.</Text>
      ) : (
        <Image
          accessibilityLabel={"Foto progres " + photo.day}
          source={{
            uri: server + "/progress/photos/" + photo.id,
            headers: checkOwner(owner).headers,
            cache: "reload",
          }}
          resizeMode="contain"
          style={{ width: "100%", aspectRatio: 0.65, borderRadius: 12 }}
          onError={() => setFailed(true)}
        />
      )}
    </View>
  );
}
export function Photos({ owner }: { owner: string }) {
  const c = useColors(),
    s = useDashboardStyles();
  const [day, setDay] = useState(() => localDay());
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState(true),
    [error, setError] = useState("");
  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const rows = (
        await api.get<{ data: Photo[] }>("progress/photos", checkOwner(owner))
      ).data.data;
      setPhotos(rows);
      setSelected(rows.slice(0, 2).map((row) => row.id));
    } catch (e) {
      setError(apiMessage(e));
    } finally {
      setBusy(false);
    }
  }, [owner]);
  useEffect(() => {
    void load();
  }, [load]);
  async function upload(asset: Picker.ImagePickerAsset) {
    setBusy(true);
    try {
      const data = new FormData();
      data.append("day", day);
      data.append("photo", {
        uri: asset.uri,
        name: asset.fileName || "progress.jpg",
        type: asset.mimeType || "image/jpeg",
      } as unknown as Blob);
      await api.post("progress/photos", data, {
        timeout: 45000,
        headers: {
          ...checkOwner(owner).headers,
          "Content-Type": "multipart/form-data",
        },
      });
      await load();
    } catch {
      Alert.alert(
        "Unggahan gagal",
        "Periksa koneksi dan batas ukuran unggahan server. Gunakan JPG, PNG atau WebP hingga 5 MB.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function choose() {
    if (busy) return;
    if (!validDate(day)) {
      Alert.alert("Periksa tanggal foto");
      return;
    }
    try {
      const result = await Picker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.8,
        exif: false,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if ((asset.fileSize ?? 0) > 5242880) {
        Alert.alert("Pilih foto hingga 5 MB");
        return;
      }
      Alert.alert(
        "Unggah foto " + day + "?",
        "Foto akan disimpan di server Vigora dan bisa dilihat melalui akunmu." +
          (server?.startsWith("http:")
            ? " Koneksi HTTP lokal tidak terenkripsi. Gunakan foto uji saja."
            : ""),
        [
          { text: "Batal", style: "cancel" },
          { text: "Unggah", onPress: () => void upload(asset) },
        ],
      );
    } catch {
      Alert.alert("Galeri tidak bisa dibuka. Periksa izin akses foto.");
    }
  }
  function remove(photo: Photo) {
    if (busy) return;
    Alert.alert(
      "Hapus foto " + photo.day + "?",
      "Salinan di server akan dihapus permanen.",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: async () => {
            setBusy(true);
            try {
              await api.delete(
                "progress/photos/" + photo.id,
                checkOwner(owner),
              );
              setPhotos((old) => old.filter((item) => item.id !== photo.id));
              await load();
            } catch (e) {
              setError(apiMessage(e));
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  }
  return (
    <>
      <Card>
        <Section title="Foto progres" />
        <Text style={s.secondary}>Tanggal foto · YYYY-MM-DD</Text>
        <TextInput
          accessibilityLabel="Tanggal foto"
          value={day}
          onChangeText={setDay}
          maxLength={10}
          style={{
            padding: 12,
            minHeight: 48,
            backgroundColor: c.background,
            color: c.ink,
            borderRadius: 10,
          }}
        />
        <Action
          text={busy ? "Memproses…" : "Pilih foto dari galeri"}
          onPress={() => void choose()}
        />
        <Text style={s.secondary}>
          JPG, PNG atau WebP hingga 5 MB. Perlu koneksi ke server.
        </Text>
      </Card>
      {!!error && (
        <Card>
          <Text style={s.secondary}>{error}</Text>
          <Action secondary text="Muat ulang" onPress={() => void load()} />
        </Card>
      )}
      {!error && !busy && !photos.length && (
        <Text style={s.secondary}>
          Belum ada foto. Tambahkan dua foto untuk membandingkan perubahan.
        </Text>
      )}
      {!!photos.length && (
        <>
          <Section
            title="Bandingkan foto"
            action="Muat ulang"
            onPress={() => void load()}
          />
          <Text style={s.secondary}>
            Pilih hingga dua tanggal. Foto lebih lama tampil di kiri.
          </Text>
          <View style={s.metricsRow}>
            {photos
              .filter((item) => selected.includes(item.id))
              .reverse()
              .map((photo) => (
                <Preview key={photo.id} photo={photo} owner={owner} />
              ))}
          </View>
          {photos.map((p) => (
            <View key={p.id} style={s.section}>
              <View style={{ flex: 1 }}>
                <Row
                  icon="calendar"
                  title={p.day}
                  detail={selected.includes(p.id) ? "Terpilih" : "Pilih foto"}
                  onPress={() =>
                    setSelected((old) =>
                      old.includes(p.id)
                        ? old.filter((id) => id !== p.id)
                        : [...old.slice(-1), p.id],
                    )
                  }
                />
              </View>
              <Action secondary text="Hapus" onPress={() => remove(p)} />
            </View>
          ))}
        </>
      )}
    </>
  );
}
