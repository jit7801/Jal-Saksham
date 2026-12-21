"""Bilingual simulated SMS generation service backed by live screening results.

Every generated reply is guaranteed to be <= 160 characters and clearly marked
as illustrative demo data attributed to CGWB.
"""

from datetime import date
import re
from typing import Literal, Optional

from app.models.domain import (
    DistrictSummary,
    ParameterScreeningResult,
    ScreeningOutcome,
    SMSResponse,
    StationScreeningResponse,
)
from app.screening.engine import OUTCOME_PRECEDENCE, _format_number
from app.services.station_service import StationNotFoundError, StationService

MAX_SMS_LENGTH = 160

MONTHS_EN = {
    1: "Jan",
    2: "Feb",
    3: "Mar",
    4: "Apr",
    5: "May",
    6: "Jun",
    7: "Jul",
    8: "Aug",
    9: "Sep",
    10: "Oct",
    11: "Nov",
    12: "Dec",
}

MONTHS_HI = {
    1: "जन",
    2: "फर",
    3: "मार्च",
    4: "अप्रैल",
    5: "मई",
    6: "जून",
    7: "जुल",
    8: "अग",
    9: "सित",
    10: "अक्टू",
    11: "नव",
    12: "दिस",
}

PARAM_SHORT_HI = {
    "ph": "pH",
    "fluoride": "फ्लोराइड",
    "nitrate": "नाइट्रेट",
    "ec": "EC",
}

PARAM_SHORT_EN = {
    "ph": "pH",
    "fluoride": "Fluoride",
    "nitrate": "Nitrate",
    "ec": "EC",
}

DISTRICT_ALIASES = {
    "jodhpur": "Jodhpur",
    "जोधपुर": "Jodhpur",
    "barmer": "Barmer",
    "बाड़मेर": "Barmer",
    "nagaur": "Nagaur",
    "नागौर": "Nagaur",
    "pali": "Pali",
    "पाली": "Pali",
    "jaisalmer": "Jaisalmer",
    "जैसलमेर": "Jaisalmer",
}


def _format_month_year(iso_date: Optional[str], lang: Literal["en", "hi"]) -> str:
    if not iso_date:
        return "N/A" if lang == "en" else "अज्ञात"
    try:
        parsed = date.fromisoformat(iso_date)
        month = (MONTHS_EN if lang == "en" else MONTHS_HI)[parsed.month]
        return f"{month} {parsed.year}"
    except ValueError:
        return iso_date


def _enforce_limit(text: str, limit: int = MAX_SMS_LENGTH) -> str:
    """Ensure final SMS string never exceeds 160 characters."""
    cleaned = " ".join(text.split())
    if len(cleaned) <= limit:
        return cleaned
    return cleaned[: limit - 1].rstrip() + "…"


class SMSService:
    """Generates <= 160-character bilingual SMS replies from station/district screening."""

    def __init__(self, station_service: StationService) -> None:
        self.station_service = station_service

    def _pick_featured_parameter(
        self, screening: StationScreeningResponse
    ) -> Optional[ParameterScreeningResult]:
        if not screening.latest_campaign or not screening.latest_campaign.parameters:
            return None
        params = screening.latest_campaign.parameters
        priority = {"fluoride": 4, "nitrate": 3, "ec": 2, "ph": 1}
        return max(
            params,
            key=lambda p: (
                OUTCOME_PRECEDENCE[p.outcome],
                priority.get(p.parameter_key, 0),
            ),
        )

    def _format_station_sms(
        self, screening: StationScreeningResponse, lang: Literal["en", "hi"]
    ) -> str:
        st = screening.station
        campaign = screening.latest_campaign
        sample_label = _format_month_year(st.latest_sample_date, lang)
        featured = self._pick_featured_parameter(screening)
        source = st.source or "CGWB"

        if campaign is None or featured is None:
            if lang == "hi":
                return _enforce_limit(
                    f"{st.station_code}: आकलन उपलब्ध नहीं। स्रोत: {source}। डेमो डेटा।"
                )
            return _enforce_limit(
                f"{st.station_code}: Not assessed. Source: {source}. Demo data."
            )

        outcome = campaign.overall_outcome
        p_key = featured.parameter_key
        p_name = (
            PARAM_SHORT_EN.get(p_key, featured.display_name_en)
            if lang == "en"
            else PARAM_SHORT_HI.get(p_key, featured.display_name_hi)
        )
        val_txt = (
            _format_number(featured.measured_value)
            if featured.measured_value is not None
            else "N/A"
        )
        unit_txt = (
            ""
            if not featured.unit or featured.unit == "pH units"
            else f" {featured.unit}"
        )

        # Look up threshold wording cleanly from the rule configuration
        rule = self.station_service.engine.config.parameters.get(p_key)
        limit_txt = ""
        if rule:
            if rule.rule_type == "range_no_relaxation" and rule.acceptable_min is not None and rule.acceptable_max is not None:
                limit_txt = f"{_format_number(rule.acceptable_min)}-{_format_number(rule.acceptable_max)}"
            elif rule.permissible_max is not None:
                u = "" if rule.canonical_unit == "pH units" else f" {rule.canonical_unit}"
                limit_txt = f"{_format_number(rule.permissible_max)}{u}"

        if lang == "en":
            if outcome == ScreeningOutcome.ABOVE_PERMISSIBLE:
                limit_part = f" ({limit_txt})" if limit_txt else ""
                msg = (
                    f"{st.station_code}: {p_name} {val_txt}{unit_txt} — Above permissible "
                    f"limit{limit_part}. Sample: {sample_label}. Source: {source}. Demo data."
                )
            elif outcome == ScreeningOutcome.ABOVE_ACCEPTABLE_WITHIN_PERMISSIBLE:
                acc_txt = (
                    f"{_format_number(rule.acceptable_max)}"
                    if rule and rule.acceptable_max is not None
                    else ""
                )
                msg = (
                    f"{st.station_code}: {p_name} {val_txt}{unit_txt} — Above acceptable "
                    f"({acc_txt}), within permissible ({limit_txt}). {sample_label}. {source}. Demo."
                )
            elif outcome == ScreeningOutcome.WITHIN_ACCEPTABLE:
                msg = (
                    f"{st.station_code}: Within acceptable limits ({p_name} {val_txt}{unit_txt}). "
                    f"Sample: {sample_label}. Source: {source}. Demo data."
                )
            elif outcome == ScreeningOutcome.DATA_NEEDS_REVIEW:
                msg = (
                    f"{st.station_code}: Data needs review ({p_name} QA/unit check). "
                    f"Sample: {sample_label}. Source: {source}. Demo data."
                )
            else:
                msg = (
                    f"{st.station_code}: Not assessed (lab values pending). "
                    f"Sample: {sample_label}. Source: {source}. Demo data."
                )
            return _enforce_limit(msg)

        # Hindi concise SMS
        if outcome == ScreeningOutcome.ABOVE_PERMISSIBLE:
            limit_part = f" ({limit_txt})" if limit_txt else ""
            msg = (
                f"{st.station_code}: {p_name} {val_txt}{unit_txt} — अनुमेय सीमा{limit_part} से अधिक। "
                f"नमूना: {sample_label}। स्रोत: {source}। डेमो डेटा।"
            )
        elif outcome == ScreeningOutcome.ABOVE_ACCEPTABLE_WITHIN_PERMISSIBLE:
            msg = (
                f"{st.station_code}: {p_name} {val_txt}{unit_txt} — स्वीकार्य से अधिक, अनुमेय में। "
                f"नमूना: {sample_label}। {source}। डेमो डेटा।"
            )
        elif outcome == ScreeningOutcome.WITHIN_ACCEPTABLE:
            msg = (
                f"{st.station_code}: स्वीकार्य सीमा के भीतर ({p_name} {val_txt}{unit_txt})। "
                f"नमूना: {sample_label}। स्रोत: {source}। डेमो डेटा।"
            )
        elif outcome == ScreeningOutcome.DATA_NEEDS_REVIEW:
            msg = (
                f"{st.station_code}: डेटा समीक्षा आवश्यक ({p_name} जांच)। "
                f"नमूना: {sample_label}। स्रोत: {source}। डेमो डेटा।"
            )
        else:
            msg = (
                f"{st.station_code}: आकलन लंबित। "
                f"नमूना: {sample_label}। स्रोत: {source}। डेमो डेटा।"
            )
        return _enforce_limit(msg)

    def _format_district_sms(
        self, district: DistrictSummary, sample_code: str, lang: Literal["en", "hi"]
    ) -> str:
        c = district.outcome_counts
        above_p = c.get(ScreeningOutcome.ABOVE_PERMISSIBLE.value, 0)
        within_p = c.get(ScreeningOutcome.ABOVE_ACCEPTABLE_WITHIN_PERMISSIBLE.value, 0)
        ok = c.get(ScreeningOutcome.WITHIN_ACCEPTABLE.value, 0)

        if lang == "en":
            msg = (
                f"{district.district_en} ({district.station_count} stns): {above_p} above perm, "
                f"{within_p} perm, {ok} acceptable. Text {sample_code} for details. CGWB Demo."
            )
            return _enforce_limit(msg)

        msg = (
            f"{district.district_hi} ({district.station_count} स्टेशन): {above_p} सीमा से अधिक, "
            f"{within_p} अनुमेय, {ok} स्वीकार्य। विवरण हेतु {sample_code} भेजें। डेमो।"
        )
        return _enforce_limit(msg)

    def generate_reply(self, message: str, language: Literal["en", "hi"]) -> SMSResponse:
        raw_query = message.strip()
        upper_tokens = re.findall(r"[A-Za-z0-9]+", raw_query.upper())

        # 1. Try matching a station code token (e.g., "JOD001" or "check JOD001")
        for token in upper_tokens:
            try:
                screening = self.station_service.get_station_screening(token)
                reply = self._format_station_sms(screening, language)
                return SMSResponse(
                    query=raw_query,
                    reply=reply,
                    char_count=len(reply),
                    matched_type="station",
                    station_code=screening.station.station_code,
                    district_en=screening.station.district_en,
                    language=language,
                )
            except StationNotFoundError:
                continue

        # 2. Try matching a district name (English or Hindi)
        lowered = raw_query.lower()
        matched_district: Optional[str] = None
        for alias, canonical in DISTRICT_ALIASES.items():
            if alias in lowered or alias in raw_query:
                matched_district = canonical
                break

        if matched_district:
            districts = self.station_service.list_districts()
            dist_summary = next(
                (d for d in districts if d.district_en == matched_district), None
            )
            if dist_summary:
                dist_stations = self.station_service.list_stations(district=matched_district)
                sample_code = dist_stations[0].station_code if dist_stations else "JOD001"
                reply = self._format_district_sms(dist_summary, sample_code, language)
                return SMSResponse(
                    query=raw_query,
                    reply=reply,
                    char_count=len(reply),
                    matched_type="district",
                    district_en=dist_summary.district_en,
                    language=language,
                )

        # 3. Unknown station code / query validation response
        short_q = raw_query[:18]
        if language == "hi":
            reply = _enforce_limit(
                f"अमान्य कोड '{short_q}'। स्टेशन कोड (जैसे JOD001) या जिला (जैसे Jodhpur) भेजें। डेमो डेटा।"
            )
        else:
            reply = _enforce_limit(
                f"Unknown code '{short_q}'. Send station code (e.g. JOD001) or district (e.g. Jodhpur). Demo data."
            )

        return SMSResponse(
            query=raw_query,
            reply=reply,
            char_count=len(reply),
            matched_type="unknown",
            language=language,
        )
