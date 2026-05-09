export interface PreprocessResult {
	summary: string;
	explicitType?: string;
	issueNumber?: string;
}

export interface AnalyzerOptions {
	maxKeywords?: number;
}

export interface AnalyzerResult {
	type: string;
	keywords: string[];
}

export interface FormatInput {
	type: string;
	keywords: string[];
	issueNumber?: string;
	options?: FormatOptions;
}

export interface FormatOptions {
	maxLength?: number;
	addRandomSuffix?: boolean;
	includeIssueNumber?: boolean;
	separator?: "/" | "-";
}

export interface BranchNameOptions {
	maxLength?: number;
	maxKeywords?: number;
	addRandomSuffix?: boolean;
	includeIssueNumber?: boolean;
	separator?: "/" | "-";
}

export interface BranchNameResult {
	name: string;
	type: string;
	keywords: string[];
	issueNumber?: string;
}
