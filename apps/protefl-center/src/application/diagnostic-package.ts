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
    listeningAudioObject: {
      storageKey: "rehearse/media/test-center/9fdde0274f0c43e1ed4a060f5879a024/listening.mp3",
      sha256: "d9bb7ded6b4b3bcaf4061c56764de8e9d47e79cb00bdf103d0cb4147bee26082",
      sizeBytes: 32007775,
    },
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
    listeningAudioObject: {
      storageKey: "rehearse/media/test-center/926a9c95af2960b61e2564fa7f949424/listening.mp3",
      sha256: "d9bb7ded6b4b3bcaf4061c56764de8e9d47e79cb00bdf103d0cb4147bee26082",
      sizeBytes: 32007775,
    },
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
    listeningAudioObject: {
      storageKey: "rehearse/media/test-center/0f0e4f0cec542a1cda5fddb4daf4c2d8/listening.mp3",
      sha256: "d9bb7ded6b4b3bcaf4061c56764de8e9d47e79cb00bdf103d0cb4147bee26082",
      sizeBytes: 32007775,
    },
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
    listeningAudioObject: {
      storageKey: "rehearse/media/test-center/375ba816ad61835ab9a123b20f783ba1/listening.mp3",
      sha256: "754457d2a11e78def8b9a44ac8f2d327d1ffd4f144bdc70e3ce0e912f9d9a51c",
      sizeBytes: 30885136,
    },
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
    listeningAudioObject: {
      storageKey: "rehearse/media/test-center/f40bbbf9c244c830119ca2e1474e55c9/practice-test-a-listening.mp3",
      sha256: "2875dc2a063332e6d987a19e5f4cc08ec5fbe81bded0e50f10be49c4e857355f",
      sizeBytes: 33520365,
    },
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
    listeningAudioObject: {
      storageKey: "rehearse/media/test-center/9a182c26e8ff2f296eb3c078704d967d/practice-test-a-listening.m4a",
      sha256: "dbb8c9d81cd76e02f1c99a29d29101fdb5afab55680032376063ed722df11aa7",
      sizeBytes: 17180200,
    },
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
  "ets-volume3-practice-test-b": {
    code: "ets-volume3-practice-test-b",
    directory: "ets-volume3-practice-test-b-v1",
    candidatePath: "/test-center/diagnostic/ets-volume3-practice-test-b",
    supportedSections: ["listening", "structure", "reading"],
    questionCounts: { listening: 50, structure: 40, reading: 50 },
    files: {
      manifest: "package-manifest.json",
      instructions: "metadata/instructions-practice-test-b-v1.json",
      questions: "metadata/questions-practice-test-b-v1.json",
      answerKey: "metadata/answer-key-practice-test-b-v1.json",
      scoreConversion: "metadata/score-conversion-practice-test-b-v1.json",
      listeningPauses: "metadata/listening-pauses-v1.json",
      listeningQuestionMap: "metadata/listening-question-map-v1.json",
      listeningAudio: "source/practice-test-b-listening.m4a",
      teacherTranscript: "teacher/listening-transcript-v1.json",
    },
    privateSourceFiles: [],
    listeningAudioObject: {
      storageKey: "rehearse/media/test-center/232924d9f6e6f2e3bb2f105f8fb75571/practice-test-b-listening.m4a",
      sha256: "232924d9f6e6f2e3bb2f105f8fb75571eee1ff1704c1e3e8e0296608552266a8",
      sizeBytes: 33870029,
    },
    scoreConversionFallback: {
      packageCode: "ets-volume1-practice-test-a",
      label: "Volume 1 Practice Test A crosswalk",
    },
    resultVersions: {
      full: "ets-volume3-practice-test-b.result.v1",
      sectionAssignment: "ets-volume3-practice-test-b.section-assignment.v1",
      sectionRetake: "ets-volume3-practice-test-b.section-retake.v1",
      sectionReset: "ets-volume3-practice-test-b.section-reset.v1",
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
    listeningAudioObject: {
      storageKey: "rehearse/media/test-center/78c44658522281919d24004270352ae6/listening.mp3",
      sha256: "ad16974fdf8435982ac0cb77cfeca160e1d85fec07067f4da9abe39126ee770e",
      sizeBytes: 11959817,
    },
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
