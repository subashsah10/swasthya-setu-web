import { useQuery } from '@tanstack/react-query'
import {
  getAllTrends,
  getCamps,
  getImpactFeed,
  getLocalities,
  getRecommendations,
  getResources,
  getSummary,
} from '../api/v2.js'
import { DEFAULT_INCLUDE_DEMO } from '../config.js'
import { readPublicCache, savePublicCache } from '../lib/publicCache.js'

export function useSummary(includeDemo = DEFAULT_INCLUDE_DEMO) {
  const cached = readPublicCache('summary', includeDemo)
  return useQuery({
    queryKey: ['summary', { includeDemo }],
    queryFn: async () => {
      const data = await getSummary({ includeDemo })
      savePublicCache('summary', includeDemo, data)
      return data
    },
    ...(cached ? { initialData: cached, initialDataUpdatedAt: 0 } : {}),
  })
}

export function useLocalities(includeDemo = DEFAULT_INCLUDE_DEMO) {
  const cached = readPublicCache('localities', includeDemo)
  return useQuery({
    queryKey: ['localities', { includeDemo }],
    queryFn: async () => {
      const data = await getLocalities({ includeDemo })
      savePublicCache('localities', includeDemo, data)
      return data
    },
    ...(cached ? { initialData: cached, initialDataUpdatedAt: 0 } : {}),
  })
}

export function useAllTrends(weeks = 12, includeDemo = DEFAULT_INCLUDE_DEMO) {
  return useQuery({
    queryKey: ['all-trends', { weeks, includeDemo }],
    queryFn: () => getAllTrends(weeks, { includeDemo }),
  })
}

export function useImpactFeed(includeDemo = DEFAULT_INCLUDE_DEMO) {
  return useQuery({
    queryKey: ['impact-feed', { includeDemo }],
    queryFn: () => getImpactFeed({ includeDemo }),
  })
}

export function useRecommendations(campsAvailable = 3, includeDemo = DEFAULT_INCLUDE_DEMO, enabled = true) {
  return useQuery({
    queryKey: ['recommendations', { campsAvailable, includeDemo }],
    queryFn: () => getRecommendations(campsAvailable, { includeDemo }),
    enabled,
  })
}

export function useResources(includeDemo = DEFAULT_INCLUDE_DEMO) {
  return useQuery({
    queryKey: ['resources', { includeDemo }],
    queryFn: () => getResources({ includeDemo }),
  })
}

export function useCamps(includeDemo = DEFAULT_INCLUDE_DEMO) {
  return useQuery({
    queryKey: ['camps', { includeDemo }],
    queryFn: () => getCamps({ includeDemo }),
  })
}
