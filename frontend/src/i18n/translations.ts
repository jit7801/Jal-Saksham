import type { Language, ScreeningOutcome } from "../types/api";

export interface TranslationDictionary {
  brand: {
    name: string;
    subtitle: string;
    regionTag: string;
  };
  disclaimer: string;
  nav: {
    dashboard: string;
    sms: string;
    ivr: string;
    offline: string;
    languageLabel: string;
  };
  status: {
    online: string;
    offline: string;
    offlineBadge: string;
    cachedBadge: string;
    liveBadge: string;
    lastSynced: string;
    neverSynced: string;
    loading: string;
    errorTitle: string;
    retry: string;
  };
  outcomes: Record<ScreeningOutcome, string>;
  outcomeDescriptions: Record<ScreeningOutcome, string>;
  parameters: {
    ph: string;
    fluoride: string;
    nitrate: string;
    ec: string;
  };
  seasons: {
    pre_monsoon: string;
    post_monsoon: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    totalStations: string;
    districtFilter: string;
    allDistricts: string;
    outcomeFilter: string;
    allOutcomes: string;
    searchPlaceholder: string;
    clearFilters: string;
    mapTitle: string;
    mapSubtitle: string;
    legendTitle: string;
    tileFallbackNotice: string;
    selectedStation: string;
    openProfile: string;
    openReport: string;
    focusOnMap: string;
    clickMarkerHint: string;
    stationsListTitle: string;
    noStationsMatch: string;
    latestSample: string;
    sourceLabel: string;
    worstParameter: string;
    offlineCachedNotice: string;
  };
  stationProfile: {
    backToDashboard: string;
    printReport: string;
    districtLabel: string;
    blockLabel: string;
    aquiferLabel: string;
    depthLabel: string;
    coordinatesLabel: string;
    latestSampleDate: string;
    seasonLabel: string;
    overallOutcome: string;
    parameterResultsTitle: string;
    measuredValue: string;
    notRecorded: string;
    referenceLimit: string;
    citationLabel: string;
    sourceAttribution: string;
    reviewReasonLabel: string;
    trendTitle: string;
    trendSubtitle: string;
    selectParameter: string;
    thresholdLine: string;
    noChartData: string;
    cachedSnapshotNotice: string;
    stationUnavailableOffline: string;
  };
  sms: {
    title: string;
    subtitle: string;
    simulatedBanner: string;
    phoneHeader: string;
    phoneSubheader: string;
    inputPlaceholder: string;
    sendButton: string;
    charCountLabel: string;
    examplesTitle: string;
    examplePrompts: Array<{ label: string; query: string }>;
    matchedStation: string;
    matchedDistrict: string;
    matchedUnknown: string;
    emptyState: string;
    offlineWarning: string;
  };
  ivr: {
    title: string;
    subtitle: string;
    simulatedBanner: string;
    languageLabel: string;
    districtLabel: string;
    stationLabel: string;
    playButton: string;
    stopButton: string;
    refreshScript: string;
    speakingNow: string;
    readyToPlay: string;
    speechUnsupported: string;
    voiceUnavailable: string;
    transcriptTitle: string;
    segmentLabel: string;
    offlineWarning: string;
  };
  offline: {
    title: string;
    subtitle: string;
    networkStatusTitle: string;
    downloadDistrictTitle: string;
    downloadDescription: string;
    selectDistrict: string;
    downloadButton: string;
    syncingButton: string;
    installAppTitle: string;
    installAppReady: string;
    installButton: string;
    installUnsupported: string;
    cachedDistrictsTitle: string;
    noCachedDistricts: string;
    stationsCached: string;
    syncNow: string;
    removeCache: string;
    viewStations: string;
    syncSuccess: string;
    syncFailedPreserved: string;
    swActive: string;
    swInactive: string;
  };
  report: {
    title: string;
    subtitle: string;
    printButton: string;
    backToStation: string;
    generatedOn: string;
    stationIdentity: string;
    latestResultsTable: string;
    colParameter: string;
    colValue: string;
    colReference: string;
    colOutcome: string;
    colCitation: string;
    explanationsTitle: string;
    methodologyNote: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  en: {
    brand: {
      name: "JalSaksham",
      subtitle: "Groundwater Quality Intelligence",
      regionTag: "Rajasthan • Jodhpur Focus",
    },
    disclaimer: "Illustrative demo data, not a household water test",
    nav: {
      dashboard: "Map & Dashboard",
      sms: "SMS Simulator",
      ivr: "Voice IVR",
      offline: "Offline & Sync",
      languageLabel: "Language",
    },
    status: {
      online: "Online",
      offline: "Offline Mode",
      offlineBadge: "Offline — Serving Cached Data",
      cachedBadge: "Cached Record",
      liveBadge: "Live API",
      lastSynced: "Last synced",
      neverSynced: "Not synced yet",
      loading: "Loading groundwater screening data...",
      errorTitle: "Unable to load data",
      retry: "Retry",
    },
    outcomes: {
      "Within Acceptable Limit": "Within Acceptable Limit",
      "Above Acceptable but Within Permissible":
        "Above Acceptable but Within Permissible",
      "Above Permissible Limit": "Above Permissible Limit",
      "Not Assessed": "Not Assessed",
      "Data Needs Review": "Data Needs Review",
    },
    outcomeDescriptions: {
      "Within Acceptable Limit":
        "All assessed parameters meet BIS IS 10500 acceptable limits or CGWB screening threshold.",
      "Above Acceptable but Within Permissible":
        "At least one parameter exceeds the acceptable limit but stays within the BIS permissible relaxation.",
      "Above Permissible Limit":
        "One or more parameters exceed the permissible limit or CGWB screening threshold.",
      "Not Assessed":
        "Measurements or complete reference classification rules are unavailable for this sample.",
      "Data Needs Review":
        "Invalid units, out-of-bounds readings, or uncertain metadata require quality review.",
    },
    parameters: {
      ph: "pH",
      fluoride: "Fluoride",
      nitrate: "Nitrate",
      ec: "Electrical Conductivity",
    },
    seasons: {
      pre_monsoon: "Pre-Monsoon",
      post_monsoon: "Post-Monsoon",
    },
    dashboard: {
      title: "Groundwater Quality Screening Overview",
      subtitle:
        "Location-based screening across fictional Jodhpur & neighboring Rajasthan monitoring points against BIS IS 10500 & CGWB references.",
      totalStations: "Total Monitoring Stations",
      districtFilter: "District",
      allDistricts: "All Districts",
      outcomeFilter: "Screening Outcome",
      allOutcomes: "All Outcomes",
      searchPlaceholder: "Search by station code (e.g. JOD001) or name...",
      clearFilters: "Reset Filters",
      mapTitle: "Interactive Monitoring Map",
      mapSubtitle:
        "Markers are colored by each station's worst applicable latest screening outcome.",
      legendTitle: "Screening Outcome Legend",
      tileFallbackNotice:
        "Map tiles are currently unreachable (offline or blocked). Station markers and coordinates remain interactive on the fallback canvas.",
      selectedStation: "Selected Station Summary",
      openProfile: "View Full Station Profile",
      openReport: "One-Page A4 Report",
      focusOnMap: "Locate on Map",
      clickMarkerHint:
        "Select any marker on the map or a station card below to inspect detailed parameter readings.",
      stationsListTitle: "Monitoring Stations",
      noStationsMatch: "No monitoring stations match your current filters.",
      latestSample: "Latest Sample",
      sourceLabel: "Source",
      worstParameter: "Primary Driver",
      offlineCachedNotice:
        "Showing locally cached stations stored in IndexedDB because the network is unavailable.",
    },
    stationProfile: {
      backToDashboard: "Back to Dashboard",
      printReport: "Printable A4 Report",
      districtLabel: "District",
      blockLabel: "Block",
      aquiferLabel: "Aquifer Type",
      depthLabel: "Well Depth",
      coordinatesLabel: "Coordinates",
      latestSampleDate: "Latest Sample Date",
      seasonLabel: "Season",
      overallOutcome: "Overall Station Screening",
      parameterResultsTitle: "Parameter-wise Screening Results",
      measuredValue: "Measured Value",
      notRecorded: "Not recorded / Pending",
      referenceLimit: "Applicable Reference",
      citationLabel: "Citation",
      sourceAttribution: "Source Attribution",
      reviewReasonLabel: "QA Review Flag",
      trendTitle: "Pre-Monsoon & Post-Monsoon Historical Trend",
      trendSubtitle:
        "Observed seasonal values plotted against applicable reference thresholds.",
      selectParameter: "Parameter",
      thresholdLine: "Reference Limit",
      noChartData: "No numeric historical readings available for this parameter.",
      cachedSnapshotNotice:
        "Viewing offline cached snapshot. Data shown reflects the last synchronized record, not a live server fetch.",
      stationUnavailableOffline:
        "This station has not been cached for offline viewing. Connect to the network or sync its district in Offline & Sync.",
    },
    sms: {
      title: "Two-Way SMS Query Simulator",
      subtitle:
        "Simulated low-bandwidth SMS channel generating dynamic <=160-character bilingual screening replies from backend data.",
      simulatedBanner:
        "Simulated SMS Service — Replies are generated live from backend screening results and capped at 160 characters.",
      phoneHeader: "JalSaksham SMS",
      phoneSubheader: "Simulated Gateway • 160-char GSM limit",
      inputPlaceholder: "Type station code (JOD001) or district (Jodhpur)...",
      sendButton: "Send SMS",
      charCountLabel: "Characters",
      examplesTitle: "Clickable Example Messages",
      examplePrompts: [
        { label: "JOD001 (Above Permissible)", query: "JOD001" },
        { label: "JOD002 (Within Permissible)", query: "JOD002" },
        { label: "JOD003 (Acceptable)", query: "JOD003" },
        { label: "NAG002 (Needs Review)", query: "NAG002" },
        { label: "Jodhpur District", query: "Jodhpur" },
        { label: "Unknown Code (XYZ999)", query: "XYZ999" },
      ],
      matchedStation: "Station Match",
      matchedDistrict: "District Summary",
      matchedUnknown: "Validation Reply",
      emptyState:
        "Send a station code or district name below, or tap one of the quick examples.",
      offlineWarning:
        "SMS simulator requires an active backend connection to generate live replies.",
    },
    ivr: {
      title: "Voice IVR Screening Simulator",
      subtitle:
        "Accessible audio guidance reading actual station measurements, outcomes, and explanations using the browser Web Speech API.",
      simulatedBanner:
        "Simulated Voice IVR — Uses browser SpeechSynthesis on live backend screening scripts.",
      languageLabel: "Spoken Language",
      districtLabel: "Select District",
      stationLabel: "Select Station",
      playButton: "Play Voice Summary",
      stopButton: "Stop Playback",
      refreshScript: "Reload Script",
      speakingNow: "Speaking summary...",
      readyToPlay: "Ready for voice playback",
      speechUnsupported:
        "Web Speech synthesis is not supported in this browser. Read the full synchronized transcript below.",
      voiceUnavailable:
        "No dedicated voice was detected for the selected language; browser default synthesis or transcript fallback applies.",
      transcriptTitle: "Synchronized Spoken Transcript",
      segmentLabel: "Segment",
      offlineWarning:
        "IVR script generation requires an active backend connection.",
    },
    offline: {
      title: "Offline PWA & District Sync Manager",
      subtitle:
        "Download district datasets into IndexedDB for field access in low-connectivity zones across Rajasthan.",
      networkStatusTitle: "Connectivity & Cache Status",
      downloadDistrictTitle: "Download District for Offline Use",
      downloadDescription:
        "Save station profiles, latest screenings, and seasonal histories locally so they remain accessible when disconnected.",
      selectDistrict: "Choose District",
      downloadButton: "Download & Cache District",
      syncingButton: "Syncing...",
      installAppTitle: "Installable Progressive Web App",
      installAppReady:
        "JalSaksham can be installed as an offline-capable app on this device.",
      installButton: "Install JalSaksham App",
      installUnsupported:
        "Use your browser menu ('Add to Home Screen' / 'Install App') if the install prompt is not shown automatically.",
      cachedDistrictsTitle: "Cached Districts on This Device",
      noCachedDistricts:
        "No districts cached yet. Download Jodhpur or another district above to enable offline station access.",
      stationsCached: "stations cached",
      syncNow: "Re-sync",
      removeCache: "Remove",
      viewStations: "Browse Cached Stations",
      syncSuccess: "District synchronized and stored safely in IndexedDB.",
      syncFailedPreserved:
        "Synchronization failed while offline or unreachable. Existing cached data has been preserved without modification.",
      swActive: "Service Worker Active",
      swInactive: "Service Worker Registering",
    },
    report: {
      title: "JalSaksham — Station Groundwater Quality Screening Report",
      subtitle: "Assisted-Access One-Page Summary (A4 Print Format)",
      printButton: "Print / Save as PDF",
      backToStation: "Back to Station Profile",
      generatedOn: "Report Viewed",
      stationIdentity: "Station Metadata & Location",
      latestResultsTable: "Latest Parameter Screening Summary",
      colParameter: "Parameter",
      colValue: "Measured Value & Unit",
      colReference: "Reference Threshold",
      colOutcome: "Screening Outcome",
      colCitation: "Reference Citation",
      explanationsTitle: "Plain-Language Screening Summary",
      methodologyNote:
        "Screening evaluates measurements against editable BIS IS 10500:2012 limits and the CGWB Rajasthan bulletin EC threshold (3,000 µS/cm).",
    },
  },
  hi: {
    brand: {
      name: "जलसक्षम",
      subtitle: "भूजल गुणवत्ता सूचना मंच",
      regionTag: "राजस्थान • जोधपुर केंद्रित",
    },
    disclaimer: "उदाहरणात्मक डेमो डेटा, यह घरेलू जल परीक्षण नहीं है",
    nav: {
      dashboard: "मानचित्र व डैशबोर्ड",
      sms: "SMS सिम्युलेटर",
      ivr: "वॉयस IVR",
      offline: "ऑफ़लाइन व सिंक",
      languageLabel: "भाषा",
    },
    status: {
      online: "ऑनलाइन",
      offline: "ऑफ़लाइन मोड",
      offlineBadge: "ऑफ़लाइन — कैश्ड डेटा प्रदर्शित",
      cachedBadge: "कैश्ड रिकॉर्ड",
      liveBadge: "लाइव API",
      lastSynced: "अंतिम सिंक",
      neverSynced: "अभी सिंक नहीं हुआ",
      loading: "भूजल स्क्रीनिंग डेटा लोड हो रहा है...",
      errorTitle: "डेटा लोड करने में असमर्थ",
      retry: "पुनः प्रयास करें",
    },
    outcomes: {
      "Within Acceptable Limit": "स्वीकार्य सीमा के भीतर",
      "Above Acceptable but Within Permissible":
        "स्वीकार्य से अधिक, अनुमेय सीमा के भीतर",
      "Above Permissible Limit": "अनुमेय सीमा से अधिक",
      "Not Assessed": "आकलन नहीं किया गया",
      "Data Needs Review": "डेटा समीक्षा आवश्यक",
    },
    outcomeDescriptions: {
      "Within Acceptable Limit":
        "सभी आकलित पैरामीटर BIS IS 10500 स्वीकार्य सीमा या CGWB स्क्रीनिंग सीमा के भीतर हैं।",
      "Above Acceptable but Within Permissible":
        "कम से कम एक पैरामीटर स्वीकार्य सीमा से अधिक है, परंतु BIS अनुमेय सीमा के भीतर है।",
      "Above Permissible Limit":
        "एक या अधिक पैरामीटर अनुमेय सीमा या CGWB स्क्रीनिंग सीमा से अधिक हैं।",
      "Not Assessed":
        "इस नमूने के लिए माप या पूर्ण संदर्भ वर्गीकरण नियम उपलब्ध नहीं हैं।",
      "Data Needs Review":
        "अमान्य इकाई, सीमा से बाहर मान, या अनिश्चित मेटाडेटा के कारण डेटा समीक्षा आवश्यक है।",
    },
    parameters: {
      ph: "पीएच (pH)",
      fluoride: "फ्लोराइड",
      nitrate: "नाइट्रेट",
      ec: "विद्युत चालकता (EC)",
    },
    seasons: {
      pre_monsoon: "मानसून-पूर्व",
      post_monsoon: "मानसून-पश्चात",
    },
    dashboard: {
      title: "भूजल गुणवत्ता स्क्रीनिंग अवलोकन",
      subtitle:
        "BIS IS 10500 और CGWB संदर्भों के विरुद्ध जोधपुर तथा निकटवर्ती राजस्थान जिलों के काल्पनिक निगरानी केंद्रों की स्थान-आधारित स्क्रीनिंग।",
      totalStations: "कुल निगरानी स्टेशन",
      districtFilter: "जिला",
      allDistricts: "सभी जिले",
      outcomeFilter: "स्क्रीनिंग परिणाम",
      allOutcomes: "सभी परिणाम",
      searchPlaceholder: "स्टेशन कोड (जैसे JOD001) या नाम से खोजें...",
      clearFilters: "फ़िल्टर रीसेट करें",
      mapTitle: "इंटरैक्टिव निगरानी मानचित्र",
      mapSubtitle:
        "प्रत्येक स्टेशन के नवीनतम सबसे गंभीर स्क्रीनिंग परिणाम के अनुसार मार्कर रंगीन हैं।",
      legendTitle: "स्क्रीनिंग परिणाम संकेतिका",
      tileFallbackNotice:
        "मानचित्र टाइलें वर्तमान में उपलब्ध नहीं हैं (ऑफ़लाइन या अवरुद्ध)। फ़ॉलबैक कैनवास पर स्टेशन मार्कर और निर्देशांक अभी भी सक्रिय हैं।",
      selectedStation: "चयनित स्टेशन सारांश",
      openProfile: "पूरा स्टेशन प्रोफ़ाइल देखें",
      openReport: "एक-पृष्ठ A4 रिपोर्ट",
      focusOnMap: "मानचित्र पर देखें",
      clickMarkerHint:
        "विस्तृत पैरामीटर माप देखने के लिए मानचित्र पर किसी भी मार्कर या नीचे स्टेशन कार्ड का चयन करें।",
      stationsListTitle: "निगरानी स्टेशन",
      noStationsMatch: "आपके वर्तमान फ़िल्टर से कोई स्टेशन मेल नहीं खाता।",
      latestSample: "नवीनतम नमूना",
      sourceLabel: "स्रोत",
      worstParameter: "मुख्य कारक",
      offlineCachedNotice:
        "नेटवर्क अनुपलब्ध होने के कारण IndexedDB में स्थानीय रूप से सहेजे गए स्टेशन दिखाए जा रहे हैं।",
    },
    stationProfile: {
      backToDashboard: "डैशबोर्ड पर वापस जाएं",
      printReport: "प्रिंट योग्य A4 रिपोर्ट",
      districtLabel: "जिला",
      blockLabel: "ब्लॉक",
      aquiferLabel: "जलभृत प्रकार",
      depthLabel: "कुआं/बोरवेल गहराई",
      coordinatesLabel: "निर्देशांक",
      latestSampleDate: "नवीनतम नमूना तिथि",
      seasonLabel: "मौसम",
      overallOutcome: "समग्र स्टेशन स्क्रीनिंग",
      parameterResultsTitle: "पैरामीटर-वार स्क्रीनिंग परिणाम",
      measuredValue: "मापा गया मान",
      notRecorded: "दर्ज नहीं / लंबित",
      referenceLimit: "लागू संदर्भ सीमा",
      citationLabel: "संदर्भ उद्धरण",
      sourceAttribution: "स्रोत",
      reviewReasonLabel: "QA समीक्षा कारण",
      trendTitle: "मानसून-पूर्व व मानसून-पश्चात ऐतिहासिक रुझान",
      trendSubtitle:
        "लागू संदर्भ सीमा के साथ मौसमी मापों का ऐतिहासिक ग्राफ़।",
      selectParameter: "पैरामीटर",
      thresholdLine: "संदर्भ सीमा",
      noChartData: "इस पैरामीटर के लिए कोई संख्यात्मक ऐतिहासिक डेटा उपलब्ध नहीं है।",
      cachedSnapshotNotice:
        "ऑफ़लाइन कैश्ड स्नैपशॉट प्रदर्शित है। यह अंतिम सिंक किया गया रिकॉर्ड है, लाइव सर्वर डेटा नहीं।",
      stationUnavailableOffline:
        "यह स्टेशन ऑफ़लाइन देखने के लिए कैश नहीं किया गया है। नेटवर्क से जुड़ें या ऑफ़लाइन व सिंक पृष्ठ से इसका जिला डाउनलोड करें।",
    },
    sms: {
      title: "दो-तरफ़ा SMS क्वेरी सिम्युलेटर",
      subtitle:
        "बैकएंड डेटा से <=160 अक्षरों में गतिशील द्विभाषी स्क्रीनिंग उत्तर उत्पन्न करने वाला सिम्युलेटेड कम-बैंडविड्थ SMS चैनल।",
      simulatedBanner:
        "सिम्युलेटेड SMS सेवा — उत्तर लाइव बैकएंड स्क्रीनिंग परिणामों से बनते हैं और अधिकतम 160 अक्षरों के होते हैं।",
      phoneHeader: "जलसक्षम SMS",
      phoneSubheader: "सिम्युलेटेड गेटवे • 160-अक्षर सीमा",
      inputPlaceholder: "स्टेशन कोड (JOD001) या जिला (Jodhpur) लिखें...",
      sendButton: "SMS भेजें",
      charCountLabel: "अक्षर",
      examplesTitle: "उदाहरण संदेश (क्लिक करें)",
      examplePrompts: [
        { label: "JOD001 (अनुमेय से अधिक)", query: "JOD001" },
        { label: "JOD002 (अनुमेय के भीतर)", query: "JOD002" },
        { label: "JOD003 (स्वीकार्य)", query: "JOD003" },
        { label: "NAG002 (समीक्षा आवश्यक)", query: "NAG002" },
        { label: "जोधपुर जिला", query: "Jodhpur" },
        { label: "अमान्य कोड (XYZ999)", query: "XYZ999" },
      ],
      matchedStation: "स्टेशन मिलान",
      matchedDistrict: "जिला सारांश",
      matchedUnknown: "सत्यापन उत्तर",
      emptyState:
        "नीचे स्टेशन कोड या जिला नाम भेजें, या त्वरित उदाहरणों में से किसी एक पर टैप करें।",
      offlineWarning:
        "लाइव उत्तर उत्पन्न करने के लिए SMS सिम्युलेटर को सक्रिय बैकएंड कनेक्शन की आवश्यकता है।",
    },
    ivr: {
      title: "वॉयस IVR स्क्रीनिंग सिम्युलेटर",
      subtitle:
        "ब्राउज़र Web Speech API का उपयोग करके स्टेशन के वास्तविक माप, परिणाम और स्पष्टीकरण सुनाने वाली सुगम ध्वनि सेवा।",
      simulatedBanner:
        "सिम्युलेटेड वॉयस IVR — लाइव बैकएंड स्क्रिप्ट पर ब्राउज़र SpeechSynthesis का उपयोग करता है।",
      languageLabel: "बोली जाने वाली भाषा",
      districtLabel: "जिला चुनें",
      stationLabel: "स्टेशन चुनें",
      playButton: "ध्वनि सारांश चलाएं",
      stopButton: "रोकें",
      refreshScript: "स्क्रिप्ट रीलोड करें",
      speakingNow: "सारांश सुनाया जा रहा है...",
      readyToPlay: "ध्वनि चलाने के लिए तैयार",
      speechUnsupported:
        "इस ब्राउज़र में Web Speech ध्वनि संश्लेषण समर्थित नहीं है। कृपया नीचे पूर्ण लिखित प्रतिलिपि पढ़ें।",
      voiceUnavailable:
        "चयनित भाषा के लिए समर्पित वॉयस नहीं मिली; ब्राउज़र की डिफ़ॉल्ट ध्वनि या लिखित प्रतिलिपि फ़ॉलबैक लागू है।",
      transcriptTitle: "सिंक्रनाइज़्ड लिखित प्रतिलिपि",
      segmentLabel: "खंड",
      offlineWarning:
        "IVR स्क्रिप्ट बनाने के लिए सक्रिय बैकएंड कनेक्शन की आवश्यकता है।",
    },
    offline: {
      title: "ऑफ़लाइन PWA और जिला सिंक प्रबंधक",
      subtitle:
        "राजस्थान के कम-नेटवर्क क्षेत्रों में उपयोग के लिए जिले का डेटा IndexedDB में डाउनलोड करें।",
      networkStatusTitle: "कनेक्टिविटी और कैश स्थिति",
      downloadDistrictTitle: "ऑफ़लाइन उपयोग के लिए जिला डाउनलोड करें",
      downloadDescription:
        "स्टेशन प्रोफ़ाइल, नवीनतम स्क्रीनिंग और ऐतिहासिक रुझान स्थानीय रूप से सहेजें ताकि इंटरनेट बंद होने पर भी उपलब्ध रहें।",
      selectDistrict: "जिला चुनें",
      downloadButton: "जिला डाउनलोड और कैश करें",
      syncingButton: "सिंक हो रहा है...",
      installAppTitle: "इंस्टॉल योग्य प्रोग्रेसिव वेब ऐप (PWA)",
      installAppReady:
        "जलसक्षम को इस डिवाइस पर ऑफ़लाइन-सक्षम ऐप के रूप में इंस्टॉल किया जा सकता है।",
      installButton: "जलसक्षम ऐप इंस्टॉल करें",
      installUnsupported:
        "यदि इंस्टॉल बटन स्वतः न दिखे, तो अपने ब्राउज़र मेनू ('Add to Home Screen' / 'Install App') का उपयोग करें।",
      cachedDistrictsTitle: "इस डिवाइस पर कैश्ड जिले",
      noCachedDistricts:
        "अभी कोई जिला कैश नहीं है। ऑफ़लाइन स्टेशन एक्सेस के लिए ऊपर से जोधपुर या कोई अन्य जिला डाउनलोड करें।",
      stationsCached: "स्टेशन कैश्ड",
      syncNow: "पुनः सिंक",
      removeCache: "हटाएं",
      viewStations: "कैश्ड स्टेशन देखें",
      syncSuccess: "जिला सफलतापूर्वक सिंक होकर IndexedDB में सहेजा गया।",
      syncFailedPreserved:
        "ऑफ़लाइन या नेटवर्क त्रुटि के कारण सिंक विफल रहा। पहले से सहेजा गया कैश्ड डेटा सुरक्षित रखा गया है।",
      swActive: "सर्विस वर्कर सक्रिय",
      swInactive: "सर्विस वर्कर पंजीकृत हो रहा है",
    },
    report: {
      title: "जलसक्षम — स्टेशन भूजल गुणवत्ता स्क्रीनिंग रिपोर्ट",
      subtitle: "सहायता-प्राप्त एक-पृष्ठ सारांश (A4 प्रिंट प्रारूप)",
      printButton: "प्रिंट करें / PDF सहेजें",
      backToStation: "स्टेशन प्रोफ़ाइल पर लौटें",
      generatedOn: "रिपोर्ट देखी गई",
      stationIdentity: "स्टेशन पहचान एवं स्थान",
      latestResultsTable: "नवीनतम पैरामीटर स्क्रीनिंग सारांश",
      colParameter: "पैरामीटर",
      colValue: "मापा मान व इकाई",
      colReference: "संदर्भ सीमा",
      colOutcome: "स्क्रीनिंग परिणाम",
      colCitation: "संदर्भ स्रोत",
      explanationsTitle: "सरल भाषा में स्क्रीनिंग सारांश",
      methodologyNote:
        "स्क्रीनिंग संपादन योग्य BIS IS 10500:2012 सीमाओं और CGWB राजस्थान बुलेटिन EC सीमा (3,000 µS/cm) के आधार पर की जाती है।",
    },
  },
};
