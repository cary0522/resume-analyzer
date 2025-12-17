<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { UploadCloud, FileText, Download, Play, Trash2, X, Plus, Settings } from 'lucide-vue-next';
import ExcelJS from 'exceljs';

// Types
interface BatchResult {
  fileName: string;
  candidateName: string;
  score: number;
  reasoning: string;
  missingSkills: string[];
  advice: string;
}

// State
const jobTitle = ref('後端工程師'); // Default
const newSkill = ref('');
const skills = ref<string[]>(['C#', 'My SQL', 'ASP.NET Core', 'Git', 'SQL Server']); // Defaults
const files = ref<File[]>([]);
const isAnalyzing = ref(false);
const results = ref<BatchResult[]>([]);
const error = ref<string | null>(null);

// Settings State
const showSettings = ref(false);
const customApiKey = ref('');

// Initialize Settings
onMounted(() => {
    const savedKey = sessionStorage.getItem('custom_gemini_api_key');
    if (savedKey) {
        customApiKey.value = savedKey;
    }
});

const saveApiKey = () => {
    if (customApiKey.value.trim()) {
        sessionStorage.setItem('custom_gemini_api_key', customApiKey.value.trim());
    } else {
        sessionStorage.removeItem('custom_gemini_api_key');
    }
    showSettings.value = false;
};

// Methods
const addSkill = () => {
    if (newSkill.value.trim() && skills.value.length < 5) {
        skills.value.push(newSkill.value.trim());
        newSkill.value = '';
    } else if (skills.value.length >= 5) {
        alert("最多只能新增 5 項技能");
    }
};

const removeSkill = (index: number) => {
    skills.value.splice(index, 1);
};

const handleFileSelect = (event: Event) => {
    const input = event.target as HTMLInputElement;
    if (input.files) {
        const newFiles = Array.from(input.files).filter(file => file.type === 'application/pdf');
        files.value = [...files.value, ...newFiles];
    }
};

const removeFile = (index: number) => {
    files.value.splice(index, 1);
};

const clearAllFiles = () => {
    files.value = [];
};

const startAnalysis = async () => {
    if (files.value.length === 0) {
        alert("請先上傳檔案");
        return;
    }
    if (skills.value.length === 0) {
        alert("請至少新增一項技能");
        return;
    }
    if (customApiKey.value.length === 0) {
        alert("請輸入 API Key");
        return;
    }

    isAnalyzing.value = true;
    results.value = [];
    error.value = null;

    try {
        const formData = new FormData();
        formData.append('jobTitle', jobTitle.value);
        formData.append('skills', JSON.stringify(skills.value));
        
        // Add API Key if present
        if (customApiKey.value) {
            formData.append('customApiKey', customApiKey.value);
        }

        files.value.forEach(file => {
            formData.append('files', file);
        });

        const { data, error: apiError } = await useFetch<BatchResult[]>('/api/batch-analyze', {
            method: 'POST',
            body: formData
        });

        if (apiError.value) {
            throw new Error(apiError.value.message || "分析失敗");
        }

        if (data.value) {
            results.value = data.value;
        }
    } catch (e: any) {
        console.error(e);
        error.value = e.message || "分析過程發生錯誤";
    } finally {
        isAnalyzing.value = false;
    }
};

const exportExcel = async () => {
    if (results.value.length === 0) return;

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('人才分析報告');

    worksheet.columns = [
        { header: '檔案名稱', key: 'fileName', width: 20 },
        { header: '候選人姓名', key: 'candidateName', width: 15 },
        { header: '推薦分數', key: 'score', width: 10 },
        { header: '推薦原因', key: 'reasoning', width: 40 },
        { header: '缺乏技能', key: 'missingSkills', width: 30 },
        { header: 'AI 建議', key: 'advice', width: 40 },
    ];

    results.value.forEach(res => {
        worksheet.addRow({
            fileName: res.fileName,
            candidateName: res.candidateName,
            score: res.score,
            reasoning: res.reasoning,
            missingSkills: res.missingSkills.join(', '),
            advice: res.advice
        });
    });

    // Style the header
    worksheet.getRow(1).font = { bold: true };
    
    // Generate buffer
    const buffer = await workbook.xlsx.writeBuffer();
    
    // Download
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${jobTitle.value}_人才分析報告.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
};

</script>


<template>
<div class="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
    <div class="max-w-5xl mx-auto">
        
        <!-- Header -->
        <div class="mb-8 text-center flex items-center justify-center relative">
            <h1 class="text-3xl font-bold text-slate-900">批次分析履歷</h1>
            
            <!-- Settings Button -->
            <button 
                @click="showSettings = true"
                class="absolute right-0 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-full transition-colors"
                title="API 設定"
            >
                <Settings :size="20" />
            </button>
        </div>

        <!-- Settings Modal -->
        <div v-if="showSettings" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <div class="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
                <div class="p-6 border-b border-slate-100 flex items-center justify-between">
                    <h3 class="text-lg font-semibold text-slate-800">API 設定</h3>
                    <button @click="showSettings = false" class="text-slate-400 hover:text-slate-600">
                        <X :size="20" />
                    </button>
                </div>
                
                <div class="p-6 space-y-4">
                    <div>
                        <label class="block text-sm font-medium text-slate-700 mb-1">Custom Gemini API Key</label>
                        <input 
                            v-model="customApiKey"
                            type="password" 
                            class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none"
                            placeholder="輸入您的 Gemini API Key"
                        >
                        <p class="text-xs text-slate-500 mt-1">若未填寫，將使用系統預設 Key。此 Key 僅保留於您的瀏覽器 Session 中。</p>
                    </div>
                </div>

                <div class="p-6 bg-slate-50 flex justify-end gap-3">
                    <button 
                        @click="showSettings = false"
                        class="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg text-sm font-medium transition-colors"
                    >
                        取消
                    </button>
                    <button 
                        @click="saveApiKey"
                        class="px-4 py-2 bg-brand-600 text-white hover:bg-brand-700 rounded-lg text-sm font-medium transition-colors"
                    >
                        儲存設定
                    </button>
                </div>
            </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            <!-- Settings Column -->
            <div class="lg:col-span-1 space-y-6">
                
                <!-- Job Info -->
                <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h2 class="text-lg font-semibold mb-4 text-slate-800">1. 職位設定</h2>
                    
                    <div class="space-y-4">
                        <div>
                            <label class="block text-sm font-medium text-slate-700 mb-1">職缺名稱</label>
                            <input 
                                v-model="jobTitle"
                                type="text" 
                                class="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
                                placeholder="例如：後端工程師"
                            >
                        </div>
                        
                        <div>
                            <label class="block text-sm font-medium text-slate-700 mb-1">
                                主要技能 (最多5項)
                                <span class="text-slate-400 text-xs ml-1">{{ skills.length }}/5</span>
                            </label>
                            
                            <div class="flex gap-2 mb-3">
                                <input 
                                    v-model="newSkill"
                                    @keyup.enter="addSkill"
                                    type="text" 
                                    class="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                                    placeholder="輸入技能後按 Enter"
                                    :disabled="skills.length >= 5"
                                >
                                <button 
                                    @click="addSkill"
                                    :disabled="skills.length >= 5 || !newSkill.trim()"
                                    class="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors disabled:opacity-50"
                                >
                                    <Plus :size="20" />
                                </button>
                            </div>

                            <div class="flex flex-wrap gap-2">
                                <span 
                                    v-for="(skill, idx) in skills" 
                                    :key="idx"
                                    class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-100 group"
                                >
                                    {{ skill }}
                                    <button 
                                        @click="removeSkill(idx)"
                                        class="ml-1.5 text-indigo-400 hover:text-indigo-600 focus:outline-none"
                                    >
                                        <X :size="14" />
                                    </button>
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- File Upload -->
                <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <div class="flex items-center justify-between mb-4">
                    <h2 class="text-lg font-semibold text-slate-800">2. 上傳履歷</h2>
                            <button
                                v-if="files.length > 0"
                                @click="clearAllFiles"
                                :disabled="isAnalyzing"
                                class="flex items-center gap-1 px-2 py-1 text-xs bg-red-50 text-red-700 hover:bg-red-100 rounded-md transition-colors border border-red-200"
                            >
                                <Trash2 :size="14" />
                                清空所有檔案
                            </button>
                </div>                    
                    <label 
                        class="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors"
                        :class="{'opacity-50 pointer-events-none': isAnalyzing}"
                    >
                        <div class="flex flex-col items-center justify-center pt-5 pb-6">
                            <UploadCloud class="w-8 h-8 text-slate-400 mb-2" />
                            <p class="text-sm text-slate-500">點擊或拖曳上傳 PDF</p>
                            <p class="text-xs text-slate-400 mt-1">支援多選</p>
                        </div>
                        <input type="file" class="hidden" multiple accept="application/pdf" @change="handleFileSelect" />
                    </label>

                    <div v-if="files.length > 0" class="mt-4 space-y-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                        <div v-for="(file, idx) in files" :key="idx" class="flex items-center justify-between p-2 bg-slate-50 rounded-lg text-sm border border-slate-100">
                            <div class="flex items-center gap-2 truncate">
                                <FileText class="w-4 h-4 text-slate-400 flex-shrink-0" />
                                <span class="truncate text-slate-600">{{ file.name }}</span>
                            </div>
                            <button 
                                @click="removeFile(idx)"
                                class="text-slate-400 hover:text-red-500 transition-colors p-1"
                                :disabled="isAnalyzing"
                            >
                                <Trash2 :size="16" />
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Action Button -->
                <button 
                    @click="startAnalysis"
                    :disabled="isAnalyzing || files.length === 0"
                    class="w-full py-3 px-4 bg-brand-600 hover:bg-brand-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-xl font-medium shadow-lg shadow-brand-500/30 transition-all flex items-center justify-center gap-2"
                >
                    <span v-if="isAnalyzing" class="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></span>
                    <span v-else class="flex items-center gap-2">
                        <Play :size="18" />
                        開始 AI 分析 ({{ files.length }} 份)
                    </span>
                </button>
            </div>

            <!-- Results Column -->
            <div class="lg:col-span-2 space-y-6">
                <div class="bg-white min-h-[600px] rounded-xl shadow-sm border border-slate-200 flex flex-col">
                    
                    <!-- Result Header -->
                    <div class="p-6 border-b border-slate-100 flex items-center justify-between">
                        <h2 class="text-lg font-semibold text-slate-800">
                            3. 分析結果
                            <span v-if="results.length > 0" class="ml-2 px-2 py-0.5 text-xs bg-green-100 text-green-700 rounded-full">
                                完成 {{ results.length }}
                            </span>
                        </h2>
                        
                        <button 
                            v-if="results.length > 0"
                            @click="exportExcel"
                            class="flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-700 hover:bg-green-100 rounded-lg text-sm font-medium transition-colors border border-green-200"
                        >
                            <Download :size="16" />
                            匯出 Excel 報表
                        </button>
                    </div>

                    <!-- Empty State -->
                    <div v-if="results.length === 0 && !isAnalyzing" class="flex-1 flex flex-col items-center justify-center text-slate-400 p-12">
                        <div class="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                            <FileText class="w-8 h-8 opacity-50" />
                        </div>
                        <p>左側上傳履歷並開始分析後，結果將顯示於此</p>
                    </div>

                    <!-- Loading State -->
                    <div v-if="isAnalyzing" class="flex-1 flex flex-col items-center justify-center p-12">
                        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mb-4"></div>
                        <p class="text-slate-600 font-medium">AI 正在努力閱讀履歷中...</p>
                        <p class="text-slate-400 text-sm mt-1">請稍候，這可能需要幾分鐘</p>
                    </div>

                    <!-- Error State -->
                    <div v-if="error" class="p-6 bg-red-50 text-red-600 m-6 rounded-lg text-center">
                        {{ error }}
                    </div>

                    <!-- Results List/Table -->
                    <div v-if="results.length > 0" class="flex-1 overflow-auto p-0">
                        <table class="w-full text-left border-collapse">
                            <thead class="bg-slate-50 sticky top-0 z-10">
                                <tr>
                                    <th class="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">基本資訊</th>
                                    <th class="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200 text-center">推薦分</th>
                                    <th class="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200 w-1/3">原因與建議</th>
                                    <th class="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">缺少的技能</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-100">
                                <tr v-for="(res, i) in results" :key="i" class="hover:bg-slate-50/50 transition-colors">
                                    <td class="p-4 align-top">
                                        <div class="font-medium text-slate-900">{{ res.candidateName }}</div>
                                        <div class="text-xs text-slate-500 mt-1 truncate max-w-[150px]" :title="res.fileName">{{ res.fileName }}</div>
                                    </td>
                                    <td class="p-4 align-top text-center">
                                        <div 
                                            class="inline-flex items-center justify-center w-10 h-10 rounded-full font-bold text-sm"
                                            :class="{
                                                'bg-green-100 text-green-700': res.score >= 80,
                                                'bg-yellow-100 text-yellow-700': res.score >= 60 && res.score < 80,
                                                'bg-red-100 text-red-700': res.score < 60
                                            }"
                                        >
                                            {{ res.score }}
                                        </div>
                                    </td>
                                    <td class="p-4 align-top space-y-2">
                                        <div>
                                            <div class="text-xs font-semibold text-slate-500 mb-0.5">推薦原因</div>
                                            <p class="text-sm text-slate-700 leading-relaxed">{{ res.reasoning }}</p>
                                        </div>
                                        <div v-if="res.advice">
                                            <div class="text-xs font-semibold text-slate-500 mb-0.5">給候選人的建議</div>
                                            <p class="text-sm text-slate-600 leading-relaxed bg-slate-50 p-2 rounded">{{ res.advice }}</p>
                                        </div>
                                    </td>
                                    <td class="p-4 align-top">
                                        <div v-if="res.missingSkills.length > 0" class="flex flex-wrap gap-1">
                                            <span 
                                                v-for="skill in res.missingSkills" 
                                                :key="skill"
                                                class="px-2 py-0.5 bg-red-50 text-red-600 text-xs rounded border border-red-100"
                                            >
                                                {{ skill }}
                                            </span>
                                        </div>
                                        <span v-else class="text-xs text-green-600 flex items-center gap-1">
                                            <span class="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                                            技能完全符合
                                        </span>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                </div>
            </div>

        </div>
    </div>
</div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
    width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
    background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
    background-color: #cbd5e1;
    border-radius: 20px;
}
</style>
