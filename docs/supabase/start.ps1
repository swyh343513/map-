# Run after configuring the Node API and applying the matching migrations.
$env:VITE_GALLERY_BACKEND='community'
$env:VITE_GALLERY_PREVIEW='0'
Push-Location "$PSScriptRoot/../.."
try {node node_modules/vite/bin/vite.js --configLoader native --host localhost --port 5175 --strictPort} finally {Pop-Location}
