import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { reachableUrl } from '@/api/config';
import { pickImages, type FormImage } from '@/lib/upload';

import { useOverlay } from './overlay';
import { radius, space } from './theme';
import { Button, IconButton, styles, Txt } from './ui';

export function ImageField({ label, hint, images, max, onChange }: {
  label: string; hint?: string; images: FormImage[]; max: number; onChange: (images: FormImage[]) => void;
}) {
  const overlay = useOverlay();
  const add = async () => {
    try {
      const picked = await pickImages(max - images.length);
      onChange([...images, ...picked.map((uri) => ({ uri, key: null }))]);
    } catch {
      overlay.toast('Não foi possível abrir essa imagem. Tente outra.');
    }
  };
  return (
    <View style={styles.field}>
      <Txt v="label">{label}</Txt>
      {hint && <Txt v="small" color="muted">{hint}</Txt>}
      <View style={styles.wrap}>
        {images.map((image, i) => (
          <View key={image.uri}>
            <Image source={reachableUrl(image.uri)} style={local.thumb} contentFit="cover" />
            <View style={local.remove}>
              <IconButton name="close-circle" label={`Remover imagem ${i + 1}`} color="bad" onPress={() => onChange(images.filter((x) => x !== image))} />
            </View>
          </View>
        ))}
      </View>
      {images.length < max && <Button small kind="secondary" icon="image-outline" title="Adicionar imagem" onPress={add} style={styles.start} />}
    </View>
  );
}

const local = StyleSheet.create({
  thumb: { width: 104, height: 104, borderRadius: radius.sm },
  remove: { position: 'absolute', top: -space.sm, right: -space.sm },
});
