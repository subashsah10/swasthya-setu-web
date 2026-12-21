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
import { readPublicCache, savePublicCache } from '../lib/publicCache.js'

export function useSummary() {
  const cached = readPublicCache('summary')
  return useQuery({
    queryKey: ['summary'],
    queryFn: async () => {
      const data = await getSummary()
      savePublicCache('summary', data)
      return data
    },
    ...(cached ? { initialData: cached, initialDataUpdatedAt: 0 } : {}),
  })
}

export function useLocalities() {
  const cached = readPublicCache('localities')
  return useQuery({
    queryKey: ['localities'],
    queryFn: async () => {
      const data = await getLocalities()
      savePublicCache('localities', data)
      return data
    },
    ...(cached ? { initialData: cached, initialDataUpdatedAt: 0 } : {}),
  })
}

export function useAllTrends(weeks = 12) {
  return useQuery({
    queryKey: ['all-trends', { weeks }],
    queryFn: () => getAllTrends(weeks),
  })
}

export function useImpactFeed() {
  return useQuery({
    queryKey: ['impact-feed'],
    queryFn: () => getImpactFeed(),
  })
}

export function useRecommendations(campsAvailable = 3, enabled = true) {
  return useQuery({
    queryKey: ['recommendations', { campsAvailable }],
    queryFn: () => getRecommendations(campsAvailable),
    enabled,
  })
}

export function useResources() {
  return useQuery({
    queryKey: ['resources'],
    queryFn: () => getResources(),
  })
}

export function useCamps() {
  return useQuery({
    queryKey: ['camps'],
    queryFn: () => getCamps(),
  })
}
