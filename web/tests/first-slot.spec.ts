// 验证首档期的浏览器购物流程、报价状态以及对话接口的输入和筛选规则。
import { expect, test, type APIRequestContext } from '@playwright/test'

async function newConversation(request: APIRequestContext) {
  const response = await request.post('/api/conversations')
  expect(response.status()).toBe(201)
  const { id } = await response.json()
  expect(id).toMatch(/^[a-f0-9-]{36}$/)
  return `/api/conversations/${id}/turns`
}

test('电脑需求点选后返回符合预算的商品', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('演示数据')).toBeVisible()
  await page.getByRole('button', { name: /挑台电脑/ }).click()
  await page.getByRole('button', { name: '笔记本', exact: true }).click()
  await page.getByRole('button', { name: '5,000 元以内', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Note 14 轻薄笔记本' })).toBeVisible()
  await expect(page.locator('.product-card')).toHaveCount(1)
})

test('手机报价详情合并同规格，只允许复制可用报价', async ({ context, page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  await page.getByRole('textbox', { name: '输入购物需求' }).fill('索尼 WH-CH720N 曜石黑')
  await page.getByRole('button', { name: '发送' }).click()
  await expect(page.locator('.product-card')).toHaveCount(1)
  await expect(page.locator('.product-card .price')).toHaveText('¥599')
  await page.getByRole('button', { name: '查看报价' }).click()
  const quotes = page.getByRole('dialog', { name: '平台报价' })
  await expect(quotes.getByRole('button', { name: '条件未核验' })).toBeDisabled()
  await expect(quotes.getByRole('button', { name: '链接已失效' })).toBeDisabled()
  await expect(quotes.getByRole('button', { name: '复制样本链接' })).toHaveCount(2)
  const jdQuote = quotes.locator('.quote-row').filter({ hasText: 'demo-jd-720-b' })
  await expect(jdQuote).toContainText('必付费用 ¥4')
  await jdQuote.getByRole('button', { name: '复制样本链接' }).click()
  await expect(quotes.getByRole('status')).toHaveText('已复制样本链接')
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('https://example.com/xunwu/jd/sony-black-jd')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})

test('Web API 校验输入和过期选项，保留已确认条件', async ({ request }) => {
  const path = await newConversation(request)
  const invalid = await request.post(path, { data: { text: '电脑', optionId: 'format:laptop' } })
  expect(invalid.status()).toBe(400)
  expect(invalid.headers()['content-type']).toContain('application/problem+json')
  expect((await request.post(path, { data: { text: 5000 } })).status()).toBe(400)
  const first = await request.post(path, { data: { text: '我想买 5000 元以内的电脑' } })
  expect(first.status()).toBe(200)
  expect(await first.json()).toMatchObject({
    status: 'question', dataSource: 'sample', question: { field: 'format' },
    criteria: { category: 'computer', budgetCents: 500000 }, products: [], platforms: [],
  })
  const second = await request.post(path, { data: { optionId: 'format:laptop' } })
  expect(await second.json()).toMatchObject({
    status: 'recommendations', question: null, criteria: { format: 'laptop', budgetCents: 500000 },
  })
  expect((await request.post(path, { data: { optionId: 'format:laptop' } })).status()).toBe(400)
  const unknown = await request.post('/api/conversations/00000000-0000-0000-0000-000000000000/turns', { data: { text: '耳机' } })
  expect(unknown.status()).toBe(404)
})

test('不同规格单独成卡，预算采用含必付费用的可用报价', async ({ request }) => {
  const path = await newConversation(request)
  const result = await request.post(path, { data: { text: '索尼 WH-CH720N' } })
  const variants = (await result.json()).products
  expect(variants.map((product: { spec: string }) => product.spec)).toEqual(['曜石黑', '天空蓝'])
  const tooLow = await request.post(path, { data: { text: '预算 597 元' } })
  expect(await tooLow.json()).toMatchObject({
    status: 'no_results', criteria: { model: 'WH-CH720N', budgetCents: 59700 }, products: [],
  })
  const enough = await request.post(path, { data: { text: '预算 599 元' } })
  const response = await enough.json()
  expect(response.products).toHaveLength(1)
  expect(response.products[0].offers.filter((offer: { status: string }) => offer.status === 'available'))
    .toMatchObject([{ totalCents: 59900, itemPriceCents: 59500, requiredFeeCents: 400 }])
  const unsupported = await request.post(path, { data: { text: '换成绿色' } })
  expect(await unsupported.json()).toMatchObject({ status: 'no_results', products: [] })
})

test('样本检索上限为三件，选填条件可跳过', async ({ request }) => {
  const path = await newConversation(request)
  const first = await request.post(path, { data: { text: '耳机' } })
  expect(await first.json()).toMatchObject({ question: { field: 'format' } })
  const second = await request.post(path, { data: { optionId: 'format:any' } })
  expect(await second.json()).toMatchObject({ question: { field: 'budget' } })
  const third = await request.post(path, { data: { optionId: 'budget:any' } })
  const result = await third.json()
  expect(result.criteria).toMatchObject({ format: 'any', budgetCents: null, budgetUnlimited: true })
  expect(result.products).toHaveLength(3)
})
