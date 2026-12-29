import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { api, ApiError } from '@/api';
import { reachableUrl } from '@/api/config';
import type { UploadPurpose } from '@/api/types';

const MAX_WIDTH = 1600;

/**
 * Abre a galeria e devolve os endereços locais das imagens, já em JPEG e reduzidas: a API não aceita HEIC (o
 * formato padrão do iPhone) e limita o tamanho. O seletor do sistema não exige permissão de acesso às fotos.
 */
export async function pickImages(limit: number, square = false): Promise<string[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: limit > 1,
    selectionLimit: limit,
    allowsEditing: square,
    aspect: square ? [1, 1] : undefined,
  });
  if (result.canceled) return [];
  return Promise.all(result.assets.slice(0, limit).map((a) => toJpeg(a.uri, a.width)));
}

async function toJpeg(uri: string, width: number): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  if (width > MAX_WIDTH) context.resize({ width: MAX_WIDTH });
  const image = await context.renderAsync();
  return (await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 })).uri;
}

/** Pede a URL assinada, envia o arquivo direto para o storage e devolve a chave que a API espera. */
export async function uploadImage(uri: string, purpose: UploadPurpose): Promise<string> {
  const file: Blob = Platform.OS === 'web' ? await (await fetch(uri)).blob() : new File(uri);
  const presigned = await api.presign(purpose, 'image/jpeg', file.size);
  const response = await fetch(reachableUrl(presigned.uploadUrl), {
    method: presigned.method,
    headers: presigned.headers,
    body: file,
  }).catch(() => null);
  if (!response?.ok) {
    throw new ApiError(response?.status ?? 0, 'upload-failed', 'A imagem não foi enviada. Tente de novo.');
  }
  return presigned.key;
}

/** Imagens já enviadas (chave) e novas (arquivo local), na ordem em que a pessoa as deixou. */
export type FormImage = { uri: string; key: string | null };

export function uploadPending(images: FormImage[], purpose: UploadPurpose): Promise<string[]> {
  return Promise.all(images.map((i) => i.key ?? uploadImage(i.uri, purpose)));
}
