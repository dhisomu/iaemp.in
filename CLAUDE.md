# IAEMP website

Public website of the Indian Association of Energy Management Professionals (founded 2006, Hyderabad).

## Stack and hosting
- Static HTML, CSS and vanilla JavaScript. No build step, package manager or tests.
- GitHub Pages serves `main` at https://dhisomu.github.io/iaemp.in/. Every committed file is public.
- https://iaemp.in runs on a separate LiteSpeed server. Pushing does not update it; files must be uploaded there.
- Fonts (Outfit) and Font Awesome 6.4.0 load from CDNs.

## Files
| File | Purpose |
|---|---|
| `index.html` | Home: hero, ecosystem cards, Urja Watch publication, membership tiers |
| `history.html` | Heritage page: pioneers, presidents, timeline, archive, objectives (the home page leads with this history) |
| `blog.html`, `blog-*.html` | Article list and one page per article (copied from the Coimbatore chapter blog) |
| `events.html` | Energy Ambassador Programme, videos, newspaper cuttings (`assets/press/`) |
| `videos.html` | Video library: YouTube recordings by topic, each playing on the page. Add a card for each new recording |
| `save-energy.html` | Awareness cartoons (`assets/awareness/`) and the home energy programme |
| `disclaimer.html` | Full disclaimer; a short version with a link sits in every footer |
| `urja-watch.html` | Newsletter archive; PDFs in `assets/urja-watch/`, the 2021 issue in `publications/` |
| `practice.html` | BEE exam practice (`practice.js`, `practice.css`). Questions and explanations are in `bee-data.js`; answers follow the bold option in the official nceexam.in paper |
| `community.html` | Question and view form (uses the contact Google Form), volunteering, chapter |
| `publications/` | The Urja Watch issues offered on the site |
| `central-council.html` | 2026 Central Council profiles (page-specific CSS inline) |
| `individual-membership.html` | Life membership, fee INR 6,000 |
| `organization-membership.html` | Organisation membership, fee INR 11,000 |
| `student-membership.html` | Student membership, fee INR 500 |
| `contact.html` | Office addresses and contact form |
| `style.css` | Shared theme (CSS variables in `:root`), breakpoints at 1200, 992, 768 and 480px |
| `script.js` | Header scroll state, reveal-on-scroll, smooth anchors, mobile menu |
| `validate.js` | Form checks (mobile, email, dates, payment reference) and the State, City and PIN fields, which `forms.js` appends to the address answer |
| `search.js`, `search-index.json` | Site search in the header. **After changing page content, run `python tools/build_search.py` and commit the index** |
| `forms.js` | Sends the four forms to Google Forms |
| `assets/2026CentralCouncil/` | Council photos |
| `assets/` | Source documents (invitations, guidelines, office bearer files) |

## Conventions and gotchas
- Header, nav and footer are copied into all HTML pages. Change them all together.
- Much styling is inline `style` attributes, which override `style.css`.
- Photo filenames contain spaces, some doubled or trailing. Copy them exactly: hosting is case and space sensitive.
- The membership and contact forms post to Google Forms through `forms.js`. A new field needs a Google Form question, a `name` on the input and its entry ID in `forms.js`.
- Google does not let the page read the reply, so after changing a form, send a test entry and check the response sheet.
- Add-record and payment-mode scripts are inline at the bottom of each membership page.

## Workflow
Follow this for every change, including small ones.
1. `git switch drsom`, then `git merge --ff-only origin/main` after fetching.
2. Make the change, test it and commit.
3. `git push origin drsom` and `git push preview drsom:main` (first time: `git remote add preview https://github.com/dhisomu/iaemp-preview.git`).
4. Open a pull request into `main`. The owner checks https://dhisomu.github.io/iaemp-preview/ and merges it with a merge commit.

`main` is protected: never commit to it directly. `powertech` is the collaborator's branch. Vercel is not used.

## Preview locally
`python -m http.server 8000` from the repo root, then open http://localhost:8000.

## Adding a blog article
Copy an existing `blog-*.html`, replace the title and text, and add a `post-card` link in `blog.html`.

## Sitemap
`sitemap.xml` lists the pages for https://iaemp.in. Add new pages to it.
