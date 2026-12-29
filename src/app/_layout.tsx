import { Anton_400Regular } from '@expo-google-fonts/anton/400Regular';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, Platform, useColorScheme } from 'react-native';

import { ApiError } from '@/api';
import { SessionProvider, useSession } from '@/auth/session';
import { OverlayProvider } from '@/components/overlay';
import { useTheme } from '@/components/theme';

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Um 4xx não muda se repetir; só falha de rede e erro do servidor valem outra tentativa.
      retry: (count, error) => count < 2 && error instanceof ApiError && (error.status === 0 || error.status >= 500),
    },
  },
});

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
    return () => subscription.remove();
  }, []);
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <OverlayProvider>
          <Navigation />
        </OverlayProvider>
      </SessionProvider>
    </QueryClientProvider>
  );
}

function Navigation() {
  const t = useTheme();
  const dark = useColorScheme() === 'dark';
  const { ready, signedIn, me } = useSession();
  const [fontsLoaded, fontError] = useFonts({ Anton_400Regular });
  const canShow = ready && (fontsLoaded || fontError !== null);

  useEffect(() => {
    if (canShow) void SplashScreen.hideAsync();
  }, [canShow]);
  if (!canShow) return null;

  const base = dark ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: { ...base.colors, primary: t.link, background: t.bg, card: t.surface, text: t.ink, border: t.line, notification: t.love },
  };
  // Enquanto o perfil não chega, a rota fica aberta: um link aberto a frio não pode cair na tela inicial.
  const canPublish = me?.role !== 'USER';

  return (
    <ThemeProvider value={theme}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false, title: '' }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="search" options={{ title: 'Buscar' }} />
        <Stack.Screen name="map" options={{ title: 'Mapa' }} />
        <Stack.Screen name="party/[id]" />
        <Stack.Screen name="party/attendees" options={{ title: 'Quem vai' }} />
        <Stack.Screen name="post/[id]" options={{ title: 'Post' }} />
        <Stack.Screen name="comment/[id]" options={{ title: 'Conversa' }} />
        <Stack.Screen name="user/[username]" />
        <Stack.Screen name="user/people" />
        <Stack.Screen name="venue/[id]" />
        <Stack.Screen name="verify-email" options={{ title: 'Confirmar e-mail' }} />
        <Stack.Screen name="reset-password" options={{ title: 'Nova senha' }} />
        <Stack.Screen name="confirm-email" options={{ title: 'Trocar e-mail' }} />
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="login" options={{ title: 'Entrar', presentation: 'modal' }} />
          <Stack.Screen name="register" options={{ title: 'Criar conta' }} />
          <Stack.Screen name="forgot-password" options={{ title: 'Esqueci a senha' }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="post/form" options={{ title: 'Post' }} />
          <Stack.Screen name="report" options={{ title: 'Denunciar', presentation: 'modal' }} />
          <Stack.Screen name="me/favorites" options={{ title: 'Favoritas' }} />
          <Stack.Screen name="me/attendances" options={{ title: 'Minha agenda' }} />
          <Stack.Screen name="me/venues" options={{ title: 'Locais que sigo' }} />
          <Stack.Screen name="me/blocks" options={{ title: 'Bloqueados' }} />
          <Stack.Screen name="me/follow-requests" options={{ title: 'Pedidos para seguir' }} />
          <Stack.Screen name="me/parties" options={{ title: 'Festas que organizo' }} />
          <Stack.Screen name="settings/profile" options={{ title: 'Editar perfil' }} />
          <Stack.Screen name="settings/account" options={{ title: 'Conta e segurança' }} />
          <Stack.Screen name="settings/organizer" options={{ title: 'Ser organizador' }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && canPublish}>
          <Stack.Screen name="party/form" />
          <Stack.Screen name="party/manage" options={{ title: 'Gerir festa' }} />
          <Stack.Screen name="venue/form" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && (!me || me.role === 'ADMIN')}>
          <Stack.Screen name="admin/index" options={{ title: 'Administração' }} />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
