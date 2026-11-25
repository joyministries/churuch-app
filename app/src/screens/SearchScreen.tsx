import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../lib/theme';
import { ministries } from '../lib/brand';
import { sermons } from '../lib/media';
import { api } from '../services/api';

const { palette, spacing, fonts } = theme;

type Hit = {
  key: string;
  label: string;
  meta: string;
  kind: 'Sermon' | 'Event' | 'Ministry' | 'Notice';
  go: () => void;
};

export default function SearchScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [events, setEvents] = useState<any[]>([]);
  const [notices, setNotices] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const [ev, ct] = await Promise.all([api<any[]>('/events'), api<any[]>('/content?type=notice')]);
        setEvents(ev);
        setNotices(ct);
      } catch {}
    })();
  }, []);

  const hits = useMemo<Hit[]>(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const match = (...fields: (string | null | undefined)[]) =>
      fields.some((f) => (f ?? '').toLowerCase().includes(q));

    const out: Hit[] = [];

    sermons
      .filter((s) => match(s.title, s.speaker))
      .slice(0, 5)
      .forEach((s) =>
        out.push({
          key: `s-${s.id}`,
          label: s.title,
          meta: `${s.speaker} · Sermon`,
          kind: 'Sermon',
          go: () => navigation.navigate('Media', { sermonId: s.id }),
        })
      );

    events
      .filter((e) => match(e.title, e.location, e.description))
      .slice(0, 5)
      .forEach((e) =>
        out.push({
          key: `e-${e.id}`,
          label: e.title,
          meta: `${String(e.starts_at ?? '').slice(0, 10)} · Event`,
          kind: 'Event',
          go: () => navigation.navigate('EventDetail', { id: e.id }),
        })
      );

    ministries
      .filter((m) => match(m.name, m.eyebrow, m.blurb))
      .slice(0, 4)
      .forEach((m) =>
        out.push({
          key: `m-${m.id}`,
          label: m.name,
          meta: `${m.eyebrow} · Ministry`,
          kind: 'Ministry',
          go: () => navigation.navigate('Ministries', { screen: 'MinistryDetail', params: { id: m.id } }),
        })
      );

    notices
      .filter((n) => match(n.title, n.body))
      .slice(0, 4)
      .forEach((n) =>
        out.push({
          key: `n-${n.id}`,
          label: n.title,
          meta: 'Notice',
          kind: 'Notice',
          go: () => navigation.navigate('NoticeBoard'),
        })
      );

    return out;
  }, [query, events, notices, navigation]);

  const suggestions = ['Baptism', 'Youth', 'Giving', 'Prayer', 'Communion'];

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.bar}>
        <View style={styles.inputWrap}>
          <Ionicons name="search" size={18} color={palette.muted} />
          <TextInput
            style={styles.input}
            value={query}
            onChangeText={setQuery}
            placeholder="Sermons, events, ministries"
            placeholderTextColor={palette.muted}
            autoFocus
            autoCorrect={false}
            returnKeyType="search"
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={18} color={palette.control} />
            </Pressable>
          ) : null}
        </View>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close search">
          <Text style={styles.cancel}>Cancel</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {query.trim().length < 2 ? (
          <>
            <Text style={styles.hintTitle}>Try a word</Text>
            <View style={styles.chips}>
              {suggestions.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => setQuery(s)}
                  accessibilityRole="button"
                  accessibilityLabel={`Search ${s}`}
                  style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
                >
                  <Text style={styles.chipText}>{s}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : hits.length ? (
          <>
            <Text style={styles.count}>
              {hits.length} result{hits.length === 1 ? '' : 's'}
            </Text>
            {hits.map((h) => (
              <Pressable
                key={h.key}
                onPress={h.go}
                accessibilityRole="button"
                accessibilityLabel={`${h.label}, ${h.kind}`}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <View style={styles.kindDot}>
                  <Text style={styles.kindLetter}>{h.kind[0]}</Text>
                </View>
                <View style={styles.rowBody}>
                  <Text style={styles.rowTitle} numberOfLines={2}>
                    {h.label}
                  </Text>
                  <Text style={styles.rowMeta}>{h.meta}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={palette.control} />
              </Pressable>
            ))}
          </>
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Nothing matched “{query.trim()}”</Text>
            <Text style={styles.emptyBody}>
              Try a shorter word, or browse the sermon archive and the notice board.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.ground },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 46,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
    paddingHorizontal: spacing.lg,
  },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 14.5, color: palette.ink },
  cancel: { fontFamily: fonts.semi, fontSize: 14, color: palette.navy },

  body: { padding: spacing.xl },
  hintTitle: { fontFamily: fonts.bold, fontSize: 15, color: palette.ink, marginBottom: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
    borderRadius: 999,
    paddingHorizontal: 15,
    paddingVertical: 7,
  },
  chipText: { fontFamily: fonts.semi, fontSize: 13, color: palette.ink },
  pressed: { opacity: 0.7 },

  count: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.muted, marginBottom: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: palette.rule,
  },
  kindDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: palette.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kindLetter: { fontFamily: fonts.bold, fontSize: 13, color: palette.navy },
  rowBody: { flex: 1 },
  rowTitle: { fontFamily: fonts.semi, fontSize: 14.5, color: palette.ink },
  rowMeta: { fontFamily: fonts.regular, fontSize: 12, color: palette.muted, marginTop: 2 },

  empty: { paddingTop: spacing.xxl, alignItems: 'center' },
  emptyTitle: { fontFamily: fonts.bold, fontSize: 16, color: palette.ink, textAlign: 'center' },
  emptyBody: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: palette.muted,
    textAlign: 'center',
    marginTop: 6,
  },
});
