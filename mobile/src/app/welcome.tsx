import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themedStyles } from '../theme/tokens';

export default function WelcomeScreen() {
  const styles=useStyles();

  const router = useRouter();
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <Image source={require('../../assets/vigora.webp')} style={styles.logo} contentFit="contain" accessibilityLabel="Logo Vigora" />
        <Text style={styles.eyebrow}>VIGORA PERSONAL FITNESS</Text>
        <Text style={styles.title}>Latihan lebih terarah. Progres lebih terlihat.</Text>
        <Text style={styles.description}>Bangun rutinitas yang realistis, catat setiap sesi, dan pahami perkembanganmu dari waktu ke waktu.</Text>
        <View style={styles.points}>
          <Text style={styles.point}>✓  Catat latihan dan nutrisi</Text>
          <Text style={styles.point}>✓  Pantau progres dari HP</Text>
          <Text style={styles.point}>✓  Tetap bisa mencatat saat offline</Text>
        </View>
      </View>
      <Pressable accessibilityRole="button" style={styles.button} onPress={() => router.replace('/login')}>
        <Text style={styles.buttonText}>Mulai sekarang</Text>
      </Pressable>
      <Text style={styles.note}>Perjalanan kebugaranmu dimulai dari satu langkah kecil.</Text>
    </SafeAreaView>
  );
}

const useStyles = themedStyles(colors=>StyleSheet.create({
  screen:{flex:1,padding:24,backgroundColor:colors.canvas},
  content:{flex:1,alignItems:'center',justifyContent:'center'},
  logo:{width:148,height:148},
  eyebrow:{marginTop:18,color:colors.tealText,fontSize:11,fontWeight:'800',letterSpacing:1.5},
  title:{marginTop:16,maxWidth:330,textAlign:'center',fontSize:29,lineHeight:38,fontWeight:'800',color:colors.ink},
  description:{marginTop:12,maxWidth:320,textAlign:'center',fontSize:15,lineHeight:23,color:colors.textSecondary},
  points:{alignSelf:'stretch',marginTop:28,padding:18,borderRadius:12,backgroundColor:colors.surface,gap:14},
  point:{fontSize:14,fontWeight:'600',color:colors.ink},
  button:{minHeight:54,borderRadius:8,alignItems:'center',justifyContent:'center',backgroundColor:colors.primary},
  buttonText:{fontSize:16,fontWeight:'800',color:colors.onPrimary},
  note:{marginTop:14,marginBottom:8,textAlign:'center',fontSize:11,color:colors.textSecondary}
}));
