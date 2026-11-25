import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  Image,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../components';
import { theme } from '../lib/theme';
import { brand, ministries } from '../lib/brand';
import { photos, photoFor } from '../lib/photos';
import { sermons } from '../lib/media';
import { api } from '../services/api';
import { useAuthStore, useChatStore, useJournalStore, useNotificationsStore, useQuickActionsStore } from '../store';
import { chatRooms, unreadCount } from '../lib/chat';

const { palette, spacing, fonts } = theme;

const CATEGORIES = [
  { label: 'Chats', icon: 'chatbubbles-outline', screen: 'ChatHub' },
  { label: 'Prayer', icon: 'heart-outline', screen: 'Pray' },
  { label: 'Give', icon: 'card-outline', screen: 'Give' },
  { label: 'Sermons', icon: 'play-circle-outline', screen: 'Media' },
  { label: 'Events', icon: 'calendar-outline', screen: 'Events' },
  { label: 'Ministries', icon: 'people-outline', screen: 'Ministries' },
  { label: 'Growth', icon: 'school-outline', screen: 'Growth' },
  { label: 'Notices', icon: 'megaphone-outline', screen: 'NoticeBoard' },
] as const;

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(String(value).replace(' ', 'T'));
  return isNaN(d.getTime()) ? null : d;
}

function clock(d: Date | null) {
  if (!d) return '';
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour).padStart(2, '0')}:${m} ${suffix}`;
}

function shortDate(d: Date | null) {
  if (!d) return '';
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

function greetingFor(hour: number) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const user = useAuthStore((s) => s.user);
  const [events, setEvents] = useState<any[]>([]);
  const [notices, setNotices] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const saved = useJournalStore((s) => s.saved);
  const toggleSaved = useJournalStore((s) => s.toggleSaved);

  const chatJoined = useChatStore((s) => s.joined);
  const chatMessages = useChatStore((s) => s.messages);
  const chatRead = useChatStore((s) => s.lastRead);
  const unread = chatRooms
    .filter((r) => chatJoined[r.id])
    .reduce((total, r) => total + unreadCount(chatMessages[r.id] ?? [], chatRead[r.id]), 0);

  const notifications = useNotificationsStore((s) => s.items);
  const unreadNotes = notifications.filter((n) => !n.read).length;

  const recentActions = useQuickActionsStore((s) => s.recent);
  const touchAction = useQuickActionsStore((s) => s.touch);

  const categories = useMemo(() => {
    return [...CATEGORIES].sort((a, b) => {
      const ai = recentActions.indexOf(a.screen);
      const bi = recentActions.indexOf(b.screen);
      const aRank = ai === -1 ? 99 : ai;
      const bRank = bi === -1 ? 99 : bi;
      if (aRank !== bRank) return aRank - bRank;
      return CATEGORIES.indexOf(a) - CATEGORIES.indexOf(b);
    });
  }, [recentActions]);

  const load = async () => {
    try {
      const [ev, ct] = await Promise.all([api<any[]>('/events'), api<any[]>('/content?type=notice')]);
      setEvents(ev);
      setNotices(ct);
    } catch {}
  };

  useEffect(() => {
    load();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const upcoming = events
    .map((e) => ({ ...e, at: parseDate(e.starts_at) }))
    .filter((e) => e.at && e.at.getTime() >= Date.now() - 3600_000)
    .sort((a, b) => (a.at as Date).getTime() - (b.at as Date).getTime());

  const hero = upcoming[0] ?? events[0];
  const heroDate = parseDate(hero?.starts_at);
  const week = (upcoming.length ? upcoming : events).slice(0, 6);

  const firstName = (user?.name ?? 'Friend').split(' ')[0];
  const greeting = greetingFor(new Date().getHours());
  const cardWidth = Math.min(216, width * 0.56);

  const openEvent = (id: number) => navigation.navigate('EventDetail', { id });

  return (
    <Screen scroll={false} style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.sm }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[palette.navy]} tintColor={palette.navy} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.eyebrow}>JOY MINISTRIES</Text>
            <Text style={styles.greeting}>
              {greeting},{'\n'}
              {firstName}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => navigation.navigate('Notifications')}
              accessibilityRole="button"
              accessibilityLabel={unreadNotes ? `Notifications, ${unreadNotes} unread` : 'Notifications'}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            >
              <Ionicons name="notifications-outline" size={20} color={palette.ink} />
              {unreadNotes > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadNotes > 9 ? '9+' : unreadNotes}</Text>
                </View>
              ) : null}
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate('Profile')}
              accessibilityRole="button"
              accessibilityLabel="Your profile"
              style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}
            >
              <Text style={styles.avatarLetter}>{firstName[0]?.toUpperCase() ?? 'J'}</Text>
            </Pressable>
          </View>
        </View>

        {/* Search */}
        <Pressable
          onPress={() => navigation.navigate('Search')}
          accessibilityRole="button"
          accessibilityLabel="Search sermons, events and ministries"
          style={({ pressed }) => [styles.search, pressed && styles.pressed]}
        >
          <Ionicons name="search" size={19} color={palette.muted} />
          <View style={styles.searchText}>
            <Text style={styles.searchTitle}>Find your next step</Text>
            <Text style={styles.searchSub}>Sermons · Events · Ministries</Text>
          </View>
          <View style={styles.searchFilter}>
            <Ionicons name="options-outline" size={16} color={palette.ink} />
          </View>
        </Pressable>

        {/* Category strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.cats}
          style={styles.catsWrap}
        >
          {categories.map((c) => (
            <Pressable
              key={c.label}
              onPress={() => {
                touchAction(c.screen);
                navigation.navigate(c.screen);
              }}
              accessibilityRole="button"
              accessibilityLabel={c.label}
              style={({ pressed }) => [styles.cat, pressed && styles.pressed]}
            >
              <View style={styles.catIconWrap}>
                <Ionicons name={c.icon as any} size={23} color={palette.ink} />
                {c.screen === 'ChatHub' && unread > 0 ? <View style={styles.catDot} /> : null}
              </View>
              <Text style={styles.catLabel}>{c.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Hero — the next gathering */}
        {hero ? (
          <Pressable
            onPress={() => openEvent(hero.id)}
            accessibilityRole="button"
            accessibilityLabel={`${hero.title}, open details`}
            style={({ pressed }) => [styles.hero, pressed && styles.pressed]}
          >
            <View style={styles.heroImageWrap}>
              <Image source={photoFor(hero.id)} style={styles.heroImage} resizeMode="cover" />
              <View style={styles.heroChip}>
                <Text style={styles.heroChipText}>
                  Next up{heroDate ? ` · ${WEEKDAYS[heroDate.getDay()]}` : ''}
                </Text>
              </View>
              <Pressable
                onPress={() => toggleSaved(`event-${hero.id}`)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Save this event"
                style={styles.heart}
              >
                <Ionicons
                  name={saved[`event-${hero.id}`] ? 'heart' : 'heart-outline'}
                  size={19}
                  color={saved[`event-${hero.id}`] ? palette.sky : palette.white}
                />
              </Pressable>
            </View>

            <Text style={styles.heroTitle}>{hero.title}</Text>
            <Text style={styles.heroMeta}>
              {heroDate ? `${WEEKDAYS[heroDate.getDay()]} ${heroDate.getDate()} ${MONTHS[heroDate.getMonth()]} · ` : ''}
              {clock(heroDate)}
              {hero.location ? ` · ${hero.location}` : ''}
            </Text>

            <View style={styles.goingRow}>
              <View style={styles.stack}>
                {[palette.navy, palette.orange, palette.violet].map((c, i) => (
                  <View key={c} style={[styles.stackDot, { backgroundColor: c, marginLeft: i === 0 ? 0 : -8 }]}>
                    <Text style={styles.stackLetter}>{['N', 'S', 'T'][i]}</Text>
                  </View>
                ))}
              </View>
              <Text style={styles.goingText}>{hero.rsvp_count ?? 0} going</Text>
            </View>

            <View style={styles.heroBtns}>
              <Pressable
                onPress={() => navigation.navigate('Media')}
                accessibilityRole="button"
                accessibilityLabel="Watch the service"
                style={({ pressed }) => [styles.btnPrimary, pressed && styles.pressed]}
              >
                <Text style={styles.btnPrimaryLabel}>Watch</Text>
              </Pressable>
              <Pressable
                onPress={() => openEvent(hero.id)}
                accessibilityRole="button"
                accessibilityLabel="Event details"
                style={({ pressed }) => [styles.btnGhost, pressed && styles.pressed]}
              >
                <Text style={styles.btnGhostLabel}>Details</Text>
              </Pressable>
            </View>
          </Pressable>
        ) : null}

        {/* This week */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>This week</Text>
          <Pressable
            onPress={() => navigation.navigate('Events')}
            accessibilityRole="button"
            accessibilityLabel="All events"
            style={({ pressed }) => [styles.moreBtn, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-forward" size={16} color={palette.ink} />
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
          {week.map((e) => {
            const d = e.at ?? parseDate(e.starts_at);
            return (
              <Pressable
                key={e.id}
                onPress={() => openEvent(e.id)}
                accessibilityRole="button"
                accessibilityLabel={`${e.title}, ${shortDate(d)}`}
                style={({ pressed }) => [{ width: cardWidth }, pressed && styles.pressed]}
              >
                <View style={styles.cardImageWrap}>
                  <Image source={photoFor(e.id)} style={styles.cardImage} resizeMode="cover" />
                  <View style={styles.dateChip}>
                    <Text style={styles.dateChipWeek}>{d ? WEEKDAYS[d.getDay()].toUpperCase() : ''}</Text>
                    <Text style={styles.dateChipDay}>{d ? d.getDate() : '--'}</Text>
                  </View>
                  <Pressable
                    onPress={() => toggleSaved(`event-${e.id}`)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Save this event"
                    style={styles.heartSmall}
                  >
                    <Ionicons
                      name={saved[`event-${e.id}`] ? 'heart' : 'heart-outline'}
                      size={17}
                      color={saved[`event-${e.id}`] ? palette.sky : palette.white}
                    />
                  </Pressable>
                </View>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {e.title}
                </Text>
                <Text style={styles.cardMeta} numberOfLines={1}>
                  {clock(d)}
                  {e.location ? ` · ${e.location}` : ''}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Sermons */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Catch up on sermons</Text>
          <Pressable
            onPress={() => navigation.navigate('Media')}
            accessibilityRole="button"
            accessibilityLabel="All sermons"
            style={({ pressed }) => [styles.moreBtn, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-forward" size={16} color={palette.ink} />
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
          {sermons.slice(0, 6).map((s, i) => (
            <Pressable
              key={s.id}
              onPress={() => navigation.navigate('Media', { sermonId: s.id })}
              accessibilityRole="button"
              accessibilityLabel={`Watch ${s.title}`}
              style={({ pressed }) => [{ width: cardWidth }, pressed && styles.pressed]}
            >
              <View style={styles.cardImageWrap}>
                <Image source={photos[(['worship', 'congregation', 'service', 'welcome', 'sanctuary', 'preacher'] as const)[i % 6]]} style={styles.cardImage} resizeMode="cover" />
                <View style={styles.playBadge}>
                  <Ionicons name="play" size={15} color={palette.deep} />
                </View>
                <View style={styles.sermonChip}>
                  <Text style={styles.sermonChipText}>
                    {s.published ? shortDate(parseDate(s.published)) : 'Message'}
                  </Text>
                </View>
              </View>
              <Text style={styles.cardTitle} numberOfLines={2}>
                {s.title}
              </Text>
              <Text style={styles.cardMeta} numberOfLines={1}>
                {s.speaker}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Ministries */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Find your place</Text>
          <Pressable
            onPress={() => navigation.navigate('Ministries')}
            accessibilityRole="button"
            accessibilityLabel="All ministries"
            style={({ pressed }) => [styles.moreBtn, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-forward" size={16} color={palette.ink} />
          </Pressable>
        </View>

        <View style={styles.grid}>
          {ministries.slice(0, 4).map((m, i) => (
            <Pressable
              key={m.id}
              onPress={() => navigation.navigate('Ministries', { screen: 'MinistryDetail', params: { id: m.id } })}
              accessibilityRole="button"
              accessibilityLabel={`Open ${m.name}`}
              style={({ pressed }) => [styles.gridItem, pressed && styles.pressed]}
            >
              <View style={styles.gridImageWrap}>
                <Image
                  source={photos[(['congregation', 'welcome', 'worship', 'service'] as const)[i % 4]]}
                  style={styles.gridImage}
                  resizeMode="cover"
                />
                <Pressable
                  onPress={() => toggleSaved(`ministry-${m.id}`)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Save this ministry"
                  style={styles.heartSmall}
                >
                  <Ionicons
                    name={saved[`ministry-${m.id}`] ? 'heart' : 'heart-outline'}
                    size={17}
                    color={saved[`ministry-${m.id}`] ? palette.sky : palette.white}
                  />
                </Pressable>
              </View>
              <Text style={styles.gridTitle} numberOfLines={1}>
                {m.name}
              </Text>
              <Text style={styles.gridMeta} numberOfLines={1}>
                {m.eyebrow}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Notices */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Notices</Text>
          <Pressable
            onPress={() => navigation.navigate('NoticeBoard')}
            accessibilityRole="button"
            accessibilityLabel="All notices"
            style={({ pressed }) => [styles.moreBtn, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-forward" size={16} color={palette.ink} />
          </Pressable>
        </View>

        {notices.length ? (
          <View style={styles.notices}>
            <Pressable
              onPress={() => navigation.navigate('NoticeBoard')}
              accessibilityRole="button"
              accessibilityLabel={notices[0].title}
              style={({ pressed }) => [styles.noticeDark, pressed && styles.pressed]}
            >
              <Text style={styles.noticeDarkKicker}>FROM THE OFFICE</Text>
              <Text style={styles.noticeDarkTitle}>{notices[0].title}</Text>
              <Text style={styles.noticeDarkBody} numberOfLines={3}>
                {notices[0].body}
              </Text>
            </Pressable>

            {notices[1] ? (
              <Pressable
                onPress={() => navigation.navigate('NoticeBoard')}
                accessibilityRole="button"
                accessibilityLabel={notices[1].title}
                style={({ pressed }) => [styles.noticeLight, pressed && styles.pressed]}
              >
                <Text style={styles.noticeLightKicker}>{notices[1].title.toUpperCase()}</Text>
                <Text style={styles.noticeLightBody} numberOfLines={3}>
                  {notices[1].body}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <Text style={styles.empty}>Nothing posted yet.</Text>
        )}

        <View style={styles.foot}>
          <Text style={styles.footLine}>{brand.location}</Text>
          <Text style={styles.footLine}>
            {heroDate ? `Next service ${WEEKDAYS[heroDate.getDay()]} ${clock(heroDate)}` : 'Sunday service 08:30'}
          </Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 0, paddingBottom: 0 },
  content: { paddingBottom: 36 },

  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
  },
  headerLeft: { flex: 1 },
  eyebrow: {
    fontFamily: fonts.bold,
    fontSize: 10.5,
    letterSpacing: 1.5,
    color: palette.muted,
    includeFontPadding: false,
  },
  greeting: {
    fontFamily: fonts.extra,
    fontSize: 27,
    lineHeight: 30,
    letterSpacing: -0.7,
    color: palette.ink,
    marginTop: 3,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingTop: 2 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: palette.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: palette.white,
    lineHeight: 12,
    includeFontPadding: false,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: palette.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { fontFamily: fonts.bold, fontSize: 16, color: palette.white },
  pressed: { opacity: 0.72 },

  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: spacing.xl,
    marginTop: spacing.lg,
    paddingLeft: spacing.lg,
    paddingRight: 10,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
    shadowColor: '#123C4F',
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  searchText: { flex: 1 },
  searchTitle: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink },
  searchSub: { fontFamily: fonts.regular, fontSize: 12, color: palette.muted, marginTop: 1 },
  searchFilter: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: palette.line,
    alignItems: 'center',
    justifyContent: 'center',
  },

  catsWrap: { marginTop: spacing.md, borderBottomWidth: 1, borderBottomColor: palette.line },
  cats: { paddingHorizontal: spacing.xl - 6, gap: 20 },
  cat: { alignItems: 'center', gap: 5, paddingBottom: 11, paddingTop: 8 },
  catIconWrap: { alignItems: 'center', justifyContent: 'center' },
  catDot: {
    position: 'absolute',
    top: -1,
    right: -5,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: palette.negative,
  },
  catLabel: { fontFamily: fonts.semi, fontSize: 12, color: palette.muted },

  hero: { marginHorizontal: spacing.xl, marginTop: spacing.xl },
  heroImageWrap: { borderRadius: 18, overflow: 'hidden', aspectRatio: 4 / 3.1 },
  heroImage: { width: '100%', height: '100%' },
  heroChip: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    backgroundColor: palette.surface,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  heroChipText: { fontFamily: fonts.bold, fontSize: 12, color: palette.ink },
  heart: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0,0,0,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontFamily: fonts.bold,
    fontSize: 19,
    letterSpacing: -0.3,
    color: palette.ink,
    marginTop: 10,
  },
  heroMeta: { fontFamily: fonts.regular, fontSize: 13, color: palette.muted, marginTop: 3 },
  goingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 8 },
  stack: { flexDirection: 'row' },
  stackDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: palette.ground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stackLetter: { fontFamily: fonts.bold, fontSize: 10, color: palette.white },
  goingText: { fontFamily: fonts.regular, fontSize: 13, color: palette.muted },

  heroBtns: { flexDirection: 'row', gap: 10, marginTop: spacing.md },
  btnPrimary: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: palette.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimaryLabel: { fontFamily: fonts.bold, fontSize: 14, color: palette.white },
  btnGhost: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.control,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnGhostLabel: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink },

  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    marginTop: spacing.xxl + 4,
    marginBottom: spacing.md,
  },
  sectionTitle: { fontFamily: fonts.extra, fontSize: 19, letterSpacing: -0.3, color: palette.ink },
  moreBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },

  carousel: { paddingHorizontal: spacing.xl, gap: 14 },
  cardImageWrap: { borderRadius: 16, overflow: 'hidden', aspectRatio: 1 / 0.82 },
  cardImage: { width: '100%', height: '100%' },
  dateChip: {
    position: 'absolute',
    left: 10,
    top: 10,
    backgroundColor: palette.surface,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: 'center',
  },
  dateChipWeek: { fontFamily: fonts.bold, fontSize: 9.5, letterSpacing: 0.4, color: palette.muted },
  dateChipDay: { fontFamily: fonts.bold, fontSize: 16, color: palette.ink, lineHeight: 18 },
  heartSmall: {
    position: 'absolute',
    right: 10,
    top: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(0,0,0,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBadge: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sermonChip: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  sermonChipText: { fontFamily: fonts.semi, fontSize: 11, color: palette.white },
  cardTitle: { fontFamily: fonts.bold, fontSize: 15, color: palette.ink, marginTop: 9 },
  cardMeta: { fontFamily: fonts.regular, fontSize: 12.5, color: palette.muted, marginTop: 2 },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.xl,
    columnGap: 14,
    rowGap: 16,
  },
  gridItem: { width: '47.6%' },
  gridImageWrap: { borderRadius: 16, overflow: 'hidden', aspectRatio: 1 / 0.9 },
  gridImage: { width: '100%', height: '100%' },
  gridTitle: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink, marginTop: 8 },
  gridMeta: { fontFamily: fonts.regular, fontSize: 12, color: palette.muted, marginTop: 1 },

  notices: { paddingHorizontal: spacing.xl, gap: 12 },
  noticeDark: {
    backgroundColor: palette.deep,
    borderRadius: 16,
    padding: spacing.lg,
  },
  noticeDarkKicker: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.4, color: palette.sky },
  noticeDarkTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: palette.onDark,
    marginTop: 6,
  },
  noticeDarkBody: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: palette.onDarkMuted,
    marginTop: 4,
  },
  noticeLight: {
    backgroundColor: palette.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.line,
    padding: spacing.lg,
  },
  noticeLightKicker: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.4, color: palette.navy },
  noticeLightBody: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: palette.muted,
    marginTop: 6,
  },
  empty: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: palette.muted,
    paddingHorizontal: spacing.xl,
  },

  foot: {
    marginTop: spacing.xxl,
    marginHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: palette.line,
    alignItems: 'center',
    gap: 2,
  },
  footLine: { fontFamily: fonts.regular, fontSize: 12, color: palette.muted },
});
