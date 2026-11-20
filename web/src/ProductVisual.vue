<!-- 渲染商品样本图片，并在缺少图片时展示商品型号。 -->
<script setup lang="ts">
import { computed } from 'vue'
import type { Product } from './api'
import sony from '../../assets/sony.png'
import edifier from '../../assets/edifier.png'
import soundcore from '../../assets/soundcore.png'

const props = defineProps<{ product: Product }>()
const assets: Record<string, string> = {
  '/assets/sony.png': sony,
  '/assets/edifier.png': edifier,
  '/assets/soundcore.png': soundcore,
}
const image = computed(() => props.product.image ? assets[props.product.image] : undefined)
</script>

<template>
  <div class="product-visual" :class="{ neutral: !image }">
    <img v-if="image" :src="image" alt="">
    <span v-else class="product-model" aria-hidden="true">{{ product.model }}</span>
  </div>
</template>

<style scoped>
.product-model { padding: 6px; text-align: center; font-size: 12px; font-weight: 700; overflow-wrap: anywhere; }
</style>
