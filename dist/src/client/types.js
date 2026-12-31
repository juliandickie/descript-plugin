/**
 * Who can open a published composition. `drive` means members of the Drive only.
 * The API accepts all four (live-verified 2026-09-30); the plugin still sends
 * `private` unless the caller names a level.
 */
// What a publish request accepts. The CLI flags and the batch manifest check against these.
export const ACCESS_LEVELS = ["public", "unlisted", "drive", "private"];
export const MEDIA_TYPES = ["Video", "Audio"];
export const RESOLUTIONS = ["480p", "720p", "1080p", "1440p", "4K"];
