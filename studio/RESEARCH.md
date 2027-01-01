# Updating ADSN Studio

For editorial work, open [Studio](https://theadsn.com/studio/) and sign in with your own account. Both editors use the same controls.

1. Choose **Desks** and open a draft or select **Add a research draft**. Paste a headline, an HTTPS source and the text. Save the private draft.
2. Open **Edit research draft** or **Review for website**. Follow the source links, edit the text and choose **Save for review**. Use the item's Chat for feedback. Recheck artwork and captions separately after any edit.
3. **Approve for website** authorizes the displayed version for a publication check. Check the site before assuming publication. Withdraw a pending decision in the same panel. A revision needs a fresh decision. Social channels require a separate action. Email only alerts you to work in Studio.

## Changing the interface

Ask a GitHub-connected coding assistant to work on a branch of `ddruger/adsn-home`. For example,

> In studio/desks.js and studio/desks.css, [describe the change]. Keep private data on the server. Run node studio/build-desks.mjs from the repository root, check the diff and test at phone and desktop widths with dummy data. Open a pull request including the rebuilt studio/index.html. Keep the current sign-in, review and publishing rules intact.

Start from current main. The build uses only Node built-ins. Edit the small source files, never generate a replacement shell from an older checkout. A second build should produce no further changes. Check that only the intended panel and script hash changed in the shell. The public repository is for interface code only. Never paste private URLs, transcripts, drafts, customer records, keys or screenshots into it.

The signed-in backend supplies desk links and sources, saves drafts and validates decisions. Changes to private integrations require access to that project separately. Check the live page after deployment and refresh an existing tab before testing.
