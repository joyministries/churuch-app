import React, { useEffect, useState } from 'react';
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
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../lib/theme';
import { api } from '../services/api';
import { useAuthStore } from '../store';

const { palette, spacing, fonts } = theme;

type Course = {
  id: number;
  code: string | null;
  title: string;
  level: 'foundation' | 'certificate' | 'diploma';
  summary: string | null;
  duration: string | null;
  fee_cents: number;
  starts_on: string | null;
};

type Application = {
  id: number;
  status: string;
  created_at: string;
  code: string | null;
  title: string;
  level: string;
};

type Material = {
  id: number;
  title: string;
  kind: 'notes' | 'book' | 'audio' | 'video' | 'guide';
  summary: string | null;
  pages: number | null;
  course_code: string | null;
  completed: boolean;
};

const money = (cents: number) => (cents ? `R${Math.round(cents / 100)}` : 'Free');

const STATUS: Record<string, { bg: string; ink: string; label: string }> = {
  pending: { bg: palette.pillWarningBg, ink: palette.pillWarningInk, label: 'Pending' },
  accepted: { bg: palette.pillAccentBg, ink: palette.pillAccentInk, label: 'Accepted' },
  enrolled: { bg: palette.pillPositiveBg, ink: palette.pillPositiveInk, label: 'Enrolled' },
  declined: { bg: palette.pillNegativeBg, ink: palette.pillNegativeInk, label: 'Declined' },
};

const LEVEL_LABEL: Record<string, string> = {
  foundation: 'Foundation',
  certificate: 'Certificate',
  diploma: 'Diploma',
};

export default function BibleSchoolScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);

  const [courses, setCourses] = useState<Course[]>([]);
  const [enrolled, setEnrolled] = useState(0);
  const [memberEnrolled, setMemberEnrolled] = useState(false);
  const [apps, setApps] = useState<Application[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [readCount, setReadCount] = useState(0);
  const [totalMaterials, setTotalMaterials] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const [active, setActive] = useState<Course | null>(null);
  const [showTicuModal, setShowTicuModal] = useState(false);
  const [fullName, setFullName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [ministry, setMinistry] = useState('');
  const [motivation, setMotivation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const load = async () => {
    try {
      const [res, mine, shelf, me] = await Promise.all([
        api<{ courses: Course[]; enrolled: number }>('/school/courses'),
        api<Application[]>('/school/registrations').catch(() => []),
        api<{ materials: Material[]; completed: number; total: number }>('/school/materials').catch(() => null),
        api<{ enrolled: boolean; progress: { completed: number; total: number } }>('/school/me').catch(() => null),
      ]);
      setCourses(res.courses ?? []);
      setEnrolled(res.enrolled ?? 0);
      setApps(mine);
      if (shelf) {
        setMaterials(shelf.materials ?? []);
        setReadCount(shelf.completed ?? 0);
        setTotalMaterials(shelf.total ?? 0);
      }
      if (me) {
        setMemberEnrolled(Boolean(me.enrolled));
        setReadCount(me.progress?.completed ?? 0);
        setTotalMaterials(me.progress?.total ?? 0);
      }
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

  const toggleMaterial = async (m: Material) => {
    setMaterials((rows) => rows.map((r) => (r.id === m.id ? { ...r, completed: !r.completed } : r)));
    setReadCount((n) => (m.completed ? Math.max(0, n - 1) : n + 1));
    try {
      const res = await api<{ completed: boolean; read: number }>(`/school/materials/${m.id}/toggle`, {
        method: 'POST',
      });
      setMaterials((rows) => rows.map((r) => (r.id === m.id ? { ...r, completed: res.completed } : r)));
      setReadCount(res.read);
    } catch {
      /* Put the tick back if the server refused. */
      setMaterials((rows) => rows.map((r) => (r.id === m.id ? { ...r, completed: m.completed } : r)));
      setReadCount((n) => (m.completed ? n + 1 : Math.max(0, n - 1)));
    }
  };

  const appliedTo = (courseId: number) => {
    const course = courses.find((c) => c.id === courseId);
    if (!course) return null;
    return apps.find((a) => a.title === course.title) ?? null;
  };

  const open = (c: Course) => {
    setActive(c);
    setError(null);
    setDone(null);
    setMotivation('');
    setMinistry('');
  };

  const submit = async () => {
    if (!active || busy) return;
    if (fullName.trim().length < 2) {
      setError('We need your full name for the register.');
      return;
    }
    if (!email.trim() && !phone.trim()) {
      setError('Leave an email or a phone number so the office can reach you.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api('/school/register', {
        method: 'POST',
        body: {
          course_id: active.id,
          full_name: fullName.trim(),
          email: email.trim() || null,
          phone: phone.trim() || null,
          ministry: ministry.trim() || null,
          motivation: motivation.trim() || null,
        },
      });
      setDone(`You are on the list for ${active.code ?? ''} ${active.title}. The office will confirm by email before the term starts.`);
      await load();
      setTimeout(() => setActive(null), 1800);
    } catch (err: any) {
      setError(err?.message || 'Could not send the registration.');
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
        <Text style={styles.eyebrow}>LIBRARY</Text>
        <Text style={styles.title}>Bible School</Text>
        <Text style={styles.sub}>
          The church&apos;s own curriculum — the same notes our leaders study. Ask to join a course and the office
          will confirm your place.
        </Text>

        {/* TICU Book Store — prominent at top */}
        <Pressable
          onPress={() => setShowTicuModal(true)}
          accessibilityRole="button"
          accessibilityLabel="Open TICU Book Store"
          style={({ pressed }) => [styles.ticuCard, pressed && styles.ticuPressed]}
        >
          <View style={styles.ticuIconWrap}>
            <Ionicons name="book-outline" size={28} color={palette.white} />
          </View>
          <View style={styles.ticuContent}>
            <Text style={styles.ticuEyebrow}>TICU BOOK STORE</Text>
            <Text style={styles.ticuTitle}>External book store</Text>
            <Text style={styles.ticuSub}>Browse and register for TICU resources at <Text style={styles.ticuLink}>ticu.vercel.app</Text></Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={palette.white} />
        </Pressable>

        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{courses.length}</Text>
            <Text style={styles.statLabel}>courses open</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{enrolled}</Text>
            <Text style={styles.statLabel}>students enrolled</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{apps.length}</Text>
            <Text style={styles.statLabel}>your applications</Text>
          </View>
        </View>

        {/* Reading progress for anyone already on the course */}
        <View style={styles.progressCard}>
          <View style={styles.progressHead}>
            <View>
              <Text style={styles.progressEyebrow}>YOUR READING</Text>
              <Text style={styles.progressTitle}>
                {memberEnrolled ? 'Keep going — you are on the course' : 'Start with the reading'}
              </Text>
            </View>
            <Text style={styles.progressPct}>
              {totalMaterials ? Math.round((readCount / totalMaterials) * 100) : 0}%
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${totalMaterials ? Math.round((readCount / totalMaterials) * 100) : 0}%` },
              ]}
            />
          </View>
          <Text style={styles.progressMeta}>
            {readCount} of {totalMaterials} readings finished
            {memberEnrolled ? ' · progress is saved to your account' : ' · tick each one as you read it'}
          </Text>
        </View>

        <Text style={styles.blockTitle}>Reading materials</Text>
        {materials.map((m) => (
          <Pressable
            key={m.id}
            onPress={() => toggleMaterial(m)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: m.completed }}
            accessibilityLabel={`${m.title}${m.completed ? ', finished' : ', not finished'}`}
            style={({ pressed }) => [styles.material, m.completed && styles.materialDone, pressed && styles.pressed]}
          >
            <View style={[styles.tick, m.completed && styles.tickOn]}>
              {m.completed ? <Ionicons name="checkmark" size={14} color={palette.white} /> : null}
            </View>
            <View style={styles.materialBody}>
              <View style={styles.materialHead}>
                <Text style={styles.materialTitle} numberOfLines={2}>{m.title}</Text>
                {m.course_code ? <Text style={styles.materialCode}>{m.course_code}</Text> : null}
              </View>
              {m.summary ? (
                <Text style={styles.materialSummary} numberOfLines={2}>{m.summary}</Text>
              ) : null}
              <Text style={styles.materialMeta}>
                {m.kind}
                {m.pages ? ` · ${m.pages} pages` : ''}
                {m.completed ? ' · finished' : ''}
              </Text>
            </View>
          </Pressable>
        ))}

        <Text style={styles.blockTitle}>Enrol in a course</Text>
        <Text style={styles.blockIntro}>
          Reading is open to everyone. If you want the course — the classes, the assessment and the
          certificate — register below and the office will confirm your place.
        </Text>

        {courses.map((c) => {
          const mine = appliedTo(c.id);
          return (
            <Pressable
              key={c.id}
              onPress={() => open(c)}
              accessibilityRole="button"
              accessibilityLabel={`${c.title}, ${LEVEL_LABEL[c.level] ?? c.level}`}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <View style={styles.cardHead}>
                {c.code ? (
                  <View style={styles.codePill}>
                    <Text style={styles.codeText}>{c.code}</Text>
                  </View>
                ) : null}
                <Text style={styles.level}>{LEVEL_LABEL[c.level] ?? c.level}</Text>
                <View style={styles.spacer} />
                {mine ? (
                  <View style={[styles.statusPill, { backgroundColor: (STATUS[mine.status] ?? STATUS.pending).bg }]}>
                    <Text style={[styles.statusText, { color: (STATUS[mine.status] ?? STATUS.pending).ink }]}>
                      {(STATUS[mine.status] ?? STATUS.pending).label}
                    </Text>
                  </View>
                ) : null}
              </View>

              <Text style={styles.cardTitle}>{c.title}</Text>
              {c.summary ? (
                <Text style={styles.cardSummary} numberOfLines={3}>
                  {c.summary}
                </Text>
              ) : null}

              <View style={styles.cardMetaRow}>
                <View style={styles.metaItem}>
                  <Ionicons name="time-outline" size={14} color={palette.muted} />
                  <Text style={styles.metaText}>{c.duration ?? 'Part-time'}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Ionicons name="calendar-outline" size={14} color={palette.muted} />
                  <Text style={styles.metaText}>{c.starts_on ? String(c.starts_on).slice(0, 10) : 'Rolling intake'}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Ionicons name="pricetag-outline" size={14} color={palette.muted} />
                  <Text style={styles.metaText}>{money(c.fee_cents)}</Text>
                </View>
              </View>

              <View style={styles.cardFoot}>
                <Text style={styles.cardCta}>{mine ? 'View your application' : 'Register for this course'}</Text>
                <Ionicons name="arrow-forward" size={15} color={palette.navy} />
              </View>
            </Pressable>
          );
        })}

        {apps.length ? (
          <>
            <Text style={styles.sectionTitle}>Your applications</Text>
            {apps.map((a) => {
              const tint = STATUS[a.status] ?? STATUS.pending;
              return (
                <View key={a.id} style={styles.appRow}>
                  <View style={styles.appLeft}>
                    <Text style={styles.appTitle} numberOfLines={1}>
                      {a.code ? `${a.code} · ` : ''}
                      {a.title}
                    </Text>
                    <Text style={styles.appMeta}>Sent {String(a.created_at).slice(0, 10)}</Text>
                  </View>
                  <View style={[styles.statusPill, { backgroundColor: tint.bg }]}>
                    <Text style={[styles.statusText, { color: tint.ink }]}>{tint.label}</Text>
                  </View>
                </View>
              );
            })}
          </>
        ) : null}

        <Pressable
          onPress={() => navigation.navigate('Bookstore')}
          accessibilityRole="button"
          accessibilityLabel="Open the bookstore"
          style={({ pressed }) => [styles.crossLink, pressed && styles.pressed]}
        >
          <View style={styles.crossIcon}>
            <Ionicons name="book-outline" size={18} color={palette.navy} />
          </View>
          <View style={styles.crossBody}>
            <Text style={styles.crossTitle}>Need the workbooks?</Text>
            <Text style={styles.crossMeta}>Order them from the church bookstore</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={palette.control} />
        </Pressable>

        <Text style={styles.foot}>Classes run on Tuesday evenings at Joy Lambton.</Text>
      </ScrollView>

      <Modal visible={!!active} transparent animationType="slide" onRequestClose={() => setActive(null)}>
        <View style={styles.backdrop}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
              <View style={styles.sheetHandle} />
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={styles.sheetEyebrow}>
                  {active?.code ? `${active.code} · ` : ''}
                  {active ? LEVEL_LABEL[active.level] ?? active.level : ''}
                </Text>
                <Text style={styles.sheetTitle}>{active?.title}</Text>
                <Text style={styles.sheetMeta}>
                  {active?.duration ?? 'Part-time'} · {money(active?.fee_cents ?? 0)}
                </Text>

                <Text style={styles.label}>Full name</Text>
                <TextInput
                  style={styles.input}
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Full name"
                  placeholderTextColor={palette.muted}
                />

                <Text style={styles.label}>Email</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColor={palette.muted}
                  keyboardType="email-address"
                  autoCapitalize="none"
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

                <Text style={styles.label}>Ministry you serve in (optional)</Text>
                <TextInput
                  style={styles.input}
                  value={ministry}
                  onChangeText={setMinistry}
                  placeholder="Youth, worship, ushers…"
                  placeholderTextColor={palette.muted}
                />

                <Text style={styles.label}>Why this course? (optional)</Text>
                <TextInput
                  style={[styles.input, styles.multiline]}
                  value={motivation}
                  onChangeText={setMotivation}
                  placeholder="A sentence for the registrar"
                  placeholderTextColor={palette.muted}
                  multiline
                />

                {error ? <Text style={styles.error}>{error}</Text> : null}
                {done ? (
                  <View style={styles.success}>
                    <Ionicons name="checkmark-circle" size={16} color={palette.pillPositiveInk} />
                    <Text style={styles.successText}>{done}</Text>
                  </View>
                ) : null}

                <Pressable
                  onPress={submit}
                  disabled={busy || !!done}
                  accessibilityRole="button"
                  accessibilityLabel="Send registration"
                  style={({ pressed }) => [styles.submit, (pressed || busy) && { opacity: 0.85 }]}
                >
                  {busy ? <ActivityIndicator color={palette.white} /> : <Text style={styles.submitText}>Send registration</Text>}
                </Pressable>

                <Pressable onPress={() => setActive(null)} accessibilityRole="button" style={styles.cancel}>
                  <Text style={styles.cancelText}>Not now</Text>
                </Pressable>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* TICU Book Store Modal */}
      <Modal visible={showTicuModal} transparent animationType="slide" onRequestClose={() => setShowTicuModal(false)}>
        <View style={styles.backdrop}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
              <View style={styles.sheetHandle} />
              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <View style={styles.ticuSheetHeader}>
                  <Ionicons name="book-outline" size={28} color={palette.white} />
                  <Text style={styles.ticuSheetTitle}>TICU Book Store</Text>
                  <Text style={styles.ticuSheetSub}>Register for TICU resources</Text>
                </View>
                <Text style={styles.ticuSheetDesc}>
                  This will open the external TICU book store at <Text style={styles.ticuLink}>ticu.vercel.app</Text>
                  where you can browse and register for TICU resources.
                </Text>
                <Text style={styles.label}>Full name</Text>
                <TextInput
                  style={styles.input}
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Full name"
                  placeholderTextColor={palette.muted}
                />
                <Text style={styles.label}>Email</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColor={palette.muted}
                  keyboardType="email-address"
                  autoCapitalize="none"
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
                <Text style={styles.label}>Ministry you serve in (optional)</Text>
                <TextInput
                  style={styles.input}
                  value={ministry}
                  onChangeText={setMinistry}
                  placeholder="Youth, worship, ushers…"
                  placeholderTextColor={palette.muted}
                />
                <Pressable
                  onPress={() => {
                    Linking.openURL('https://ticu.vercel.app/');
                    setShowTicuModal(false);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Open TICU Book Store"
                  style={({ pressed }) => [styles.submit, pressed && { opacity: 0.85 }]}
                >
                  <Text style={styles.submitText}>Open TICU Book Store</Text>
                </Pressable>
                <Pressable onPress={() => setShowTicuModal(false)} accessibilityRole="button" style={styles.cancel}>
                  <Text style={styles.cancelText}>Cancel</Text>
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

  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.deep,
    borderRadius: 16,
    paddingVertical: spacing.lg,
    marginTop: spacing.lg,
  },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: fonts.extra, fontSize: 19, color: palette.onDark },
  statLabel: { fontFamily: fonts.regular, fontSize: 10.5, color: palette.onDarkMuted, marginTop: 2 },
  statDivider: { width: 1, height: 26, backgroundColor: palette.hairlineDark },

  card: {
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 16,
    padding: spacing.lg,
    marginTop: spacing.md,
  },
  pressed: { opacity: 0.78 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  codePill: { backgroundColor: palette.accentSoft, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  codeText: { fontFamily: fonts.bold, fontSize: 10.5, letterSpacing: 0.5, color: palette.navy },
  level: { fontFamily: fonts.medium, fontSize: 11.5, color: palette.muted },
  spacer: { flex: 1 },
  cardTitle: { fontFamily: fonts.extra, fontSize: 17.5, letterSpacing: -0.3, color: palette.ink, marginTop: 8 },
  cardSummary: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18, color: palette.muted, marginTop: 5 },
  cardMetaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.md },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontFamily: fonts.regular, fontSize: 11.5, color: palette.muted },
  cardFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: palette.rule,
  },
  cardCta: { fontFamily: fonts.bold, fontSize: 13, color: palette.navy },

  statusPill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  statusText: { fontFamily: fonts.bold, fontSize: 10.5, letterSpacing: 0.3 },

  progressCard: {
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 16,
    padding: spacing.lg,
    marginTop: spacing.lg,
  },
  progressHead: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.md },
  progressEyebrow: { fontFamily: fonts.bold, fontSize: 9.5, letterSpacing: 1.4, color: palette.muted },
  progressTitle: { fontFamily: fonts.extra, fontSize: 16, letterSpacing: -0.3, color: palette.ink, marginTop: 3 },
  progressPct: { fontFamily: fonts.extra, fontSize: 22, color: palette.navy },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: palette.rule,
    overflow: 'hidden',
    marginTop: spacing.md,
  },
  progressFill: { height: 6, borderRadius: 3, backgroundColor: palette.navy },
  progressMeta: { fontFamily: fonts.regular, fontSize: 11.5, color: palette.muted, marginTop: 8 },

  blockTitle: { fontFamily: fonts.extra, fontSize: 18, color: palette.ink, marginTop: spacing.xxl, marginBottom: 4 },
  blockIntro: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18, color: palette.muted, marginBottom: spacing.sm },

  material: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 12,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  materialDone: { backgroundColor: palette.accentSoft, borderColor: palette.accentSoft },
  tick: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: palette.control,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  tickOn: { backgroundColor: palette.navy, borderColor: palette.navy },
  materialBody: { flex: 1 },
  materialHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  materialTitle: { flex: 1, fontFamily: fonts.semi, fontSize: 13.5, color: palette.ink },
  materialCode: { fontFamily: fonts.bold, fontSize: 9.5, letterSpacing: 0.5, color: palette.navy },
  materialSummary: { fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 16, color: palette.muted, marginTop: 3 },
  materialMeta: { fontFamily: fonts.regular, fontSize: 10.5, color: palette.muted, marginTop: 5, textTransform: 'capitalize' },

  sectionTitle: { fontFamily: fonts.extra, fontSize: 18, color: palette.ink, marginTop: spacing.xxl, marginBottom: spacing.sm },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: palette.rule,
  },
  appLeft: { flex: 1 },
  appTitle: { fontFamily: fonts.semi, fontSize: 14, color: palette.ink },
  appMeta: { fontFamily: fonts.regular, fontSize: 12, color: palette.muted, marginTop: 2 },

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
    maxHeight: '92%',
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.control,
    marginBottom: spacing.lg,
  },
  sheetEyebrow: { fontFamily: fonts.bold, fontSize: 10.5, letterSpacing: 1.2, color: palette.navy },
  sheetTitle: { fontFamily: fonts.extra, fontSize: 22, letterSpacing: -0.5, color: palette.ink, marginTop: 4 },
  sheetMeta: { fontFamily: fonts.regular, fontSize: 13, color: palette.muted, marginTop: 3, marginBottom: spacing.lg },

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

  // TICU Book Store
  ticuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: palette.navy,
    borderRadius: 16,
    padding: spacing.lg,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  ticuPressed: { opacity: 0.85 },
  ticuIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ticuContent: { flex: 1 },
  ticuEyebrow: { fontFamily: fonts.bold, fontSize: 9.5, letterSpacing: 1.4, color: 'rgba(255,255,255,0.7)' },
  ticuTitle: { fontFamily: fonts.extra, fontSize: 18, letterSpacing: -0.3, color: palette.white, marginTop: 2 },
  ticuSub: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  ticuLink: { color: palette.gold, fontFamily: fonts.bold, textDecorationLine: 'underline' },

  // TICU Sheet
  ticuSheetHeader: {
    alignItems: 'center',
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  ticuSheetTitle: { fontFamily: fonts.extra, fontSize: 22, letterSpacing: -0.5, color: palette.ink },
  ticuSheetSub: { fontFamily: fonts.medium, fontSize: 13, color: palette.navy },
  ticuSheetDesc: {
    fontFamily: fonts.regular,
    fontSize: 13.5,
    lineHeight: 20,
    color: palette.muted,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
});
