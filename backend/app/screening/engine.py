"""Deterministic 7-step groundwater quality screening engine.

Processing sequence:
1. Read measured value.
2. Validate measurement and metadata.
3. Verify unit compatibility.
4. Retrieve applicable reference from configuration.
5. Compare measured value with reference.
6. Assign screening outcome.
7. Generate plain-language explanations in English and Hindi.
"""

from datetime import date
import math
from typing import Optional

from app.models.domain import (
    CampaignScreeningResult,
    ParameterScreeningResult,
    RawParameterMeasurement,
    SamplingCampaign,
    ScreeningOutcome,
    ThresholdConfig,
    ThresholdRule,
)

# Severity precedence used to summarize a station or campaign's worst outcome.
OUTCOME_PRECEDENCE: dict[ScreeningOutcome, int] = {
    ScreeningOutcome.ABOVE_PERMISSIBLE: 5,
    ScreeningOutcome.DATA_NEEDS_REVIEW: 4,
    ScreeningOutcome.ABOVE_ACCEPTABLE_WITHIN_PERMISSIBLE: 3,
    ScreeningOutcome.WITHIN_ACCEPTABLE: 2,
    ScreeningOutcome.NOT_ASSESSED: 1,
}

UNCERTAIN_QUALITY_FLAGS = {
    "uncertain",
    "suspect",
    "pending_qa",
    "needs_review",
    "invalid",
    "flagged",
}

DEFAULT_DISPLAY_NAMES: dict[str, tuple[str, str]] = {
    "ph": ("pH", "पीएच (pH)"),
    "fluoride": ("Fluoride", "फ्लोराइड"),
    "nitrate": ("Nitrate", "नाइट्रेट"),
    "ec": ("Electrical Conductivity", "विद्युत चालकता (EC)"),
}


def _normalize_unit(unit: Optional[str]) -> str:
    """Normalize unit strings for reliable compatibility comparison."""
    if not unit:
        return ""
    cleaned = unit.strip().lower()
    # Normalize micro sign variants (U+00B5 and U+03BC) to lowercase 'u'
    cleaned = cleaned.replace("\u00b5", "u").replace("\u03bc", "u")
    return cleaned


def _is_valid_iso_date(value: Optional[str]) -> bool:
    """Verify sample_date follows YYYY-MM-DD."""
    if not value or not isinstance(value, str):
        return False
    try:
        date.fromisoformat(value.strip())
        return True
    except ValueError:
        return False


def _format_number(val: float) -> str:
    """Format numeric readings cleanly without hiding precision."""
    if float(val).is_integer():
        return str(int(val))
    return f"{val:.6f}".rstrip("0").rstrip(".")


class ScreeningEngine:
    """Reusable water-quality screening engine backed by external threshold config."""

    def __init__(self, config: ThresholdConfig) -> None:
        self.config = config

    def _get_display_names(
        self, parameter_key: str, rule: Optional[ThresholdRule]
    ) -> tuple[str, str]:
        if rule is not None:
            return rule.display_name_en, rule.display_name_hi
        return DEFAULT_DISPLAY_NAMES.get(
            parameter_key, (parameter_key.title(), parameter_key)
        )

    def _build_reference_metadata(
        self, rule: Optional[ThresholdRule]
    ) -> tuple[str, str, str, str]:
        if rule is None:
            return (
                "No reference threshold configured",
                "कोई संदर्भ सीमा विन्यास में उपलब्ध नहीं है",
                "Not Configured",
                "No threshold rule available in configuration",
            )
        return (
            rule.reference_summary_en,
            rule.reference_summary_hi,
            rule.authority,
            rule.citation,
        )

    def screen_measurement(
        self,
        parameter_key: str,
        measurement: Optional[RawParameterMeasurement],
        sample_date: str,
        season: str,
        source: str,
        is_demo_data: bool = True,
    ) -> ParameterScreeningResult:
        """Execute the 7-step screening pipeline for a single parameter measurement."""
        # Step 4 lookup helper (used for provenance even if validation triggers review)
        rule = self.config.parameters.get(parameter_key)
        name_en, name_hi = self._get_display_names(parameter_key, rule)
        ref_en, ref_hi, ref_authority, ref_citation = self._build_reference_metadata(rule)
        expected_unit = rule.canonical_unit if rule else None

        # Step 1: Read measured value
        if measurement is None:
            return ParameterScreeningResult(
                parameter_key=parameter_key,
                display_name_en=name_en,
                display_name_hi=name_hi,
                measured_value=None,
                unit=None,
                expected_unit=expected_unit,
                sample_date=sample_date or "Unknown",
                season=season,
                source=source or "Unknown",
                applicable_reference_en=ref_en,
                applicable_reference_hi=ref_hi,
                reference_authority=ref_authority,
                reference_citation=ref_citation,
                outcome=ScreeningOutcome.NOT_ASSESSED,
                explanation_en=(
                    f"{name_en} could not be assessed because no measurement was recorded "
                    f"for sample date {sample_date or 'unknown'}."
                ),
                explanation_hi=(
                    f"नमूना तिथि {sample_date or 'अज्ञात'} के लिए कोई माप दर्ज नहीं होने के कारण "
                    f"{name_hi} का आकलन नहीं किया जा सका।"
                ),
                is_demo_data=is_demo_data,
            )

        value = measurement.value
        unit = measurement.unit
        quality_flag = (measurement.quality_flag or "ok").strip().lower()

        # Step 2: Validate measurement and metadata
        metadata_issues: list[str] = []
        if not _is_valid_iso_date(sample_date):
            metadata_issues.append("missing_or_invalid_sample_date")
        if not source or not source.strip():
            metadata_issues.append("missing_source")
        if quality_flag in UNCERTAIN_QUALITY_FLAGS or (
            value is not None and quality_flag == "not_analyzed"
        ):
            metadata_issues.append(f"quality_flag:{quality_flag}")

        if metadata_issues:
            reason = ", ".join(metadata_issues)
            val_text = _format_number(value) if value is not None else "N/A"
            return ParameterScreeningResult(
                parameter_key=parameter_key,
                display_name_en=name_en,
                display_name_hi=name_hi,
                measured_value=value,
                unit=unit,
                expected_unit=expected_unit,
                sample_date=sample_date or "Unknown",
                season=season,
                source=source or "Unknown",
                applicable_reference_en=ref_en,
                applicable_reference_hi=ref_hi,
                reference_authority=ref_authority,
                reference_citation=ref_citation,
                outcome=ScreeningOutcome.DATA_NEEDS_REVIEW,
                explanation_en=(
                    f"{name_en} ({val_text} {unit or ''}) requires review due to uncertain or "
                    f"incomplete metadata ({reason})."
                ).strip(),
                explanation_hi=(
                    f"अनिश्चित या अधूरे मेटाडेटा ({reason}) के कारण {name_hi} "
                    f"({val_text} {unit or ''}) की समीक्षा आवश्यक है।"
                ).strip(),
                review_reason=reason,
                is_demo_data=is_demo_data,
            )

        # Missing measurement with non-suspect flag -> Not Assessed
        if value is None:
            return ParameterScreeningResult(
                parameter_key=parameter_key,
                display_name_en=name_en,
                display_name_hi=name_hi,
                measured_value=None,
                unit=unit,
                expected_unit=expected_unit,
                sample_date=sample_date,
                season=season,
                source=source,
                applicable_reference_en=ref_en,
                applicable_reference_hi=ref_hi,
                reference_authority=ref_authority,
                reference_citation=ref_citation,
                outcome=ScreeningOutcome.NOT_ASSESSED,
                explanation_en=(
                    f"{name_en} was not assessed for sample {sample_date} because laboratory "
                    f"measurement is pending or unavailable."
                ),
                explanation_hi=(
                    f"नमूना {sample_date} के लिए प्रयोगशाला माप उपलब्ध या पूर्ण नहीं होने के कारण "
                    f"{name_hi} का आकलन नहीं किया गया।"
                ),
                is_demo_data=is_demo_data,
            )

        # Numeric finiteness & physical bounds check (negative values where invalid)
        if math.isnan(value) or math.isinf(value):
            return ParameterScreeningResult(
                parameter_key=parameter_key,
                display_name_en=name_en,
                display_name_hi=name_hi,
                measured_value=None,
                unit=unit,
                expected_unit=expected_unit,
                sample_date=sample_date,
                season=season,
                source=source,
                applicable_reference_en=ref_en,
                applicable_reference_hi=ref_hi,
                reference_authority=ref_authority,
                reference_citation=ref_citation,
                outcome=ScreeningOutcome.DATA_NEEDS_REVIEW,
                explanation_en=f"{name_en} has a non-finite numeric value and requires data review.",
                explanation_hi=f"{name_hi} का संख्यात्मक मान अमान्य है और डेटा समीक्षा आवश्यक है।",
                review_reason="non_finite_value",
                is_demo_data=is_demo_data,
            )

        # Step 4 (early check for unconfigured parameter before unit/bounds validation)
        if rule is None:
            return ParameterScreeningResult(
                parameter_key=parameter_key,
                display_name_en=name_en,
                display_name_hi=name_hi,
                measured_value=value,
                unit=unit,
                expected_unit=None,
                sample_date=sample_date,
                season=season,
                source=source,
                applicable_reference_en=ref_en,
                applicable_reference_hi=ref_hi,
                reference_authority=ref_authority,
                reference_citation=ref_citation,
                outcome=ScreeningOutcome.NOT_ASSESSED,
                explanation_en=(
                    f"{name_en} ({_format_number(value)} {unit or ''}) is not assessed because "
                    f"no reference threshold rule is configured."
                ),
                explanation_hi=(
                    f"{name_hi} ({_format_number(value)} {unit or ''}) के लिए कोई संदर्भ सीमा "
                    f"विन्यासित नहीं होने के कारण आकलन नहीं किया गया।"
                ),
                is_demo_data=is_demo_data,
            )

        # Step 3: Verify unit compatibility before comparing against bounds in canonical_unit
        accepted_normalized = {_normalize_unit(u) for u in rule.accepted_units}
        if _normalize_unit(unit) not in accepted_normalized:
            return ParameterScreeningResult(
                parameter_key=parameter_key,
                display_name_en=name_en,
                display_name_hi=name_hi,
                measured_value=value,
                unit=unit,
                expected_unit=rule.canonical_unit,
                sample_date=sample_date,
                season=season,
                source=source,
                applicable_reference_en=ref_en,
                applicable_reference_hi=ref_hi,
                reference_authority=ref_authority,
                reference_citation=ref_citation,
                outcome=ScreeningOutcome.DATA_NEEDS_REVIEW,
                explanation_en=(
                    f"{name_en} unit '{unit or 'missing'}' is incompatible with expected unit "
                    f"'{rule.canonical_unit}'; data requires review before classification."
                ),
                explanation_hi=(
                    f"{name_hi} की इकाई '{unit or 'अनुपलब्ध'}' अपेक्षित इकाई '{rule.canonical_unit}' "
                    f"के अनुरूप नहीं है; वर्गीकरण से पहले डेटा समीक्षा आवश्यक है।"
                ),
                review_reason="incompatible_unit",
                is_demo_data=is_demo_data,
            )

        min_bound = rule.valid_physical_min if rule.valid_physical_min is not None else 0.0
        max_bound = rule.valid_physical_max
        if value < min_bound or (max_bound is not None and value > max_bound):
            return ParameterScreeningResult(
                parameter_key=parameter_key,
                display_name_en=name_en,
                display_name_hi=name_hi,
                measured_value=value,
                unit=unit,
                expected_unit=expected_unit,
                sample_date=sample_date,
                season=season,
                source=source,
                applicable_reference_en=ref_en,
                applicable_reference_hi=ref_hi,
                reference_authority=ref_authority,
                reference_citation=ref_citation,
                outcome=ScreeningOutcome.DATA_NEEDS_REVIEW,
                explanation_en=(
                    f"{name_en} value {_format_number(value)} {unit or ''} falls outside valid "
                    f"physical measurement bounds and requires review."
                ),
                explanation_hi=(
                    f"{name_hi} का मान {_format_number(value)} {unit or ''} वैध भौतिक सीमा से "
                    f"बाहर है और डेटा समीक्षा आवश्यक है।"
                ),
                review_reason="out_of_physical_bounds",
                is_demo_data=is_demo_data,
            )

        # Step 5 & 6: Compare measured value against configuration rule and assign outcome
        outcome, exp_en, exp_hi = self._evaluate_against_rule(rule, value, sample_date)

        # Step 7: Return complete traceable result with bilingual plain-language explanations
        return ParameterScreeningResult(
            parameter_key=parameter_key,
            display_name_en=name_en,
            display_name_hi=name_hi,
            measured_value=value,
            unit=unit,
            expected_unit=rule.canonical_unit,
            sample_date=sample_date,
            season=season,
            source=source,
            applicable_reference_en=ref_en,
            applicable_reference_hi=ref_hi,
            reference_authority=ref_authority,
            reference_citation=ref_citation,
            outcome=outcome,
            explanation_en=exp_en,
            explanation_hi=exp_hi,
            is_demo_data=is_demo_data,
        )

    def _evaluate_against_rule(
        self, rule: ThresholdRule, value: float, sample_date: str
    ) -> tuple[ScreeningOutcome, str, str]:
        """Compare a validated value against its threshold rule without inventing limits."""
        val_str = _format_number(value)
        unit_label = "" if rule.canonical_unit == "pH units" else f" {rule.canonical_unit}"

        if rule.rule_type == "incomplete":
            return (
                ScreeningOutcome.NOT_ASSESSED,
                f"{rule.display_name_en} ({val_str}{unit_label}) cannot be classified because "
                f"the configured reference rule is incomplete.",
                f"{rule.display_name_hi} ({val_str}{unit_label}) का वर्गीकरण नहीं किया जा सकता "
                f"क्योंकि संदर्भ नियम अपूर्ण है।",
            )

        if rule.rule_type == "range_no_relaxation":
            if rule.acceptable_min is None or rule.acceptable_max is None:
                return (
                    ScreeningOutcome.NOT_ASSESSED,
                    f"{rule.display_name_en} reference range is incomplete; marked Not Assessed.",
                    f"{rule.display_name_hi} की संदर्भ सीमा अपूर्ण है; आकलन नहीं किया गया।",
                )
            low = _format_number(rule.acceptable_min)
            high = _format_number(rule.acceptable_max)
            if rule.acceptable_min <= value <= rule.acceptable_max:
                return (
                    ScreeningOutcome.WITHIN_ACCEPTABLE,
                    f"{rule.display_name_en} is {val_str}{unit_label}, which is within the "
                    f"{rule.authority} acceptable range of {low}–{high} (sample {sample_date}).",
                    f"{rule.display_name_hi} का मान {val_str}{unit_label} है, जो {rule.authority} की "
                    f"स्वीकार्य सीमा {low}–{high} के भीतर है (नमूना {sample_date})।",
                )
            return (
                ScreeningOutcome.ABOVE_PERMISSIBLE,
                f"{rule.display_name_en} is {val_str}{unit_label}, which falls outside the "
                f"{rule.authority} range of {low}–{high} (no relaxation; sample {sample_date}).",
                f"{rule.display_name_hi} का मान {val_str}{unit_label} है, जो {rule.authority} की "
                f"{low}–{high} सीमा से बाहर है (कोई छूट नहीं; नमूना {sample_date})।",
            )

        if rule.rule_type == "dual_upper_limit":
            if rule.acceptable_max is None or rule.permissible_max is None:
                return (
                    ScreeningOutcome.NOT_ASSESSED,
                    f"{rule.display_name_en} thresholds are incomplete; marked Not Assessed.",
                    f"{rule.display_name_hi} की सीमाएं अपूर्ण हैं; आकलन नहीं किया गया।",
                )
            acc = _format_number(rule.acceptable_max)
            perm = _format_number(rule.permissible_max)
            if value <= rule.acceptable_max:
                return (
                    ScreeningOutcome.WITHIN_ACCEPTABLE,
                    f"{rule.display_name_en} is {val_str}{unit_label}, within the {rule.authority} "
                    f"acceptable limit of {acc}{unit_label} (sample {sample_date}).",
                    f"{rule.display_name_hi} का मान {val_str}{unit_label} है, जो {rule.authority} की "
                    f"स्वीकार्य सीमा {acc}{unit_label} के भीतर है (नमूना {sample_date})।",
                )
            if value <= rule.permissible_max:
                return (
                    ScreeningOutcome.ABOVE_ACCEPTABLE_WITHIN_PERMISSIBLE,
                    f"{rule.display_name_en} is {val_str}{unit_label}, above the acceptable limit "
                    f"({acc}{unit_label}) but within the {rule.authority} permissible limit of "
                    f"{perm}{unit_label} (sample {sample_date}).",
                    f"{rule.display_name_hi} का मान {val_str}{unit_label} है, जो स्वीकार्य सीमा "
                    f"({acc}{unit_label}) से अधिक लेकिन {rule.authority} की अनुमेय सीमा "
                    f"{perm}{unit_label} के भीतर है (नमूना {sample_date})।",
                )
            return (
                ScreeningOutcome.ABOVE_PERMISSIBLE,
                f"{rule.display_name_en} is {val_str}{unit_label}, exceeding the {rule.authority} "
                f"permissible limit of {perm}{unit_label} (sample {sample_date}).",
                f"{rule.display_name_hi} का मान {val_str}{unit_label} है, जो {rule.authority} की "
                f"अनुमेय सीमा {perm}{unit_label} से अधिक है (नमूना {sample_date})।",
            )

        if rule.rule_type == "single_upper_limit":
            if rule.permissible_max is None:
                return (
                    ScreeningOutcome.NOT_ASSESSED,
                    f"{rule.display_name_en} upper threshold is missing; marked Not Assessed.",
                    f"{rule.display_name_hi} की ऊपरी सीमा उपलब्ध नहीं है; आकलन नहीं किया गया।",
                )
            limit = _format_number(rule.permissible_max)
            if value <= rule.permissible_max:
                return (
                    ScreeningOutcome.WITHIN_ACCEPTABLE,
                    f"{rule.display_name_en} is {val_str}{unit_label}, within the {rule.authority} "
                    f"threshold of {limit}{unit_label} (sample {sample_date}).",
                    f"{rule.display_name_hi} का मान {val_str}{unit_label} है, जो {rule.authority} की "
                    f"सीमा {limit}{unit_label} के भीतर है (नमूना {sample_date})।",
                )
            return (
                ScreeningOutcome.ABOVE_PERMISSIBLE,
                f"{rule.display_name_en} is {val_str}{unit_label}, exceeding the {rule.authority} "
                f"threshold of {limit}{unit_label} (sample {sample_date}).",
                f"{rule.display_name_hi} का मान {val_str}{unit_label} है, जो {rule.authority} की "
                f"सीमा {limit}{unit_label} से अधिक है (नमूना {sample_date})।",
            )

        return (
            ScreeningOutcome.NOT_ASSESSED,
            f"{rule.display_name_en} could not be assessed under rule type '{rule.rule_type}'.",
            f"नियम प्रकार '{rule.rule_type}' के अंतर्गत {rule.display_name_hi} का आकलन नहीं हो सका।",
        )

    def screen_campaign(self, campaign: SamplingCampaign) -> CampaignScreeningResult:
        """Screen all configured and recorded parameters for one sampling campaign."""
        ordered_keys = list(self.config.parameters.keys())
        for extra_key in campaign.parameters.keys():
            if extra_key not in ordered_keys:
                ordered_keys.append(extra_key)

        results: list[ParameterScreeningResult] = []
        for param_key in ordered_keys:
            measurement = campaign.parameters.get(param_key)
            results.append(
                self.screen_measurement(
                    parameter_key=param_key,
                    measurement=measurement,
                    sample_date=campaign.sample_date,
                    season=campaign.season,
                    source=campaign.source,
                    is_demo_data=campaign.is_demo_data,
                )
            )

        overall = ScreeningOutcome.NOT_ASSESSED
        if results:
            overall = max(results, key=lambda r: OUTCOME_PRECEDENCE[r.outcome]).outcome

        return CampaignScreeningResult(
            campaign_id=campaign.campaign_id,
            sample_date=campaign.sample_date,
            season=campaign.season,
            source=campaign.source,
            overall_outcome=overall,
            parameters=results,
            is_demo_data=campaign.is_demo_data,
        )
