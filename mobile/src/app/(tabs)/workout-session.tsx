import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Heading, ProfilePage, Section, useDashboardStyles } from '../../components/Dashboard';
import { finishWorkoutSession, getWorkoutHistory, getWorkoutSets, startWorkoutSession, updateWorkoutSet, type WorkoutSession, type WorkoutSet } from '../../data/workout';
import { themedStyles } from '../../theme/tokens';

const presets = [
  { title: 'Full Body', exercises: ['Bodyweight Squat', 'Push-up', 'One-arm Dumbbell Row', 'Glute Bridge', 'Dead Bug'] },
  { title: 'Upper Body', exercises: ['Push-up', 'Dumbbell Bench Press', 'One-arm Dumbbell Row', 'Dumbbell Shoulder Press'] },
  { title: 'Lower Body', exercises: ['Bodyweight Squat', 'Glute Bridge'] },
];
const clock = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2,'0')}:${(seconds % 60).toString().padStart(2,'0')}`;

function SessionContent({ ownerId }: { ownerId: string }) {
  const styles=useStyles();
  const s=useDashboardStyles();

  const router = useRouter();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [sets, setSets] = useState<WorkoutSet[]>([]);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<WorkoutSession[]>([]);

  useEffect(() => {
    if (startedAt === null) return;
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [startedAt]);

  useEffect(()=>{
    let active=true;
    if(!sessionId) getWorkoutHistory(ownerId).then(items=>{
      if(active) setHistory(items.filter(item=>item.finished_at));
    }).catch(()=>{if(active) Alert.alert('Riwayat belum termuat','Buka kembali halaman latihan.')});
    return ()=>{active=false};
  },[ownerId,sessionId]);

  async function begin(preset: typeof presets[number]) {
    if (busy) return;
    setBusy(true);
    try {
      const id = await startWorkoutSession(ownerId, preset.title, preset.exercises);
      const rows = await getWorkoutSets(id);
      setSessionId(id); setTitle(preset.title); setSets(rows); setStartedAt(Date.now()); setElapsed(0);
    } catch { Alert.alert('Tidak dapat memulai latihan', 'Periksa penyimpanan perangkat lalu coba lagi.'); }
    finally { setBusy(false); }
  }

  async function changeSet(item: WorkoutSet, patch: Partial<Pick<WorkoutSet, 'reps' | 'weight_kg' | 'completed'>>) {
    const next = { ...item, ...patch };
    if (!Number.isInteger(next.reps) || next.reps < 0 || !Number.isFinite(next.weight_kg) || next.weight_kg < 0) return;
    setSets(current => current.map(row => row.id === item.id ? next : row));
    try { await updateWorkoutSet(item.id, next.reps, next.weight_kg, Boolean(next.completed)); }
    catch { Alert.alert('Gagal menyimpan set', 'Perubahan belum tersimpan.'); }
  }

  async function finish() {
    if (!sessionId || busy) return;
    const completed = sets.filter(item => item.completed).length;
    Alert.alert('Selesaikan latihan?', `${completed} dari ${sets.length} set sudah diselesaikan.`, [
      { text: 'Lanjut latihan', style: 'cancel' },
      { text: 'Selesai', onPress: async () => {
        setBusy(true);
        try {
          await finishWorkoutSession(sessionId, notes);
          setSessionId(null); setStartedAt(null); setSets([]); setNotes('');
          Alert.alert('Latihan tersimpan', `Durasi latihan: ${clock(elapsed)}.`, [{ text: 'OK', onPress: () => router.back() }]);
        } catch { Alert.alert('Gagal menyimpan sesi', 'Coba lagi.'); }
        finally { setBusy(false); }
      }},
    ]);
  }

  if (!sessionId) return <>
    <Heading title="Workout Session" description="Pilih sesi untuk memulai latihan dan mencatat setiap set."/>
    {presets.map(preset => <Card key={preset.title}>
      <Text style={s.sectionTitle}>{preset.title}</Text>
      {preset.exercises.map((name,index) => <Text key={name} style={s.secondary}>{index+1}. {name}</Text>)}
      <Pressable disabled={busy} style={styles.primary} onPress={() => void begin(preset)}><Text style={styles.primaryText}>{busy ? 'Menyiapkan…' : 'Mulai sesi'}</Text></Pressable>
    </Card>)}
    <Section title="Riwayat latihan" />
    {history.length === 0 ? <Card><Text style={s.secondary}>Belum ada sesi latihan yang selesai.</Text></Card> : history.map(item => <Card key={item.id}>
      <Text style={s.sectionTitle}>{item.title}</Text>
      <Text style={s.secondary}>{new Date(item.started_at).toLocaleString('id-ID')} · {item.finished_at ? clock(item.duration_seconds) : 'Belum selesai'}</Text>
      {item.notes ? <Text style={s.secondary}>{item.notes}</Text> : null}
    </Card>)}
    <Text style={s.secondary}>Sesi, set, beban, repetisi, dan durasi disimpan secara lokal pada perangkat.</Text>
  </>;

  const groups = [...new Set(sets.map(item => item.exercise_name))];
  return <>
    <View style={styles.timerCard}>
      <Text style={styles.timerLabel}>DURASI LATIHAN</Text>
      <Text style={styles.timer}>{clock(elapsed)}</Text>
      <Text style={styles.timerTitle}>{title}</Text>
    </View>
    <Section title="Catatan set"/>
    {groups.map(name => <Card key={name}>
      <Text style={s.sectionTitle}>{name}</Text>
      {sets.filter(item => item.exercise_name === name).map(item => <View key={item.id} style={styles.setRow}>
        <Text style={styles.setNumber}>Set {item.set_number}</Text>
        <View style={styles.field}><Text style={styles.label}>Repetisi</Text><TextInput value={String(item.reps)} onChangeText={value => void changeSet(item,{reps: value === '' ? 0 : Number(value)})} keyboardType="number-pad" style={styles.input}/></View>
        <View style={styles.field}><Text style={styles.label}>Beban kg</Text><TextInput value={String(item.weight_kg)} onChangeText={value => void changeSet(item,{weight_kg: value === '' ? 0 : Number(value.replace(',','.'))})} keyboardType="decimal-pad" style={styles.input}/></View>
        <Pressable accessibilityRole="checkbox" accessibilityState={{checked:Boolean(item.completed)}} onPress={() => void changeSet(item,{completed: item.completed ? 0 : 1})} style={[styles.check,Boolean(item.completed) && styles.checked]}><Text style={styles.checkText}>{item.completed ? '✓' : '○'}</Text></Pressable>
      </View>)}
    </Card>)}
    <Card><Text style={s.sectionTitle}>Catatan latihan</Text><TextInput value={notes} onChangeText={setNotes} multiline placeholder="Bagaimana latihan hari ini?" style={[styles.input,styles.notes]}/></Card>
    <Pressable disabled={busy} style={styles.primary} onPress={() => void finish()}><Text style={styles.primaryText}>{busy ? 'Menyimpan…' : 'Selesaikan latihan'}</Text></Pressable>
  </>;
}

export default function WorkoutSessionScreen() {
  return <ProfilePage>{profile => <SessionContent ownerId={profile.owner_id}/>}</ProfilePage>;
}
const useStyles = themedStyles(colors=>StyleSheet.create({
  primary:{minHeight:48,borderRadius:8,backgroundColor:colors.primary,alignItems:'center',justifyContent:'center',paddingHorizontal:12},
  primaryText:{fontWeight:'800',color:colors.onPrimary},
  timerCard:{backgroundColor:colors.background,borderRadius:12,padding:22,alignItems:'center',gap:7},
  timerLabel:{fontSize:10,fontWeight:'800',letterSpacing:1.3,color:colors.tealText},
  timer:{fontSize:42,fontWeight:'800',fontVariant:['tabular-nums'],color:colors.ink},
  timerTitle:{fontSize:14,fontWeight:'700',color:colors.textSecondary},
  setRow:{flexDirection:'row',alignItems:'flex-end',gap:8},
  setNumber:{width:42,paddingBottom:13,fontSize:12,fontWeight:'800',color:colors.ink},
  field:{flex:1,gap:5},
  label:{fontSize:10,fontWeight:'700',color:colors.textSecondary},
  input:{minHeight:40,borderWidth:1,borderColor: colors.border,borderRadius:7,paddingHorizontal:8,color:colors.ink,backgroundColor:colors.background},
  check:{width:38,height:40,borderWidth:1,borderColor: colors.border,borderRadius:7,alignItems:'center',justifyContent:'center',backgroundColor:colors.surface},
  checked:{backgroundColor:colors.tint,borderColor:colors.tealText},
  checkText:{fontSize:19,fontWeight:'800',color:colors.tealText},
  notes:{color:colors.ink,minHeight:88,textAlignVertical:'top',padding:12},
}));
