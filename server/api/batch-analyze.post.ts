import { GoogleGenAI } from "@google/genai";

interface BatchAnalysisResult {
    fileName: string;
    candidateName: string;
    score: number;
    reasoning: string;
    missingSkills: string[];
    advice: string;
}

export default defineEventHandler(async (event) => {
    const formData = await readMultipartFormData(event);
    if (!formData) {
        throw createError({ statusCode: 400, message: "No form data" });
    }

    const jobTitlePart = formData.find(p => p.name === 'jobTitle');
    const skillsPart = formData.find(p => p.name === 'skills');
    const customApiKeyPart = formData.find(p => p.name === 'customApiKey');
    const fileParts = formData.filter(p => p.name === 'files');

    if (!jobTitlePart || !skillsPart || fileParts.length === 0) {
        throw createError({ statusCode: 400, message: "Missing required fields" });
    }

    const jobTitle = jobTitlePart.data.toString();
    const skills = JSON.parse(skillsPart.data.toString());
    const customApiKey = customApiKeyPart ? customApiKeyPart.data.toString() : null;

    const config = useRuntimeConfig();
    // Prioritize custom API key, then fallback to env/config
    const apiKey = customApiKey || config.geminiApiKey || process.env.GEMINI_API_KEY || process.env.NUXT_GEMINI_API_KEY;

    if (!apiKey) {
        throw createError({ statusCode: 500, message: "Gemini API Key missing (Please configure server or use Settings)" });
    }

    const ai = new GoogleGenAI({ apiKey });

    const results: BatchAnalysisResult[] = [];

    // Process files in parallel (or sequential if rate limits are a concern)
    // For now, let's do Promise.all but be mindful of limits if many files.
    // Given the prompt size, sequential might be safer for rate limits on free tier, 
    // but parallel is better for UX. Let's try parallel.

    // Helper for delay
    const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    const analyzeFile = async (filePart: any): Promise<BatchAnalysisResult> => {
        const base64Data = filePart.data.toString('base64');
        const mimeType = filePart.type || "application/pdf";
        const fileName = filePart.filename || "Unknown File";

        const prompt = `你是專業的HR招聘專家。
        
        職缺名稱: ${jobTitle}
        必要技能 (top 5): ${skills.join(', ')}

        請分析這份履歷，並針對上述職缺與技能需求進行評估。
        請以JSON格式回傳以下欄位：
        {
            "candidateName": "候選人姓名",
            "score": 0到100的整數評分 (100為最適合),
            "reasoning": "簡短的推薦或不推薦原因 (30字內)",
            "missingSkills": ["缺少的必要技能1", "缺少的必要技能2"],
            "advice": "給候選人的簡短改進建議 (30字內)"
        }

        請確保：
        1. 使用繁體中文
        2. missingSkills 只能從我提供的「必要技能」列表中選出候選人缺乏的項目
        3. 只回傳JSON，不要加任何markdown標記或額外文字
        `;

        let attempts = 0;
        const maxAttempts = 3;

        while (true) {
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
                const result = JSON.parse(jsonStr.trim());

                return {
                    fileName,
                    candidateName: result.candidateName || "Unknown",
                    score: typeof result.score === 'number' ? result.score : 0,
                    reasoning: result.reasoning || "",
                    missingSkills: Array.isArray(result.missingSkills) ? result.missingSkills : [],
                    advice: result.advice || ""
                };

            } catch (e: any) {
                attempts++;
                console.warn(`Attempt ${attempts} failed for ${fileName}: ${e.message}`);

                // Only retry if we haven't hit max attempts
                if (attempts < maxAttempts) {
                    // Wait 2s, 4s, 6s...
                    await delay(5000 * attempts);
                    continue;
                }

                console.error(`Final failure analyzing ${fileName} after ${maxAttempts} attempts:`, e);
                return {
                    fileName,
                    candidateName: "Analysis Failed",
                    score: 0,
                    reasoning: "Analysis failed after multiple retries (potentially server overloaded)",
                    missingSkills: [],
                    advice: e.message || "Unknown error"
                }
            }
        }
    };



    // Process files sequentially to respect Rate Limits (5 RPM = 1 req / 12s)
    for (const [index, filePart] of fileParts.entries()) {
        const result = await analyzeFile(filePart);
        results.push(result);

        // Add delay if it's not the last file
        // Using 13000ms (13s) to be safe given the 12s limit window
        if (index < fileParts.length - 1) {
            await delay(13000);
        }
    }

    return results;
});
