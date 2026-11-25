import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Image,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../lib/theme';
import { photos } from '../lib/photos';
import { api } from '../services/api';
import { useAuthStore } from '../store';

const { palette, spacing, fonts } = theme;

type Mode = 'signin' | 'register';

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [mode, setMode] = useState<Mode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const emailRef = useRef<any>(null);
  const passRef = useRef<any>(null);

  const submit = async () => {
    if (busy) return;
    setError(null);

    if (mode === 'register' && name.trim().length < 2) {
      setError('Tell us your name so the church can greet you properly.');
      return;
    }
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    if (password.length < 8) {
      setError('Passwords are at least 8 characters.');
      return;
    }

    setBusy(true);
    try {
      const path = mode === 'signin' ? '/auth/login' : '/auth/register';
      const body =
        mode === 'signin'
          ? { email: email.trim().toLowerCase(), password }
          : { name: name.trim(), email: email.trim().toLowerCase(), password };

      const res = await api<{ token: string; user: any }>(path, { method: 'POST', body });
      setAuth(res.token, res.user);
    } catch (err: any) {
      const message = String(err?.message ?? '');
      if (message.includes('Invalid credentials')) setError('That email and password do not match.');
      else if (message.includes('already exists')) setError('An account with that email already exists. Sign in instead.');
      else setError(message || 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const switchMode = () => {
    setMode((m) => (m === 'signin' ? 'register' : 'signin'));
    setError(null);
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* The church's own banner is the mark on the door */}
        <View style={styles.bannerWrap}>
          <Image source={photos.banner} style={styles.banner} resizeMode="cover" />
          <View style={styles.bannerFade} />
          <Pressable
            onPress={() => { setMode('signin'); setError(null); }}
            style={[styles.brandLine, { top: insets.top + 18 }]}
            accessibilityRole="button"
            accessibilityLabel="Joy Ministries"
          >
            <View style={styles.brandDot} />
            <Text style={styles.brandText}>JOY MINISTRIES</Text>
          </Pressable>
        </View>

        <View style={styles.sheet}>
          <Text style={styles.eyebrow}>LAMBTON · GERMISTON</Text>
          <Text style={styles.title}>{mode === 'signin' ? 'Welcome home' : 'Join the family'}</Text>
          <Text style={styles.sub}>
            {mode === 'signin'
              ? 'Sign in to pray with us, give, and keep up with your ministries.'
              : 'One account for the services, the groups and the giving. It takes a minute.'}
          </Text>

          {mode === 'register' ? (
            <View style={styles.field}>
              <Text style={styles.label}>Full name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Thabo Mokoena"
                placeholderTextColor={palette.muted}
                autoCapitalize="words"
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current?.focus()}
              />
            </View>
          ) : null}

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              ref={emailRef}
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={palette.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              onSubmitEditing={() => passRef.current?.focus()}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.passRow}>
              <TextInput
                ref={passRef}
                style={styles.passInput}
                value={password}
                onChangeText={setPassword}
                placeholder={mode === 'signin' ? 'Your password' : 'At least 8 characters'}
                placeholderTextColor={palette.muted}
                secureTextEntry={!showPass}
                autoCapitalize="none"
                returnKeyType="go"
                onSubmitEditing={submit}
              />
              <Pressable
                onPress={() => setShowPass((v) => !v)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={showPass ? 'Hide password' : 'Show password'}
                style={styles.eye}
              >
                <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={19} color={palette.muted} />
              </Pressable>
            </View>
          </View>

          {error ? (
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle-outline" size={15} color={palette.negative} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={submit}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={mode === 'signin' ? 'Sign in' : 'Create account'}
            style={({ pressed }) => [styles.primary, (pressed || busy) && { opacity: 0.85 }]}
          >
            {busy ? (
              <ActivityIndicator color={palette.white} />
            ) : (
              <Text style={styles.primaryLabel}>{mode === 'signin' ? 'Sign in' : 'Create account'}</Text>
            )}
          </Pressable>

          <Pressable onPress={switchMode} style={styles.switchRow} accessibilityRole="button">
            <Text style={styles.switchText}>
              {mode === 'signin' ? 'New here? ' : 'Already have an account? '}
              <Text style={styles.switchLink}>{mode === 'signin' ? 'Create an account' : 'Sign in'}</Text>
            </Text>
          </Pressable>

          <View style={styles.demo}>
            <Text style={styles.demoTitle}>Demo account</Text>
            <Text style={styles.demoLine}>member@joyministries.co.za · JoyMember#2026</Text>
            <Text style={styles.demoLine}>youth@joyministries.co.za · JoyYouth#2026</Text>
          </View>

          <Text style={styles.foot}>
            Joy Lambton · Germiston{'\n'}Sunday service 08:30
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.ground },
  scroll: { flexGrow: 1, paddingBottom: spacing.xxxl },

  bannerWrap: { height: 208, backgroundColor: palette.deep },
  banner: { width: '100%', height: '100%' },
  bannerFade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(18,60,79,0.18)',
  },
  brandLine: {
    position: 'absolute',
    left: spacing.pad,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  brandDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: palette.sky },
  brandText: {
    fontFamily: fonts.extra,
    fontSize: 11.5,
    letterSpacing: 1.4,
    color: palette.white,
    includeFontPadding: false,
  },

  sheet: {
    marginTop: -22,
    backgroundColor: palette.ground,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.pad,
    paddingTop: spacing.xxl,
  },
  eyebrow: {
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 1.5,
    color: palette.muted,
  },
  title: {
    fontFamily: fonts.extra,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.8,
    color: palette.ink,
    marginTop: 6,
  },
  sub: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: palette.muted,
    marginTop: 8,
    marginBottom: spacing.xl,
  },

  field: { marginBottom: spacing.md },
  label: { fontFamily: fonts.semi, fontSize: 13, color: palette.ink, marginBottom: 6 },
  input: {
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
    paddingHorizontal: spacing.lg,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: palette.ink,
  },
  passRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
    paddingLeft: spacing.lg,
  },
  passInput: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: palette.ink,
    height: '100%',
  },
  eye: { paddingHorizontal: spacing.md, height: '100%', justifyContent: 'center' },

  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.md },
  errorText: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: palette.negative },

  primary: {
    height: 52,
    borderRadius: 12,
    backgroundColor: palette.navy,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  primaryLabel: { fontFamily: fonts.bold, fontSize: 15.5, color: palette.white },

  switchRow: { alignItems: 'center', marginTop: spacing.lg },
  switchText: { fontFamily: fonts.regular, fontSize: 13.5, color: palette.muted },
  switchLink: { fontFamily: fonts.bold, color: palette.navy },

  demo: {
    marginTop: spacing.xxl,
    padding: spacing.lg,
    borderRadius: 12,
    backgroundColor: palette.accentSoft,
    gap: 2,
  },
  demoTitle: { fontFamily: fonts.bold, fontSize: 12, color: palette.accentInk },
  demoLine: { fontFamily: fonts.regular, fontSize: 12.5, color: palette.accentInk },

  foot: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: palette.muted,
    marginTop: spacing.xxl,
  },
});
