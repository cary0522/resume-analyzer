export interface WorkExperience {
    period: string;
    company: string;
    position: string;
    summary: string;
    skillsUsed: string[];
}

export interface ResumeAnalysis {
    candidateName: string;
    professionalSummary: string;
    topSkills: string[];
    workExperience: WorkExperience[];
}

export interface JobRequirement {
    title: string;
    requiredSkills: string[];
}

export interface CompatibilityResult {
    score: number;
    reasoning: string;
    missingSkills: string[];
    matchingSkills: string[];
    recommendation: string;
}

export enum AnalysisStatus {
    IDLE = 'IDLE',
    ANALYZING_RESUME = 'ANALYZING_RESUME',
    ANALYZING_MATCH = 'ANALYZING_MATCH',
    COMPLETE = 'COMPLETE',
    ERROR = 'ERROR',
}

export interface NotionConfig {
    apiKey: string;
    databaseId: string;
    useProxy: boolean;
}
