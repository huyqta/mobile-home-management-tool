import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider } from '../lib/store';
import { colors } from '../ui';

export default function Layout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerStyle: { backgroundColor: colors.primary }, headerTintColor: '#fff', headerBackButtonDisplayMode: 'minimal' }}>
          <Stack.Screen name="index" options={{ title: 'Nhà Của Tôi' }} />
          <Stack.Screen name="history" options={{ title: 'Lịch sử chi phí' }} />
          <Stack.Screen name="settings" options={{ title: 'Giá & sao lưu' }} />
        </Stack>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
