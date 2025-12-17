<script setup lang="ts">
import { User, Briefcase, Calendar, Award } from 'lucide-vue-next';
import { ResumeAnalysis } from '~/types';

const props = defineProps<{
  data: ResumeAnalysis;
}>();
</script>

<template>
  <div class="card space-y-6">
    <!-- Candidate Header -->
    <div class="flex items-start gap-4">
      <div class="bg-brand-100 p-3 rounded-full">
        <User class="w-6 h-6 text-brand-600" />
      </div>
      <div class="flex-1">
        <h2 class="text-xl font-bold text-slate-900">{{ props.data.candidateName }}</h2>
        <p class="text-slate-600 mt-1">{{ props.data.professionalSummary }}</p>
      </div>
    </div>

    <!-- Top Skills -->
    <div>
      <h3 class="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
        <Award :size="16" />
        核心技能
      </h3>
      <div class="flex flex-wrap gap-2">
        <span 
          v-for="skill in props.data.topSkills" 
          :key="skill"
          class="skill-tag"
        >
          {{ skill }}
        </span>
      </div>
    </div>

    <!-- Work Experience -->
    <div>
      <h3 class="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
        <Briefcase :size="16" />
        工作經歷
      </h3>
      <div class="space-y-4">
        <div 
          v-for="(exp, index) in props.data.workExperience" 
          :key="index"
          class="border-l-2 border-slate-200 pl-4 py-1"
        >
          <div class="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Calendar :size="12" />
            {{ exp.period }}
          </div>
          <div class="font-medium text-slate-800">{{ exp.position }}</div>
          <div class="text-sm text-slate-600">{{ exp.company }}</div>
          <p class="text-sm text-slate-500 mt-1">{{ exp.summary }}</p>
          <div class="flex flex-wrap gap-1 mt-2">
            <span 
              v-for="skill in exp.skillsUsed" 
              :key="skill"
              class="text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded"
            >
              {{ skill }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.space-y-6 > * + * {
  margin-top: 1.5rem;
}

.space-y-4 > * + * {
  margin-top: 1rem;
}

.flex-1 {
  flex: 1;
}

.w-6 {
  width: 1.5rem;
}

.h-6 {
  height: 1.5rem;
}

.bg-brand-100 {
  background-color: #e0f2fe;
}

.py-0\.5 {
  padding-top: 0.125rem;
  padding-bottom: 0.125rem;
}
</style>
