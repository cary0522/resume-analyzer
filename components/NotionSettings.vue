<script setup lang="ts">
import { X, Database, Key, ExternalLink } from 'lucide-vue-next';
import { NotionConfig } from '~/types';

const props = defineProps<{
  isOpen: boolean;
  config: NotionConfig;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'save', config: NotionConfig): void;
}>();

const localConfig = ref<NotionConfig>({ ...props.config });

watch(() => props.config, (newConfig) => {
  localConfig.value = { ...newConfig };
}, { deep: true });

watch(() => props.isOpen, (isOpen) => {
  if (isOpen) {
    localConfig.value = { ...props.config };
  }
});

const handleSave = () => {
  emit('save', { ...localConfig.value });
  emit('close');
};

const handleOverlayClick = (e: MouseEvent) => {
  if (e.target === e.currentTarget) {
    emit('close');
  }
};
</script>

<template>
  <Teleport to="body">
    <div 
      v-if="props.isOpen"
      class="modal-overlay"
      @click="handleOverlayClick"
    >
      <div class="modal-content p-6">
        <!-- Header -->
        <div class="flex items-center justify-between mb-6">
          <h2 class="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Database :size="24" />
            Notion 連線設定
          </h2>
          <button
            type="button"
            class="p-1 text-slate-400 hover:text-slate-600 transition-colors"
            @click="emit('close')"
          >
            <X :size="24" />
          </button>
        </div>

        <!-- Form -->
        <form @submit.prevent="handleSave" class="space-y-4">
          <!-- API Key -->
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">
              <Key :size="14" class="inline mr-1" />
              Notion API Key
            </label>
            <input
              v-model="localConfig.apiKey"
              type="password"
              placeholder="secret_xxxxx..."
              class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
            <p class="text-xs text-slate-500 mt-1">
              請至 
              <a 
                href="https://www.notion.so/my-integrations" 
                target="_blank" 
                class="text-brand-600 hover:underline inline-flex items-center gap-0.5"
              >
                Notion Integrations
                <ExternalLink :size="12" />
              </a>
              建立整合並取得 API Key
            </p>
          </div>

          <!-- Database ID -->
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-1">
              <Database :size="14" class="inline mr-1" />
              Database ID
            </label>
            <input
              v-model="localConfig.databaseId"
              type="text"
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
            />
            <p class="text-xs text-slate-500 mt-1">
              從 Notion 資料庫 URL 中取得，格式為 notion.so/[workspace]/[database_id]?v=...
            </p>
          </div>

          <!-- Use Proxy Toggle: Removed as backend handles calls now, but kept in config interface if needed for future options, hidden for now -->

          <!-- Required Columns Info -->
          <div class="bg-slate-50 rounded-lg p-4">
            <h4 class="text-sm font-medium text-slate-700 mb-2">📋 必要的資料庫欄位</h4>
            <p class="text-xs text-slate-500 mb-2">
              請確保您的 Notion 資料庫包含以下欄位（名稱需完全相同）：
            </p>
            <ul class="text-xs text-slate-600 space-y-1">
              <li>• <strong>候選人姓名</strong> (Title)</li>
              <li>• <strong>應徵職位</strong> (Text)</li>
              <li>• <strong>適配分數</strong> (Number)</li>
              <li>• <strong>AI建議</strong> (Text)</li>
              <li>• <strong>匹配技能</strong> (Text)</li>
              <li>• <strong>欠缺技能</strong> (Text)</li>
              <li>• <strong>綜合評價</strong> (Text)</li>
            </ul>
          </div>

          <!-- Buttons -->
          <div class="flex gap-3 pt-2">
            <button
              type="button"
              class="btn btn-secondary flex-1"
              @click="emit('close')"
            >
              取消
            </button>
            <button
              type="submit"
              class="btn btn-primary flex-1"
            >
              儲存設定
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.space-y-4 > * + * {
  margin-top: 1rem;
}

.space-y-1 > * + * {
  margin-top: 0.25rem;
}

.flex-1 {
  flex: 1;
}

.pt-2 {
  padding-top: 0.5rem;
}

.gap-0\.5 {
  gap: 0.125rem;
}

.w-4 {
  width: 1rem;
}

.h-4 {
  height: 1rem;
}
</style>
