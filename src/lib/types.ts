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

export interface LandlordCheckView {
  status: string; // pending | ok | not_configured | error
  provider: string;
  summary?: string;
  error?: string;
}

export interface MemoryView {
  status: string; // saved | local
  summary?: string;
  supermemoryId?: string;
  priorCount?: number;
  landlord?: string;
}

export interface VoiceNoteView {
  status: string; // pending | ready | error
  transcript?: string;
  error?: string;
}

export interface HpdCheckView {
  status: string; // pending | ok | not_configured | error
  summary?: string;
  error?: string;
}

export interface LetterDeliveryView {
  status: string; // pending | not_configured | connect_required | drafted | error
  draftUrl?: string;
  connectUrl?: string;
  recipient?: string;
  message?: string;
  error?: string;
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
  landlordCheck?: LandlordCheckView | null;
  hpdCheck?: HpdCheckView | null;
  memory?: MemoryView | null;
  voiceNotes?: VoiceNoteView[];
  delivery?: LetterDeliveryView | null;
}
