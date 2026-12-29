import { useMutation, useQueryClient } from '@tanstack/react-query';
import { aiService } from '../services';
import { queryKeys } from './query';

/**
 * Mutation hook for generating a report with the AI Report Generator.
 * Invalidates the reports list after generation.
 */
export function useReportGenerator() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ type, period, context }) =>
      aiService.generateReport({
        type,
        period: { label: period || 'This Week' },
        context: context || {},
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.reports });
    },
  });
}