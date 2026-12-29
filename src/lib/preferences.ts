import * as SecureStore from 'expo-secure-store';

export const readPreference = (key: string) => SecureStore.getItemAsync(`findparty.${key}`).catch(() => null);
export const writePreference = (key: string, value: string) => SecureStore.setItemAsync(`findparty.${key}`, value);
