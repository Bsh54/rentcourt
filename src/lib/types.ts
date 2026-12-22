export interface FindingView {
  clauseNumber: number;
  page: number;
  title: string;
  explanation: string;
  evidenceQuote: string;
  citation: string;
  sourceUrl: string;
  sourceLabel: string;
  estimatedValueCents: number;
  severity: string;
}

export interface OkClauseView {
  clauseNumber: number;
  page: number;
  text: string;
}

export interface ReportData {
  filename: string;
  tenantName: string;
  landlordName: string;
  buildingName: string;
  monthlyRentCents: number;
  clausesChecked: number;
  totalRecoverableCents: number;
  findings: FindingView[];
  okClauses: OkClauseView[];
  letter: { subject: string; body: string };
  video: { status: string; url?: string; script?: string };
  live: boolean;
}
