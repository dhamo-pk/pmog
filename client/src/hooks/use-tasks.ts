import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useTaskStore } from '@/stores/task-store';
import { useEffect } from 'react';
import type { ProjectMode } from '@/types';

export function useTasks(sheetId: string | undefined, mode: ProjectMode = 'google') {
  const setTasks = useTaskStore((s) => s.setTasks);

  const query = useQuery({
    queryKey: ['tasks', sheetId, mode],
    queryFn: () =>
      mode === 'local'
        ? api.local.getTasks(sheetId!)
        : api.sheets.getTasks(sheetId!),
    enabled: !!sheetId,
    refetchInterval: 4000,
  });

  useEffect(() => {
    if (query.data) {
      setTasks(query.data);
    }
  }, [query.data, setTasks]);

  return query;
}
