import { ResumeAnalysis, CompatibilityResult, NotionConfig } from "../../types";

interface NotionPageProperties {
    [key: string]: any;
}

export default defineEventHandler(async (event) => {
    const body = await readBody<{
        resume: ResumeAnalysis;
        result: CompatibilityResult;
        jobTitle: string;
        config: NotionConfig; // Allow client to pass config or use server default
    }>(event);

    if (!body) throw createError({ statusCode: 400, message: "Missing request body" });

    const { resume, result, jobTitle, config } = body;

    // Use server config if not provided in request (security best practice)
    // But strictly follow what checkCompatibility passed
    const runtimeConfig = useRuntimeConfig();

    const apiKey = config?.apiKey || runtimeConfig.notionApiKey || process.env.NOTION_API_KEY;
    const databaseId = config?.databaseId || runtimeConfig.notionDatabaseId || process.env.NOTION_DATABASE_ID;

    if (!apiKey || !databaseId) {
        throw createError({ statusCode: 400, message: "Missing Notion API Key or Database ID" });
    }

    const notionApiUrl = "https://api.notion.com/v1/pages";

    const properties: NotionPageProperties = {
        "候選人姓名": {
            title: [{ text: { content: resume.candidateName } }]
        },
        "應徵職位": {
            rich_text: [{ text: { content: jobTitle } }]
        },
        "適配分數": {
            number: result.score
        },
        "AI建議": {
            rich_text: [{ text: { content: result.recommendation } }]
        },
        "匹配技能": {
            rich_text: [{ text: { content: result.matchingSkills.join(', ') } }]
        },
        "欠缺技能": {
            rich_text: [{ text: { content: result.missingSkills.join(', ') } }]
        },
        "綜合評價": {
            rich_text: [{ text: { content: result.reasoning } }]
        }
    };

    const notionBody = {
        parent: { database_id: databaseId },
        properties
    };

    try {
        const response = await fetch(notionApiUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${apiKey}`,
                "Notion-Version": "2022-06-28"
            },
            body: JSON.stringify(notionBody)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error("Notion API error:", errorData);
            throw createError({
                statusCode: response.status,
                message: errorData.message || `Notion API returned ${response.status}`
            });
        }

        return { success: true };
    } catch (error: any) {
        console.error("Failed to send to Notion:", error);
        throw createError({
            statusCode: 500,
            message: error.message || "Failed to sync with Notion"
        });
    }
});
