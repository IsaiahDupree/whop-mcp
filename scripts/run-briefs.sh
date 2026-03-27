#!/bin/zsh -l
# Content Brief Generator — wrapper that auto-loads .env
# Usage: ./scripts/run-briefs.sh [same args as content-brief-generator.mjs]
#
# Examples:
#   ./scripts/run-briefs.sh --count=5
#   ./scripts/run-briefs.sh --funnel=awareness --count=5
#   ./scripts/run-briefs.sh --product=ai-web-app-bootcamp --count=3
#   ./scripts/run-briefs.sh --type=ad_video_ugc --count=3
#   ./scripts/run-briefs.sh --dry-run --count=3

cd "$(dirname "$0")/.."
set -a; source .env; set +a
node scripts/content-brief-generator.mjs "$@"
