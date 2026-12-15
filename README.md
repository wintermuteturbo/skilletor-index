# skilletor-index

The public index of [skilletor](https://skilletor.bartoldi.xyz): agent skills from public git repositories, which `skilletor search` finds and `skilletor add @owner/skill` installs. This repository is the index's source; Cloudflare serves its files at `https://index.skilletor.bartoldi.xyz`. The index hosts no skill's files: each line points at a repository, a commit and the skill's folder.

## Use it

skilletor 0.3.1 and later use this index by default, as the registry named `skilletor`, for every scope no registry of your own serves:

```sh
skilletor search diagrams
skilletor add -g @wintermuteturbo/diagrams
```

With skilletor 0.2.0, add it to a manifest, your user manifest `~/.config/skilletor/skilletor.toml` or a project's `skilletor.toml`. The URL ends in two slashes because 0.2.0 refuses an index URL with nothing after the host's `/`. When it's the only registry a manifest names, it serves every scope, whatever `scopes` lists:

```toml
[registries.skilletor]
index = "https://index.skilletor.bartoldi.xyz//"
scopes = ["@wintermuteturbo"]
```

0.3.0 uses the index by default too, but can't install the skills whose repository keeps its licence in a `LICENSE.md` or `LICENSE.txt` above them; update to 0.3.1.

## What gets listed

- **Names.** A skill is `@<owner>/<skill>`, `<owner>` being its repository's GitHub owner, and the scope is that owner's. The maintainers may list an owner's public skills until the owner claims the scope with a pull request from that account, or as a member of that organization. From then on only the owner adds lines to it.
- **Licences.** Only skills under OSI-approved licences, read from the skill's `license` frontmatter when it's an SPDX expression, else from a licence file in its folder, else from the repository's. A skill without one, or under another licence, isn't listed.
- **Versions.** A skill's version is its own tag (`<skill>@1.2.0` or `<skill>-v1.2.0`), else the repository's newest semver tag (`v1.2.0`). In a repository with no tag, it's `0.0.0-<commit time>-<commit>`, which any release outranks. A new version is listed only when the skill's folder changes.
- **Not listed:** copies of a skill in other agents' folders (`.claude/skills/`, `.<agent>/skills/`) and translations under `docs/<lang>/`.

## Add your skills

- **Propose a repository:** open a pull request that adds its URL to `repositories.txt`, one repository per line. A repository outside GitHub is followed by a space and the owner whose scope its skills take. The pull request gets a comment listing what the index would list from it, each skill with its version and licence, or why nothing qualifies, and its check fails when nothing would. Once it merges, the daily refresh lists the repository's skills, and their later versions as they're tagged.
- **Publish a skill:** run `skilletor publish` in the skill's repository. It opens a pull request with the skill's line, and adds the repository to `repositories.txt`, so later versions are refreshed too.

Every pull request runs `skilletor-index check --osi` on the lines it adds. Once it passes, a pull request that is all your own merges itself:

- **Your scopes** are your GitHub login and each organization you're a public member of.
- **Your own changes** are lines appended to `packages/@<scope>/` for one of your scopes, each from a GitHub repository of that scope's owner, and your scopes' GitHub repositories appended to `repositories.txt`. Your first such pull request claims your scope.

Anything else waits for a maintainer, and the pull request's comment says why: lines in another scope, a repository someone else owns or one outside GitHub, a changed or removed line, or any other file.

## Removing a listing

Lines are never deleted, because lockfiles record them, and the only edit is a yank: it sets a version's `yanked` from `false` to `true` and changes nothing else. To remove a skill, its owner asks in an issue, and every version is yanked. A yanked version stays installable for the lockfiles that recorded it, and `add` and `search` no longer offer it.

## How it works

| File | Holds |
|---|---|
| `config.json` | The index's protocol, name and search file, and where `skilletor publish` opens its pull requests |
| `packages/@<owner>/<skill>.jsonl` | One line per version: the repository, commit, folder, tree digest and licence |
| `repositories.txt` | The repositories the daily refresh lists |
| `index.html`, `browse.js`, `browse.css` | The page at `https://index.skilletor.bartoldi.xyz/` that lists the index and filters it as `skilletor search` does; `?q=<words>` opens it filtered by those words |

- **Check**, on every pull request: each line validates, and each line the pull request adds has content matching its tree digest and a licence that is the one the content names and OSI-approved; a line main already has isn't fetched again, and may change only to be yanked. For each repository a pull request adds to `repositories.txt`, it lists what `skilletor-index list` would list.
- **Merge**, when Check finishes: merges a pull request that `skilletor-index owns` finds is all its author's own, then starts Deploy; comments on any other pull request why it waits, with Check's preview of the repositories it adds.
- **Refresh**, daily at 06:17 UTC and by hand: lists every repository in `repositories.txt` again, opens a pull request from the `refresh` branch with the new lines, checks them as Check does and merges it.
- **Full check**, weekly on Mondays at 07:43 UTC and by hand: fetches every line's content again, which notices a repository deleted or a commit force-pushed since its line was checked.
- **Deploy**, on every push to main: checks the lines added since the last deploy, writes `search.json`, writes `stars.json` (each listed GitHub repository's star count, read 100 to a GraphQL query, which `skilletor ui` reads for its suggestions), and deploys the files and the page.

`skilletor-index` is skilletor's index tool, installed from [skilletor's releases](https://github.com/wintermuteturbo/skilletor-releases) at the version and checksum pinned in `.github/actions/skilletor-index/action.yml`.
