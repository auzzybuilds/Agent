import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { createApiClient } from "../api/client";
import { useSettings } from "../context/SettingsContext";
import { colors } from "../theme/colors";

export default function SettingsScreen() {
  const { serverUrl, setServerUrl } = useSettings();
  const [draft, setDraft] = useState(serverUrl);
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<"unknown" | "ok" | "error">("unknown");

  const save = async () => {
    await setServerUrl(draft);
    check(draft);
  };

  const check = async (url = draft) => {
    setChecking(true);
    try {
      const api = createApiClient(url.trim().replace(/\/$/, ""));
      const health = await api.health();
      setStatus("ok");
      Alert.alert(
        "Connected",
        `Jarvis backend is reachable.\nMock mode: ${health.mockMode ? "ON (no OPENAI_API_KEY set)" : "off"}\nAgents: ${health.agentCount}`
      );
    } catch (err) {
      setStatus("error");
      Alert.alert("Connection failed", err instanceof Error ? err.message : String(err));
    } finally {
      setChecking(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Jarvis Backend</Text>
      <Text style={styles.hint}>
        Point this at the machine running the orchestrator backend. On a physical iPhone this must be your
        computer's LAN IP (not "localhost"), e.g. http://192.168.1.23:4000 — both devices need to be on the same
        Wi-Fi network, or you deploy the backend somewhere reachable over the internet.
      </Text>

      <TextInput
        style={styles.input}
        value={draft}
        onChangeText={setDraft}
        placeholder="http://192.168.1.23:4000"
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />

      <View style={styles.row}>
        <Pressable style={[styles.button, styles.buttonSecondary]} onPress={() => check()} disabled={checking}>
          <Text style={styles.buttonSecondaryText}>{checking ? "Checking..." : "Test Connection"}</Text>
        </Pressable>
        <Pressable style={[styles.button, styles.buttonPrimary]} onPress={save}>
          <Text style={styles.buttonPrimaryText}>Save</Text>
        </Pressable>
      </View>

      {status === "ok" && <Text style={[styles.statusText, { color: colors.success }]}>Last check: connected</Text>}
      {status === "error" && <Text style={[styles.statusText, { color: colors.danger }]}>Last check: failed</Text>}

      <View style={styles.divider} />
      <Text style={styles.footerNote}>
        Jarvis routes every message to the right department (CEO, COO, Financial Manager, Marketing Manager, Social
        Media Manager, or any custom agent you create) and holds anything financial or public-facing for your
        approval before it runs.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 20 },
  title: { color: colors.text, fontSize: 20, fontWeight: "700", marginBottom: 8 },
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginBottom: 16 },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: 12,
    padding: 14,
    color: colors.text,
    fontSize: 15,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: { flexDirection: "row", gap: 10, marginTop: 14 },
  button: { flex: 1, borderRadius: 12, paddingVertical: 13, alignItems: "center" },
  buttonPrimary: { backgroundColor: colors.accent },
  buttonPrimaryText: { color: colors.text, fontWeight: "700" },
  buttonSecondary: { backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border },
  buttonSecondaryText: { color: colors.text, fontWeight: "700" },
  statusText: { marginTop: 12, fontSize: 13, fontWeight: "600" },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 24 },
  footerNote: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
});
