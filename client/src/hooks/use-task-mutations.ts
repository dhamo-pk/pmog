import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useTaskStore } from '@/stores/task-store';
import type { Task, ProjectMode } from '@/types';

export function useCreateTask(sheetId: string | undefined, mode: ProjectMode = 'google') {
  const queryClient = useQueryClient();
  const addTask = useTaskStore((s) => s.addTask);

  return useMutation({
    mutationFn: (task: Partial<Task>) =>
      mode === 'local'
        ? api.local.createTask(sheetId!, task)
        : api.sheets.createTask(sheetId!, task),
    onSuccess: (newTask) => {
      addTask(newTask);
      queryClient.invalidateQueries({ queryKey: ['tasks', sheetId, mode] });
    },
  });
}

export function useUpdateTask(sheetId: string | undefined, mode: ProjectMode = 'google') {
  const queryClient = useQueryClient();
  const updateTask = useTaskStore((s) => s.updateTask);

  return useMutation({
    mutationFn: ({ taskId, updates }: { taskId: string; updates: Partial<Task> }) =>
      mode === 'local'
        ? api.local.updateTask(sheetId!, taskId, updates)
        : api.sheets.updateTask(sheetId!, taskId, updates),
    onMutate: ({ taskId, updates }) => {
      updateTask(taskId, updates);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', sheetId, mode] });
    },
  });
}

export function useDeleteTask(sheetId: string | undefined, mode: ProjectMode = 'google') {
  const queryClient = useQueryClient();
  const removeTask = useTaskStore((s) => s.removeTask);

  return useMutation({
    mutationFn: (taskId: string) =>
      mode === 'local'
        ? api.local.deleteTask(sheetId!, taskId)
        : api.sheets.deleteTask(sheetId!, taskId),
    onMutate: (taskId) => {
      removeTask(taskId);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', sheetId, mode] });
    },
  });
}

export function useMoveTask(sheetId: string | undefined, mode: ProjectMode = 'google') {
  const queryClient = useQueryClient();
  const moveTask = useTaskStore((s) => s.moveTask);

  return useMutation({
    mutationFn: ({ taskId, newStatus }: { taskId: string; newStatus: string }) =>
      mode === 'local'
        ? api.local.updateTask(sheetId!, taskId, { status: newStatus })
        : api.sheets.updateTask(sheetId!, taskId, { status: newStatus }),
    onMutate: ({ taskId, newStatus }) => {
      moveTask(taskId, newStatus);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', sheetId, mode] });
    },
  });
}
