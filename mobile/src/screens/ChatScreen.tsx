import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { createApiClient } from "../api/client";
import { MessageRecord } from "../api/types";
import { useLiveEvents } from "../api/useLiveEvents";
import { useSettings } from "../context/SettingsContext";
import { colors } from "../theme/colors";

export default function ChatScreen() {
  const { serverUrl } = useSettings();
  const api = createApiClient(serverUrl);
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<FlatList>(null);

  const loadMessages = useCallback(async () => {
    try {
      const { messages } = await api.getMessages();
      setMessages(messages);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach Jarvis backend");
    }
  }, [serverUrl]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useLiveEvents(serverUrl, (event) => {
    if (event.type === "message.created") {
      setMessages((prev) => {
        const msg = event.message as MessageRecord;
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
    }
  });

  const send = async () => {
    const text = input.trim();
    if (!text || sending) return;
    setInput("");
    setSending(true);
    setError(null);
    try {
      await api.sendMessage(text);
      await loadMessages();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={90}
    >
      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.errorHint}>Check the Settings tab and confirm the server address.</Text>
        </View>
      )}

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.listContent}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        renderItem={({ item }) => <MessageBubble message={item} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Hey, I'm Jarvis.</Text>
            <Text style={styles.emptySubtitle}>
              Tell me what you need — I'll route it to the right agent (Marketing, Financial, Social, Ops) and keep
              you posted.
            </Text>
          </View>
        }
      />

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Ask Jarvis anything about the business..."
          placeholderTextColor={colors.textMuted}
          value={input}
          onChangeText={setInput}
          onSubmitEditing={send}
          returnKeyType="send"
          multiline
        />
        <Pressable style={styles.sendButton} onPress={send} disabled={sending}>
          {sending ? <ActivityIndicator color={colors.text} /> : <Text style={styles.sendButtonText}>Send</Text>}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function MessageBubble({ message }: { message: MessageRecord }) {
  const isUser = message.role === "user";
  return (
    <View style={[styles.bubbleRow, isUser ? styles.bubbleRowUser : styles.bubbleRowAgent]}>
      <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAgent]}>
        {!isUser && message.agentId && <Text style={styles.agentLabel}>{message.agentId.replace("agent-", "")}</Text>}
        <Text style={styles.bubbleText}>{message.content}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  listContent: { padding: 16, flexGrow: 1 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32, paddingTop: 80 },
  emptyTitle: { color: colors.text, fontSize: 24, fontWeight: "700", marginBottom: 8 },
  emptySubtitle: { color: colors.textMuted, fontSize: 15, textAlign: "center", lineHeight: 22 },
  bubbleRow: { marginBottom: 12, flexDirection: "row" },
  bubbleRowUser: { justifyContent: "flex-end" },
  bubbleRowAgent: { justifyContent: "flex-start" },
  bubble: { maxWidth: "82%", borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14 },
  bubbleUser: { backgroundColor: colors.accent, borderBottomRightRadius: 4 },
  bubbleAgent: { backgroundColor: colors.surfaceAlt, borderBottomLeftRadius: 4 },
  agentLabel: { color: colors.accent, fontSize: 11, fontWeight: "700", marginBottom: 4, textTransform: "uppercase" },
  bubbleText: { color: colors.text, fontSize: 15, lineHeight: 20 },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: 12,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    color: colors.text,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxHeight: 120,
    fontSize: 15,
  },
  sendButton: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonText: { color: colors.text, fontWeight: "700" },
  errorBanner: { backgroundColor: colors.danger + "22", padding: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  errorText: { color: colors.danger, fontWeight: "700", fontSize: 13 },
  errorHint: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
});
