# Demo Day introduction videos

The participant pages (English and Vietnamese) and EdTech partner page share
`videos.json`. The two clips appear directly below each page's hero. Visitors
choose a thumbnail or use previous/next controls, then press Play. Nothing
autoplays, and changing slides stops and unloads the previous video.

## Upload the videos before release

1. Upload the two finished videos to this folder on the
   **`draft/demo-day-video-slider` branch**, not `main`.
2. Start the upload commit message with **`[CF-Pages-Skip]`**. This prevents
   Cloudflare Pages from publishing a preview or production deployment while
   the draft is being prepared. Keep this prefix on every draft update.
3. Suggested filenames are `wistudi-introduction.mp4` and
   `wistudi-overview.mp4`. MP4 with H.264 video and AAC audio is recommended
   for browser playback. Each file must be **smaller than 25 MiB** for the
   current Cloudflare Pages static hosting. Larger clips need compression or
   a separately agreed media hosting setup.
4. Set each `src` in `videos.json` to its uploaded path, for example
   `/assets/videos/demo-day-2026/wistudi-introduction.mp4`.
5. Update the English/Vietnamese titles to describe the actual clips. The
   supplied typography posters are placeholders, not product screenshots.
   Replace their `poster` paths with approved covers if available.
6. Add optional English/Vietnamese WebVTT caption files to this folder and
   list them in `captions`, for example:

   ```json
   {"src":"/assets/videos/demo-day-2026/introduction-vi.vtt","srclang":"vi","label":"Tiếng Việt"}
   ```

Both `src` values are intentionally `null` until the actual videos arrive.
The pages show a translated coming-soon message and a disabled Play control
instead of requesting nonexistent media. Navigation still works between the
two posters. Changing page language changes the titles, covers, controls and
preferred caption track; it does not claim that the video itself is dubbed.

## Check before deployment

```sh
node --test tests/demo-day-videos.test.mjs
node scripts/demo_day_videos_qa.mjs
node scripts/demo_day_videos_qa.mjs --require-media
```

The final command deliberately fails until both media files are configured
and present. After that, check real playback, seeking, audio, captions,
switching clips and mobile layout on all three page versions. The current
draft is **not approved for deployment**. Merge and publish only when Brent
asks to release after the video upload.

Cloudflare documentation:
[skip a deployment](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/)
and [static file limits](https://developers.cloudflare.com/pages/platform/limits/).
