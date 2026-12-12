import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type Photo } from './api'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60_000, refetchOnWindowFocus: false, retry: 1 },
  },
})

const keys = {
  plans: ['plans'] as const,
  styles: ['styles'] as const,
  photos: ['photos'] as const,
  image: (id: number) => ['photo-image', id] as const,
}

export function usePlans() {
  return useQuery({ queryKey: keys.plans, queryFn: api.plans, staleTime: 5 * 60_000 })
}

// The style catalog only changes with a deploy.
export function useStyles(enabled = true) {
  return useQuery({ queryKey: keys.styles, queryFn: api.styles, staleTime: Infinity, enabled })
}

export function usePhotos(enabled = true) {
  return useQuery({ queryKey: keys.photos, queryFn: async () => (await api.photos()).photos, enabled })
}

// A photo never changes once made, so its image is fetched once and kept as an object URL.
export function usePhotoImage(id: number) {
  return useQuery({
    queryKey: keys.image(id),
    queryFn: async () => URL.createObjectURL(await api.photoBlob(id)),
    staleTime: Infinity,
    gcTime: Infinity,
  })
}

export function useAddPhotos() {
  const qc = useQueryClient()
  return (made: Photo[]) => qc.setQueryData<Photo[]>(keys.photos, (cur) => (cur ? [...made, ...cur] : cur))
}

export function useDeletePhoto() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.deletePhoto(id),
    onSuccess: (_, id) => {
      qc.setQueryData<Photo[]>(keys.photos, (cur) => cur?.filter((p) => p.id !== id))
      const url = qc.getQueryData<string>(keys.image(id))
      if (url) URL.revokeObjectURL(url)
      qc.removeQueries({ queryKey: keys.image(id) })
    },
  })
}
