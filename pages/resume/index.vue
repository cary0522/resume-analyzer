<script setup lang="ts">
import { Sparkles, ScrollText, Settings } from 'lucide-vue-next';
import { ResumeAnalysis, JobRequirement, CompatibilityResult, AnalysisStatus, NotionConfig } from '~/types';

// Constants
const NOTION_COLUMNS = [
  "候選人姓名", 
  "應徵職位", 
  "適配分數", 
  "AI建議", 
  "匹配技能", 
  "欠缺技能", 
  "綜合評價"
];

const DEFAULT_NOTION_CONFIG: NotionConfig = {
  apiKey: '',
  databaseId: '',
  useProxy: true // Kept for interface compatibility but ignored by server route
};

// State
const status = ref<AnalysisStatus>(AnalysisStatus.IDLE);
const resumeData = ref<ResumeAnalysis | null>(null);
const matchResult = ref<CompatibilityResult | null>(null);
const error = ref<string | null>(null);

// Lifted state for Job Settings (Persistent across resumes)
const jobTitle = ref('');
const jobSkills = ref<string[]>([]);

// Notion Integration State
const showNotionSettings = ref(false);
const isSyncingNotion = ref(false);
const notionConfig = ref<NotionConfig>({ ...DEFAULT_NOTION_CONFIG });

// Lifecycle
onMounted(() => {
  const saved = localStorage.getItem('smartresume_notion_config');
  if (saved) {
    try {
      notionConfig.value = JSON.parse(saved);
    } catch (e) {
      console.error("Failed to load settings", e);
    }
  }
});

// Methods
const saveNotionConfig = (config: NotionConfig) => {
  notionConfig.value = config;
  localStorage.setItem('smartresume_notion_config', JSON.stringify(config));
};

const handleFileSelect = async (file: File) => {
  try {
    status.value = AnalysisStatus.ANALYZING_RESUME;
    error.value = null;
    matchResult.value = null; // Reset match result but KEEP jobTitle/jobSkills
    
    const formData = new FormData();
    formData.append('file', file);

    const { data, error: apiError } = await useFetch<ResumeAnalysis>('/api/analyze', {
      method: 'POST',
      body: formData
    });

    if (apiError.value) {
      throw new Error(apiError.value.message || "API logical error");
    }
    
    if (data.value) {
      resumeData.value = data.value;
      status.value = AnalysisStatus.COMPLETE;
    } else {
      throw new Error("No data received");
    }
  } catch (err: any) {
    console.error(err);
    error.value = err.message || "無法分析履歷，請確認檔案是否清晰，或稍後再試。";
    status.value = AnalysisStatus.ERROR;
  }
};

const handleMatch = async (jobReq: JobRequirement) => {
  if (!resumeData.value) return;

  try {
    status.value = AnalysisStatus.ANALYZING_MATCH;
    
    const { data, error: apiError } = await useFetch<CompatibilityResult>('/api/match', {
      method: 'POST',
      body: {
        resume: resumeData.value,
        jobReq
      }
    });

    if (apiError.value) {
      throw new Error(apiError.value.message || "API logical error");
    }

    if (data.value) {
      matchResult.value = data.value;
      status.value = AnalysisStatus.COMPLETE;
    } else {
      throw new Error("No data received");
    }
  } catch (err: any) {
    console.error(err);
    error.value = "無法進行適配度分析，請稍後再試。";
    status.value = AnalysisStatus.ERROR;
  }
};

const handleExportCSV = () => {
  if (!resumeData.value || !matchResult.value) return;

  const headers = [
    "候選人姓名",
    "應徵職位",
    "適配分數",
    "AI建議",
    "匹配技能",
    "欠缺技能",
    "綜合評價"
  ];

  const row = [
    `"${resumeData.value.candidateName}"`,
    `"${jobTitle.value}"`,
    matchResult.value.score,
    `"${matchResult.value.recommendation.replace(/"/g, '""')}"`,
    `"${matchResult.value.matchingSkills.join(', ')}"`,
    `"${matchResult.value.missingSkills.join(', ')}"`,
    `"${matchResult.value.reasoning.replace(/"/g, '""')}"`
  ];

  const csvContent = "\uFEFF" + [headers.join(','), row.join(',')].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${resumeData.value.candidateName}_${jobTitle.value}_分析報告.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const handleCopyForNotion = () => {
  if (!resumeData.value || !matchResult.value) return;
  
  // STRICT CLEANING for Notion Table Paste
  const clean = (text: string | number) => {
    if (typeof text !== 'string') return text.toString();
    return text.replace(/[\t\n\r]/g, ' ').trim();
  };

  const fields = [
    clean(resumeData.value.candidateName),
    clean(jobTitle.value),
    clean(matchResult.value.score),
    clean(matchResult.value.recommendation),
    clean(matchResult.value.matchingSkills.join(', ')),
    clean(matchResult.value.missingSkills.join(', ')),
    clean(matchResult.value.reasoning)
  ];
  
  const tsv = fields.join('\t');
  
  navigator.clipboard.writeText(tsv).then(() => {
    // console.log("Copied to clipboard for Notion"); 
    // Alert or toast could go here
  }).catch(err => {
    console.error("Failed to copy:", err);
    alert("複製失敗，請手動匯出 CSV");
  });
};

const handleSyncNotion = async () => {
  if (!notionConfig.value.apiKey || !notionConfig.value.databaseId) {
    showNotionSettings.value = true;
    return;
  }

  if (!resumeData.value || !matchResult.value) return;

  try {
    isSyncingNotion.value = true;
    
    // Call server API instead of client-side service
    const { error: apiError } = await useFetch('/api/notion', {
      method: 'POST',
      body: {
        resume: resumeData.value,
        result: matchResult.value,
        jobTitle: jobTitle.value,
        config: notionConfig.value
      }
    });

    if (apiError.value) {
      throw new Error(apiError.value.message || "Sync failed");
    }

    alert(`成功同步 ${resumeData.value.candidateName} 的分析結果至 Notion！`);
  } catch (err: any) {
    console.error("Sync failed", err);
    alert(err.message || "同步失敗，請檢查設定或權限。");
  } finally {
    isSyncingNotion.value = false;
  }
};

onBeforeMount(() => {
  navigateTo('/batch-analyze');
});
</script>

<template>
  <div class="min-h-screen bg-slate-50 pb-20">
    <NotionSettings 
      :is-open="showNotionSettings"
      :config="notionConfig"
      @close="showNotionSettings = false"
      @save="saveNotionConfig"
    />

    <!-- Header -->
    <header class="bg-white border-b border-slate-200 sticky top-0 z-40">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div class="flex items-center gap-2">
          <div class="bg-brand-600 p-2 rounded-lg">
            <Sparkles class="text-white w-5 h-5" />
          </div>
          <h1 class="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-brand-600 to-indigo-600">
            SmartResume
          </h1>
        </div>
        <div class="flex items-center gap-4">
          <div class="text-sm text-slate-500 font-medium hidden sm:block">
            AI 驅動的履歷摘要與職位媒合系統
          </div>
          <button
            @click="showNotionSettings = true"
            class="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors"
            title="設定 Notion 連線"
          >
            <Settings :size="20" />
          </button>
        </div>
      </div>
    </header>

    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      
      <!-- Intro -->
      <div v-if="!resumeData && status !== AnalysisStatus.ANALYZING_RESUME" class="text-center mb-10 max-w-2xl mx-auto">
        <h2 class="text-3xl font-bold text-slate-900 mb-4">快速洞察人才優勢</h2>
        <p class="text-slate-600 text-lg">
          上傳 PDF 履歷，讓 Gemini AI 為您自動摘要經歷並分析職位適配度。
        </p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        <!-- Left Column: Upload & Resume View -->
        <div class="transition-all duration-500" :class="resumeData ? 'lg:col-span-7' : 'lg:col-span-8 lg:col-start-3 space-y-6'">
          
          <!-- Upload Area -->
          <FileUpload 
            v-if="!resumeData"
            @file-select="handleFileSelect" 
            :is-loading="status === AnalysisStatus.ANALYZING_RESUME"
            :error="error"
          />

          <div v-if="resumeData" class="animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <ScrollText :size="20" />
                履歷分析結果
              </h3>
              <button 
                @click="() => { 
                  resumeData = null; 
                  matchResult = null; 
                  status = AnalysisStatus.IDLE; 
                }"
                class="text-sm text-slate-500 hover:text-brand-600 underline"
              >
                上傳另一份履歷 (保留職位設定)
              </button>
            </div>
            <ResumeSummary :data="resumeData" />
          </div>
        </div>

        <!-- Right Column: Job Matcher -->
        <div v-if="resumeData" class="lg:col-span-5 animate-in fade-in slide-in-from-right-8 duration-700 delay-150">
          <div class="sticky top-24">
             <JobMatcher 
               v-model:jobTitle="jobTitle"
               v-model:jobSkills="jobSkills"
               @match="handleMatch"
               @export="handleExportCSV"
               @copy="handleCopyForNotion"
               @sync-notion="handleSyncNotion"
               :is-matching="status === AnalysisStatus.ANALYZING_MATCH"
               :is-syncing="isSyncingNotion"
               :result="matchResult"
               :notion-columns="NOTION_COLUMNS"
               :has-notion-config="!!(notionConfig.apiKey && notionConfig.databaseId)"
             />
          </div>
        </div>
      </div>
    </main>
  </div>
</template>
