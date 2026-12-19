# Public ADSN content

`social-posts.json` is an explicit publication list. Only records with `status: published` are built. This public repository must never store private review drafts, messages, contacts, credentials, or embargoed material.

The initial 39 LinkedIn captions are copied without rewriting from already-public `unwrapped/data.js`. They are historical snapshots, may contain capture artifacts or omissions, and lack source dates. X history has not been imported. No image transcription or video transcript is invented.

Build with `python3 scripts/build-social-archive.py`. The output has ordinary HTML links and visible text, Markdown per post, JSON, RSS, sitemap, and an optional llms.txt discovery file. No JavaScript or login is needed to read the archive. This does not guarantee any crawler indexes or cites it.

## Completing the archive

Confirmed account scope: ADSN's official LinkedIn and X accounts, plus ADSN-related public posts authored by James Borow and Daniel Druger. Personal-account eligibility requires an actual ADSN connection (shows, episodes, guests, clips, events, newsletter, Ventures, or ADSN announcements); general industry commentary or unrelated personal/employment posts are not included solely because the author is a founder. Keep original author attribution; do not relabel personal commentary as ADSN editorial. Resolve and verify the exact account identities before importing. Other people's quoted/reposted text is not owned ADSN content and is not automatically copied. Ambiguous items stay out of the public build pending review.

Import authorized exports or API responses for the explicitly selected ADSN accounts. Validate actual author, source ID, full caption, publication date and owned media. Never publish a full account export: extract only the intended public posts. Preserve thread ordering for X and deduplicate by platform/source ID. Review image text extraction and video transcripts before labeling them as accurate; distinguish summaries from transcripts.

James and Daniel publish directly on LinkedIn and X. `scripts/sync-social.py` and `.github/workflows/social-archive.yml` prepare an hourly pull of public captions from those native accounts. The integration is disabled pending verified account IDs, approved API read permissions, secure credentials, and a live validation run. See `SOCIAL-SYNC-SETUP.md` for precise activation steps and remaining media/history limits. No social API sync is active yet.

ADSN Daily stays in its existing separate exact-edition approval workflow. Neither the social import nor the build grants permission to publish an unapproved Daily edition. The existing embargoed announcement page is intentionally absent from new discovery files.
