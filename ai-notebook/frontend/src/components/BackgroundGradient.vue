<template>
  <div class="background-gradient-container" :class="className">
    <div 
      class="background-gradient" 
      :style="{
        backgroundSize: containerSize,
        backgroundPosition: backgroundPosition,
        opacity: opacity
      }"
    ></div>
    <div class="content">
      <slot></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue';

const props = defineProps({
  className: {
    type: String,
    default: ''
  },
  containerClassName: {
    type: String,
    default: ''
  },
  animate: {
    type: Boolean,
    default: true
  },
  size: {
    type: Number,
    default: 500
  },
  blurSize: {
    type: Number,
    default: 100
  },
  borderRadius: {
    type: String,
    default: '1rem'
  },
  opacity: {
    type: Number,
    default: 0.5
  }
});

const containerSize = computed(() => {
  return props.animate ? '400% 400%' : '100% 100%';
});

const backgroundPosition = ref('0% 0%');
let animationFrameId = ref<number | null>(null);

const handleMouseMove = (e: MouseEvent) => {
  if (!props.animate) return;
  
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width;
  const y = (e.clientY - rect.top) / rect.height;
  
  backgroundPosition.value = `${x * 100}% ${y * 100}%`;
};

const animateGradient = () => {
  if (!props.animate) return;
  
  const time = Date.now() / 10000;
  const x = (Math.cos(time) + 1) / 2 * 100;
  const y = (Math.sin(time) + 1) / 2 * 100;
  
  backgroundPosition.value = `${x}% ${y}%`;
  
  animationFrameId.value = requestAnimationFrame(animateGradient);
};

onMounted(() => {
  if (props.animate) {
    animationFrameId.value = requestAnimationFrame(animateGradient);
  }
});

onUnmounted(() => {
  if (animationFrameId.value !== null) {
    cancelAnimationFrame(animationFrameId.value);
  }
});
</script>

<style scoped>
.background-gradient-container {
  position: relative;
  overflow: hidden;
  border-radius: v-bind('props.borderRadius');
  z-index: 0;
}

.background-gradient {
  position: absolute;
  inset: -1px;
  z-index: -1;
  background-image: radial-gradient(circle farthest-side at 0% 100%, #00ccb1, transparent),
                   radial-gradient(circle farthest-side at 100% 0%, #7b61ff, transparent),
                   radial-gradient(circle farthest-side at 100% 100%, #ffc414, transparent),
                   radial-gradient(circle farthest-side at 0% 0%, #1ca0fb, #141316);
  filter: blur(v-bind('props.blurSize') + 'px');
  transition: background-position 0.3s ease;
}

.content {
  position: relative;
  z-index: 1;
}
</style>