import React, { createContext, useContext, useEffect, useState } from 'react';
import { SEED_CUSTOMERS } from '../data/seedData';
import { emitRealtimeEvent } from '../lib/realtime';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Profile } from '../types';

interface AuthContextValue {
  user: Profile | null;
  loading: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (fullName: string, email: string, password: string, phone?: string) => Promise<void>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updateProfile: (patch: { full_name: string; phone?: string }) => Promise<void>;
  signInAdminWithPassword: (password: string, email?: string) => Promise<void>;
  updateAdminPassword: (newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const LS_SESSION_KEY = 'taman_session_v3';
const LS_ACCOUNTS_KEY = 'taman_demo_accounts_v3';

interface StoredDemoAccount extends Profile {
  password: string;
}

function getDemoAccounts(): StoredDemoAccount[] {
  try {
    const raw = localStorage.getItem(LS_ACCOUNTS_KEY);
    if (!raw) {
      const defaults: StoredDemoAccount[] = [
        { ...SEED_CUSTOMERS[0], password: 'Admin123!' },
      ];
      localStorage.setItem(LS_ACCOUNTS_KEY, JSON.stringify(defaults));
      return defaults;
    }
    return JSON.parse(raw) as StoredDemoAccount[];
  } catch {
    return [];
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      let mounted = true;
      const loadProfile = async (uid: string) => {
        const { data } = await supabase!.from('profiles').select('*').eq('id', uid).single();
        if (mounted) {
          setUser((data as Profile) ?? null);
          setLoading(false);
        }
      };

      supabase.auth.getSession().then(({ data }) => {
        if (data.session?.user) {
          loadProfile(data.session.user.id);
        } else if (mounted) {
          setUser(null);
          setLoading(false);
        }
      });

      const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          loadProfile(session.user.id);
        } else if (mounted) {
          setUser(null);
          setLoading(false);
        }
      });

      return () => {
        mounted = false;
        sub.subscription.unsubscribe();
      };
    }

    try {
      const saved = localStorage.getItem(LS_SESSION_KEY);
      if (saved) setUser(JSON.parse(saved) as Profile);
    } catch {
      // ignore
    }
    setLoading(false);
  }, []);

  const signIn = async (email: string, password: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      return;
    }
    const accounts = getDemoAccounts();
    const found = accounts.find(
      (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password
    );
    if (!found) throw new Error('Invalid email or password.');
    const { password: _pw, ...profile } = found;
    setUser(profile);
    localStorage.setItem(LS_SESSION_KEY, JSON.stringify(profile));
  };

  const signUp = async (fullName: string, email: string, password: string, phone?: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName, phone: phone ?? '' } },
      });
      if (error) throw new Error(error.message);
      return;
    }
    const accounts = getDemoAccounts();
    if (accounts.some((a) => a.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new Error('An account with this email already exists.');
    }
    const newAccount: StoredDemoAccount = {
      id: `user-${Date.now()}`,
      full_name: fullName,
      email: email.trim().toLowerCase(),
      phone: phone ?? '',
      role: 'customer',
      created_at: new Date().toISOString(),
      password,
    };
    localStorage.setItem(LS_ACCOUNTS_KEY, JSON.stringify([...accounts, newAccount]));
    emitRealtimeEvent('customers');
    const { password: _pw, ...profile } = newAccount;
    setUser(profile);
    localStorage.setItem(LS_SESSION_KEY, JSON.stringify(profile));
  };

  const signOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    localStorage.removeItem(LS_SESSION_KEY);
  };

  const sendPasswordReset = async (email: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/account`,
      });
      if (error) throw new Error(error.message);
      return;
    }
    const accounts = getDemoAccounts();
    if (!accounts.some((a) => a.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new Error('No account found with that email address.');
    }
  };

  const updateProfile = async (patch: { full_name: string; phone?: string }) => {
    if (!user) return;
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', user.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      setUser(data as Profile);
      return;
    }
    const updated: Profile = { ...user, ...patch };
    setUser(updated);
    localStorage.setItem(LS_SESSION_KEY, JSON.stringify(updated));
    const accounts = getDemoAccounts();
    localStorage.setItem(
      LS_ACCOUNTS_KEY,
      JSON.stringify(accounts.map((a) => (a.id === user.id ? { ...a, ...patch } : a)))
    );
  };

  const signInAdminWithPassword = async (password: string, email?: string) => {
    if (isSupabaseConfigured && supabase) {
      const targetEmail = (email || 'resinartbytaman@gmail.com').trim();
      const { data, error } = await supabase.auth.signInWithPassword({ email: targetEmail, password });
      if (error || !data.user) throw new Error(error?.message || 'Invalid admin credentials.');
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', data.user.id).single();
      if (!prof || prof.role !== 'admin') {
        await supabase.auth.signOut();
        throw new Error('This account does not have Administrator privileges.');
      }
      setUser(prof as Profile);
      return;
    }

    const accounts = getDemoAccounts();
    const adminAcc = accounts.find((a) => a.role === 'admin');
    if (!adminAcc || adminAcc.password !== password) {
      throw new Error('Incorrect admin password.');
    }
    const { password: _pw, ...profile } = adminAcc;
    setUser(profile);
    localStorage.setItem(LS_SESSION_KEY, JSON.stringify(profile));
  };

  const updateAdminPassword = async (newPassword: string) => {
    if (newPassword.trim().length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.updateUser({ password: newPassword.trim() });
      if (error) throw new Error(error.message);
      return;
    }
    const accounts = getDemoAccounts();
    localStorage.setItem(
      LS_ACCOUNTS_KEY,
      JSON.stringify(accounts.map((a) => (a.role === 'admin' ? { ...a, password: newPassword.trim() } : a)))
    );
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin: user?.role === 'admin',
        signIn,
        signUp,
        signOut,
        sendPasswordReset,
        updateProfile,
        signInAdminWithPassword,
        updateAdminPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
