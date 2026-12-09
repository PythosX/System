import { useQuery, useQueryClient } from '@tanstack/react-query';
import { dataService } from '@/services/dataService';
import { useAuth } from '@/hooks/useAuth';

export function useSystemQueries() {
  const { userId, isDemo } = useAuth();
  const queryClient = useQueryClient();
  const enabled = Boolean(userId);

  const profileQuery = useQuery({
    queryKey: ['profile', userId, isDemo],
    queryFn: () => dataService.getProfile(userId!, isDemo),
    enabled,
  });

  const tasksQuery = useQuery({
    queryKey: ['tasks', userId, isDemo],
    queryFn: () => dataService.getTasks(userId!, isDemo),
    enabled,
  });

  const goalsQuery = useQuery({
    queryKey: ['goals', userId, isDemo],
    queryFn: () => dataService.getGoals(userId!, isDemo),
    enabled,
  });

  const remindersQuery = useQuery({
    queryKey: ['reminders', userId, isDemo],
    queryFn: () => dataService.getReminders(userId!, isDemo),
    enabled,
  });

  const notesQuery = useQuery({
    queryKey: ['notes', userId, isDemo],
    queryFn: () => dataService.getNotes(userId!, isDemo),
    enabled,
  });

  const examQuery = useQuery({
    queryKey: ['exam', userId, isDemo],
    queryFn: () => dataService.getExamData(userId!, isDemo),
    enabled,
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['profile'] });
    queryClient.invalidateQueries({ queryKey: ['tasks'] });
    queryClient.invalidateQueries({ queryKey: ['goals'] });
    queryClient.invalidateQueries({ queryKey: ['reminders'] });
    queryClient.invalidateQueries({ queryKey: ['notes'] });
    queryClient.invalidateQueries({ queryKey: ['exam'] });
  };

  return {
    profileQuery,
    tasksQuery,
    goalsQuery,
    remindersQuery,
    notesQuery,
    examQuery,
    invalidateAll,
  };
}
