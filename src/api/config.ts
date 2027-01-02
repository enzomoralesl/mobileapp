import Constants from 'expo-constants';
import { Platform } from 'react-native';

const API_PREFIX = '/api/v1';
const API_PORT = 8080;

/**
 * Endereço do backend. Em produção vem de EXPO_PUBLIC_API_URL. Em desenvolvimento, sem a variável, usa o
 * mesmo computador que serve o app (o "localhost" do celular é o próprio celular, não o computador).
 */
function resolveOrigin(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '').replace(/\/api\/v1$/, '');
  const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
  if (Platform.OS !== 'web' && devHost) return `http://${devHost}:${API_PORT}`;
  return `http://localhost:${API_PORT}`;
}

export const API_ORIGIN = resolveOrigin();
export const API_URL = API_ORIGIN + API_PREFIX;

/** Página com os termos de uso; sem ela, o cadastro mostra só o aceite. */
export const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL?.trim() || null;

/**
 * Em dev o backend devolve URLs de imagem e de upload em http://localhost:8080 (app.public-base-url), que o
 * celular não alcança. Troca só esse caso pelo endereço que o app usa; URLs de S3 e externas ficam intactas.
 */
export function reachableUrl(url: string, origin: string = API_ORIGIN): string {
  return url.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(?=\/|$)/, origin);
}
