import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "jarvis.settings.serverUrl";
const DEFAULT_SERVER_URL = "http://localhost:4000";

interface SettingsContextValue {
  serverUrl: string;
  setServerUrl: (url: string) => Promise<void>;
  ready: boolean;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [serverUrl, setServerUrlState] = useState(DEFAULT_SERVER_URL);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored) setServerUrlState(stored);
      setReady(true);
    });
  }, []);

  const setServerUrl = async (url: string) => {
    const trimmed = url.trim().replace(/\/$/, "");
    setServerUrlState(trimmed);
    await AsyncStorage.setItem(STORAGE_KEY, trimmed);
  };

  const value = useMemo(() => ({ serverUrl, setServerUrl, ready }), [serverUrl, ready]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within a SettingsProvider");
  return ctx;
}
