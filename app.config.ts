import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Parte da configuração que depende do ambiente. O mapa no Android usa o Google Maps, que exige uma chave no
 * app instalado (no Expo Go não precisa); sem ela, o app esconde o mapa em vez de quebrar ao abri-lo.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const androidMapsKey = process.env.GOOGLE_MAPS_ANDROID_KEY;
  return {
    ...(config as ExpoConfig),
    plugins: [
      ...(config.plugins ?? []),
      ['react-native-maps', androidMapsKey ? { androidGoogleMapsApiKey: androidMapsKey } : {}],
    ],
    extra: { ...config.extra, androidMaps: Boolean(androidMapsKey) },
  };
};
