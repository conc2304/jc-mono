# Ecopunk runtime — staging and deploy

The Ecopunk app in DesktopOS embeds the `experience_runtime` WebAssembly build
from the [ecopunk](https://github.com/conc2304/ecopunk) repo in a same-origin
iframe (`app/components/ecopunk/ecopunk-runtime-host.tsx`). The site never
compiles the runtime. It consumes a prebuilt, content-addressed **package**:

-   R2 (`media.clyzby.com/modules/ecopunk/<digest>/`) is the artifact store.
-   `staged-package.ts` (committed) pins the deployed digest.
-   `public/modules/ecopunk/` is a gitignored local copy. Every build regenerates it.

A release goes through three stages:

1. **Build the package in ecopunk** (see
   `ecopunk/sketches/experience_runtime/web/README.md`) →
   `ecopunk/dist/web-runtime/<name>/`.
2. **Stage, upload and pin in jc-mono** (this document).
3. **Push `main`**. Cloudflare Pages (`jc-portfolio-site`) builds and deploys.

## Files

| File                                      | Role                                                                            |
| ----------------------------------------- | ------------------------------------------------------------------------------- |
| `staged-package.ts`                       | Generated pin: digest, Wasm SHA-256, scenes, R2 URL. Commit it, don't hand-edit |
| `scenes.ts`, `routing.spec.ts`            | Scene routing on the site side                                                  |
| `vite-ecopunk-coi-plugin.ts`              | COOP/COEP headers for `/modules/ecopunk/*` in dev                               |
| `../../scripts/stage-ecopunk-runtime.mjs` | Stages a local package, or hydrates the pinned one from R2                      |
| `../../scripts/serve-build-coi.mjs`       | Serves `build/client` with COOP/COEP for preview                                |
| `../../public/_headers`                   | COOP/COEP/CORP for `/modules/ecopunk/*` on Cloudflare Pages                     |

## How `stage-ecopunk` decides what to stage

`nx dev` and `nx build` both run `stage-ecopunk` first.

1. **`ECOPUNK_PACKAGE_SRC` is set**: it validates that package (required files,
   per-file SHA-256 against `manifest.json`, host contract v1 in
   `web-scenes.json`), copies it to `public/modules/ecopunk/<digest>/`, writes
   `STAGED.json`, and regenerates `staged-package.ts`.
2. **Otherwise, if `staged-package.ts` has an `https://` `ECOPUNK_PACKAGE_REMOTE`**:
   it downloads `<remote>/STAGED.json`, checks that it reproduces the pinned
   digest and Wasm hash, then downloads and SHA-checks every file. Cloudflare
   Pages builds take this path.
3. **Otherwise**: it uses the newest `phase4-*` folder under
   `../ecopunk/dist/web-runtime`, or writes a "package unavailable" pin so
   DesktopOS still runs.

The digest is the first 16 hex characters of a SHA-256 over every shipped file,
so any runtime change gets a new URL. That is why R2 can serve everything as
`immutable`.

## Release a new runtime version

### 1. Stage the new package

Pass the package path explicitly. Auto-discovery only matches `phase4-*`
folders and won't pick up newer names such as `phase5e2-*`.
`ECOPUNK_PUBLISH_BASE` is required for production. Without it,
`ECOPUNK_PACKAGE_REMOTE` is empty and the Pages build can't fetch the package.

```bash
ECOPUNK_PACKAGE_SRC=/path/to/ecopunk/dist/web-runtime/<name> \
ECOPUNK_PUBLISH_BASE=https://media.clyzby.com/modules/ecopunk \
  npx nx run portfolio-os-site:stage-ecopunk
```

It prints the new `digest=…` and rewrites `staged-package.ts`.

### 2. Verify locally

```bash
npx nx dev portfolio-os-site                  # dev server, COI via the Vite plugin
npx nx run portfolio-os-site:preview-coi      # production build + COOP/COEP server (PORT, default 4200)
```

Open the Ecopunk app, then check that the scene list matches the package and
the default scene boots.

### 3. Upload to R2

Bucket: `portfolio-media`, served at `media.clyzby.com`.
Upload **every file listed in `STAGED.json`, plus `STAGED.json` itself**. Host
builds read `STAGED.json` first, so a missing copy fails the Pages build. Match
the production headers: a correct `Content-Type` per file (Wasm must be
`application/wasm`), and `Cache-Control: public, max-age=31536000, immutable`.

```bash
npx wrangler login   # once per machine
D=<digest>
cd apps/portfolio-os-site/public/modules/ecopunk/$D
for f in $(node -p 'Object.keys(require("./STAGED.json").files).concat("STAGED.json").join(" ")'); do
  case "$f" in
    *.html) t="text/html; charset=utf-8" ;;
    *.js)   t="text/javascript; charset=utf-8" ;;
    *.css)  t="text/css; charset=utf-8" ;;
    *.wasm) t="application/wasm" ;;
    *.json|*.map) t="application/json" ;;
    *.mp4)  t="video/mp4" ;;
    *)      t="application/octet-stream" ;;
  esac
  npx wrangler r2 object put "portfolio-media/modules/ecopunk/$D/$f" --remote \
    --file "$f" --content-type "$t" --cache-control "public, max-age=31536000, immutable"
done
```

You can also use the S3 API with the R2 keys in `apps/portfolio-os-site/.env.local`
(`S3_R2_ACCESS_KEY_ID_LOCAL_RW`, `S3_R2_SECRET_ACCESS_KEY`,
`S3_R2_JURISDICTION_CLIENT_ENDPOINT`) and `@aws-sdk/client-s3`, setting the same
`ContentType` and `CacheControl`.

Verify through the public domain before you push:

```bash
for f in $(node -p 'Object.keys(require("./STAGED.json").files).join(" ")'); do
  want=$(node -p "require('./STAGED.json').files['$f']")
  got=$(curl -s "https://media.clyzby.com/modules/ecopunk/$D/$f" | shasum -a 256 | cut -d' ' -f1)
  [ "$got" = "$want" ] && echo "OK $f" || echo "MISMATCH $f"
done
curl -sI "https://media.clyzby.com/modules/ecopunk/$D/STAGED.json" | head -1   # expect 200
```

### 4. Commit and deploy

Commit only `app/ecopunk/staged-package.ts`. The package directory is
gitignored. Include the ecopunk package name/commit, the new digest and the
rollback digest in the message:

```
feat(ecopunk): pin web runtime package <digest> (<summary>)

Built from ecopunk <sha> (dist/web-runtime/<name>). Rollback: <previous digest>.
```

Push `main`. The Cloudflare Pages check on the commit reports the build result.
Build logs are only in the Cloudflare dashboard. The usual failures are
`GET …/STAGED.json -> HTTP 404` (step 3 incomplete) and a digest/SHA mismatch
(the files on R2 don't match the pin).

## Rollback

Old digests stay on R2, so don't delete them. Restore the previous
`staged-package.ts` (`git checkout <commit> -- apps/portfolio-os-site/app/ecopunk/staged-package.ts`),
commit, and push. The next build hydrates the older package.
