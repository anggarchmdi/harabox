import api from '../lib/api'

import type {
  DashboardData,
  DashboardResponse,
} from '../types/dashboard'

export interface DashboardFilterParams {
  year?: number
  month?: number | 'all'
}

export const dashboardService = {
  async get(params?: DashboardFilterParams): Promise<DashboardData> {
    const searchParams = new URLSearchParams()
    if (params?.year) {
      searchParams.set('year', String(params.year))
    }
    if (params?.month !== undefined) {
      searchParams.set('month', String(params.month))
    }

    const queryString = searchParams.toString()
    const url = queryString ? `/admin/dashboard?${queryString}` : '/admin/dashboard'

    const response =
      await api.get<DashboardResponse>(url)

    return response.data.data
  },
}
