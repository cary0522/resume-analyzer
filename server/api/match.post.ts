import { GoogleGenAI } from "@google/genai";
import { ResumeAnalysis, JobRequirement, CompatibilityResult } from "../../types";

export default defineEventHandler(async (event) => {
    const body = await readBody<{ resume: ResumeAnalysis; jobReq: JobRequirement }>(event);

    if (!body?.resume || !body?.jobReq) {
        throw createError({ statusCode: 400, message: "Missing resume or job requirement data" });
    }

    const config = useRuntimeConfig();
    const apiKey = config.geminiApiKey || process.env.GEMINI_API_KEY || process.env.NUXT_GEMINI_API_KEY;

    if (!apiKey) {
        throw createError({ statusCode: 500, message: "Server configuration error: Gemini API Key missing" });
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `你是專業的HR助理。請分析以下候選人與職位的適配度。

## 候選人資訊
姓名：${body.resume.candidateName}
專業摘要：${body.resume.professionalSummary}
技能：${body.resume.topSkills.join('、')}
工作經歷：
${body.resume.workExperience.map(exp =>
        `- ${exp.period} | ${exp.company} | ${exp.position}\n  ${exp.summary}\n  使用技能：${exp.skillsUsed.join('、')}`
    ).join('\n')}

## 職位要求
職位名稱：${body.jobReq.title}
需求技能：${body.jobReq.requiredSkills.join('、')}

請以JSON格式回傳分析結果：
{
  "score": 85,
  "matchingSkills": ["符合的技能1", "符合的技能2"],
  "missingSkills": ["缺少的技能1", "缺少的技能2"],
  "reasoning": "詳細說明為何給出這個分數，分析候選人的優勢與需要補強的地方",
  "recommendation": "錄用/考慮/不建議 三選一，並簡述原因"
}

請確保：
1. score 是 0-100 的整數
2. 所有回應使用繁體中文
3. reasoning 要具體分析，約100-150字
4. recommendation 要明確給出建議
5. 只回傳JSON，不要加任何其他說明文字`;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [{ role: "user", parts: [{ text: prompt }] }]
        });

        const text = response.text || '';
        const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) ||
            text.match(/```\s*([\s\S]*?)\s*```/) ||
            [null, text];

        const jsonStr = jsonMatch[1] || text;
        const result = JSON.parse(jsonStr.trim()) as CompatibilityResult;

        return result;
    } catch (error: any) {
        console.error("Error checking compatibility:", error);
        throw createError({ statusCode: 500, message: "無法進行適配度分析" });
    }
});
