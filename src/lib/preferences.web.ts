export const readPreference = async (key: string) => window.localStorage.getItem(`findparty.${key}`);
export const writePreference = async (key: string, value: string) => window.localStorage.setItem(`findparty.${key}`, value);
