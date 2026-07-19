import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable, ActivityIndicator, Alert } from 'react-native';
import { router } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius } from '../../constants/theme';
import { apiCreateGym, apiUpdateGym, apiListMyGyms, apiDeleteGym } from '../../api/gyms';
import { Gym } from '../../data/mockData';
import Input from '../../components/Input';
import Button from '../../components/Button';
import ErrorState from '../../components/ErrorState';

const ACCENTS = [
  { label: 'Signal red', value: colors.signal },
  { label: 'Volt green', value: colors.volt },
  { label: 'Steel grey', value: colors.steel },
];

export default function EditGym() {
  const [existing, setExisting] = useState<Gym | null | undefined>(undefined); // undefined = loading
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [color, setColor] = useState(colors.signal);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isTogglingActive, setIsTogglingActive] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      // /api/gyms/mine (JWT-scoped) rather than the public list filtered
      // client-side — that older approach also hid a deactivated gym from its
      // own owner, since the public list only ever returns active gyms.
      const myGyms = await apiListMyGyms();
      const mine = myGyms[0] ?? null;
      setExisting(mine);
      if (mine) {
        setName(mine.name);
        setLocation(mine.location);
        setDescription(mine.description);
        setTagsInput(mine.tags.join(', '));
        setColor(mine.color);
      }
    } catch (err) {
      setExisting(undefined);
      setLoadError(err instanceof Error ? err.message : 'Could not reach the gym service.');
    }
  }, []);

  // useFocusEffect (not useEffect) so re-entering this screen always reflects
  // the latest server state instead of whatever was true on first mount.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleSave = async () => {
    if (!name.trim() || !location.trim()) {
      setError('Gym name and location are required.');
      return;
    }
    setError(null);
    setIsSaving(true);
    const facilities = tagsInput.split(',').map((t) => t.trim()).filter(Boolean).join(', ');
    try {
      if (existing) {
        await apiUpdateGym(existing.id, { name, location, description, facilities });
      } else {
        await apiCreateGym({ name, location, description, facilities });
      }
      router.back();
    } catch (err: any) {
      setError(err?.message ?? 'Could not save your gym profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = () => {
    if (!existing) return;
    const goingInactive = existing.isActive;
    Alert.alert(
      goingInactive ? 'Deactivate gym?' : 'Reactivate gym?',
      goingInactive
        ? 'Members will no longer find this gym in Discover until you reactivate it.'
        : 'Your gym will be visible in Discover again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: goingInactive ? 'Deactivate' : 'Reactivate',
          style: goingInactive ? 'destructive' : 'default',
          onPress: async () => {
            setIsTogglingActive(true);
            try {
              if (goingInactive) {
                await apiDeleteGym(existing.id);
              } else {
                await apiUpdateGym(existing.id, { isActive: true });
              }
              await load();
            } catch (err: any) {
              Alert.alert('Could not update gym status', err?.message ?? 'Please try again.');
            } finally {
              setIsTogglingActive(false);
            }
          },
        },
      ]
    );
  };

  if (existing === undefined) {
    return (
      <View style={styles.center}>
        {loadError ? <ErrorState message={loadError} onRetry={load} /> : <ActivityIndicator color={colors.signal} />}
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xl }}>
      <Pressable onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={20} color={colors.ink} />
      </Pressable>

      <Text style={type.eyebrow}>{existing ? 'Update' : 'Create'}</Text>
      <Text style={[type.h1, { marginBottom: spacing.lg }]}>{existing ? 'Edit gym profile' : 'Create your gym profile'}</Text>

      <Input label="Gym name" value={name} onChangeText={setName} placeholder="Ironclad Strength Co." />
      <Input label="Location" value={location} onChangeText={setLocation} placeholder="Adum, Kumasi" />
      <Input
        label="Description"
        value={description}
        onChangeText={setDescription}
        placeholder="What makes your gym worth joining?"
        multiline
        numberOfLines={4}
        style={{ minHeight: 90, textAlignVertical: 'top' }}
      />
      <Input label="Tags (comma separated)" value={tagsInput} onChangeText={setTagsInput} placeholder="Powerlifting, 24/7 Access" />

      <Text style={styles.label}>Accent color</Text>
      <View style={styles.colorRow}>
        {ACCENTS.map((a) => (
          <Pressable
            key={a.value}
            onPress={() => setColor(a.value)}
            style={[styles.swatch, { backgroundColor: a.value }, color === a.value && styles.swatchActive]}
          />
        ))}
      </View>
      <Text style={[type.caption, { color: colors.steel, marginTop: -spacing.xs, marginBottom: spacing.md }]}>
        Accent color is local to this device for now — the backend doesn't store it yet.
      </Text>

      {error && (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle" size={16} color={colors.danger} />
          <Text style={[type.caption, { color: colors.danger, marginLeft: spacing.xs, flex: 1 }]}>{error}</Text>
        </View>
      )}

      <Button
        label={existing ? 'Save changes' : 'Create gym profile'}
        onPress={handleSave}
        loading={isSaving}
        style={{ marginTop: spacing.md }}
      />

      {existing && (
        <Button
          label={existing.isActive ? 'Deactivate gym' : 'Reactivate gym'}
          onPress={handleToggleActive}
          loading={isTogglingActive}
          variant="outline"
          style={{ marginTop: spacing.sm }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.concrete },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.concrete },
  backBtn: { backgroundColor: colors.surface, borderRadius: radius.pill, padding: spacing.sm, alignSelf: 'flex-start', marginBottom: spacing.md },
  label: { ...type.eyebrow, color: colors.steel, marginBottom: spacing.sm },
  colorRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: 'transparent' },
  swatchActive: { borderColor: colors.ink },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FCE9E9',
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
});
