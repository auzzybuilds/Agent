import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { createApiClient } from "../api/client";
import { ReportRecord, TaskRecord } from "../api/types";
import { useSettings } from "../context/SettingsContext";
import { colors } from "../theme/colors";

export default function ReportsScreen() {
  const { serverUrl } = useSettings();
  const api = createApiClient(serverUrl);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<TaskRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [generating, setGenerating] = useState(false);

  const load = useCallback(async () => {
    try {
      const [{ reports }, { tasks }] = await Promise.all([api.getReports(), api.getTasks("needs_approval")]);
      setReports(reports);
      setPendingApprovals(tasks);
    } catch {
      // handled by empty states
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [serverUrl]);

  useEffect(() => {
    load();
  }, [load]);

  const generate = async () => {
    setGenerating(true);
    try {
      await api.generateReport();
      await load();
    } finally {
      setGenerating(false);
    }
  };

  const approve = async (task: TaskRecord) => {
    await api.approveTask(task.agentId, task.id);
    load();
  };

  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.accent} />;

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.listContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.accent} />}
      data={reports}
      keyExtractor={(r) => r.id}
      ListHeaderComponent={
        <View>
          {pendingApprovals.length > 0 && (
            <View style={styles.approvalsSection}>
              <Text style={styles.sectionTitle}>Needs your approval ({pendingApprovals.length})</Text>
              {pendingApprovals.map((task) => (
                <View key={task.id} style={styles.approvalCard}>
                  <Text style={styles.approvalTitle}>{task.title}</Text>
                  <Text style={styles.approvalInput} numberOfLines={2}>{task.input}</Text>
                  <Pressable style={styles.approveButton} onPress={() => approve(task)}>
                    <Text style={styles.approveButtonText}>Approve &amp; Run</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>Progress Reports</Text>
            <Pressable style={styles.generateButton} onPress={generate} disabled={generating}>
              {generating ? <ActivityIndicator color={colors.text} size="small" /> : <Text style={styles.generateButtonText}>Generate</Text>}
            </Pressable>
          </View>
        </View>
      }
      renderItem={({ item }) => <ReportCard report={item} />}
      ListEmptyComponent={
        <Text style={styles.emptyText}>No reports yet. Tap "Generate" for a snapshot of everything so far.</Text>
      }
    />
  );
}

function ReportCard({ report }: { report: ReportRecord }) {
  return (
    <View style={styles.reportCard}>
      <Text style={styles.reportDate}>{new Date(report.createdAt).toLocaleString()}</Text>
      <Text style={styles.reportSummary}>{report.summary}</Text>
      {report.agentBreakdown
        .filter((a) => a.tasksCompleted + a.tasksPending + a.tasksFailed > 0)
        .map((a) => (
          <View key={a.agentId} style={styles.breakdownRow}>
            <Text style={styles.breakdownName}>{a.agentName}</Text>
            <Text style={styles.breakdownStats}>
              ✅ {a.tasksCompleted}  ⏳ {a.tasksPending}  ❌ {a.tasksFailed}
            </Text>
          </View>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  listContent: { padding: 16, paddingBottom: 60 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: "700" },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8, marginBottom: 12 },
  generateButton: { backgroundColor: colors.accent, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  generateButtonText: { color: colors.text, fontWeight: "700", fontSize: 13 },
  approvalsSection: { marginBottom: 20 },
  approvalCard: { backgroundColor: colors.warning + "18", borderWidth: 1, borderColor: colors.warning, borderRadius: 14, padding: 14, marginTop: 10 },
  approvalTitle: { color: colors.text, fontWeight: "700", fontSize: 14 },
  approvalInput: { color: colors.textMuted, fontSize: 13, marginTop: 4 },
  approveButton: { marginTop: 10, backgroundColor: colors.warning, borderRadius: 10, paddingVertical: 8, alignItems: "center" },
  approveButtonText: { color: "#1A1300", fontWeight: "700", fontSize: 13 },
  reportCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  reportDate: { color: colors.textMuted, fontSize: 12, marginBottom: 6 },
  reportSummary: { color: colors.text, fontSize: 14, lineHeight: 20, marginBottom: 10 },
  breakdownRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4, borderTopWidth: 1, borderTopColor: colors.border },
  breakdownName: { color: colors.text, fontSize: 13, fontWeight: "600" },
  breakdownStats: { color: colors.textMuted, fontSize: 13 },
  emptyText: { color: colors.textMuted, textAlign: "center", marginTop: 40, paddingHorizontal: 24, lineHeight: 20 },
});
