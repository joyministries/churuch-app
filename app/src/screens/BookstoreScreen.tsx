import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../lib/theme';
import { api } from '../services/api';
import { useAuthStore } from '../store';

const { palette, spacing, fonts } = theme;

type Book = {
  id: number;
  title: string;
  author: string;
  blurb: string | null;
  format: 'paperback' | 'hardcover' | 'ebook';
  price_cents: number;
  stock: number;
};

type Order = {
  id: number;
  quantity: number;
  total_cents: number;
  status: string;
  created_at: string;
  title: string;
  format: string;
  author: string;
};

const money = (cents: number) => `R${Math.round(cents / 100)}`;

const STATUS_TINT: Record<string, { bg: string; ink: string }> = {
  requested: { bg: palette.pillWarningBg, ink: palette.pillWarningInk },
  paid: { bg: palette.pillAccentBg, ink: palette.pillAccentInk },
  collected: { bg: palette.pillPositiveBg, ink: palette.pillPositiveInk },
  cancelled: { bg: palette.pillNegativeBg, ink: palette.pillNegativeInk },
};

export default function BookstoreScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);

  const [books, setBooks] = useState<Book[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [active, setActive] = useState<Book | null>(null);

  const [qty, setQty] = useState(1);
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<string | null>(null);

  const load = async () => {
    try {
      const [shelf, mine] = await Promise.all([
        api<Book[]>('/store/books'),
        api<Order[]>('/store/orders').catch(() => []),
      ]);
      setBooks(shelf);
      setOrders(mine);
    } catch {}
  };

  useEffect(() => {
    load();
  }, []);

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const total = useMemo(() => (active ? active.price_cents * qty : 0), [active, qty]);

  const open = (b: Book) => {
    setActive(b);
    setQty(1);
    setNote('');
    setError(null);
    setPlaced(null);
  };

  const submit = async () => {
    if (!active || busy) return;
    if (!name.trim()) {
      setError('The office needs a name for the order.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ order: { id: number; title: string; quantity: number } }>('/store/orders', {
        method: 'POST',
        body: {
          book_id: active.id,
          quantity: qty,
          customer_name: name.trim(),
          customer_email: user?.email ?? null,
          customer_phone: phone.trim() || null,
          note: note.trim() || null,
        },
      });
      setPlaced(`Order #${res.order.id} sent — ${res.order.quantity} × ${res.order.title}. Pay and collect at the resource desk.`);
      await load();
      setTimeout(() => setActive(null), 1600);
    } catch (err: any) {
      setError(err?.message || 'Could not place the order.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[palette.navy]} tintColor={palette.navy} />}
      >
        <Text style={styles.eyebrow}>MY WALK</Text>
        <Text style={styles.title}>Bookstore</Text>
        <Text style={styles.sub}>
          The books and workbooks we actually teach from. Order here, pay at the resource desk on Sunday.
        </Text>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Text style={styles.metaValue}>{books.length}</Text>
            <Text style={styles.metaLabel}>titles</Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaItem}>
            <Text style={styles.metaValue}>{orders.length}</Text>
            <Text style={styles.metaLabel}>your orders</Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaItem}>
            <Text style={styles.metaValue}>R0</Text>
            <Text style={styles.metaLabel}>to browse</Text>
          </View>
        </View>

        {books.map((b) => (
          <Pressable
            key={b.id}
            onPress={() => open(b)}
            accessibilityRole="button"
            accessibilityLabel={`${b.title} by ${b.author}, ${money(b.price_cents)}`}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <View style={styles.cover}>
              <Ionicons name={b.format === 'ebook' ? 'tablet-portrait-outline' : 'book-outline'} size={22} color={palette.navy} />
              <Text style={styles.coverCode}>
                {b.title.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('')}
              </Text>
            </View>

            <View style={styles.cardBody}>
              <Text style={styles.cardTitle} numberOfLines={2}>
                {b.title}
              </Text>
              <Text style={styles.cardAuthor} numberOfLines={1}>
                {b.author}
              </Text>
              {b.blurb ? (
                <Text style={styles.cardBlurb} numberOfLines={2}>
                  {b.blurb}
                </Text>
              ) : null}
              <View style={styles.cardFoot}>
                <Text style={styles.price}>{money(b.price_cents)}</Text>
                <Text style={styles.stock}>
                  {b.format === 'ebook' ? 'Instant' : b.stock > 0 ? `${b.stock} in stock` : 'On request'}
                </Text>
              </View>
            </View>

            <View style={styles.orderBtn}>
              <Text style={styles.orderBtnText}>Order</Text>
            </View>
          </Pressable>
        ))}

        {orders.length ? (
          <>
            <Text style={styles.sectionTitle}>Your orders</Text>
            {orders.map((o) => {
              const tint = STATUS_TINT[o.status] ?? STATUS_TINT.requested;
              return (
                <View key={o.id} style={styles.orderRow}>
                  <View style={styles.orderLeft}>
                    <Text style={styles.orderTitle} numberOfLines={1}>
                      {o.quantity} × {o.title}
                    </Text>
                    <Text style={styles.orderMeta}>
                      #{o.id} · {money(o.total_cents)} · {String(o.created_at).slice(0, 10)}
                    </Text>
                  </View>
                  <View style={[styles.statusPill, { backgroundColor: tint.bg }]}>
                    <Text style={[styles.statusText, { color: tint.ink }]}>{o.status}</Text>
                  </View>
                </View>
              );
            })}
          </>
        ) : null}

        <Pressable
          onPress={() => navigation.navigate('BibleSchool')}
          accessibilityRole="button"
          accessibilityLabel="Open Bible School"
          style={({ pressed }) => [styles.crossLink, pressed && styles.pressed]}
        >
          <View style={styles.crossIcon}>
            <Ionicons name="school-outline" size={18} color={palette.navy} />
          </View>
          <View style={styles.crossBody}>
            <Text style={styles.crossTitle}>Studying, not just reading?</Text>
            <Text style={styles.crossMeta}>Bible School reading and enrolment live in Media</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={palette.control} />
        </Pressable>

        <Text style={styles.foot}>Orders are held for seven days at the resource desk.</Text>
      </ScrollView>

      <Modal visible={!!active} transparent animationType="slide" onRequestClose={() => setActive(null)}>
        <View style={styles.backdrop}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
              <View style={styles.sheetHandle} />
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={styles.sheetEyebrow}>{active?.format?.toUpperCase() ?? 'BOOK'}</Text>
                <Text style={styles.sheetTitle}>{active?.title}</Text>
                <Text style={styles.sheetMeta}>
                  {active?.author} · {money(active?.price_cents ?? 0)} each
                </Text>

                <View style={styles.qtyRow}>
                  <Text style={styles.label}>Copies</Text>
                  <View style={styles.stepper}>
                    <Pressable
                      onPress={() => setQty((q) => Math.max(1, q - 1))}
                      accessibilityRole="button"
                      accessibilityLabel="Fewer copies"
                      style={styles.stepBtn}
                    >
                      <Ionicons name="remove" size={16} color={palette.ink} />
                    </Pressable>
                    <Text style={styles.qtyValue}>{qty}</Text>
                    <Pressable
                      onPress={() => setQty((q) => Math.min(10, q + 1))}
                      accessibilityRole="button"
                      accessibilityLabel="More copies"
                      style={styles.stepBtn}
                    >
                      <Ionicons name="add" size={16} color={palette.ink} />
                    </Pressable>
                  </View>
                </View>

                <Text style={styles.label}>Your name</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Full name"
                  placeholderTextColor={palette.muted}
                />

                <Text style={styles.label}>Phone</Text>
                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="072 123 4567"
                  placeholderTextColor={palette.muted}
                  keyboardType="phone-pad"
                />

                <Text style={styles.label}>Note for the office (optional)</Text>
                <TextInput
                  style={[styles.input, styles.multiline]}
                  value={note}
                  onChangeText={setNote}
                  placeholder="Collecting on Sunday, etc."
                  placeholderTextColor={palette.muted}
                  multiline
                />

                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.totalValue}>{money(total)}</Text>
                </View>

                {error ? <Text style={styles.error}>{error}</Text> : null}
                {placed ? (
                  <View style={styles.success}>
                    <Ionicons name="checkmark-circle" size={16} color={palette.pillPositiveInk} />
                    <Text style={styles.successText}>{placed}</Text>
                  </View>
                ) : null}

                <Pressable
                  onPress={submit}
                  disabled={busy || !!placed}
                  accessibilityRole="button"
                  accessibilityLabel="Place order"
                  style={({ pressed }) => [styles.submit, (pressed || busy) && { opacity: 0.85 }]}
                >
                  {busy ? <ActivityIndicator color={palette.white} /> : <Text style={styles.submitText}>Place order</Text>}
                </Pressable>

                <Pressable onPress={() => setActive(null)} accessibilityRole="button" style={styles.cancel}>
                  <Text style={styles.cancelText}>Not now</Text>
                </Pressable>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.ground },
  content: { padding: spacing.xl, paddingBottom: spacing.xxxl },

  eyebrow: { fontFamily: fonts.bold, fontSize: 10.5, letterSpacing: 1.5, color: palette.muted },
  title: { fontFamily: fonts.extra, fontSize: 30, letterSpacing: -0.8, color: palette.ink, marginTop: 4 },
  sub: { fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 20, color: palette.muted, marginTop: 8 },

  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 16,
    paddingVertical: spacing.md,
    marginTop: spacing.lg,
  },
  metaItem: { flex: 1, alignItems: 'center' },
  metaValue: { fontFamily: fonts.bold, fontSize: 16, color: palette.ink },
  metaLabel: { fontFamily: fonts.regular, fontSize: 11.5, color: palette.muted, marginTop: 1 },
  metaDivider: { width: 1, height: 26, backgroundColor: palette.line },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 16,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  pressed: { opacity: 0.75 },
  cover: {
    width: 54,
    height: 72,
    borderRadius: 10,
    backgroundColor: palette.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  coverCode: { fontFamily: fonts.bold, fontSize: 10, color: palette.navy, letterSpacing: 0.6 },
  cardBody: { flex: 1 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 15, color: palette.ink },
  cardAuthor: { fontFamily: fonts.regular, fontSize: 12, color: palette.muted, marginTop: 1 },
  cardBlurb: { fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 16, color: palette.muted, marginTop: 4 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 6 },
  price: { fontFamily: fonts.bold, fontSize: 14, color: palette.navy },
  stock: { fontFamily: fonts.regular, fontSize: 11.5, color: palette.muted },
  orderBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: palette.navy,
  },
  orderBtnText: { fontFamily: fonts.semi, fontSize: 12, color: palette.white },

  sectionTitle: { fontFamily: fonts.extra, fontSize: 18, color: palette.ink, marginTop: spacing.xxl, marginBottom: spacing.sm },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: palette.rule,
  },
  orderLeft: { flex: 1 },
  orderTitle: { fontFamily: fonts.semi, fontSize: 14, color: palette.ink },
  orderMeta: { fontFamily: fonts.regular, fontSize: 12, color: palette.muted, marginTop: 2 },
  statusPill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  statusText: { fontFamily: fonts.bold, fontSize: 10.5, letterSpacing: 0.3 },

  crossLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xxl,
    padding: spacing.lg,
    borderRadius: 16,
    backgroundColor: palette.accentSoft,
  },
  crossIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crossBody: { flex: 1 },
  crossTitle: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink },
  crossMeta: { fontFamily: fonts.regular, fontSize: 12, color: palette.accentInk, marginTop: 1 },

  foot: { fontFamily: fonts.regular, fontSize: 12, color: palette.muted, textAlign: 'center', marginTop: spacing.xxl },

  backdrop: { flex: 1, backgroundColor: 'rgba(18,25,30,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: palette.ground,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    maxHeight: '90%',
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.control,
    marginBottom: spacing.lg,
  },
  sheetEyebrow: { fontFamily: fonts.bold, fontSize: 10.5, letterSpacing: 1.4, color: palette.navy },
  sheetTitle: { fontFamily: fonts.extra, fontSize: 22, letterSpacing: -0.5, color: palette.ink, marginTop: 4 },
  sheetMeta: { fontFamily: fonts.regular, fontSize: 13, color: palette.muted, marginTop: 3, marginBottom: spacing.lg },

  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 999,
    backgroundColor: palette.surface,
  },
  stepBtn: { width: 38, height: 34, alignItems: 'center', justifyContent: 'center' },
  qtyValue: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink, minWidth: 22, textAlign: 'center' },

  label: { fontFamily: fonts.semi, fontSize: 13, color: palette.ink, marginBottom: 6 },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
    paddingHorizontal: spacing.md,
    fontFamily: fonts.regular,
    fontSize: 14.5,
    color: palette.ink,
    marginBottom: spacing.md,
  },
  multiline: { height: 76, paddingTop: 10, textAlignVertical: 'top' },

  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  totalLabel: { fontFamily: fonts.semi, fontSize: 14, color: palette.muted },
  totalValue: { fontFamily: fonts.extra, fontSize: 22, color: palette.ink },

  error: { fontFamily: fonts.medium, fontSize: 13, color: palette.negative, marginBottom: spacing.sm },
  success: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: palette.pillPositiveBg,
    borderRadius: 10,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  successText: { flex: 1, fontFamily: fonts.medium, fontSize: 12.5, color: palette.pillPositiveInk },

  submit: {
    height: 50,
    borderRadius: 12,
    backgroundColor: palette.navy,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  submitText: { fontFamily: fonts.bold, fontSize: 15, color: palette.white },
  cancel: { alignItems: 'center', paddingVertical: spacing.md },
  cancelText: { fontFamily: fonts.semi, fontSize: 13.5, color: palette.muted },
});
