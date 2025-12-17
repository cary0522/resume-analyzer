<script setup lang="ts">
import { Target, Plus, X, Download, Copy, Upload, Loader2, CheckCircle2, AlertCircle } from 'lucide-vue-next';
import { JobRequirement, CompatibilityResult } from '~/types';

const props = defineProps<{
  isMatching: boolean;
  isSyncing: boolean;
  result: CompatibilityResult | null;
  notionColumns: string[];
  hasNotionConfig: boolean;
}>();

const jobTitle = defineModel<string>('jobTitle', { required: true });
const jobSkills = defineModel<string[]>('jobSkills', { required: true });

const emit = defineEmits<{
  (e: 'match', jobReq: JobRequirement): void;
  (e: 'export'): void;
  (e: 'copy'): void;
  (e: 'sync-notion'): void;
}>();

const newSkill = ref('');

const addSkill = () => {
  const skill = newSkill.value.trim();
  if (skill && !jobSkills.value.includes(skill)) {
    jobSkills.value = [...jobSkills.value, skill];
    newSkill.value = '';
  }
};

const removeSkill = (skillToRemove: string) => {
  jobSkills.value = jobSkills.value.filter(s => s !== skillToRemove);
};

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    addSkill();
  }
};

const handleMatch = () => {
  if (jobTitle.value && jobSkills.value.length > 0) {
    emit('match', {
      title: jobTitle.value,
      requiredSkills: jobSkills.value
    });
  }
};

const canMatch = computed(() => {
  return jobTitle.value.trim() !== '' && jobSkills.value.length > 0;
});

const scoreColor = computed(() => {
  if (!props.result) return '';
  const score = props.result.score;
  if (score >= 80) return 'text-green-600';
  if (score >= 60) return 'text-yellow-600';
  return 'text-red-600';
});

const scoreBarWidth = computed(() => {
  return props.result ? `${props.result.score}%` : '0%';
});

const recommendationStyle = computed(() => {
  if (!props.result) return {};
  const rec = props.result.recommendation;
  if (rec.includes('錄用')) return { bg: 'bg-green-100', text: 'text-green-800', icon: CheckCircle2 };
  if (rec.includes('考慮')) return { bg: 'bg-yellow-100', text: 'text-yellow-800', icon: AlertCircle };
  return { bg: 'bg-red-100', text: 'text-red-800', icon: AlertCircle };
});
</script>

<template>
  <div class="card space-y-5">
    <h3 class="text-lg font-semibold text-slate-800 flex items-center gap-2">
      <Target :size="20" />
      職位適配度分析
    </h3>

    <!-- Job Title Input -->
    <div>
      <label class="block text-sm font-medium text-slate-700 mb-1">職位名稱</label>
      <input
        v-model="jobTitle"
        type="text"
        placeholder="例：前端工程師"
        class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
      />
    </div>

    <!-- Required Skills -->
    <div>
      <label class="block text-sm font-medium text-slate-700 mb-1">需求技能</label>
      <div class="flex gap-2 mb-2">
        <input
          v-model="newSkill"
          type="text"
          placeholder="輸入技能後按 Enter 新增"
          class="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
          @keydown="handleKeyDown"
        />
        <button
          type="button"
          class="btn btn-secondary"
          @click="addSkill"
        >
          <Plus :size="18" />
        </button>
      </div>
      <div class="flex flex-wrap gap-2">
        <span 
          v-for="skill in jobSkills" 
          :key="skill"
          class="skill-tag inline-flex items-center gap-1"
        >
          {{ skill }}
          <button 
            type="button"
            class="hover:text-red-600 transition-colors"
            @click="removeSkill(skill)"
          >
            <X :size="14" />
          </button>
        </span>
      </div>
    </div>

    <!-- Match Button -->
    <button
      type="button"
      class="btn btn-primary w-full"
      :disabled="!canMatch || props.isMatching"
      @click="handleMatch"
    >
      <Loader2 v-if="props.isMatching" :size="18" class="animate-spin" />
      <Target v-else :size="18" />
      {{ props.isMatching ? '分析中...' : '分析適配度' }}
    </button>

    <!-- Results -->
    <div v-if="props.result" class="space-y-4 pt-4 border-t border-slate-200">
      <!-- Score -->
      <div>
        <div class="flex items-center justify-between mb-2">
          <span class="text-sm font-medium text-slate-700">適配分數</span>
          <span class="text-2xl font-bold" :class="scoreColor">
            {{ props.result.score }}
          </span>
        </div>
        <div class="progress-bar">
          <div class="progress-bar-fill" :style="{ width: scoreBarWidth }"></div>
        </div>
      </div>

      <!-- Recommendation -->
      <div 
        class="p-3 rounded-lg flex items-start gap-2"
        :class="[recommendationStyle.bg]"
      >
        <component :is="recommendationStyle.icon" :size="20" :class="recommendationStyle.text" />
        <div :class="recommendationStyle.text">
          <div class="font-medium">{{ props.result.recommendation }}</div>
        </div>
      </div>

      <!-- Matching Skills -->
      <div v-if="props.result.matchingSkills.length > 0">
        <h4 class="text-sm font-medium text-slate-700 mb-2">✅ 符合的技能</h4>
        <div class="flex flex-wrap gap-1">
          <span 
            v-for="skill in props.result.matchingSkills" 
            :key="skill"
            class="skill-tag skill-tag-green"
          >
            {{ skill }}
          </span>
        </div>
      </div>

      <!-- Missing Skills -->
      <div v-if="props.result.missingSkills.length > 0">
        <h4 class="text-sm font-medium text-slate-700 mb-2">❌ 缺少的技能</h4>
        <div class="flex flex-wrap gap-1">
          <span 
            v-for="skill in props.result.missingSkills" 
            :key="skill"
            class="skill-tag skill-tag-red"
          >
            {{ skill }}
          </span>
        </div>
      </div>

      <!-- Reasoning -->
      <div>
        <h4 class="text-sm font-medium text-slate-700 mb-2">📝 詳細分析</h4>
        <p class="text-sm text-slate-600 leading-relaxed">{{ props.result.reasoning }}</p>
      </div>

      <!-- Export Actions -->
      <div class="pt-4 border-t border-slate-200 space-y-2">
        <div class="flex gap-2">
          <button
            type="button"
            class="btn btn-secondary flex-1"
            @click="emit('export')"
          >
            <Download :size="16" />
            匯出 CSV
          </button>
          <button
            type="button"
            class="btn btn-secondary flex-1"
            @click="emit('copy')"
          >
            <Copy :size="16" />
            複製
          </button>
        </div>
        <button
          type="button"
          class="btn w-full"
          :class="props.hasNotionConfig ? 'btn-primary' : 'btn-secondary'"
          :disabled="props.isSyncing"
          @click="emit('sync-notion')"
        >
          <Loader2 v-if="props.isSyncing" :size="16" class="animate-spin" />
          <Upload v-else :size="16" />
          {{ props.isSyncing ? '同步中...' : (props.hasNotionConfig ? '同步至 Notion' : '設定 Notion 連線') }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.space-y-5 > * + * {
  margin-top: 1.25rem;
}

.space-y-4 > * + * {
  margin-top: 1rem;
}

.space-y-2 > * + * {
  margin-top: 0.5rem;
}

.flex-1 {
  flex: 1;
}

.pt-4 {
  padding-top: 1rem;
}

.leading-relaxed {
  line-height: 1.625;
}
</style>
