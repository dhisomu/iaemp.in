# IAEMP website

Website of the Indian Association of Energy Management Professionals.

| Site | Publishes | Updated |
|---|---|---|
| https://dhisomu.github.io/iaemp.in/ | `main` | When a pull request is merged |
| https://dhisomu.github.io/iaemp-preview/ | `drsom` (owner's working branch) | When the owner pushes to the preview repository |
| https://iaemp.in | Live site | Manual upload |

## How changes are made

`main` is protected. Every change, including the owner's, goes through a pull request (PR), and only the repository owner can merge it.

## For collaborators

### First time

1. Accept the invitation (GitHub sends it by email, or see https://github.com/dhisomu/iaemp.in/invitations).
2. Clone the repository:

       git clone https://github.com/dhisomu/iaemp.in.git
       cd iaemp.in

### For each change

1. Start a new branch from the latest `main`:

       git switch main
       git pull
       git switch -c short-name-of-change

2. Make the change and preview it at http://localhost:8000:

       python -m http.server 8000

3. Commit and push your branch:

       git add the-files-you-changed
       git commit -m "Describe the change"
       git push -u origin short-name-of-change

4. On GitHub, open a pull request into `main`. Say what changed and why, and add screenshots for visual changes.
5. The owner reviews it. Push further commits to the same branch to address comments. The owner merges it once approved.

## For the owner

One time, on each computer:

    git remote add preview https://github.com/dhisomu/iaemp-preview.git

Work on `drsom`, check it on the preview site, then merge it through a PR:

    git switch drsom
    git merge origin/main
    # make changes, then commit
    git push origin drsom
    git push preview drsom:main

Open a PR from `drsom` into `main` and merge it with a **merge commit** (not squash or rebase), so `drsom` stays in step with `main`. Do not delete the `drsom` branch.

To preview a collaborator's branch before merging it:

    git fetch origin
    git push --force preview origin/their-branch:main

## Rules

- **This repository is public.** Do not commit passwords, bank or ID documents, private phone numbers or personal data.
- Keep one topic per pull request.
- The header, navigation and footer are copied into every page. Change them all together.
- Check your pages on a phone-sized screen.
- Forms on every copy of the site, including previews, send to the real response sheets. Do not submit test entries without asking.
- Add new pages to `sitemap.xml`.

## Project layout

Plain HTML, CSS and JavaScript with no build step. See [CLAUDE.md](CLAUDE.md) for what each file does.
