import { GoogleGenAI } from "@google/genai";
import { ResumeAnalysis } from "../../types";

export default defineEventHandler(async (event) => {
    const formData = await readMultipartFormData(event);
    const filePart = formData?.find(p => p.name === 'file');

    if (!filePart) {
        throw createError({ statusCode: 400, message: "No file uploaded" });
    }

    const config = useRuntimeConfig();
    // Support both runtime config and env var fallbacks
    const apiKey = config.geminiApiKey || process.env.GEMINI_API_KEY || process.env.NUXT_GEMINI_API_KEY;

    if (!apiKey) {
        console.error("Gemini API Key missing on server");
        throw createError({ statusCode: 500, message: "Server configuration error: Gemini API Key missing" });
    }

    const ai = new GoogleGenAI({ apiKey });
    const base64Data = filePart.data.toString('base64');
    const mimeType = filePart.type || "application/pdf";

    const prompt = `你是專業的HR助理。請分析這份履歷並以JSON格式回傳以下資訊：

{
  "candidateName": "候選人姓名",
  "professionalSummary": "一段2-3句話的專業摘要，描述這位候選人的核心能力與經驗亮點",
  "topSkills": ["技能1", "技能2", "技能3", "技能4", "技能5"],
  "workExperience": [
    {
      "period": "起迄時間",
      "company": "公司名稱",
      "position": "職位名稱",
      "summary": "一句話描述主要工作內容或成就",
      "skillsUsed": ["使用的技能1", "使用的技能2"]
    }
  ]
}

請確保：
1. 所有回應使用繁體中文
2. topSkills 最多列出5個最重要的技能
3. workExperience 按時間由近到遠排列，最多列出5個經歷
4. 每個工作經歷的summary要精簡有力
5. 只回傳JSON，不要加任何其他說明文字`;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [
                {
                    role: "user",
                    parts: [
                        {
                            inlineData: {
                                mimeType: mimeType,
                                data: base64Data
                            }
                        },
                        { text: prompt }
                    ]
                }
            ]
        });

        const text = response.text || '';
        const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) ||
            text.match(/```\s*([\s\S]*?)\s*```/) ||
            [null, text];

        const jsonStr = jsonMatch[1] || text;
        const result = JSON.parse(jsonStr.trim()) as ResumeAnalysis;

        return result;
    } catch (error: any) {
        console.error("Error analyzing resume:", error);
        throw createError({ statusCode: 500, message: error.message || "Failed to analyze resume" });
    }
});
