export type Language = "en" | "hi";

export type ScreeningOutcome =
  | "Within Acceptable Limit"
  | "Above Acceptable but Within Permissible"
  | "Above Permissible Limit"
  | "Not Assessed"
  | "Data Needs Review";

export interface ParameterScreeningResult {
  parameter_key: string;
  display_name_en: string;
  display_name_hi: string;
  measured_value: number | null;
  unit: string | null;
  expected_unit: string | null;
  sample_date: string;
  season: "pre_monsoon" | "post_monsoon" | string;
  source: string;
  applicable_reference_en: string;
  applicable_reference_hi: string;
  reference_authority: string;
  reference_citation: string;
  outcome: ScreeningOutcome;
  explanation_en: string;
  explanation_hi: string;
  review_reason: string | null;
  is_demo_data: boolean;
}

export interface CampaignScreeningResult {
  campaign_id: string;
  sample_date: string;
  season: "pre_monsoon" | "post_monsoon" | string;
  source: string;
  overall_outcome: ScreeningOutcome;
  parameters: ParameterScreeningResult[];
  is_demo_data: boolean;
}

export interface StationSummary {
  station_code: string;
  name_en: string;
  name_hi: string;
  district_en: string;
  district_hi: string;
  block_en: string;
  block_hi: string;
  location_description_en: string;
  location_description_hi: string;
  latitude: number;
  longitude: number;
  aquifer_type: string;
  well_depth_m: number;
  source: string;
  latest_sample_date: string | null;
  latest_season: string | null;
  overall_outcome: ScreeningOutcome;
  worst_parameter_key: string | null;
  parameter_outcomes: Record<string, ScreeningOutcome>;
  is_demo_data: boolean;
  demo_disclaimer_en: string;
  demo_disclaimer_hi: string;
}

export interface StationScreeningResponse {
  station: StationSummary;
  latest_campaign: CampaignScreeningResult | null;
  is_demo_data: boolean;
  demo_disclaimer_en: string;
  demo_disclaimer_hi: string;
  _fromCache?: boolean;
  _cachedAt?: string;
}

export interface StationScreeningHistoryResponse {
  station: StationSummary;
  campaigns: CampaignScreeningResult[];
  is_demo_data: boolean;
  demo_disclaimer_en: string;
  demo_disclaimer_hi: string;
  _fromCache?: boolean;
  _cachedAt?: string;
}

export interface DistrictSummary {
  district_en: string;
  district_hi: string;
  station_count: number;
  outcome_counts: Record<string, number>;
  is_demo_data: boolean;
}

export interface DistrictBundleResponse {
  district_en: string;
  district_hi: string;
  synced_at: string;
  stations: StationSummary[];
  screenings: Record<string, StationScreeningResponse>;
  histories: Record<string, StationScreeningHistoryResponse>;
  is_demo_data: boolean;
  demo_disclaimer_en: string;
  demo_disclaimer_hi: string;
}

export interface SMSResponse {
  query: string;
  reply: string;
  char_count: number;
  max_chars: number;
  matched_type: "station" | "district" | "unknown";
  station_code: string | null;
  district_en: string | null;
  language: Language;
  is_simulated: boolean;
  is_demo_data: boolean;
}

export interface IVRSegment {
  id: string;
  label: string;
  text: string;
}

export interface IVRResponse {
  station_code: string;
  station_name: string;
  district: string;
  language: Language;
  speech_lang_code: "en-IN" | "hi-IN";
  overall_outcome: ScreeningOutcome;
  segments: IVRSegment[];
  full_transcript: string;
  is_simulated: boolean;
  is_demo_data: boolean;
  demo_disclaimer: string;
}
