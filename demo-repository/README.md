# Demo extension repository

A small, signed extension repository that plays only films their makers released for anyone to watch: the
Blender Foundation's **Tears of Steel** (CC BY 3.0) and **Elephants Dream** (CC BY 2.5), streamed from
download.blender.org. It exists so that Google Play's reviewers, and anyone else, can try playback in a build that
comes with no repository.

Add it in the app (Settings › Extensions › Repositories › Add a repository) with this address:

```
https://raw.githubusercontent.com/uwumilabs/uwumi/refs/heads/main/demo-repository/index.json
```

The app shows it as **Untrusted**, like every repository that isn't uwumi's own. Then open either film's page from
Movies or search, and play it with the Open Movies extension.

## Changing it

1. Edit `extensions/openmovies/<version>.js`. A published version never changes: copy it to a new version for any
   change, and bump `version` in `scripts/sign-demo-repository.mjs`.
2. Run `node scripts/sign-demo-repository.mjs`. It writes `index.json` (each extension's URL and sha256) and signs it
   with the key in `~/.uwumi-keys/demo-repository.key`, whose public key is in the index's `repo` header. Apps that
   added the repository trust only that key: keep it backed up, as a new key means removing and adding the
   repository again.
3. Commit and push; apps pick it up on their next refresh.
