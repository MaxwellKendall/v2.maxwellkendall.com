#!/usr/bin/env bash
# Pushes an updated resume PDF to the S3 bucket resume.maxwellkendall.com serves from.
#
# Source of truth is resume/resume.html. Edit it, then:
#   npm run build-resume    # renders resume/maxwell_kendall_resume.pdf
#   npm run update-resume   # uploads it
#
# Usage:
#   scripts/update-resume.sh [path/to/resume.pdf]
#
# With no argument, uses resume/maxwell_kendall_resume.pdf from this repo.

set -euo pipefail

BUCKET_KEY="s3://mnk-resume/maxwell_kendall_resume.pdf"
CLOUDFRONT_DISTRIBUTION_ID="E29NA9UXA1LGB4"

pdf_path="${1:-}"

if [[ -z "$pdf_path" ]]; then
  pdf_path="$(cd "$(dirname "$0")/.." && pwd)/resume/maxwell_kendall_resume.pdf"
fi

if [[ -z "$pdf_path" || ! -f "$pdf_path" ]]; then
  echo "No resume PDF found. Run 'npm run build-resume' first, or pass a path:" >&2
  echo "  scripts/update-resume.sh ~/Downloads/your-resume.pdf" >&2
  exit 1
fi

echo "Uploading: $pdf_path"
echo "       to: $BUCKET_KEY"
aws s3 cp "$pdf_path" "$BUCKET_KEY"

echo
echo "Invalidating CloudFront cache..."
aws cloudfront create-invalidation \
  --distribution-id "$CLOUDFRONT_DISTRIBUTION_ID" \
  --paths "/" "/maxwell_kendall_resume.pdf"

echo
echo "Done. Current object:"
aws s3 ls "$BUCKET_KEY"
