import { supabase } from './supabase'
import { dedupeEdgeRows } from '@/lib/graphModel'
import {
  BusinessObjectNodeRow,
  BusinessObjectEdgeRow,
  BusinessObjectFieldRow,
} from '@/types/supabase'

export async function getBusinessObjectNodes(): Promise<BusinessObjectNodeRow[]> {
  const { data, error } = await supabase
    .from('business_object_nodes')
    .select('*')
    .order('field_count', { ascending: false })

  if (error) throw error
  return (data || []) as BusinessObjectNodeRow[]
}

/** Small starting set — does not load the full nodes table. */
export async function getBusinessObjectNodesInitial(
  limit: number
): Promise<BusinessObjectNodeRow[]> {
  const capped = Math.max(1, Math.min(limit, 50))
  const { data, error } = await supabase
    .from('business_object_nodes')
    .select('*')
    .order('field_count', { ascending: false })
    .limit(capped)

  if (error) throw error
  return (data || []) as BusinessObjectNodeRow[]
}

export async function getBusinessObjectNodesByNames(
  names: string[]
): Promise<BusinessObjectNodeRow[]> {
  const unique = [...new Set(names)].filter(Boolean)
  if (!unique.length) return []

  const { data, error } = await supabase
    .from('business_object_nodes')
    .select('*')
    .in('business_object_name', unique)

  if (error) throw error
  return (data || []) as BusinessObjectNodeRow[]
}

export async function getBusinessObjectEdgesForObjects(
  objectNames: string[]
): Promise<BusinessObjectEdgeRow[]> {
  return getBusinessObjectEdgesTouching(objectNames)
}

/**
 * Edges where either endpoint is in `objectNames` (for progressive expansion
 * without pulling unrelated parts of the graph).
 */
export async function getBusinessObjectEdgesTouching(
  objectNames: string[]
): Promise<BusinessObjectEdgeRow[]> {
  const unique = [...new Set(objectNames)].filter(Boolean)
  if (!unique.length) return []

  const touching = (column: 'source' | 'target') =>
    fetchAllRows<BusinessObjectEdgeRow>((from, to) =>
      supabase
        .from('business_object_edges')
        .select('*')
        .in(column, unique)
        .order('source', { ascending: true })
        .order('target', { ascending: true })
        .range(from, to)
    )

  const [fromSource, fromTarget] = await Promise.all([touching('source'), touching('target')])
  return dedupeEdgeRows([...fromSource, ...fromTarget])
}

// Supabase returns at most this many rows per request, without saying it cut any off.
const PAGE_SIZE = 1000

/** Requests page after page until a short one. The query needs a fixed order. */
async function fetchAllRows<T>(
  fetchPage: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>
): Promise<T[]> {
  const rows: T[] = []

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await fetchPage(from, from + PAGE_SIZE - 1)
    if (error) throw error
    const page = (data || []) as T[]
    rows.push(...page)
    if (page.length < PAGE_SIZE) return rows
  }
}

export async function getBusinessObjectFields(
  businessObjectName: string
): Promise<BusinessObjectFieldRow[]> {
  return fetchAllRows<BusinessObjectFieldRow>((from, to) =>
    supabase
      .from('business_object_fields')
      .select('*')
      .eq('business_object_name', businessObjectName)
      .order('field', { ascending: true })
      .range(from, to)
  )
}

export async function searchBusinessObjects(
  searchTerm: string
): Promise<BusinessObjectNodeRow[]> {
  const { data, error } = await supabase
    .from('business_object_nodes')
    .select('*')
    .ilike('business_object_name', `%${searchTerm}%`)
    .order('field_count', { ascending: false })
    .limit(20)

  if (error) throw error
  return (data || []) as BusinessObjectNodeRow[]
}

export type FieldSearchRow = {
  business_object_name: string
  field: string
  report_field_type: string | null
  category: string | null
}

export async function searchFields(
  searchTerm: string,
  limit = 30
): Promise<FieldSearchRow[]> {
  const { data, error } = await supabase
    .from('business_object_fields')
    .select('business_object_name, field, report_field_type, category')
    .ilike('field', `%${searchTerm}%`)
    .order('field', { ascending: true })
    .limit(limit)

  if (error) throw error
  return (data || []) as FieldSearchRow[]
}