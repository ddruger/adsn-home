# Activating the social archive

Status: IMPLEMENTED BUT DISABLED. Tests use synthetic API responses. No live LinkedIn/X API call or scheduled deployment has been validated. No API spend is authorized by this setup file.

## Account access needed

The public account links already verified on the ADSN homepage are https://www.linkedin.com/company/theadsn and https://x.com/the_adsn. Confirm James Borow's and Daniel Druger's exact personal profile URLs, then fill verified provider IDs in `social-accounts.json`. Do not infer IDs from display names.

X requires an authorized API app/token with user-post read access and an approved budget for its API usage. LinkedIn requires Community Management API access with `r_organization_social` for the ADSN Page and restricted `r_member_social` for each authenticated founder. Standard LinkedIn sign-in, a posting-only tool, and the profile-search ChatGPT plugin do not provide this access. If personal read permission is not granted, that part of fully automatic import is blocked; periodic authorized exports remain a separate manual route. Never collect passwords or browser session cookies to work around the missing permission.

## Secure configuration

In the repository's Settings → Secrets and variables → Actions, an authorized administrator adds:

- Secrets: `X_BEARER_TOKEN`, `LINKEDIN_ADSN_ACCESS_TOKEN`, `LINKEDIN_JAMES_ACCESS_TOKEN`, `LINKEDIN_DANIEL_ACCESS_TOKEN`.
- Secret: `ADSN_ARCHIVE_COMMIT_TOKEN`, a repository-scoped credential with only the contents write permission required to publish the archive. The owner must authorize its creation; do not grant broader account access. Using a separate token allows the existing GitHub Pages branch deployment to trigger. Do not paste credentials into chat or commit them.
- Variable: `LINKEDIN_API_VERSION`, a currently supported YYYYMM API version.
- Leave variable `SOCIAL_SYNC_ENABLED` unset until live validation is complete.

OAuth token renewal is not implemented here. Tokens expire; the account owner must rotate them or an approved token-refresh service must be added before unattended long-term operation can be promised. An expired token stops the run without publishing a partial result.

## Validate before activation

1. Verify account IDs against each provider's authorized account identity, and test read permissions on each account. Fill all six records, or explicitly agree a smaller scope; missing accounts cannot silently be treated as a complete import.
2. Confirm the API field/response contract with current live access, especially X `post.fields`, expanded author/protected state, and long-post text. The included adapters are not a substitute for this live test.
3. Keep the code on a branch while enabling `enabled` only for a controlled local run with credentials supplied securely by the operator. Review its output, including an official post, related founder post, unrelated founder post, edit, inaccessible/deleted source and expired-token behavior.
4. Review API usage limits and charges. The configured maximum is 60 read requests per run, at most two recent timeline pages per account, plus five older imported-post rechecks per account. It is not a complete historical backfill. Reconciliation rotates through older imported posts; deletion recognition can take multiple runs. Historical seed records without provider IDs remain snapshots until mapped and imported.
5. Merge the tested archive and importer to main, set config `enabled: true`, then set repository variable `SOCIAL_SYNC_ENABLED=true`. Run “Sync public social archive” manually and verify both the source commit and successful Pages deployment before leaving the hourly schedule enabled. No production flow is active before this step. Branch protection may require a reviewed PR workflow instead of direct pushes.

## Behavior and current limits

The import includes only public original captions from the verified accounts. Founders' captions must explicitly mention ADSN, its handle or site; ambiguous related posts are omitted, so the filter favors avoiding unrelated personal content over exhaustive recall. All author identities are preserved. Existing records are updated by source ID, preventing duplicate copies. Empty/media-only posts are skipped. X quoted/reposted bodies are not copied; attached media, image text, video transcripts, and full thread assembly remain follow-up work. Source links and X conversation IDs are retained.

Authentication, rate-limit, partial-response or parsing errors stop the run without changing the archived data file. Only an individual 404 or a positively observed non-public/ineligible state removes an imported record; absence from a short timeline is not a deletion. Post text is never logged. The repository already is public: removing a page does not erase historic Git commits.

This workflow only changes the social archive and its discovery files. It does not send the newsletter, create a Daily edition, change the Daily approval requirement, or publish an embargoed announcement.
