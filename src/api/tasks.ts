import { api } from "./client";
import type { Task } from "../types";

export async function listTasks(): Promise<Task[]> {
  // Trae todo y ordena en el cliente por createdAt DESC para que sea consistente
  const { data } = await api.get<Task[]>("/tasks");
  return [...data].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function createTask(title: string): Promise<Task> {
  const payload = { title, completed: false, createdAt: new Date().toISOString() };
  const { data } = await api.post<Task>("/tasks", payload);
  return data;
}

export async function setCompleted(id: number, completed: boolean): Promise<Task> {
  const { data } = await api.patch<Task>(`/tasks/${id}`, { completed });
  return data;
}

export async function deleteTask(id: number): Promise<void> {
  await api.delete(`/tasks/${id}`);
}
