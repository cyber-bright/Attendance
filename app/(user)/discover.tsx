import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, FlatList, StyleSheet, TextInput, ActivityIndicator, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, type, radius } from '../../constants/theme';
import { Gym } from '../../data/mockData';
import { apiListGyms } from '../../api/gyms';
import GymCard from '../../components/GymCard';
import ErrorState from '../../components/ErrorState';

export default function Discover() {
  const [query, setQuery] = useState('');
  const [gyms, setGyms] = useState<Gym[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Guards against a slower earlier request (e.g. "gy") resolving after a
  // faster later one (e.g. "gym") and overwriting it with stale results.
  const requestIdRef = useRef(0);

  const load = useCallback(async (search?: string) => {
    const requestId = ++requestIdRef.current;
    try {
      const data = await apiListGyms(search);
      if (requestId !== requestIdRef.current) return; // superseded by a newer request
      setGyms(data);
      setError(null);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : 'Could not reach the gym service.');
    }
  }, []);

  // Debounced search-as-you-type is the only load trigger — no separate
  // mount-time effect, since query starts as '' and this effect already runs
  // on mount, which used to fire a redundant duplicate request at startup.
  useEffect(() => {
    setIsLoading(true);
    const t = setTimeout(() => {
      load(query).finally(() => setIsLoading(false));
    }, 300);
    return () => clearTimeout(t);
  }, [query, load]);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await load(query);
    setIsRefreshing(false);
  };

  return (
    <View style={styles.container}>
      <Text style={type.eyebrow}>Find a gym</Text>
      <Text style={[type.h1, { marginBottom: spacing.md }]}>Discover</Text>

      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={colors.steel} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search gyms, tags, locations"
          placeholderTextColor={colors.steel}
          style={styles.searchInput}
        />
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.signal} style={{ marginTop: spacing.xl }} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => load(query)} />
      ) : (
        <FlatList
          data={gyms}
          keyExtractor={(g) => g.id}
          contentContainerStyle={{ paddingTop: spacing.md, paddingBottom: spacing.xl }}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.signal} />}
          renderItem={({ item }) => (
            <GymCard gym={item} onPress={() => router.push(`/(user)/gym/${item.id}`)} />
          )}
          ListEmptyComponent={<Text style={[type.body, { color: colors.steel }]}>No gyms match that search.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.concrete, padding: spacing.lg, paddingTop: spacing.xl },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.steelLight,
  },
  searchInput: { flex: 1, ...type.body, color: colors.ink },
});
