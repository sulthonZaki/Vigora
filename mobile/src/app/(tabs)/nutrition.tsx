import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { addNutritionEntry, addWaterAmount, deleteNutritionEntry, getNutritionEntries, getWaterAmount, updateNutritionServings, type NutritionEntry } from '../../data/nutrition';
import { useColors, themedStyles } from '../../theme/tokens';

const dayKey = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const num = (v: string) => Number(v.trim().replace(',', '.'));
const fmt = (v: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(v);

export default function NutritionScreen() {
  const colors=useColors();
  const s=useStyles();

  const [rows, setRows] = useState<NutritionEntry[]>([]);
  const [water, setWater] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [food, setFood] = useState('');
  const [portion, setPortion] = useState('1 porsi');
  const [cal, setCal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');

  const refresh = useCallback(async () => {
    try {
      const [items, waterMl] = await Promise.all([getNutritionEntries(dayKey()), getWaterAmount(dayKey())]);
      setRows(items); setWater(waterMl);
    } catch { Alert.alert('Gagal memuat jurnal', 'Coba buka kembali halaman ini.'); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));

  const total = rows.reduce((a, r) => ({
    cal: a.cal + r.calories * r.servings,
    protein: a.protein + r.protein_g * r.servings,
    carbs: a.carbs + r.carbs_g * r.servings,
    fat: a.fat + r.fat_g * r.servings,
  }), { cal: 0, protein: 0, carbs: 0, fat: 0 });

  async function saveFood() {
    if (busy) return;
    const values = [cal, protein, carbs, fat].map(num);
    if (!food.trim() || !portion.trim() || [cal, protein, carbs, fat].some(x => !x.trim()) || values.some(x => !Number.isFinite(x) || x < 0) || values[0] <= 0) {
      Alert.alert('Periksa isian', 'Nama dan porsi wajib diisi. Kalori harus lebih dari nol dan makro tidak boleh negatif.'); return;
    }
    setBusy(true);
    try {
      await addNutritionEntry({ food_name: food.trim(), serving_label: portion.trim(), servings: 1, calories: values[0], protein_g: values[1], carbs_g: values[2], fat_g: values[3], logged_on: dayKey() });
      setFood(''); setPortion('1 porsi'); setCal(''); setProtein(''); setCarbs(''); setFat('');
      await refresh();
    } catch { Alert.alert('Gagal menyimpan', 'Coba lagi.'); }
    finally { setBusy(false); }
  }

  async function changePortion(row: NutritionEntry, delta: number) {
    try { await updateNutritionServings(row.id, Math.round((row.servings + delta) * 100) / 100); await refresh(); }
    catch { Alert.alert('Gagal memperbarui porsi', 'Coba lagi.'); }
  }
  function remove(row: NutritionEntry) {
    Alert.alert('Hapus catatan?', `Hapus ${row.food_name} dari jurnal hari ini?`, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: async () => { try { await deleteNutritionEntry(row.id); await refresh(); } catch { Alert.alert('Gagal menghapus', 'Coba lagi.'); } } },
    ]);
  }
  async function changeWater(delta: number) {
    try { await addWaterAmount(dayKey(), delta); setWater(await getWaterAmount(dayKey())); }
    catch { Alert.alert('Gagal memperbarui air', 'Coba lagi.'); }
  }

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  return <ScrollView style={s.page} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <Text style={s.title}>Nutrisi</Text>
    <Text style={s.sub}>{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })} · Jurnal harian</Text>
    <View style={s.summary}>
      <Text style={s.eyebrow}>TOTAL KALORI TERCATAT</Text>
      <Text style={s.calorie}>{fmt(total.cal)} <Text style={s.unit}>kkal</Text></Text>
      <View style={s.macros}><Macro label="Protein" value={total.protein}/><Macro label="Karbo" value={total.carbs}/><Macro label="Lemak" value={total.fat}/></View>
    </View>
    <View style={s.card}>
      <Text style={s.heading}>Tambah makanan manual</Text>
      <Text style={s.help}>Masukkan nilai gizi untuk satu porsi dari label atau sumber makanan.</Text>
      <Field label="Nama makanan" value={food} set={setFood} placeholder="Contoh: Nasi putih"/>
      <Field label="Ukuran porsi" value={portion} set={setPortion} placeholder="Contoh: 100 gram"/>
      <Field label="Kalori (kkal)" value={cal} set={setCal} placeholder="175" numeric/>
      <View style={s.fields}>
        <Field label="Protein (g)" value={protein} set={setProtein} placeholder="0" numeric/>
        <Field label="Karbo (g)" value={carbs} set={setCarbs} placeholder="0" numeric/>
        <Field label="Lemak (g)" value={fat} set={setFat} placeholder="0" numeric/>
      </View>
      <Pressable disabled={busy} onPress={() => void saveFood()} style={[s.primary, busy && s.disabled]}><Text style={s.primaryText}>{busy ? 'Menyimpan…' : 'Simpan makanan'}</Text></Pressable>
    </View>
    <View style={s.section}><Text style={s.heading}>Makanan hari ini</Text><Text style={s.help}>{rows.length} catatan</Text></View>
    {rows.length === 0 ? <View style={s.card}><Text style={s.help}>Belum ada makanan tercatat hari ini.</Text></View> : rows.map(row => <View key={row.id} style={s.card}>
      <View style={s.section}><View style={{flex: 1}}><Text style={s.food}>{row.food_name}</Text><Text style={s.help}>{row.serving_label} · {fmt(row.servings)} porsi</Text></View><Pressable onPress={() => remove(row)}><Text style={s.delete}>Hapus</Text></Pressable></View>
      <Text style={s.foodCal}>{fmt(row.calories * row.servings)} kkal</Text>
      <Text style={s.help}>P {fmt(row.protein_g * row.servings)} g · K {fmt(row.carbs_g * row.servings)} g · L {fmt(row.fat_g * row.servings)} g</Text>
      <View style={s.section}><Text style={s.help}>Atur porsi</Text><View style={s.stepper}><Pressable style={s.step} onPress={() => void changePortion(row, -0.5)}><Text style={s.stepText}>−</Text></Pressable><Text style={s.portion}>{fmt(row.servings)}</Text><Pressable style={s.step} onPress={() => void changePortion(row, 0.5)}><Text style={s.stepText}>+</Text></Pressable></View></View>
    </View>)}
    <View style={s.card}>
      <Text style={s.heading}>Pelacak air</Text><Text style={s.water}>{fmt(water)} <Text style={s.unit}>ml</Text></Text>
      <Text style={s.help}>Jumlah air yang dicatat hari ini.</Text>
      <View style={s.fields}><WaterButton label="−250 ml" onPress={() => void changeWater(-250)}/><WaterButton label="+250 ml" onPress={() => void changeWater(250)}/><WaterButton label="+500 ml" onPress={() => void changeWater(500)}/></View>
    </View>
    <Text style={s.footer}>Jurnal tersimpan secara lokal di perangkat. Katalog makanan, barcode, dan sinkronisasi cloud belum diaktifkan.</Text>
  </ScrollView>;
}
function Macro({label, value}: {label: string; value: number}) {
  const s=useStyles();
 return <View style={s.macro}><Text style={s.macroLabel}>{label}</Text><Text style={s.macroValue}>{fmt(value)} g</Text></View>; }
function Field({label, value, set, placeholder, numeric = false}: {label: string; value: string; set: (v: string) => void; placeholder: string; numeric?: boolean}) {
  const colors=useColors();
  const s=useStyles();

  return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput value={value} onChangeText={set} placeholder={placeholder} placeholderTextColor={colors.textSecondary} keyboardType={numeric ? 'decimal-pad' : 'default'} style={s.input}/></View>;
}
function WaterButton({label, onPress}: {label: string; onPress: () => void}) {
  const s=useStyles();
 return <Pressable style={s.waterButton} onPress={onPress}><Text style={s.waterButtonText}>{label}</Text></Pressable>; }

const useStyles = themedStyles(colors=>StyleSheet.create({
  page:{flex:1,backgroundColor:colors.canvas}, content:{padding:20,paddingBottom:36,gap:14}, center:{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:colors.canvas},
  title:{fontSize:27,fontWeight:'800',color:colors.ink}, sub:{fontSize:13,color:colors.textSecondary,marginTop:-9},
  summary:{padding:18,borderRadius:12,backgroundColor:colors.background,gap:12},eyebrow:{fontSize:10,fontWeight:'800',letterSpacing:1,color:colors.tealText},calorie:{fontSize:34,fontWeight:'800',color:colors.ink},unit:{fontSize:13,color:colors.textSecondary,fontWeight:'500'},
  macros:{flexDirection:'row',gap:8},macro:{flex:1,padding:9,borderRadius:8,backgroundColor:colors.surface,gap:4},macroLabel:{fontSize:11,color:colors.textSecondary},macroValue:{fontSize:13,fontWeight:'700',color:colors.ink},
  card:{padding:15,borderRadius:10,borderWidth:1,borderColor: colors.border,backgroundColor:colors.surface,gap:11},heading:{fontSize:16,fontWeight:'800',color:colors.ink},help:{fontSize:12,lineHeight:18,color:colors.textSecondary},field:{flex:1,gap:5},label:{fontSize:12,fontWeight:'700',color:colors.ink},input:{minHeight:44,borderWidth:1,borderColor: colors.border,borderRadius:8,paddingHorizontal:11,color:colors.ink,backgroundColor:colors.background,fontSize:14},fields:{flexDirection:'row',gap:7},
  primary:{minHeight:48,borderRadius:8,backgroundColor:colors.primary,alignItems:'center',justifyContent:'center'},primaryText:{fontWeight:'800',color:colors.onPrimary},disabled:{opacity:0.5},section:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},food:{fontSize:14,fontWeight:'800',color:colors.ink},delete:{fontSize:12,fontWeight:'700',color:colors.error},foodCal:{fontSize:18,fontWeight:'800',color:colors.ink},stepper:{flexDirection:'row',alignItems:'center',gap:12},step:{width:30,height:30,borderRadius:7,backgroundColor:colors.tint,alignItems:'center',justifyContent:'center'},stepText:{fontSize:18,fontWeight:'800',color:colors.tealText},portion:{minWidth:24,textAlign:'center',fontWeight:'700',color:colors.ink},
  water:{fontSize:30,fontWeight:'800',color:colors.ink},waterButton:{flex:1,minHeight:40,borderRadius:8,backgroundColor:colors.tint,borderWidth:1,borderColor: colors.border,alignItems:'center',justifyContent:'center'},waterButtonText:{fontSize:11,fontWeight:'800',color:colors.tealText},footer:{fontSize:11,lineHeight:17,textAlign:'center',color:colors.textSecondary}
}));
