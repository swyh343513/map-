# Local preview for Windows sessions that cannot start Vite's child processes.
$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
  node node_modules/typescript/bin/tsc --noEmit
  if ($LASTEXITCODE -ne 0) { throw 'TypeScript failed' }
  $layout = Get-Content -Raw -Encoding UTF8 public/campus-layout.json
  Set-Content node_modules/gallery-layout.js "export const __PUBLISHED_CAMPUS_LAYOUT__ = $layout" -Encoding UTF8
  $out = 'node_modules/cv-preview'
  New-Item -ItemType Directory -Force -Path $out | Out-Null
  & ./node_modules/@esbuild/win32-x64/esbuild.exe src/main.tsx --bundle --splitting --format=esm --minify "--outdir=$out/cv" --inject:node_modules/gallery-layout.js '--define:import.meta.env={"BASE_URL":"./"}'
  if ($LASTEXITCODE -ne 0) { throw 'Bundling failed' }
  $page = (Get-Content index.html -Raw -Encoding UTF8).Replace('/src/main.tsx','./cv/main.js').Replace('</head>','<link rel="stylesheet" href="./cv/main.css"></head>')
  Set-Content "$out/index.html" $page -Encoding UTF8
  $env:GALLERY_PREVIEW = '1'
  node server/index.mjs
} finally {
  Remove-Item Env:GALLERY_PREVIEW -ErrorAction SilentlyContinue
  Pop-Location
}