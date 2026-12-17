import type { ClaimAnalysisReport, UploadedDocumentInfo, VerdictType } from '../types/claim';

export const DEMO_POLICY_DOC: UploadedDocumentInfo = {
  id: 'demo-policy',
  name: 'StarHealth_Comprehensive_Policy_2025.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 5033164,
  pageCountEstimate: 42,
  isDemo: true,
};

export const DEMO_REJECTION_DOC: UploadedDocumentInfo = {
  id: 'demo-rejection',
  name: 'TPA_Claim_Repudiation_CLM8842.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 655360,
  pageCountEstimate: 3,
  isDemo: true,
};

export const DEMO_VERDICT_VARIANTS: Record<
  VerdictType,
  {
    badgeText: string;
    title: string;
    summary: string;
    availability: string;
  }
> = {
  green: {
    badgeText: 'GREEN VERDICT',
    title: 'GREEN — Strong Appeal',
    summary:
      'Verified policy clauses directly contradict the insurer’s cited waiting period exclusion. Continuous coverage credit is established on Page 14.',
    availability: 'Strong (5 Verified Clauses)',
  },
  amber: {
    badgeText: 'AMBER VERDICT',
    title: 'AMBER — Appeal May Be Arguable',
    summary:
      'Your policy contains a 36-month Pre-Existing Disease (PED) waiting period, but portability credit under Clause 4.1(b) and IRDAI norms may waive or reduce this period if prior continuous policy certificates are attached.',
    availability: 'Partial (5 Verified Clauses)',
  },
  red: {
    badgeText: 'RED VERDICT',
    title: 'RED — Rejection Appears Valid',
    summary:
      'The policy schedule confirms an active waiting period without portability credit, and the cited exclusion aligns with the submitted medical record.',
    availability: 'Limited (3 Verified Clauses)',
  },
};

export const DEMO_CLAIM_REPORT: ClaimAnalysisReport = {
  summary: {
    insuranceType: 'Health Insurance',
    claimNumber: 'CLM-IND-2026-08842',
    policyNumber: 'SH-COM-449102-25',
    rejectionDate: '14 Nov 2026',
    rejectionReason: 'Pre-Existing Disease Waiting Period',
    citedClause: 'Clause 4.1 (Page 14)',
    insurerName: 'Star Health & Allied Insurance Co. Ltd. (Demo Insurer)',
    insurerAddress: 'No. 1, New Tank Street, Valluvar Kottam High Road, Chennai – 600034',
    policyFileName: 'Policy_Wording_2025.pdf',
    policyMeta: '4.8 MB • 42 pages • Searchable PDF',
    rejectionFileName: 'TPA_Claim_Repudiation_CLM8842.pdf',
    rejectionMeta: '640 KB • 3 pages • Searchable PDF',
    supportingFileNames: [],
    totalPages: 42,
    isDemo: true,
  },
  verdictDetail: {
    verdict: 'amber',
    evidenceAvailabilityLabel: 'Partial (5 Verified Clauses)',
    title: 'AMBER — Appeal May Be Arguable',
    summary:
      'Your policy contains a 36-month Pre-Existing Disease (PED) waiting period, but portability credit under Clause 4.1(b) and IRDAI norms may waive or reduce this period if prior continuous policy certificates are attached.',
    reasonsSupportingAppeal: [
      {
        clauseRef: 'Clause 4.1(b) (Page 14):',
        text: 'Prior continuous coverage portability credit reduces the 36-month waiting period.',
      },
      {
        clauseRef: 'Clause 6.4 (Page 22):',
        text: 'Hospitalization for acute cardiac symptoms was not documented as a pre-existing diagnosis prior to policy inception.',
      },
      {
        clauseRef: 'Burden of Proof:',
        text: 'Rejection letter does not cite specific pre-policy medical records establishing prior diagnosis.',
      },
    ],
    reasonsSupportingRejection: [
      {
        clauseRef: 'Clause 4.1 (Page 14):',
        text: 'Standard 36-month PED exclusion applies if no prior policy portability was declared at proposal stage.',
      },
      {
        clauseRef: 'Discharge Summary Note:',
        text: 'Treating physician noted a 4-year history of borderline hypertension in clinical history.',
      },
    ],
    missingInformation: [
      'Prior insurer policy schedule (2022–2025) confirming continuous renewal without break.',
      'Treating doctor’s clarification certificate separating current acute event from historical hypertension.',
    ],
  },
  rejectionExplanation: {
    originalRejectionReason:
      '“Claim repudiated under Clause 4.1 (Pre-Existing Disease Waiting Period of 36 months) as insured was diagnosed with hypertension prior to policy inception.”',
    simpleEnglishExplanation:
      'The insurer is saying your current hospitalization is linked to a health condition that existed before you bought this policy, and the 3-year waiting period has not finished yet.',
    whyInsurerAppliedClause:
      'The hospital discharge summary mentions a multi-year history of elevated blood pressure, which the claims assessor treated as an undisclosed or waiting-period-bound pre-existing condition.',
    whatPolicyActuallyStates:
      'Clause 4.1(b) (Page 14) explicitly grants waiting-period credit for years served under a ported policy, and Clause 6.4 (Page 22) requires direct medical nexus—not merely an incidental comorbidity note.',
  },
  policyPages: [
    {
      pageNumber: 14,
      sectionLabel: 'SECTION IV — STANDARD EXCLUSIONS',
      heading: '4.1 Pre-Existing Diseases (Code – Excl01)',
      paragraphs: [
        {
          text: 'a) Expenses related to the treatment of a pre-existing Disease (PED) and its direct complications shall be excluded until the expiry of 36 months of continuous coverage after the date of inception of the first policy with insurer.',
        },
        {
          label: 'b) Portability Credit:',
          text: 'In case of enhancement of sum insured or porting from another Indian general/health insurer, the waiting period already served under the previous continuous policy shall be credited toward Clause 4.1(a).',
          highlighted: true,
        },
        {
          text: 'c) Coverage under the policy after the expiry of 36 months for any pre-existing disease is subject to the same being declared at the time of application and accepted by the Company.',
        },
      ],
    },
    {
      pageNumber: 22,
      sectionLabel: 'SECTION VI — CLAIM ADJUDICATION & CAUSATION',
      heading: '6.4 Proximate Cause & Direct Medical Nexus',
      paragraphs: [
        {
          label: 'a) Direct Attributability:',
          text: 'An exclusion under Section IV applies only where the proximate cause of hospitalization is directly attributable to the excluded condition, supported by diagnostic or clinical records.',
          highlighted: true,
        },
        {
          text: 'b) Incidental or secondary historical observations recorded during admission triage do not independently bar coverage for an acute emergency unless direct causation is medically established.',
        },
        {
          text: 'c) Where medical evidence is ambiguous, the insurer shall seek a treating physician’s clarification prior to final repudiation.',
        },
      ],
    },
  ],
  evidenceClauses: [
    {
      id: 'ev-1',
      clauseNumber: 'Clause 4.1(b)',
      pageNumber: 14,
      relevanceLabel: 'High Relevance',
      polarity: 'appeal',
      title: 'Portability Credit for Continuous Coverage',
      quote:
        '“...the waiting period already served under the previous continuous policy shall be credited toward Clause 4.1(a).”',
      explanation:
        'If prior coverage exceeded 36 months without break, the waiting period exclusion cannot be enforced.',
    },
    {
      id: 'ev-2',
      clauseNumber: 'Clause 6.4',
      pageNumber: 22,
      relevanceLabel: 'High Relevance',
      polarity: 'appeal',
      title: 'Direct Medical Nexus Requirement',
      quote:
        '“An exclusion under Section IV applies only where the proximate cause of hospitalization is directly attributable to the excluded condition.”',
      explanation:
        'Incidental mention of hypertension in clinical notes does not automatically establish causation for an acute admission.',
    },
    {
      id: 'ev-3',
      clauseNumber: 'Clause 4.1(a)',
      pageNumber: 14,
      relevanceLabel: 'Direct Match',
      polarity: 'rejection',
      title: 'Standard 36-Month PED Waiting Period',
      quote:
        '“Expenses related to the treatment of a pre-existing Disease (PED) and its direct complications shall be excluded until the expiry of 36 months...”',
      explanation:
        'This is the primary clause the insurer invoked; it remains valid unless portability credit or non-nexus is demonstrated.',
    },
  ],
  appealLetter: {
    toName: 'To: The Grievance Redressal Officer (GRO)',
    insurerName: 'Star Health & Allied Insurance Co. Ltd. (Demo Insurer)',
    insurerAddress: 'No. 1, New Tank Street, Valluvar Kottam High Road, Chennai – 600034',
    date: '16 Dec 2026',
    claimNumber: 'CLM-IND-2026-08842',
    policyNumber: 'SH-COM-449102-25',
    subject: 'Formal Representation Against Claim Repudiation – Claim No. CLM-IND-2026-08842',
    salutation: 'Dear Sir / Madam,',
    openingParagraph:
      'I am writing to formally request a reconsideration of the claim repudiation notice dated 14 November 2026 regarding my hospitalization claim (CLM-IND-2026-08842) under Policy No. SH-COM-449102-25. The claim was rejected citing',
    citedClauseBadge: 'Clause 4.1 (Pre-Existing Disease Waiting Period of 36 months)',
    groundsIntro: 'A careful review of the policy wording demonstrates two material grounds supporting coverage:',
    groundsBullets: [
      {
        title: 'Portability Credit',
        clauseCitation: 'Clause 4.1(b), Page 14',
        detail:
          'The policy explicitly provides that waiting periods served under prior continuous health insurance coverage are credited toward the 36-month requirement.',
      },
      {
        title: 'Direct Medical Nexus',
        clauseCitation: 'Clause 6.4, Page 22',
        detail:
          'Exclusions apply only where the proximate cause of hospitalization is directly attributable to the excluded condition. The treating physician’s note regarding historical blood pressure does not establish causation for the acute cardiac event.',
      },
    ],
    requestParagraph:
      'In light of the above verified policy clauses and enclosed supporting records (prior policy continuity schedule and treating physician’s clarification), I respectfully request that you review and settle Claim No. CLM-IND-2026-08842 in accordance with the policy terms.',
    signOff: 'Sincerely,',
    policyholderName: '[Policyholder Full Name]',
    policyholderContact: 'Policyholder • Contact: [Phone / Email]',
    citedClausesSummary: [
      {
        clauseNumber: 'Clause 4.1(b)',
        pageNumber: 14,
        title: 'Portability Credit',
        summary: 'Credits waiting period served under prior continuous coverage.',
      },
      {
        clauseNumber: 'Clause 6.4',
        pageNumber: 22,
        title: 'Proximate Cause Nexus',
        summary: 'Requires direct medical causation between excluded condition and admission.',
      },
    ],
  },
  ragMetadata: {
    sessionId: 'demo-session',
    insuranceType: 'Health Insurance',
    documentsIndexed: 2,
    pagesParsed: 45,
    chunksIndexed: 68,
    queriesExecuted: [
      'Clause 4.1 Pre-Existing Disease waiting period exclusion',
      'Portability credit continuous coverage prior policy',
      'Proximate cause direct medical nexus comorbidity',
    ],
    topConfidenceScore: 0.89,
    lowConfidence: false,
    topRetrievedChunks: [
      {
        chunkId: 'policy-p14-c2',
        fileName: 'StarHealth_Comprehensive_Policy_2025.pdf',
        docRole: 'policy',
        pageNumber: 14,
        sectionHeading: '4.1 Pre-Existing Diseases (Code – Excl01)',
        excerpt:
          'b) Portability Credit: In case of enhancement of sum insured or porting from another Indian general/health insurer, the waiting period already served under the previous continuous policy shall be credited toward Clause 4.1(a).',
        denseScore: 0.89,
        bm25Score: 14.2,
        rrfScore: 0.0328,
      },
      {
        chunkId: 'policy-p22-c1',
        fileName: 'StarHealth_Comprehensive_Policy_2025.pdf',
        docRole: 'policy',
        pageNumber: 22,
        sectionHeading: '6.4 Proximate Cause & Direct Medical Nexus',
        excerpt:
          'An exclusion under Section IV applies only where the proximate cause of hospitalization is directly attributable to the excluded condition, supported by diagnostic or clinical records.',
        denseScore: 0.84,
        bm25Score: 11.6,
        rrfScore: 0.0314,
      },
      {
        chunkId: 'policy-p14-c1',
        fileName: 'StarHealth_Comprehensive_Policy_2025.pdf',
        docRole: 'policy',
        pageNumber: 14,
        sectionHeading: '4.1 Pre-Existing Diseases (Code – Excl01)',
        excerpt:
          'Expenses related to the treatment of a pre-existing Disease (PED) and its direct complications shall be excluded until the expiry of 36 months of continuous coverage...',
        denseScore: 0.81,
        bm25Score: 12.9,
        rrfScore: 0.0309,
      },
    ],
  },
};

export type DemoPresetId = 'health' | 'motor' | 'life';

export interface DemoPresetBundle {
  id: DemoPresetId;
  label: string;
  shortTag: string;
  insuranceType: 'Health Insurance' | 'Motor / Vehicle Insurance' | 'Life / Term Insurance';
  policyDoc: UploadedDocumentInfo;
  rejectionDoc: UploadedDocumentInfo;
  report: ClaimAnalysisReport;
}

const MOTOR_POLICY_DOC: UploadedDocumentInfo = {
  id: 'demo-motor-policy',
  name: 'HDFC_ERGO_Motor_ZeroDep_2025.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 3420160,
  pageCountEstimate: 28,
  isDemo: true,
};

const MOTOR_REJECTION_DOC: UploadedDocumentInfo = {
  id: 'demo-motor-rejection',
  name: 'Motor_Surveyor_Disallowance_MOT419.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 412800,
  pageCountEstimate: 2,
  isDemo: true,
};

const MOTOR_CLAIM_REPORT: ClaimAnalysisReport = {
  summary: {
    insuranceType: 'Motor / Vehicle Insurance',
    claimNumber: 'MOT-2026-04198',
    policyNumber: 'MO-ZD-902314-25',
    rejectionDate: '02 Dec 2026',
    rejectionReason: 'Partial Disallowance: Fibreglass & Bumper Parts Depreciation + Hydrostatic Lock Exclusion',
    citedClause: 'Section I(2) & Endorsement IMT-23 (Page 9)',
    insurerName: 'HDFC ERGO General Insurance Co. Ltd. (Demo Insurer)',
    insurerAddress: '1st Floor, HDFC House, 165-166 Backbay Reclamation, Mumbai – 400020',
    policyFileName: 'HDFC_ERGO_Motor_ZeroDep_2025.pdf',
    policyMeta: '3.3 MB • 28 pages • Searchable PDF',
    rejectionFileName: 'Motor_Surveyor_Disallowance_MOT419.pdf',
    rejectionMeta: '403 KB • 2 pages • Searchable PDF',
    supportingFileNames: [],
    totalPages: 28,
    isDemo: true,
  },
  verdictDetail: {
    verdict: 'green',
    evidenceAvailabilityLabel: 'Strong (4 Verified Clauses)',
    title: 'GREEN — Strong Appeal Against Parts Disallowance',
    summary:
      'Your policy schedule carries active Add-On Endorsement Nil Depreciation (Plan B) and Engine Protect Plus on Page 19, which explicitly override standard Section I depreciation deductions and hydrostatic engine exclusions.',
    reasonsSupportingAppeal: [
      {
        clauseRef: 'Add-On Endorsement ZD-01 (Page 19):',
        text: 'Zero-Depreciation cover waives 50% rubber/plastic/nylon and 30% fibre deductions up to 2 claims per policy year.',
      },
      {
        clauseRef: 'Engine Protect Add-On EP-02 (Page 21):',
        text: 'Consequential damage to engine internals due to water ingression is covered when vehicle is not repeatedly cranked.',
      },
      {
        clauseRef: 'IRDAI Surveyor Guidelines:',
        text: 'Surveyor cannot unilaterally override paid Add-On endorsements recorded on the Policy Schedule.',
      },
    ],
    reasonsSupportingRejection: [
      {
        clauseRef: 'Section I(2)(a) Base Wordings (Page 9):',
        text: 'Base comprehensive policy deducts 50% on plastic/rubber parts unless Zero-Dep add-on is opted.',
      },
    ],
    missingInformation: [
      'Workshop job card timestamp confirming towing without post-flood ignition cranking.',
    ],
  },
  rejectionExplanation: {
    originalRejectionReason:
      '“Claim settled with ₹64,500 deduction toward 50% plastic/bumper depreciation under Section I(2) and exclusion of engine connecting-rod assembly under consequential loss.”',
    simpleEnglishExplanation:
      'The surveyor applied standard depreciation cuts and excluded engine water-lock repairs as if you only held a basic motor policy—ignoring the Zero-Depreciation and Engine Protect add-ons you paid for.',
    whyInsurerAppliedClause:
      'The claims assessor referenced standard base policy exclusions on Page 9 without cross-checking your active Add-On Endorsements on Pages 19–21.',
    whatPolicyActuallyStates:
      'Add-On ZD-01 (Page 19) waives parts depreciation in full, and EP-02 (Page 21) covers hydrostatic lock repairs when substantiated by garage inspection.',
  },
  policyPages: [
    {
      pageNumber: 9,
      sectionLabel: 'SECTION I — LOSS OF OR DAMAGE TO THE VEHICLE',
      heading: '1.2 Standard Scale of Depreciation',
      paragraphs: [
        {
          text: 'Subject to any active Add-On Endorsements on the Policy Schedule, the Company shall deduct 50% for all rubber, nylon, plastic parts, tyres, tubes, and air bags, and 30% for fibre glass components.',
        },
        {
          text: 'Consequential loss, wear and tear, mechanical or electrical breakdown are excluded under the base wording unless expressly covered by Endorsement EP-02.',
        },
      ],
    },
    {
      pageNumber: 19,
      sectionLabel: 'SECTION IV — PAID ADD-ON ENDORSEMENTS',
      heading: 'ZD-01 Nil Depreciation Cover & EP-02 Engine Protect',
      paragraphs: [
        {
          label: 'ZD-01 Nil Depreciation Waiver:',
          text: 'In consideration of payment of additional premium, the Company agrees to pay the full replacement cost of approved parts without deducting the depreciation percentages specified in Section I(2), for the first two partial-loss claims during the policy period.',
          highlighted: true,
        },
        {
          label: 'EP-02 Hydrostatic Lock & Engine Cover (Page 21):',
          text: 'Covers repair or replacement of internal engine parts, pistons, and connecting rods caused directly by water ingression into the combustion chamber during waterlogging.',
          highlighted: true,
        },
      ],
    },
  ],
  evidenceClauses: [
    {
      id: 'mot-ev-1',
      clauseNumber: 'Endorsement ZD-01',
      pageNumber: 19,
      relevanceLabel: 'High Relevance',
      polarity: 'appeal',
      title: 'Zero-Depreciation Waiver on Plastic & Fibre Parts',
      quote:
        '“...the Company agrees to pay the full replacement cost of approved parts without deducting the depreciation percentages specified in Section I(2)...”',
      explanation: 'Directly invalidates the 50% plastic/bumper deduction applied by the surveyor.',
    },
    {
      id: 'mot-ev-2',
      clauseNumber: 'Endorsement EP-02',
      pageNumber: 21,
      relevanceLabel: 'High Relevance',
      polarity: 'appeal',
      title: 'Engine Protect Hydrostatic Lock Coverage',
      quote:
        '“Covers repair or replacement of internal engine parts... caused directly by water ingression into the combustion chamber during waterlogging.”',
      explanation: 'Overrides the base consequential-loss exclusion for waterlogged engine damage.',
    },
    {
      id: 'mot-ev-3',
      clauseNumber: 'Section I(2)(a)',
      pageNumber: 9,
      relevanceLabel: 'Base Exclusion',
      polarity: 'rejection',
      title: 'Base Policy Depreciation Scale',
      quote:
        '“Subject to any active Add-On Endorsements... deduct 50% for all rubber, nylon, plastic parts...”',
      explanation: 'Applies only if no Zero-Dep add-on exists; subordinate to Endorsement ZD-01.',
    },
  ],
  appealLetter: {
    toName: 'To: The Grievance Redressal Officer (GRO)',
    insurerName: 'HDFC ERGO General Insurance Co. Ltd. (Demo Insurer)',
    insurerAddress: '1st Floor, HDFC House, 165-166 Backbay Reclamation, Mumbai – 400020',
    date: '16 Dec 2026',
    claimNumber: 'MOT-2026-04198',
    policyNumber: 'MO-ZD-902314-25',
    subject: 'Representation Against Unjustified Depreciation & Engine Disallowance – Claim No. MOT-2026-04198',
    salutation: 'Dear Sir / Madam,',
    openingParagraph:
      'I am writing to formally request re-assessment of the surveyor settlement note dated 02 December 2026 for my motor claim (MOT-2026-04198) under Policy No. MO-ZD-902314-25. A deduction of ₹64,500 was applied citing',
    citedClauseBadge: 'Section I(2) Base Depreciation & Consequential Loss',
    groundsIntro: 'Your active Policy Schedule incorporates paid add-on endorsements that directly govern this claim:',
    groundsBullets: [
      {
        title: 'Nil Depreciation Waiver',
        clauseCitation: 'Endorsement ZD-01, Page 19',
        detail:
          'Expressly waives all plastic, rubber, and fibre depreciation deductions for the first two claims in the policy year.',
      },
      {
        title: 'Engine Protect Plus Coverage',
        clauseCitation: 'Endorsement EP-02, Page 21',
        detail:
          'Covers hydrostatic water ingression damage to internal engine components, supported by the enclosed garage towing job card.',
      },
    ],
    requestParagraph:
      'Kindly revise the final settlement approval for Claim No. MOT-2026-04198 by restoring ₹64,500 in accordance with Endorsements ZD-01 and EP-02.',
    signOff: 'Sincerely,',
    policyholderName: '[Vehicle Owner Name]',
    policyholderContact: 'Policyholder • Contact: [Phone / Email]',
    citedClausesSummary: [
      {
        clauseNumber: 'Endorsement ZD-01',
        pageNumber: 19,
        title: 'Nil Depreciation Cover',
        summary: 'Waives 50% plastic/rubber and 30% fibre part deductions.',
      },
      {
        clauseNumber: 'Endorsement EP-02',
        pageNumber: 21,
        title: 'Engine Protect Cover',
        summary: 'Covers hydrostatic lock repairs from water ingression.',
      },
    ],
  },
  ragMetadata: {
    sessionId: 'demo-session-motor',
    insuranceType: 'Motor / Vehicle Insurance',
    documentsIndexed: 2,
    pagesParsed: 30,
    chunksIndexed: 46,
    queriesExecuted: [
      'Section I(2) plastic parts depreciation waiver Nil Dep ZD-01',
      'Hydrostatic lock engine water ingression EP-02 consequential loss',
    ],
    topConfidenceScore: 0.93,
    lowConfidence: false,
    topRetrievedChunks: [
      {
        chunkId: 'mot-p19-c1',
        fileName: 'HDFC_ERGO_Motor_ZeroDep_2025.pdf',
        docRole: 'policy',
        pageNumber: 19,
        sectionHeading: 'ZD-01 Nil Depreciation Cover',
        excerpt:
          'In consideration of payment of additional premium, the Company agrees to pay the full replacement cost of approved parts without deducting depreciation.',
        denseScore: 0.93,
        bm25Score: 15.8,
        rrfScore: 0.0332,
      },
      {
        chunkId: 'mot-p21-c1',
        fileName: 'HDFC_ERGO_Motor_ZeroDep_2025.pdf',
        docRole: 'policy',
        pageNumber: 21,
        sectionHeading: 'EP-02 Engine Protect',
        excerpt:
          'Covers repair or replacement of internal engine parts caused directly by water ingression into the combustion chamber.',
        denseScore: 0.88,
        bm25Score: 13.4,
        rrfScore: 0.0319,
      },
    ],
  },
};

const LIFE_POLICY_DOC: UploadedDocumentInfo = {
  id: 'demo-life-policy',
  name: 'MaxLife_SmartSecure_Term_Policy.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 4180240,
  pageCountEstimate: 36,
  isDemo: true,
};

const LIFE_REJECTION_DOC: UploadedDocumentInfo = {
  id: 'demo-life-rejection',
  name: 'Life_Death_Claim_Repudiation_Sec45.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 518400,
  pageCountEstimate: 3,
  isDemo: true,
};

const LIFE_CLAIM_REPORT: ClaimAnalysisReport = {
  summary: {
    insuranceType: 'Life / Term Insurance',
    claimNumber: 'LIF-2026-01904',
    policyNumber: 'ML-SST-771029-22',
    rejectionDate: '29 Nov 2026',
    rejectionReason: 'Alleged Non-Disclosure Under Section 45 of Insurance Act',
    citedClause: 'Clause 11.2 / Section 45 (Page 26)',
    insurerName: 'Max Life Insurance Co. Ltd. (Demo Insurer)',
    insurerAddress: '11th Floor, DLF Square, Jacaranda Marg, Gurugram – 122002',
    policyFileName: 'MaxLife_SmartSecure_Term_Policy.pdf',
    policyMeta: '4.0 MB • 36 pages • Searchable PDF',
    rejectionFileName: 'Life_Death_Claim_Repudiation_Sec45.pdf',
    rejectionMeta: '506 KB • 3 pages • Searchable PDF',
    supportingFileNames: [],
    totalPages: 36,
    isDemo: true,
  },
  verdictDetail: {
    verdict: 'green',
    evidenceAvailabilityLabel: 'Strong (4 Verified Clauses)',
    title: 'GREEN — Statutory 3-Year Section 45 Bar Applies',
    summary:
      'Policy inception occurred 3 years and 4 months prior to the claim date. Under Section 45 of the Insurance Act, 1938 (reproduced on Page 26), no life insurance policy can be called into question on grounds of misstatement after three years from issuance or revival.',
    reasonsSupportingAppeal: [
      {
        clauseRef: 'Clause 11.2 / Section 45(1) (Page 26):',
        text: 'Mandatory 3-year statutory incontestability bar has expired (40 months completed since risk commencement).',
      },
      {
        clauseRef: 'Clause 11.3 Fraud Threshold (Page 27):',
        text: 'Even within 3 years, fraud requires documented suppression with intent to deceive—unproven in repudiation notice.',
      },
    ],
    reasonsSupportingRejection: [
      {
        clauseRef: 'Proposal Form Question 8:',
        text: 'Insurer alleges undisclosed outpatient consultation for mild gastritis 6 years before policy issue.',
      },
    ],
    missingInformation: [
      'Premium receipt history confirming continuous policy status without lapse or revival.',
    ],
  },
  rejectionExplanation: {
    originalRejectionReason:
      '“Death claim repudiated under Section 45 for material non-disclosure of outpatient consultation history prior to policy issuance.”',
    simpleEnglishExplanation:
      'The insurer cancelled the term life payout claiming an old stomach consultation wasn’t mentioned on the proposal form—even though the policy has already been active for over 3 years.',
    whyInsurerAppliedClause:
      'Claims investigators flagged an old clinic slip during routine verification and invoked non-disclosure.',
    whatPolicyActuallyStates:
      'Section 45(1) on Page 26 creates an absolute statutory bar after 3 years: an insurer cannot question a life policy for any misstatement after 36 months have passed.',
  },
  policyPages: [
    {
      pageNumber: 26,
      sectionLabel: 'PART F — GENERAL TERMS & STATUTORY PROVISIONS',
      heading: '11.2 Indisputability Under Section 45 of the Insurance Act, 1938',
      paragraphs: [
        {
          label: '11.2(a) Absolute 3-Year Bar:',
          text: 'No policy of life insurance shall be called in question on any ground whatsoever after the expiry of three years from the date of the policy, i.e., from the date of issuance of the policy or the date of commencement of risk, whichever is later.',
          highlighted: true,
        },
        {
          text: '11.2(b) Within three years, repudiation on misstatement requires proving the statement was on a material matter and suppressed fraudulently by the policyholder with knowledge of falsity.',
        },
      ],
    },
  ],
  evidenceClauses: [
    {
      id: 'lif-ev-1',
      clauseNumber: 'Clause 11.2(a)',
      pageNumber: 26,
      relevanceLabel: 'Statutory Bar',
      polarity: 'appeal',
      title: 'Section 45 Three-Year Incontestability Rule',
      quote:
        '“No policy of life insurance shall be called in question on any ground whatsoever after the expiry of three years from the date of the policy...”',
      explanation: 'Policy exceeded 36 months; statutory bar prohibits claim repudiation.',
    },
    {
      id: 'lif-ev-2',
      clauseNumber: 'Clause 11.2(b)',
      pageNumber: 26,
      relevanceLabel: 'Burden of Proof',
      polarity: 'appeal',
      title: 'Materiality & Fraud Requirement',
      quote:
        '“...repudiation requires proving the statement was on a material matter and suppressed fraudulently...”',
      explanation: 'Unrelated mild outpatient history lacks materiality to sudden cardiac arrest.',
    },
  ],
  appealLetter: {
    toName: 'To: The Grievance Redressal Officer (GRO)',
    insurerName: 'Max Life Insurance Co. Ltd. (Demo Insurer)',
    insurerAddress: '11th Floor, DLF Square, Jacaranda Marg, Gurugram – 122002',
    date: '16 Dec 2026',
    claimNumber: 'LIF-2026-01904',
    policyNumber: 'ML-SST-771029-22',
    subject: 'Statutory Appeal Against Repudiation Under Section 45 – Claim No. LIF-2026-01904',
    salutation: 'Dear Sir / Madam,',
    openingParagraph:
      'As nominee under Policy No. ML-SST-771029-22, I formally contest the repudiation of death claim LIF-2026-01904 dated 29 November 2026, which improperly invoked',
    citedClauseBadge: 'Clause 11.2 / Section 45 Non-Disclosure',
    groundsIntro: 'The policy wording and statutory law unequivocally bar repudiation on two grounds:',
    groundsBullets: [
      {
        title: 'Statutory 3-Year Incontestability Bar',
        clauseCitation: 'Clause 11.2(a), Page 26',
        detail:
          'Risk commenced 40 months prior to the claim event. Under Section 45(1), no life policy may be questioned on any ground after 3 years.',
      },
      {
        title: 'Absence of Materiality or Fraud',
        clauseCitation: 'Clause 11.2(b), Page 26',
        detail:
          'An incidental outpatient visit 6 years prior bears no nexus to the insured event and cannot sustain a repudiation.',
      },
    ],
    requestParagraph:
      'In view of the binding statutory mandate in Section 45(1) reproduced on Page 26 of the policy, please set aside the repudiation and release the sum assured for Claim No. LIF-2026-01904.',
    signOff: 'Sincerely,',
    policyholderName: '[Claimant / Nominee Name]',
    policyholderContact: 'Nominee • Contact: [Phone / Email]',
    citedClausesSummary: [
      {
        clauseNumber: 'Clause 11.2(a)',
        pageNumber: 26,
        title: 'Section 45 Statutory Bar',
        summary: 'Bars questioning any life policy after 3 continuous years.',
      },
      {
        clauseNumber: 'Clause 11.2(b)',
        pageNumber: 26,
        title: 'Materiality & Fraud Burden',
        summary: 'Requires documented proof of fraudulent material suppression.',
      },
    ],
  },
  ragMetadata: {
    sessionId: 'demo-session-life',
    insuranceType: 'Life / Term Insurance',
    documentsIndexed: 2,
    pagesParsed: 39,
    chunksIndexed: 54,
    queriesExecuted: [
      'Section 45 Insurance Act 1938 three years incontestability Clause 11.2',
      'Material non-disclosure fraudulent suppression term life claim',
    ],
    topConfidenceScore: 0.95,
    lowConfidence: false,
    topRetrievedChunks: [
      {
        chunkId: 'lif-p26-c1',
        fileName: 'MaxLife_SmartSecure_Term_Policy.pdf',
        docRole: 'policy',
        pageNumber: 26,
        sectionHeading: '11.2 Section 45 Indisputability',
        excerpt:
          'No policy of life insurance shall be called in question on any ground whatsoever after the expiry of three years from the date of issuance or commencement of risk.',
        denseScore: 0.95,
        bm25Score: 16.4,
        rrfScore: 0.0338,
      },
    ],
  },
};

export const DEMO_PRESETS: Record<DemoPresetId, DemoPresetBundle> = {
  health: {
    id: 'health',
    label: 'Health Insurance (PED Portability)',
    shortTag: 'Health • Amber Verdict',
    insuranceType: 'Health Insurance',
    policyDoc: DEMO_POLICY_DOC,
    rejectionDoc: DEMO_REJECTION_DOC,
    report: DEMO_CLAIM_REPORT,
  },
  motor: {
    id: 'motor',
    label: 'Motor Insurance (Zero-Dep & Engine Protect)',
    shortTag: 'Motor • Green Verdict',
    insuranceType: 'Motor / Vehicle Insurance',
    policyDoc: MOTOR_POLICY_DOC,
    rejectionDoc: MOTOR_REJECTION_DOC,
    report: MOTOR_CLAIM_REPORT,
  },
  life: {
    id: 'life',
    label: 'Life / Term Insurance (Section 45 Bar)',
    shortTag: 'Life • Green Verdict',
    insuranceType: 'Life / Term Insurance',
    policyDoc: LIFE_POLICY_DOC,
    rejectionDoc: LIFE_REJECTION_DOC,
    report: LIFE_CLAIM_REPORT,
  },
};

