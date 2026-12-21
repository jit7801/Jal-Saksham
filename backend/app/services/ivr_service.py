"""Bilingual IVR voice script generation service backed by live screening results."""

from typing import Literal
from app.core.config import settings
from app.models.domain import IVRResponse, IVRSegment, ScreeningOutcome
from app.services.station_service import StationService

OUTCOME_LABELS_HI = {
    ScreeningOutcome.WITHIN_ACCEPTABLE: "स्वीकार्य सीमा के भीतर",
    ScreeningOutcome.ABOVE_ACCEPTABLE_WITHIN_PERMISSIBLE: "स्वीकार्य से अधिक लेकिन अनुमेय सीमा के भीतर",
    ScreeningOutcome.ABOVE_PERMISSIBLE: "अनुमेय सीमा से अधिक",
    ScreeningOutcome.NOT_ASSESSED: "आकलन नहीं किया गया",
    ScreeningOutcome.DATA_NEEDS_REVIEW: "डेटा समीक्षा आवश्यक",
}


class IVRService:
    """Constructs structured bilingual IVR scripts and transcripts for Web Speech API."""

    def __init__(self, station_service: StationService) -> None:
        self.station_service = station_service

    def generate_script(
        self, station_code: str, language: Literal["en", "hi"]
    ) -> IVRResponse:
        screening = self.station_service.get_station_screening(station_code)
        st = screening.station
        campaign = screening.latest_campaign

        if language == "hi":
            station_name = st.name_hi
            district = st.district_hi
            speech_lang: Literal["en-IN", "hi-IN"] = "hi-IN"
            disclaimer = settings.demo_disclaimer_hi
            overall_text = OUTCOME_LABELS_HI[st.overall_outcome]

            segments = [
                IVRSegment(
                    id="greeting",
                    label="अभिवादन",
                    text=(
                        f"जलसक्षम भूजल गुणवत्ता सूचना सेवा में आपका स्वागत है। "
                        f"यह {disclaimer}।"
                    ),
                ),
                IVRSegment(
                    id="station_info",
                    label="स्टेशन विवरण",
                    text=(
                        f"स्टेशन कोड {st.station_code}, {station_name}, जिला {district}। "
                        f"नवीनतम नमूना तिथि {st.latest_sample_date or 'उपलब्ध नहीं'}, स्रोत {st.source}।"
                    ),
                ),
                IVRSegment(
                    id="overall_status",
                    label="समग्र स्थिति",
                    text=f"समग्र स्क्रीनिंग परिणाम: {overall_text}।",
                ),
            ]
            if campaign:
                for p in campaign.parameters:
                    segments.append(
                        IVRSegment(
                            id=f"param_{p.parameter_key}",
                            label=p.display_name_hi,
                            text=p.explanation_hi,
                        )
                    )
            segments.append(
                IVRSegment(
                    id="closing",
                    label="अस्वीकरण",
                    text=f"संदर्भ स्रोत: BIS IS 10500 और CGWB राजस्थान बुलेटिन। {disclaimer}। धन्यवाद।",
                )
            )
        else:
            station_name = st.name_en
            district = st.district_en
            speech_lang = "en-IN"
            disclaimer = settings.demo_disclaimer_en
            segments = [
                IVRSegment(
                    id="greeting",
                    label="Greeting",
                    text=(
                        f"Welcome to JalSaksham groundwater quality information service. "
                        f"Please note: {disclaimer}."
                    ),
                ),
                IVRSegment(
                    id="station_info",
                    label="Station Identity",
                    text=(
                        f"Station {st.station_code}, {station_name}, in {district} district. "
                        f"Latest sample date {st.latest_sample_date or 'unavailable'}, source {st.source}."
                    ),
                ),
                IVRSegment(
                    id="overall_status",
                    label="Overall Screening Outcome",
                    text=f"Overall screening outcome is {st.overall_outcome.value}.",
                ),
            ]
            if campaign:
                for p in campaign.parameters:
                    segments.append(
                        IVRSegment(
                            id=f"param_{p.parameter_key}",
                            label=p.display_name_en,
                            text=p.explanation_en,
                        )
                    )
            segments.append(
                IVRSegment(
                    id="closing",
                    label="Disclaimer & Closing",
                    text=f"References: BIS IS 10500 and CGWB Rajasthan bulletin. {disclaimer}. Thank you.",
                )
            )

        full_transcript = " ".join(seg.text for seg in segments)
        return IVRResponse(
            station_code=st.station_code,
            station_name=station_name,
            district=district,
            language=language,
            speech_lang_code=speech_lang,
            overall_outcome=st.overall_outcome,
            segments=segments,
            full_transcript=full_transcript,
            demo_disclaimer=disclaimer,
        )
