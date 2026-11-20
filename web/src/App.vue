<!-- 渲染购物对话、点选追问和样本商品卡，并管理前端会话状态。 -->
<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { createConversation, turn, type Platform, type Product, type Reply, type TurnInput } from './api'
import ProductVisual from './ProductVisual.vue'
import QuoteDialog from './QuoteDialog.vue'
import logo from '../../assets/logo.svg'

const platforms: Record<Platform, string> = { taobao: '淘宝', jd: '京东', pdd: '拼多多' }
const prompts = [
  { label: '通勤耳机', text: '想买一副 800 元以内的通勤降噪耳机' },
  { label: '挑台电脑', text: '我想买电脑' },
  { label: '买点零食', text: '50 元以内的零食' },
  { label: '索尼同款比价', text: '索尼 WH-CH720N 曜石黑' },
]
const currency = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })

const query = ref('')
const entries = ref<{ text: string; reply: Reply }[]>([])
const conversationId = ref<string | null>(null)
const pending = ref(false)
const error = ref('')
const selectedProduct = ref<Product | null>(null)
const quote = ref<InstanceType<typeof QuoteDialog> | null>(null)
const log = ref<HTMLElement | null>(null)
const inputField = ref<HTMLInputElement | null>(null)

async function submit(input: TurnInput, label: string) {
  const text = label.trim()
  if (!text || pending.value) return
  pending.value = true
  error.value = ''
  try {
    if (!conversationId.value) {
      conversationId.value = (await createConversation()).id
    }
    const reply = await turn(conversationId.value, input)
    entries.value.push({ text, reply })
    if ('text' in input) query.value = ''
    await nextTick()
    const recent = log.value?.querySelector<HTMLElement>('.assistant-turn:last-child h2')
    recent?.focus({ preventScroll: true })
    recent?.scrollIntoView({ block: 'nearest' })
  } catch (failure) {
    error.value = failure instanceof Error ? failure.message : '暂时无法连接，请稍后重试。'
  } finally {
    pending.value = false
  }
}

function sendText(value: string) {
  return submit({ text: value.trim() }, value)
}

function reset() {
  entries.value = []
  conversationId.value = null
  query.value = ''
  error.value = ''
  inputField.value?.focus()
}

async function showQuotes(product: Product) {
  selectedProduct.value = product
  await nextTick()
  quote.value?.show()
}
</script>

<template>
  <header class="topbar">
    <div class="brand"><img :src="logo" width="30" height="30" alt=""><strong>寻物</strong></div>
    <span class="sample-label">演示数据</span>
    <button type="button" class="outline-button reset" :disabled="pending || !entries.length" @click="reset">新建对话</button>
  </header>
  <main class="workspace">
    <section class="conversation" :class="{ started: entries.length }" aria-label="与寻物对话">
      <div class="conversation-wrap">
        <div v-if="!entries.length" class="welcome">
          <div class="welcome-mark"><img :src="logo" alt="" width="76" height="76"></div>
          <h1>今天想买点什么？</h1>
        </div>
        <div v-else id="search-content" ref="log" role="log" aria-label="对话记录" aria-live="polite">
          <template v-for="(entry, index) in entries" :key="index">
            <div class="user-turn">{{ entry.text }}</div>
            <div class="assistant-turn">
              <img class="assistant-avatar" :src="logo" alt="" width="30" height="30">
              <div class="assistant-content">
                <h2 tabindex="-1">{{ entry.reply.message }}</h2>
                <div v-if="entry.reply.question" class="reply-actions">
                  <button v-for="option in entry.reply.question.options" :key="option.id" type="button"
                    class="outline-button" :disabled="pending || index !== entries.length - 1"
                    @click="submit({ optionId: option.id }, option.label)">{{ option.label }}</button>
                </div>
                <div v-if="entry.reply.platforms.length" class="results-meta">
                  <span v-for="coverage in entry.reply.platforms" :key="coverage.platform">
                    {{ platforms[coverage.platform] }}{{ coverage.status === 'failed' ? ' · 检索失败' : ' · 样本' }}
                  </span>
                </div>
                <div v-if="entry.reply.products.length" class="product-grid">
                  <article v-for="product in entry.reply.products" :key="product.id" class="product-card">
                    <ProductVisual :product="product" />
                    <div class="card-content">
                      <h3>{{ product.name }}</h3>
                      <p class="spec">{{ product.spec }}</p>
                      <div v-if="product.evidence.feature" class="product-tags"><span>{{ product.evidence.feature }}</span></div>
                      <p class="reason"><strong>推荐理由</strong> {{ product.reason }}</p>
                      <div class="card-price">
                        <span class="price"><span>¥</span>{{ currency.format((product.offers.find(offer => offer.status === 'available')?.totalCents ?? 0) / 100) }}</span>
                        <button type="button" class="text-button" @click="showQuotes(product)">查看报价</button>
                      </div>
                    </div>
                  </article>
                </div>
              </div>
            </div>
          </template>
        </div>
        <div class="composer">
          <p v-if="error" class="folder-error" role="alert">{{ error }}</p>
          <p v-if="pending" class="sample-label" role="status">正在处理…</p>
          <form id="search-form" @submit.prevent="sendText(query)">
            <input id="query" ref="inputField" v-model="query" aria-label="输入购物需求"
              placeholder="说说你想买什么…" maxlength="160" autocomplete="off" required>
            <button class="send-button" type="submit" aria-label="发送" title="发送" :disabled="pending">↑</button>
          </form>
          <div v-if="!entries.length" class="suggestions" aria-label="试试这样问">
            <button v-for="prompt in prompts" :key="prompt.label" type="button" :disabled="pending"
              @click="sendText(prompt.text)">{{ prompt.label }} ↗</button>
          </div>
        </div>
      </div>
    </section>
  </main>
  <QuoteDialog v-if="selectedProduct" ref="quote" :product="selectedProduct" />
</template>

<style scoped>
.sample-label { color: var(--muted); font-size: 12px; }
.reset { margin-left: auto; }
.send-button { font-size: 24px; line-height: 1; }
.composer > p { margin: 0 0 7px; }
</style>
