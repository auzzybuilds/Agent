import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { createApiClient } from "../api/client";
import { AgentRecord, AgentStatus } from "../api/types";
import { useLiveEvents } from "../api/useLiveEvents";
import { useSettings } from "../context/SettingsContext";
import { colors } from "../theme/colors";

export default function AgentsScreen() {
  const { serverUrl } = useSettings();
  const api = createApiClient(serverUrl);
  const [agents, setAgents] = useState<AgentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  const load = useCallback(async () => {
    try {
      const { agents } = await api.getAgents();
      setAgents(agents);
    } catch {
      // Surfaced via empty state; Settings tab explains how to fix connectivity.
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [serverUrl]);

  useEffect(() => {
    load();
  }, [load]);

  useLiveEvents(serverUrl, (event) => {
    if (event.type === "agent.status") {
      setAgents((prev) =>
        prev.map((a) => (a.id === event.agentId ? { ...a, status: event.status as AgentStatus } : a))
      );
    }
  });

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.accent} />
      ) : (
        <FlatList
          data={agents}
          keyExtractor={(a) => a.id}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
          renderItem={({ item }) => <AgentCard agent={item} />}
          ListHeaderComponent={<Text style={styles.header}>Your Team ({agents.length})</Text>}
        />
      )}

      <Pressable style={styles.fab} onPress={() => setModalVisible(true)}>
        <Text style={styles.fabText}>+ New Agent</Text>
      </Pressable>

      <NewAgentModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onCreated={() => {
          setModalVisible(false);
          load();
        }}
        serverUrl={serverUrl}
      />
    </View>
  );
}

function AgentCard({ agent }: { agent: AgentRecord }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{agent.name}</Text>
        <StatusPill status={agent.status} />
      </View>
      <Text style={styles.cardSubtitle}>{agent.title}</Text>
      <Text style={styles.cardDescription}>{agent.description}</Text>
      {!agent.builtIn && <Text style={styles.customBadge}>Custom agent</Text>}
    </View>
  );
}

function StatusPill({ status }: { status: AgentStatus }) {
  const colorMap: Record<AgentStatus, string> = {
    idle: colors.textMuted,
    working: colors.accent,
    offline: colors.danger,
  };
  return (
    <View style={[styles.pill, { borderColor: colorMap[status] }]}>
      <View style={[styles.pillDot, { backgroundColor: colorMap[status] }]} />
      <Text style={[styles.pillText, { color: colorMap[status] }]}>{status}</Text>
    </View>
  );
}

function NewAgentModal({
  visible,
  onClose,
  onCreated,
  serverUrl,
}: {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
  serverUrl: string;
}) {
  const api = createApiClient(serverUrl);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setName("");
    setTitle("");
    setDescription("");
    setSystemPrompt("");
  };

  const submit = async () => {
    if (!name || !title || !description || !systemPrompt) {
      Alert.alert("Missing info", "Please fill in every field before creating the agent.");
      return;
    }
    setSubmitting(true);
    try {
      await api.createAgent({ name, title, description, systemPrompt });
      reset();
      onCreated();
    } catch (err) {
      Alert.alert("Failed to create agent", err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.modalTitle}>Spin up a new agent</Text>
            <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Head of Partnerships" />
            <Field label="Title" value={title} onChangeText={setTitle} placeholder="e.g. Head of Partnerships" />
            <Field
              label="What do they own?"
              value={description}
              onChangeText={setDescription}
              placeholder="Sources and negotiates strategic partnerships"
            />
            <Field
              label="System prompt / persona"
              value={systemPrompt}
              onChangeText={setSystemPrompt}
              placeholder="You are the Head of Partnerships agent. You identify, pitch, and negotiate..."
              multiline
            />
          </ScrollView>
          <View style={styles.modalActions}>
            <Pressable style={styles.modalCancel} onPress={onClose}>
              <Text style={styles.modalCancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={styles.modalSubmit} onPress={submit} disabled={submitting}>
              {submitting ? <ActivityIndicator color={colors.text} /> : <Text style={styles.modalSubmitText}>Create</Text>}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
  multiline?: boolean;
}) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.fieldLabel}>{props.label}</Text>
      <TextInput
        style={[styles.fieldInput, props.multiline && { height: 90, textAlignVertical: "top" }]}
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder}
        placeholderTextColor={colors.textMuted}
        multiline={props.multiline}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  listContent: { padding: 16, paddingBottom: 100 },
  header: { color: colors.text, fontSize: 20, fontWeight: "700", marginBottom: 12 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardTitle: { color: colors.text, fontSize: 17, fontWeight: "700" },
  cardSubtitle: { color: colors.accent, fontSize: 13, fontWeight: "600", marginTop: 2 },
  cardDescription: { color: colors.textMuted, fontSize: 13, marginTop: 6, lineHeight: 18 },
  customBadge: { color: colors.success, fontSize: 11, fontWeight: "700", marginTop: 8, textTransform: "uppercase" },
  pill: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4, gap: 5 },
  pillDot: { width: 6, height: 6, borderRadius: 3 },
  pillText: { fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  fab: {
    position: "absolute",
    right: 16,
    bottom: 24,
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  fabText: { color: colors.text, fontWeight: "700" },
  modalOverlay: { flex: 1, backgroundColor: "#00000099", justifyContent: "flex-end" },
  modalCard: { backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: "85%" },
  modalTitle: { color: colors.text, fontSize: 18, fontWeight: "700", marginBottom: 16 },
  fieldLabel: { color: colors.textMuted, fontSize: 12, fontWeight: "700", marginBottom: 6, textTransform: "uppercase" },
  fieldInput: { backgroundColor: colors.surfaceAlt, borderRadius: 10, padding: 12, color: colors.text, fontSize: 14 },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 8 },
  modalCancel: { flex: 1, padding: 14, borderRadius: 12, alignItems: "center", backgroundColor: colors.surfaceAlt },
  modalCancelText: { color: colors.textMuted, fontWeight: "700" },
  modalSubmit: { flex: 1, padding: 14, borderRadius: 12, alignItems: "center", backgroundColor: colors.accent },
  modalSubmitText: { color: colors.text, fontWeight: "700" },
});
