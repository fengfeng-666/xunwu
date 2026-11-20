// 定义前端使用的对话和报价类型，并封装创建会话与提交轮次的请求。
export type Platform = 'taobao' | 'jd' | 'pdd'

export interface Option {
  id: string
  label: string
}

export interface Offer {
  id: string
  platform: Platform
  sku: string
  itemPriceCents: number
  requiredFeeCents: number
  totalCents: number
  status: 'available' | 'restricted' | 'expired'
  terms: string
  checkedAt: string
  sales: string | null
  stars: number | null
  ratingCount: number | null
  purchaseUrl: string | null
}

export interface Product {
  id: string
  name: string
  brand: string
  model: string
  spec: string
  image: string | null
  evidence: Record<string, string>
  reason: string
  offers: Offer[]
}

export interface Reply {
  status: 'question' | 'recommendations' | 'no_results' | 'search_failed'
  dataSource: 'sample'
  question: { field: string; prompt: string; options: Option[] } | null
  products: Product[]
  platforms: { platform: Platform; status: 'searched' | 'failed' }[]
  message: string
}

export type TurnInput = { text: string } | { optionId: string }

async function post<Result>(path: string, body?: TurnInput): Promise<Result> {
  const response = await fetch(`/api/conversations${path}`, {
    method: 'POST',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) {
    const detail = response.status === 400 ? (await response.json().catch(() => null))?.detail : null
    throw new Error(detail ?? '暂时无法连接，请稍后重试。')
  }
  return response.json()
}

export function createConversation() {
  return post<{ id: string }>('')
}

export function turn(id: string, input: TurnInput) {
  return post<Reply>(`/${encodeURIComponent(id)}/turns`, input)
}
