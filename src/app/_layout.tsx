import { IBMPlexMono_400Regular, IBMPlexMono_500Medium } from '@expo-google-fonts/ibm-plex-mono';
import { InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { Platform, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QuizProvider } from '../lib/store';
import { colors } from '../theme';

export default function RootLayout() {
  const [loaded] = useFonts({
    InstrumentSerif_400Regular,
    InstrumentSerif_400Regular_Italic,
    IBMPlexMono_400Regular,
    IBMPlexMono_500Medium,
  });

  const { width } = useWindowDimensions();
  // On a computer the app keeps a phone-sized frame instead of stretching like a website.
  const framed = Platform.OS === 'web' && width > 560;

  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.paper }} />;

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: framed ? colors.night : colors.paper, alignItems: 'center', justifyContent: 'center' }}>
        <View
          style={
            framed
              ? { width: 430, height: '100%', maxHeight: 932, borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: colors.nightLine }
              : { flex: 1, alignSelf: 'stretch' }
          }
        >
          <QuizProvider>
            <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.paper } }}>
              <Stack.Screen name="reveal" options={{ contentStyle: { backgroundColor: colors.night }, gestureEnabled: false }} />
            </Stack>
          </QuizProvider>
        </View>
      </View>
    </SafeAreaProvider>
  );
}
