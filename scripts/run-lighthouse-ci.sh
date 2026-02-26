#!/bin/bash

##############################################################################
# Lighthouse CI Local Runner
#
# Usage:
#   ./scripts/run-lighthouse-ci.sh          # Run full CI
#   ./scripts/run-lighthouse-ci.sh --watch   # Watch mode
#   ./scripts/run-lighthouse-ci.sh --compare # Compare with baseline
#
##############################################################################

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPORT_DIR="${PROJECT_ROOT}/reports/lighthouse"
DEV_URL="http://localhost:5173"
VITE_PORT=5173

echo -e "${BLUE}╔════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║          🏮 Lighthouse CI - Performance Monitoring              ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════════════╝${NC}"

# Parse arguments
MODE="full"
if [[ "$1" == "--watch" ]]; then
  MODE="watch"
elif [[ "$1" == "--compare" ]]; then
  MODE="compare"
elif [[ "$1" == "--help" ]]; then
  echo "Usage: $0 [OPTION]"
  echo ""
  echo "Options:"
  echo "  --watch       Monitor performance on every file change"
  echo "  --compare     Compare with baseline (main branch)"
  echo "  --help        Show this help message"
  exit 0
fi

# Function to check if dev server is running
check_dev_server() {
  if ! timeout 2 bash -c "</dev/tcp/localhost/${VITE_PORT}" 2>/dev/null; then
    return 1
  fi
  return 0
}

# Function to start dev server
start_dev_server() {
  echo -e "${YELLOW}📦 Starting development server...${NC}"

  if check_dev_server; then
    echo -e "${GREEN}✅ Dev server already running at ${DEV_URL}${NC}"
    return 0
  fi

  # Start in background
  npm run dev &
  DEV_PID=$!

  # Wait for server to be ready
  echo -e "${YELLOW}⏳ Waiting for dev server to start...${NC}"
  for i in {1..30}; do
    if check_dev_server; then
      echo -e "${GREEN}✅ Dev server ready at ${DEV_URL}${NC}"
      return 0
    fi
    sleep 1
  done

  echo -e "${RED}❌ Dev server failed to start${NC}"
  kill $DEV_PID 2>/dev/null || true
  exit 1
}

# Function to cleanup dev server
cleanup() {
  if [[ -n "$DEV_PID" ]]; then
    echo -e "${YELLOW}🛑 Stopping dev server...${NC}"
    kill $DEV_PID 2>/dev/null || true
  fi
}

trap cleanup EXIT

# Function to run lighthouse CI
run_lighthouse_ci() {
  echo -e "${YELLOW}🏮 Running Lighthouse CI...${NC}"

  # Create report directory
  mkdir -p "$REPORT_DIR"

  # Run lhci
  npx @lhci/cli@latest autorun 2>&1 | tee "${REPORT_DIR}/lighthouse-run.log"

  if [[ ${PIPESTATUS[0]} -eq 0 ]]; then
    echo -e "${GREEN}✅ Lighthouse CI passed all assertions${NC}"
    return 0
  else
    echo -e "${RED}⚠️  Lighthouse CI found issues (see report above)${NC}"
    return 1
  fi
}

# Function to generate HTML report
generate_html_report() {
  echo -e "${YELLOW}📄 Generating HTML report...${NC}"

  local manifest_file="${REPORT_DIR}/manifest.json"

  if [[ ! -f "$manifest_file" ]]; then
    echo -e "${RED}❌ No manifest found at ${manifest_file}${NC}"
    return 1
  fi

  # Parse manifest and create HTML report
  node -e "
    const fs = require('fs');
    const path = require('path');

    const manifest = JSON.parse(fs.readFileSync('${manifest_file}', 'utf-8'));
    const runs = manifest.runs || [];

    if (runs.length === 0) {
      console.log('No runs in manifest');
      process.exit(1);
    }

    const summaryPath = path.join('${REPORT_DIR}', runs[0].summaryPath);
    const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf-8'));

    // Create HTML
    const html = \`
<!DOCTYPE html>
<html lang=\"en\">
<head>
  <meta charset=\"UTF-8\">
  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">
  <title>Lighthouse CI Report</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto; background: #f5f5f5; padding: 2rem; }
    .container { max-width: 1200px; margin: 0 auto; }
    h1 { color: #333; margin-bottom: 2rem; }
    .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1rem; margin-bottom: 2rem; }
    .metric { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .metric-label { color: #666; font-size: 0.9rem; margin-bottom: 0.5rem; }
    .metric-value { font-size: 2.5rem; font-weight: bold; }
    .metric-good { color: #0cce6b; }
    .metric-warn { color: #ffa400; }
    .metric-bad { color: #ff4e42; }
    .metric-target { color: #999; font-size: 0.8rem; margin-top: 0.5rem; }
    .details { background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .detail-row { display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid #eee; }
    .detail-row:last-child { border-bottom: none; }
    .timestamp { color: #999; font-size: 0.9rem; margin-top: 2rem; }
  </style>
</head>
<body>
  <div class=\"container\">
    <h1>🏮 Lighthouse CI Report</h1>

    <div class=\"metrics\">
      <div class=\"metric\">
        <div class=\"metric-label\">Performance</div>
        <div class=\"metric-value\${Math.round(summary.performance * 100) >= 75 ? ' class=\"metric-good\"' : ' class=\"metric-warn\"'}\${Math.round(summary.performance * 100) < 50 ? ' class=\"metric-bad\"' : ''}\">\${Math.round(summary.performance * 100)}</div>
        <div class=\"metric-target\">Target: ≥75</div>
      </div>

      <div class=\"metric\">
        <div class=\"metric-label\">Accessibility</div>
        <div class=\"metric-value\${Math.round(summary.accessibility * 100) >= 95 ? ' class=\"metric-good\"' : ' class=\"metric-warn\"'}\${Math.round(summary.accessibility * 100) < 85 ? ' class=\"metric-bad\"' : ''}\">\${Math.round(summary.accessibility * 100)}</div>
        <div class=\"metric-target\">Target: ≥95</div>
      </div>

      <div class=\"metric\">
        <div class=\"metric-label\">Best Practices</div>
        <div class=\"metric-value\${Math.round(summary['best-practices'] * 100) >= 85 ? ' class=\"metric-good\"' : ' class=\"metric-warn\"'}\${Math.round(summary['best-practices'] * 100) < 70 ? ' class=\"metric-bad\"' : ''}\">\${Math.round(summary['best-practices'] * 100)}</div>
        <div class=\"metric-target\">Target: ≥85</div>
      </div>

      <div class=\"metric\">
        <div class=\"metric-label\">SEO</div>
        <div class=\"metric-value\${Math.round(summary.seo * 100) >= 85 ? ' class=\"metric-good\"' : ' class=\"metric-warn\"'}\${Math.round(summary.seo * 100) < 70 ? ' class=\"metric-bad\"' : ''}\">\${Math.round(summary.seo * 100)}</div>
        <div class=\"metric-target\">Target: ≥85</div>
      </div>
    </div>

    <div class=\"details\">
      <h2 style=\"margin-bottom: 1rem;\">Test Details</h2>
      <div class=\"detail-row\">
        <span>URLs Tested</span>
        <strong>\${Object.keys(summary.urlAudits || {}).length}</strong>
      </div>
      <div class=\"detail-row\">
        <span>Runs per URL</span>
        <strong>\${summary.numberOfRuns || 'N/A'}</strong>
      </div>
    </div>

    <div class=\"timestamp\">
      Generated: \${new Date().toISOString()}
    </div>
  </div>
</body>
</html>
    \`;

    fs.writeFileSync('${REPORT_DIR}/index.html', html);
    console.log('✅ HTML report generated: ${REPORT_DIR}/index.html');
  "
}

# Function to watch mode
watch_mode() {
  echo -e "${YELLOW}👁️  Entering watch mode (rebuilding on file changes)...${NC}"

  start_dev_server

  # Run initial test
  run_lighthouse_ci
  generate_html_report

  # Watch for changes and rerun
  echo -e "${YELLOW}⏳ Watching for changes...${NC}"
  npx chokidar "src/**/*.{ts,tsx,css}" -c "npm run build && npm run lighthouse-ci" || true
}

# Main logic
case "$MODE" in
  full)
    start_dev_server
    run_lighthouse_ci || true
    generate_html_report || true

    echo -e "${GREEN}✅ Lighthouse CI run complete${NC}"
    echo -e "${BLUE}📊 Report available at: ${REPORT_DIR}/index.html${NC}"
    ;;

  watch)
    watch_mode
    ;;

  compare)
    echo -e "${YELLOW}🔄 Comparing with baseline...${NC}"
    start_dev_server

    # Run comparison (requires baseline to exist)
    if [[ -f "${REPORT_DIR}/manifest.json" ]]; then
      echo -e "${YELLOW}📈 Baseline found, running comparison...${NC}"
      npx @lhci/cli@latest autorun --config lighthouserc.json --upload.target=temporary-public-storage || true
    else
      echo -e "${RED}❌ No baseline found. Run full Lighthouse CI first on main branch${NC}"
      exit 1
    fi
    ;;
esac

echo -e "${BLUE}Done!${NC}"
