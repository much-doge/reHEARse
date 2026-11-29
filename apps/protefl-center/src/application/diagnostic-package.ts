import { join } from "node:path";

export type DiagnosticSection = "listening" | "structure" | "reading";

export type DiagnosticPackageDescriptor = {
  code: string;
  directory: string;
  candidatePath: string;
  supportedSections: readonly DiagnosticSection[];
  questionCounts: Readonly<Record<DiagnosticSection, number>>;
  files: {
    manifest: string;
    instructions: string;
    questions: string;
    answerKey: string;
    scoreConversion: string;
    listeningPauses: string;
    listeningQuestionMap: string;
    listeningAudio: string;
    teacherTranscript: string;
  };
  privateSourceFiles: readonly string[];
  /**
   * LFL-160 option B: when set, the package's listening audio lives in private
   * object storage and is streamed through the authenticated route. The
   * bundled `files.listeningAudio` path and its manifest hash stay unchanged so
   * `integrity.contentHash` and every attempt pinned to it remain valid.
   */
  listeningAudioObject?: {
    storageKey: string;
    sha256: string;
    sizeBytes: number;
  };
  scoreConversionFallback: null | {
    packageCode: string;
    label: string;
  };
  resultVersions: {
    full: string;
    sectionAssignment: string;
    sectionRetake: string;
    sectionReset: string;
  };
};

/**
 * The package catalogue is the boundary between resource rows and package
 * implementation files. A database resource is not candidate-routable until
 * it has an explicit descriptor here.
 */
const descriptors: Readonly<Record<string, DiagnosticPackageDescriptor>> = {
  "toefl-exercise-package-2-v3": {
    code: "toefl-exercise-package-2-v3",
    directory: "toefl-exercise-package-2-v3",
    candidatePath: "/test-center/diagnostic/toefl-exercise-package-2-v3",
    supportedSections: ["listening", "structure", "reading"],
    questionCounts: { listening: 50, structure: 40, reading: 50 },
    files: {
      manifest: "package-manifest.json",
      instructions: "metadata/instructions-exercise-v1.json",
      questions: "metadata/questions-exercise-v1.json",
      answerKey: "metadata/answer-key-exercise-v1.json",
      scoreConversion: "metadata/score-conversion-exercise-v1.json",
      listeningPauses: "metadata/listening-pauses-v1.json",
      listeningQuestionMap: "metadata/listening-question-map-v1.json",
      listeningAudio: "source/listening.mp3",
      teacherTranscript: "teacher/listening-transcript-v1.json",
    },
    privateSourceFiles: [],
    scoreConversionFallback: {
      packageCode: "ets-volume1-practice-test-a",
      label: "Volume 1 Practice Test A crosswalk",
    },
    resultVersions: {
      full: "toefl-exercise-package-2-v3.result.v3",
      sectionAssignment: "toefl-exercise-package-2-v3.section-assignment.v3",
      sectionRetake: "toefl-exercise-package-2-v3.section-retake.v3",
      sectionReset: "toefl-exercise-package-2-v3.section-reset.v3",
    },
  },
  "toefl-exercise-package-2-reviewed": {
    code: "toefl-exercise-package-2-reviewed",
    directory: "toefl-exercise-package-2-reviewed-v2",
    candidatePath: "/test-center/diagnostic/toefl-exercise-package-2-reviewed",
    supportedSections: ["listening", "structure", "reading"],
    questionCounts: { listening: 50, structure: 40, reading: 50 },
    files: {
      manifest: "package-manifest.json",
      instructions: "metadata/instructions-exercise-v1.json",
      questions: "metadata/questions-exercise-v1.json",
      answerKey: "metadata/answer-key-exercise-v1.json",
      scoreConversion: "metadata/score-conversion-exercise-v1.json",
      listeningPauses: "metadata/listening-pauses-v1.json",
      listeningQuestionMap: "metadata/listening-question-map-v1.json",
      listeningAudio: "source/listening.mp3",
      teacherTranscript: "teacher/listening-transcript-v1.json",
    },
    privateSourceFiles: [],
    scoreConversionFallback: {
      packageCode: "ets-volume1-practice-test-a",
      label: "Volume 1 Practice Test A crosswalk",
    },
    resultVersions: {
      full: "toefl-exercise-package-2-reviewed.result.v2",
      sectionAssignment: "toefl-exercise-package-2-reviewed.section-assignment.v2",
      sectionRetake: "toefl-exercise-package-2-reviewed.section-retake.v2",
      sectionReset: "toefl-exercise-package-2-reviewed.section-reset.v2",
    },
  },
  "toefl-exercise-package-2": {
    code: "toefl-exercise-package-2",
    directory: "toefl-exercise-package-2-v1",
    candidatePath: "/test-center/diagnostic/toefl-exercise-package-2",
    supportedSections: ["listening", "structure", "reading"],
    questionCounts: { listening: 50, structure: 40, reading: 50 },
    files: {
      manifest: "package-manifest.json",
      instructions: "metadata/instructions-exercise-v1.json",
      questions: "metadata/questions-exercise-v1.json",
      answerKey: "metadata/answer-key-exercise-v1.json",
      scoreConversion: "metadata/score-conversion-exercise-v1.json",
      listeningPauses: "metadata/listening-pauses-v1.json",
      listeningQuestionMap: "metadata/listening-question-map-v1.json",
      listeningAudio: "source/listening.mp3",
      teacherTranscript: "teacher/listening-transcript-v1.json",
    },
    privateSourceFiles: [],
    scoreConversionFallback: {
      packageCode: "ets-volume1-practice-test-a",
      label: "Volume 1 Practice Test A crosswalk",
    },
    resultVersions: {
      full: "toefl-exercise-package-2.result.v1",
      sectionAssignment: "toefl-exercise-package-2.section-assignment.v1",
      sectionRetake: "toefl-exercise-package-2.section-retake.v1",
      sectionReset: "toefl-exercise-package-2.section-reset.v1",
    },
  },
  "toefl-exercise-package-1": {
    code: "toefl-exercise-package-1",
    directory: "toefl-exercise-package-1-v1",
    candidatePath: "/test-center/diagnostic/toefl-exercise-package-1",
    supportedSections: ["listening", "structure", "reading"],
    questionCounts: { listening: 50, structure: 40, reading: 50 },
    files: {
      manifest: "package-manifest.json",
      instructions: "metadata/instructions-exercise-v1.json",
      questions: "metadata/questions-exercise-v1.json",
      answerKey: "metadata/answer-key-exercise-v1.json",
      scoreConversion: "metadata/score-conversion-exercise-v1.json",
      listeningPauses: "metadata/listening-pauses-v1.json",
      listeningQuestionMap: "metadata/listening-question-map-v1.json",
      listeningAudio: "source/listening.mp3",
      teacherTranscript: "teacher/listening-transcript-v1.json",
    },
    privateSourceFiles: [],
    scoreConversionFallback: {
      packageCode: "ets-volume1-practice-test-a",
      label: "Volume 1 Practice Test A crosswalk",
    },
    resultVersions: {
      full: "toefl-exercise-package-1.result.v1",
      sectionAssignment: "toefl-exercise-package-1.section-assignment.v1",
      sectionRetake: "toefl-exercise-package-1.section-retake.v1",
      sectionReset: "toefl-exercise-package-1.section-reset.v1",
    },
  },
  "ets-volume1-practice-test-a": {
    code: "ets-volume1-practice-test-a",
    directory: "ets-volume1-practice-test-a-v1",
    candidatePath: "/test-center/diagnostic/ets-volume1-practice-test-a",
    supportedSections: ["listening", "structure", "reading"],
    questionCounts: { listening: 50, structure: 40, reading: 50 },
    files: {
      manifest: "package-manifest.json",
      instructions: "metadata/instructions-practice-test-a-v1.json",
      questions: "metadata/questions-practice-test-a-v1.json",
      answerKey: "metadata/answer-key-practice-test-a-v1.json",
      scoreConversion: "metadata/score-conversion-practice-test-a-v1.json",
      listeningPauses: "metadata/listening-pauses-v1.json",
      listeningQuestionMap: "metadata/listening-question-map-v1.json",
      listeningAudio: "source/practice-test-a-listening.mp3",
      teacherTranscript: "teacher/listening-transcript-v1.json",
    },
    privateSourceFiles: [
      "source/ets-toefl-itp-level1-volume1.pdf",
      "source/ets-toefl-itp-level1-volume1-layout.txt",
    ],
    scoreConversionFallback: null,
    resultVersions: {
      full: "ets-volume1-practice-test-a.result.v1",
      sectionAssignment: "ets-volume1-practice-test-a.section-assignment.v1",
      sectionRetake: "ets-volume1-practice-test-a.section-retake.v1",
      sectionReset: "ets-volume1-practice-test-a.section-reset.v1",
    },
  },
  "ets-volume3-practice-test-a": {
    code: "ets-volume3-practice-test-a",
    directory: "ets-volume3-practice-test-a-v1",
    candidatePath: "/test-center/diagnostic/ets-volume3-practice-test-a",
    supportedSections: ["listening", "structure", "reading"],
    questionCounts: { listening: 50, structure: 40, reading: 50 },
    files: {
      manifest: "package-manifest.json",
      instructions: "metadata/instructions-practice-test-a-v1.json",
      questions: "metadata/questions-practice-test-a-v1.json",
      answerKey: "metadata/answer-key-practice-test-a-v1.json",
      scoreConversion: "metadata/score-conversion-practice-test-a-v1.json",
      listeningPauses: "metadata/listening-pauses-v1.json",
      listeningQuestionMap: "metadata/listening-question-map-v1.json",
      listeningAudio: "source/practice-test-a-listening.m4a",
      teacherTranscript: "teacher/listening-transcript-v1.json",
    },
    privateSourceFiles: ["source/ets-toefl-itp-volume-3.pdf", "source/ets-toefl-itp-volume-3-layout.txt"],
    scoreConversionFallback: {
      packageCode: "ets-volume1-practice-test-a",
      label: "Volume 1 Practice Test A crosswalk",
    },
    resultVersions: {
      full: "ets-volume3-practice-test-a.result.v1",
      sectionAssignment: "ets-volume3-practice-test-a.section-assignment.v1",
      sectionRetake: "ets-volume3-practice-test-a.section-retake.v1",
      sectionReset: "ets-volume3-practice-test-a.section-reset.v1",
    },
  },
  "ets-toefl-pbt-2005-05-listening": {
    code: "ets-toefl-pbt-2005-05-listening",
    directory: "ets-toefl-pbt-2005-05-listening-v1",
    candidatePath: "/test-center/diagnostic/ets-toefl-pbt-2005-05-listening",
    supportedSections: ["listening"],
    questionCounts: { listening: 50, structure: 0, reading: 0 },
    files: {
      manifest: "package-manifest.json",
      instructions: "metadata/instructions-2005-05-listening-v1.json",
      questions: "metadata/questions-2005-05-listening-v1.json",
      answerKey: "metadata/answer-key-2005-05-listening-v1.json",
      scoreConversion: "metadata/score-conversion-2005-05-v1.json",
      listeningPauses: "metadata/listening-pauses-v1.json",
      listeningQuestionMap: "metadata/listening-question-map-v1.json",
      listeningAudio: "source/listening.mp3",
      teacherTranscript: "teacher/listening-transcript-v1.json",
    },
    privateSourceFiles: ["metadata/page-index-v1.json"],
    scoreConversionFallback: {
      packageCode: "ets-volume1-practice-test-a",
      label: "Volume 1 Practice Test A crosswalk",
    },
    resultVersions: {
      full: "ets-toefl-pbt-2005-05-listening.result.v1",
      sectionAssignment: "ets-toefl-pbt-2005-05-listening.section-assignment.v1",
      sectionRetake: "ets-toefl-pbt-2005-05-listening.section-retake.v1",
      sectionReset: "ets-toefl-pbt-2005-05-listening.section-reset.v1",
    },
  },
};

export function diagnosticPackage(code: string) {
  return descriptors[code];
}

export function diagnosticPackagePath(code: string) {
  const descriptor = diagnosticPackage(code);
  return descriptor ? join(process.cwd(), "apps/protefl-center/content", descriptor.directory) : null;
}

export function supportedDiagnosticPackage(code: string) {
  return diagnosticPackage(code) ?? null;
}

export function diagnosticPackageCodes() {
  return Object.keys(descriptors);
}
