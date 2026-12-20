import type { NextConfig } from "next";
import { diagnosticPackageCodes, diagnosticPackage } from "./apps/protefl-center/src/application/diagnostic-package";

const registeredDiagnosticPackages = diagnosticPackageCodes()
  .map((code) => diagnosticPackage(code))
  .filter((descriptor): descriptor is NonNullable<typeof descriptor> => Boolean(descriptor));
// LFL-160: an externally stored listening asset must not be traced at all.
// `outputFileTracingIncludes` wins over `excludes` for the same path, so the
// audio is filtered out of the include list rather than excluded afterwards.
const diagnosticPackageAssets = registeredDiagnosticPackages.flatMap((descriptor) =>
  Object.entries(descriptor.files)
    .filter(([kind]) => !(kind === "listeningAudio" && descriptor.listeningAudioObject))
    .map(([, file]) => `./apps/protefl-center/content/${descriptor.directory}/${file}`),
);
const diagnosticPrivateSourceFiles = registeredDiagnosticPackages.flatMap((descriptor) =>
  descriptor.privateSourceFiles.map((file) => `./apps/protefl-center/content/${descriptor.directory}/${file}`),
);
// LFL-160 option B: once a package declares its listening audio in private
// object storage, the bundled copy must not be traced into the image. The
// manifest entry and its hash stay, so integrity.contentHash is unchanged.
const diagnosticExternalAudioFiles = registeredDiagnosticPackages
  .filter((descriptor) => descriptor.listeningAudioObject)
  .map((descriptor) => `./apps/protefl-center/content/${descriptor.directory}/${descriptor.files.listeningAudio}`);

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/test-center/diagnostic/*": diagnosticPackageAssets,
    "/api/test-center/diagnostic/**/*": diagnosticPackageAssets,
  },
  outputFileTracingExcludes: {
    // `source/` holds only the listening asset and evidence PDFs/line maps; the
    // audio is served from object storage and the evidence is never a runtime
    // resource. The directory is dynamic in the descriptor lookup, so the whole
    // tree must be excluded by pattern rather than file by file.
    "/test-center/diagnostic/*": [...diagnosticPrivateSourceFiles, ...diagnosticExternalAudioFiles, "./apps/protefl-center/content/*/source/*"],
    "/api/test-center/diagnostic/**/*": [...diagnosticPrivateSourceFiles, ...diagnosticExternalAudioFiles, "./apps/protefl-center/content/*/source/*"],
  },
  async headers() {
    const privateNoStore = [
      { key: "Cache-Control", value: "private, no-store, max-age=0, must-revalidate" },
      { key: "Pragma", value: "no-cache" },
      { key: "Vary", value: "Cookie" },
    ];
    return [
      { source: "/:path*", headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), geolocation=()" },
      ] },
      ...["/dashboard", "/test-center", "/legacy"]
        .map((source) => ({ source, headers: privateNoStore })),
      ...["/dashboard/:path*", "/test-center/:path*", "/legacy/:path*"]
        .map((source) => ({ source, headers: privateNoStore })),
      { source: "/api/:path*", headers: privateNoStore },
    ];
  },
  experimental: {
    // The CLI checker emits unparsable captured output in this host runtime.
    // `pnpm typecheck` remains an explicit gate; the API checker also runs here.
    useTypeScriptCli: false,
  },
};

export default nextConfig;
