import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getGroomers, getPublicReviews, getServices, uploadImage } from './endpoints';

export const keys = {
  services: ['services'],
  groomers: ['groomers'],
  groomer: (id) => ['groomers', String(id)],
  portfolio: (id) => ['portfolio', String(id)],
  publicReviews: ['reviews', 'public'],
  slots: (date, serviceId, groomerId) => ['slots', date, String(serviceId), groomerId ? String(groomerId) : 'any'],
  notifications: ['notifications'],
  pets: ['pets'],
  myAppointments: ['appointments', 'mine'],
  myReviews: ['reviews', 'mine'],
};

// Public lists. With an admin token the backend also returns inactive rows, so the
// public pages filter them out themselves.
export const useServices = () => useQuery({ queryKey: keys.services, queryFn: getServices });
export const useGroomers = () => useQuery({ queryKey: keys.groomers, queryFn: getGroomers });
export const usePublicReviews = () => useQuery({ queryKey: keys.publicReviews, queryFn: getPublicReviews });

export const isActive = (row) => row.isActive !== false;

/** useMutation that refreshes the given query keys after success. */
export function useApiMutation(mutationFn, { invalidate = [], onSuccess } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async (data, variables) => {
      await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      onSuccess?.(data, variables);
    },
  });
}

/**
 * Entities are saved first and photos are uploaded second (that is how the API works).
 * When only the upload fails the entity is still saved, so the caller reports a partial result.
 */
export async function saveWithPhoto(save, { category, file, idOf = (result) => result?.id }) {
  const result = await save();
  if (!file) return { result, photoError: null };
  try {
    await uploadImage(category, idOf(result), file);
    return { result, photoError: null };
  } catch (error) {
    return { result, photoError: error };
  }
}
