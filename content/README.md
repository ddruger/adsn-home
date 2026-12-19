# Public ADSN content

`social-posts.json` is an explicit publication list. Only records with `status: published` are built. This public repository must never store private review drafts, messages, contacts, credentials, or embargoed material.

The initial 39 LinkedIn captions are copied without rewriting from already-public `unwrapped/data.js`. They are historical snapshots, may contain capture artifacts or omissions, and lack source dates. X history has not been imported. No image transcription or video transcript is invented.

Build with `python3 scripts/build-social-archive.py`. The output has ordinary HTML links and visible text, Markdown per post, JSON, RSS, sitemap, and an optional llms.txt discovery file. No JavaScript or login is needed to read the archive. This does not guarantee any crawler indexes or cites it.

## Completing the archive

Import authorized exports or API responses for the explicitly selected ADSN accounts. Validate actual author, source ID, full caption, publication date and owned media. Never publish a full account export: extract only the intended public posts. Preserve thread ordering for X and deduplicate by platform/source ID. Review image text extraction and video transcripts before labeling them as accurate; distinguish summaries from transcripts.

For future posts, save the approved source text and owned media in the publishing workflow, then attach the actual platform URL after publication. Only release the public archive record once the social post is published. Sync edits, deletions, and withdrawn posts, with a reconciliation job once account access is connected. No social API sync is active in this change.

ADSN Daily stays in its existing separate exact-edition approval workflow. Neither the social import nor the build grants permission to publish an unapproved Daily edition. The existing embargoed announcement page is intentionally absent from new discovery files.
