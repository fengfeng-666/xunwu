<!-- 展示平台报价和交易条件，并为可用报价提供复制样本链接的入口。 -->
<script setup lang="ts">
import { ref } from 'vue'
import type { Offer, Product } from './api'
import ProductVisual from './ProductVisual.vue'

defineProps<{ product: Product }>()

const platformNames = { taobao: '淘宝', jd: '京东', pdd: '拼多多' }
const copyLabels = { available: '复制样本链接', restricted: '条件未核验', expired: '链接已失效' }
const currency = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
const date = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'short' })
const dialog = ref<HTMLDialogElement | null>(null)
const message = ref('')
const manualUrl = ref('')

defineExpose({
  show() {
    message.value = ''
    manualUrl.value = ''
    dialog.value?.showModal()
  },
})

async function copy(offer: Offer) {
  if (offer.status !== 'available' || !offer.purchaseUrl) return
  try {
    await navigator.clipboard.writeText(offer.purchaseUrl)
    manualUrl.value = ''
    message.value = '已复制样本链接'
  } catch {
    manualUrl.value = offer.purchaseUrl
    message.value = '请手动复制样本链接'
  }
}

function selectUrl(event: FocusEvent) {
  if (event.currentTarget instanceof HTMLInputElement) event.currentTarget.select()
}
</script>

<template>
  <dialog id="dialog" ref="dialog" aria-labelledby="quote-title">
    <div class="dialog-head">
      <h2 id="quote-title">平台报价</h2>
      <form method="dialog"><button class="close-button" aria-label="关闭报价">×</button></form>
    </div>
    <div class="dialog-body">
      <div class="detail-intro">
        <ProductVisual :product="product" />
        <div><h3>{{ product.name }}</h3><p class="spec">{{ product.spec }}</p></div>
      </div>
      <div class="quote-heading"><h3>样本报价</h3><small>金额已计必付费用</small></div>
      <div class="quotes">
        <div v-for="offer in product.offers" :key="offer.id" class="quote-row">
          <div>
            <span :class="['platform', offer.platform]"><i>{{ platformNames[offer.platform].charAt(0) }}</i>{{ platformNames[offer.platform] }}</span>
            <strong>¥{{ currency.format(offer.totalCents / 100) }}</strong>
            <p class="quote-spec">{{ product.spec }} · {{ offer.sku }}</p>
            <p class="quote-meta">{{ offer.terms }} · 必付费用 ¥{{ currency.format(offer.requiredFeeCents / 100) }}</p>
            <p class="quote-meta">销量 {{ offer.sales ?? '暂无数据' }} · 星级 {{ offer.stars ?? '暂无数据' }} · 评分人数 {{ offer.ratingCount ?? '暂无数据' }}</p>
            <p class="quote-meta">样本核验时间 {{ date.format(new Date(offer.checkedAt)) }}</p>
          </div>
          <button type="button" class="outline-button" :disabled="offer.status !== 'available' || !offer.purchaseUrl"
            @click="copy(offer)">{{ copyLabels[offer.status] }}</button>
        </div>
      </div>
      <p v-if="message" class="dialog-note" role="status">{{ message }}</p>
      <input v-if="manualUrl" class="copy-field" aria-label="样本链接" :value="manualUrl" readonly @focus="selectUrl">
    </div>
  </dialog>
</template>
