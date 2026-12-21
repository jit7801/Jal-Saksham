import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { LanguageProvider } from "./i18n/LanguageContext";
import { DashboardPage } from "./pages/DashboardPage";
import { IvrSimulatorPage } from "./pages/IvrSimulatorPage";
import { OfflinePage } from "./pages/OfflinePage";
import { SmsSimulatorPage } from "./pages/SmsSimulatorPage";
import { StationProfilePage } from "./pages/StationProfilePage";
import { StationReportPage } from "./pages/StationReportPage";

export const App: React.FC = () => {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/stations/:stationCode" element={<StationProfilePage />} />
            <Route path="/stations/:stationCode/report" element={<StationReportPage />} />
            <Route path="/sms" element={<SmsSimulatorPage />} />
            <Route path="/ivr" element={<IvrSimulatorPage />} />
            <Route path="/offline" element={<OfflinePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </LanguageProvider>
  );
};

export default App;
