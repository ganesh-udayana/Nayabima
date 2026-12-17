import { useState } from 'react';
import { AppealLetterView } from './components/AppealLetterView';
import { AnalysisResultsView } from './components/AnalysisResultsView';
import { EscalationGuideView } from './components/EscalationGuideView';
import { NewClaimAnalysisView } from './components/NewClaimAnalysisView';
import { OverviewView } from './components/OverviewView';
import { PolicyEvidenceView } from './components/PolicyEvidenceView';
import { ProcessingView } from './components/ProcessingView';
import { WorkspaceShell } from './components/WorkspaceShell';
import {
  DEMO_CLAIM_REPORT,
  DEMO_POLICY_DOC,
  DEMO_PRESETS,
  DEMO_REJECTION_DOC,
  type DemoPresetId,
} from './data/demoClaimData';
import type {
  AppealLetterData,
  AppScreen,
  ClaimAnalysisReport,
  InsuranceType,
  UploadedDocumentInfo,
} from './types/claim';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<AppScreen>('overview');
  const [activeDemoPresetId, setActiveDemoPresetId] = useState<DemoPresetId>('health');
  const [insuranceType, setInsuranceType] = useState<InsuranceType>('Auto-Detect');
  const [policyDoc, setPolicyDoc] = useState<UploadedDocumentInfo | null>(DEMO_POLICY_DOC);
  const [rejectionDoc, setRejectionDoc] = useState<UploadedDocumentInfo | null>(DEMO_REJECTION_DOC);
  const [supportingDocs, setSupportingDocs] = useState<UploadedDocumentInfo[]>([]);
  const [report, setReport] = useState<ClaimAnalysisReport>(DEMO_CLAIM_REPORT);
  const [evidenceTargetPage, setEvidenceTargetPage] = useState<number | undefined>(undefined);

  const handleNavigate = (screen: AppScreen) => {
    if (screen !== 'policy-evidence') {
      setEvidenceTargetPage(undefined);
    }
    setCurrentScreen(screen);
  };

  const handleSelectDemoPreset = (presetId: DemoPresetId) => {
    const preset = DEMO_PRESETS[presetId];
    setActiveDemoPresetId(presetId);
    setInsuranceType(preset.insuranceType);
    setPolicyDoc(preset.policyDoc);
    setRejectionDoc(preset.rejectionDoc);
    setSupportingDocs([]);
    setReport(preset.report);
  };

  const handleLaunchDemoPreset = (presetId: DemoPresetId) => {
    handleSelectDemoPreset(presetId);
    setCurrentScreen('processing');
  };

  const handleInspectClausePage = (pageNumber: number) => {
    setEvidenceTargetPage(pageNumber);
    setCurrentScreen('policy-evidence');
  };

  const handleUpdateAppealLetter = (appealLetter: AppealLetterData) => {
    setReport((prev) => ({ ...prev, appealLetter }));
  };

  const mainClassName =
    currentScreen === 'overview'
      ? 'flex-1 px-4 sm:px-6 lg:px-10 py-8 lg:py-10 max-w-[1160px] w-full mx-auto flex flex-col gap-10'
      : currentScreen === 'policy-evidence'
        ? 'flex-1 px-4 sm:px-6 lg:px-10 py-8 max-w-[1160px] w-full mx-auto flex flex-col gap-6'
        : currentScreen === 'appeal-letter'
          ? 'flex-1 px-4 sm:px-6 lg:px-10 pt-8 pb-24 max-w-[1160px] w-full mx-auto flex flex-col gap-6'
          : 'flex-1 px-4 sm:px-6 lg:px-10 py-8 lg:py-10 max-w-[1160px] w-full mx-auto flex flex-col gap-8';

  return (
    <WorkspaceShell
      currentScreen={currentScreen}
      onNavigate={handleNavigate}
      mainClassName={mainClassName}
    >
      {currentScreen === 'overview' && (
        <OverviewView onNavigate={handleNavigate} onLaunchDemoPreset={handleLaunchDemoPreset} />
      )}

      {currentScreen === 'new-claim-analysis' && (
        <NewClaimAnalysisView
          insuranceType={insuranceType}
          onSetInsuranceType={setInsuranceType}
          activeDemoPresetId={activeDemoPresetId}
          onSelectDemoPreset={handleSelectDemoPreset}
          policyDoc={policyDoc}
          rejectionDoc={rejectionDoc}
          supportingDocs={supportingDocs}
          onSetPolicyDoc={setPolicyDoc}
          onSetRejectionDoc={setRejectionDoc}
          onSetSupportingDocs={setSupportingDocs}
          onStartAnalysis={() => setCurrentScreen('processing')}
        />
      )}

      {currentScreen === 'processing' && (
        <ProcessingView
          insuranceType={insuranceType}
          activeDemoPresetId={activeDemoPresetId}
          policyDoc={policyDoc}
          rejectionDoc={rejectionDoc}
          supportingDocs={supportingDocs}
          onReportReady={(newReport) => setReport(newReport)}
          onViewReport={() => setCurrentScreen('analysis-results')}
          onBackToUpload={() => setCurrentScreen('new-claim-analysis')}
        />
      )}

      {currentScreen === 'analysis-results' && (
        <AnalysisResultsView report={report} onNavigate={handleNavigate} />
      )}

      {currentScreen === 'policy-evidence' && (
        <PolicyEvidenceView report={report} initialPage={evidenceTargetPage} />
      )}

      {currentScreen === 'appeal-letter' && (
        <AppealLetterView
          report={report}
          onUpdateAppealLetter={handleUpdateAppealLetter}
          onNavigate={handleNavigate}
          onInspectClausePage={handleInspectClausePage}
        />
      )}

      {currentScreen === 'escalation-guide' && <EscalationGuideView report={report} />}
    </WorkspaceShell>
  );
}

