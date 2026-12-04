# Demo Day videos

The participant pages (English and Vietnamese) and EdTech partner page share
`videos.json`. The slider sits directly below the hero on each page.

## Published order

1. **Flipbooks** (`Flipbooks.mp4`)
2. **XP Videos** (`xp-videos-v2.mp4`, updated version)
3. **Interactive Flows** (`interactive-flows-v1.mp4`, optimized from uploaded `Flows.mp4`)

The first two are the complete uploaded clips, with audio, served as web-optimised
H.264/AAC MP4s at 1920 × 1080 with fast-start metadata. The uploaded originals
remain available in Git history at commit `a6db8a9561339f06bf999c1e4acf232a44c72610`.
The updated XP upload is retained at commit `c617c1466928959186f0809568d29c792653af0b`.
The deployed copies are below Cloudflare Pages’ 25 MiB per-file limit.
The updated XP video and poster use new filenames to avoid stale cached media.

Posters are real frames from the clips: the Flipbooks cover and the XP Video
learning player. No captions were supplied; the manifest supports optional
English/Vietnamese WebVTT tracks when they are available.

## Playback and languages

Visitors choose a thumbnail or use previous/next, then press Play. Nothing
autoplays. Changing slides pauses and unloads the previous clip. Keyboard
navigation works on slide controls; native video keyboard seeking remains
available. Touch visitors can swipe the cover or thumbnails without changing
native video scrubbing.

Vietnamese participant pages show translated titles, controls and messages.
The clips themselves are the uploaded versions, without a claim of dubbing.
The HTML fallbacks retain the same ordering, sources, titles and posters as
the manifest, so a configuration fetch failure does not prevent playback.

## Future replacements

Update `videos.json` and the three static slider sections together. Keep
Flipbooks first unless a new order is requested. Use new poster/video
filenames when replacing released assets so cached media is not stale.
Keep every static file below 25 MiB, with H.264 video, AAC audio and
`+faststart`. Upload caption tracks here and list their `src`, `srclang`
and `label` in each clip's `captions` array.

Before a release:

```sh
node --test tests/demo-day-videos.test.mjs
node scripts/demo_day_videos_qa.mjs --require-media
```

Also check playback, seeking, audio, switching clips and mobile layout on
all three page versions. Do not deploy unfinished uploads. For draft-only
updates, start commit messages with `[CF-Pages-Skip]` to skip Cloudflare
Pages preview and production deployments.

Cloudflare documentation:
[skip a deployment](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/)
and [static file limits](https://developers.cloudflare.com/pages/platform/limits/).
