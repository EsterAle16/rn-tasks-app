import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { StatusBar } from "expo-status-bar";
import type { Task } from "./src/types";
import TaskItem from "./src/components/TaskItem";
import { listTasks, createTask, setCompleted, deleteTask } from "./src/api/tasks";

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);

  const titleValid = useMemo(() => title.trim().length >= 3, [title]);

  async function load() {
    setError(null);
    try {
      const data = await listTasks();
      setTasks(data);
    } catch (e: any) {
      setError("No se pudieron cargar las tareas. Verifica el servidor API.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onRefresh() {
    setRefreshing(true);
    try {
      const data = await listTasks();
      setTasks(data);
    } catch {
      setError("Error al actualizar la lista.");
    } finally {
      setRefreshing(false);
    }
  }

  async function onCreate() {
    if (!titleValid) return;
    setCreating(true);
    try {
      const t = await createTask(title.trim());
      setTasks(prev => [t, ...prev]); // aparece arriba
      setTitle("");
      setCreateOpen(false);
    } catch {
      Alert.alert("Error", "No se pudo crear la tarea.");
    } finally {
      setCreating(false);
    }
  }

  async function onToggle(task: Task) {
    // Optimista
    setTasks(prev => prev.map(t => (t.id === task.id ? { ...t, completed: !t.completed } : t)));
    try {
      await setCompleted(task.id, !task.completed);
    } catch {
      // rollback
      setTasks(prev => prev.map(t => (t.id === task.id ? { ...t, completed: task.completed } : t)));
      Alert.alert("Error", "No se pudo actualizar el estado.");
    }
  }

  async function onDelete(task: Task) {
    // Optimista
    const prev = tasks;
    setTasks(prev.filter(t => t.id !== task.id));
    try {
      await deleteTask(task.id);
    } catch {
      setTasks(prev); // rollback
      Alert.alert("Error", "No se pudo eliminar la tarea.");
    }
  }

  const renderItem = ({ item }: { item: Task }) => (
    <TaskItem task={item} onToggle={() => onToggle(item)} onDelete={() => onDelete(item)} />
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <Text style={styles.h1}>Mis tareas</Text>

      {error && <Text style={styles.error}>{error}</Text>}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" />
          <Text style={{ marginTop: 10 }}>Cargando...</Text>
        </View>
      ) : (
        <FlatList
          contentContainerStyle={{ padding: 16, gap: 12 }}
          data={tasks}
          keyExtractor={(t) => String(t.id)}
          renderItem={renderItem}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={<Text style={styles.empty}>No hay tareas por ahora. ¡Crea una! ✨</Text>}
        />
      )}

      {/* FAB */}
      <Pressable style={styles.fab} onPress={() => setCreateOpen(true)} accessibilityLabel="Agregar tarea">
        <Text style={styles.fabPlus}>＋</Text>
      </Pressable>

      {/* Modal Crear */}
      <Modal animationType="slide" transparent visible={createOpen} onRequestClose={() => setCreateOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Nueva tarea</Text>
            <TextInput
              placeholder="Título (mín. 3 caracteres)"
              value={title}
              onChangeText={setTitle}
              autoFocus
              style={[styles.input, !titleValid && title.length > 0 && styles.inputError]}
              onSubmitEditing={() => titleValid && onCreate()}
              returnKeyType="done"
            />
            {!titleValid && title.length > 0 && (
              <Text style={styles.helper}>El título debe tener al menos 3 caracteres.</Text>
            )}

            <View style={styles.modalRow}>
              <Pressable style={[styles.btn, styles.btnGhost]} onPress={() => setCreateOpen(false)}>
                <Text style={styles.btnGhostText}>Cancelar</Text>
              </Pressable>
              <Pressable
                style={[styles.btn, !titleValid || creating ? styles.btnDisabled : styles.btnPrimary]}
                disabled={!titleValid || creating}
                onPress={onCreate}
              >
                {creating ? <ActivityIndicator /> : <Text style={styles.btnPrimaryText}>Crear</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f3f4f6" },
  h1: { fontSize: 24, fontWeight: "700", paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  error: { color: "#b91c1c", backgroundColor: "#fee2e2", padding: 8, margin: 16, borderRadius: 8 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { textAlign: "center", color: "#6b7280", marginTop: 40 },

  fab: {
    position: "absolute",
    right: 20,
    bottom: 30,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#22c55e",
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 6
  },
  fabPlus: { color: "white", fontSize: 28, marginTop: -2 },

  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.25)",
    alignItems: "center",
    justifyContent: "center",
    padding: 16
  },
  modalCard: {
    width: "100%",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16
  },
  modalTitle: { fontSize: 18, fontWeight: "700", marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16
  },
  inputError: { borderColor: "#ef4444" },
  helper: { color: "#ef4444", marginTop: 6 },

  modalRow: {
    flexDirection: "row",
    gap: 12,
    justifyContent: "flex-end",
    marginTop: 14
  },
  btn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10
  },
  btnPrimary: { backgroundColor: "#0ea5e9" },
  btnPrimaryText: { color: "#fff", fontWeight: "700" },
  btnGhost: { backgroundColor: "#f3f4f6" },
  btnGhostText: { color: "#111827", fontWeight: "600" },
  btnDisabled: { backgroundColor: "#93c5fd" }
});
