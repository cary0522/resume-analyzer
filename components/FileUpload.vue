<script setup lang="ts">
import { Upload, FileText, Loader2 } from 'lucide-vue-next';

const props = defineProps<{
  isLoading: boolean;
  error: string | null;
}>();

const emit = defineEmits<{
  (e: 'file-select', file: File): void;
}>();

const isDragging = ref(false);
const fileInputRef = ref<HTMLInputElement | null>(null);

const handleDragOver = (e: DragEvent) => {
  e.preventDefault();
  isDragging.value = true;
};

const handleDragLeave = () => {
  isDragging.value = false;
};

const handleDrop = (e: DragEvent) => {
  e.preventDefault();
  isDragging.value = false;
  
  const files = e.dataTransfer?.files;
  if (files && files.length > 0) {
    const file = files[0];
    if (file.type === 'application/pdf') {
      emit('file-select', file);
    }
  }
};

const handleFileChange = (e: Event) => {
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  if (file) {
    emit('file-select', file);
  }
};

const openFilePicker = () => {
  fileInputRef.value?.click();
};
</script>

<template>
  <div
    class="card border-2 border-dashed transition-all duration-300 cursor-pointer"
    :class="[
      isDragging 
        ? 'border-brand-400 bg-brand-50' 
        : 'border-slate-300 hover:border-brand-400 hover:bg-slate-50',
      props.isLoading ? 'pointer-events-none opacity-70' : ''
    ]"
    @dragover="handleDragOver"
    @dragleave="handleDragLeave"
    @drop="handleDrop"
    @click="openFilePicker"
  >
    <input
      ref="fileInputRef"
      type="file"
      accept=".pdf"
      class="hidden"
      @change="handleFileChange"
    />
    
    <div class="flex flex-col items-center justify-center py-12 text-center">
      <div 
        class="w-16 h-16 rounded-full flex items-center justify-center mb-4"
        :class="isDragging ? 'bg-brand-100' : 'bg-slate-100'"
      >
        <Loader2 v-if="props.isLoading" class="w-8 h-8 text-brand-600 animate-spin" />
        <Upload v-else-if="isDragging" class="w-8 h-8 text-brand-600" />
        <FileText v-else class="w-8 h-8 text-slate-400" />
      </div>
      
      <h3 class="text-lg font-semibold text-slate-800 mb-2">
        {{ props.isLoading ? 'AI 正在分析履歷...' : '上傳履歷 PDF' }}
      </h3>
      
      <p class="text-slate-500 text-sm">
        {{ props.isLoading 
          ? '這可能需要幾秒鐘，請稍候' 
          : '拖放檔案到此處，或點擊選擇檔案' }}
      </p>
      
      <p v-if="props.error" class="mt-4 text-red-600 text-sm">
        {{ props.error }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.pointer-events-none {
  pointer-events: none;
}

.bg-brand-50 {
  background-color: #f0f9ff;
}

.bg-brand-100 {
  background-color: #e0f2fe;
}

.w-16 {
  width: 4rem;
}

.h-16 {
  height: 4rem;
}

.w-8 {
  width: 2rem;
}

.h-8 {
  height: 2rem;
}

.py-12 {
  padding-top: 3rem;
  padding-bottom: 3rem;
}
</style>
