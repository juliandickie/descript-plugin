# Changelog

## 0.9.0 - 2027-01-01

Agent follow-ups, visual search, and batch publish settings that are checked before anything runs.

From the 2026-10-23 review of Descript's October release (`docs/field-reports/2026-10-23-october-release-search-and-mcp-review.md`). Descript changed the published spec without bumping its version (still 1.2).

- **Changed - a batch manifest's publish settings are checked before anything runs.** `access_level`, `media_type` and `resolution` must be values that `descript publish` accepts, and `publish` must be an object, or `false` or `null` for an item that is not published. Before, a wrong value reached the API only after the import and any paid agent edit had finished. `batch plan` and `batch run` both exit 2 and name the item and the choices.
- **Changed - `batch plan` shows who can open each published item,** for example `publish(Video 1080p private)`. An item that names no level shows `private`, which is what it gets.
- **New - `batch run` shows Underlord's progress labels** on stderr, with the item's name on each line. `--json` stays silent.
- **Fixed - `jobs list --limit` and `projects list --limit` with no number were read as 1.** They are now a usage error (exit 2, no request), as in `search`.
- **New - agent follow-ups.** `descript agent --project-id <id> --conversation-id <uuid> --prompt "<next instruction>"` continues an earlier Underlord conversation over the new `conversation_id` request field on `POST /jobs/agent`, so the agent sees the earlier turns. `--conversation-id` must be a UUID and needs `--project-id` (a conversation belongs to one project); otherwise it is a usage error (exit 2, no request). The human output now prints `Conversation: <uuid> (pass --conversation-id to follow up)` after every run that returns one, and a failed run now reports the conversation id from the submit response too (`conversationId` in `--json`). Each turn is a separate billable job. MCP `descript_agent` takes `conversation_id`. The `descript-edit` and `descript-api-reference` skills no longer say the API is one-shot; they keep "one complete prompt is cheapest" as advice and require the cost confirmation on every turn. `translate` stays single-turn.
- **Changed - the MCP search tool leaves thumbnail_url out.** Each `thumbnail_url` embeds a signed storage link to the whole original media file, valid 72 hours and downloadable without a Descript login (verified 2026-10-23), and is about 1,430 characters long. MCP `descript_search` now drops it unless called with `thumbnails: true`, so search results no longer put source-file links into chat transcripts. New CLI switch `descript search --no-thumbnails` does the same for `--json`; without it CLI output is unchanged. `--no-thumbnails` given a value is a usage error, so it never swallows a query word. The `descript-search` skill now says to treat thumbnail URLs as share links.
- **New - visual search.** `descript search --match visual` searches what appears in videos and images (Enterprise drives only). `visual` combined with `name` or `content` is a usage error (exit 2, no request), as the API rejects it. A 403 on a visual search says it needs an Enterprise drive. A visual video match shows its matched time range on the media line, for example `(project, 185s, match 12.0-18.5s)`, and `moment` is in `--json`. New type field `MediaSearchResult.moment`. Not exercised live: the iDD Drive is not Enterprise (403).
- **Docs - spec refresh.** `docs/descript-openapi.json` is the 2026-10-23 file (byte-identical to https://help.descript.com/developers/openapi.json); the 2026-09-30 copy moved to `docs/legacy/`. The `descript-api-reference` skill carries the new model catalogue (eleven models; `claude-opus` now resolves to `claude-opus-5.5`; eleven older ids, including `claude-haiku-4.5`, were removed, so manifests that pin them now fail) and the search link forms. The `descript-publish` skill notes Descript's 13 October fix for republished links that showed an older version. The per-project publish serialisation in `descript export` is unchanged; Descript's release notes do not mention it.

## 0.8.0 - 2026-09-30

Everything the 2026-09-30 capability audit found that the plugin did not wrap (`docs/field-reports/2026-09-30-api-and-mcp-capability-audit.md`). The new commands are drive search and timeline export; import can now append to an existing composition or go into the Drive media library; publish accepts the `drive` access level; and Underlord progress shows while jobs run. Every feature was exercised live against the iDD Drive before release.

- **New - import into an existing composition.** `descript import --project-id <id> --composition-id <cid> --url <u>` (or `--file <path>`) imports the item into an existing project and appends it to the end of an existing composition, over `update_compositions` on `POST /jobs/import/project_media` (live-validated 2026-09-30, not in Descript's public spec). `<cid>` is a composition UUID, the 5-character short id from a Descript URL or a full project URL, passed through unchanged. `--project-id --file` is newly allowed too (it was rejected before): it uploads through the same signed-URL flow into the existing project, `--language` applies, and the request is `{ project_id, add_media, update_compositions?, callback_url? }`. `--project-id <id> --media <json> --update-compositions <json>` is the raw escape hatch for several clips or compositions, a JSON array sent as given. Usage errors exit 2 with no request - `--composition-id` or `--update-compositions` without `--project-id`, both together, `--composition-id` with `--media`, `--update-compositions` with `--url` or `--file`, invalid JSON or a non-array for `--update-compositions`, and more than one of `--url`, `--file` and `--media` with `--project-id`. The human line names the composition, `Imported into <project url> and appended to composition <cid>`; `--json` is the normalised import result as before. Import now runs through one shared submit-and-wait path for every project branch, and new-project imports (`--url`, `--file`, `--media` without `--project-id`) behave exactly as they did. New client types `ImportCompositionUpdate` and `ImportRequest.update_compositions`. MCP tool `descript_import` takes `composition_id` and `update_compositions` (a JSON array).
- **New - drive media library import.** `descript import --library (--url <u> | --file <path> | --media <json>) [--folder-id <uuid>] [--language <code>] [--content-type <mime>] [--callback-url <u>] [--no-wait]` imports into the Drive's shared media library instead of a project, over `POST /jobs/import/drive_media` (live-validated 2026-09-30, not in Descript's public spec, not yet exercised against real files). Entries take a `url`, or `content_type` plus `file_size` for a direct upload (the file flow is the same three-step signed-URL upload, and `directUpload` now takes an optional submit function so one implementation serves both endpoints). `--folder-id` must be a UUID, find one with `descript search --type media_library_folder <name>`. References are `mediaRefForFile` for `--file`, `mediaRefForUrl` for `--url`, and `--media` keys as given. Usage errors exit 2 with no request - `--library` with `--name`, `--project-id`, `--workspace`, `--team-access`, `--folder`, `--compositions`, `--composition-id` or `--update-compositions`, `--folder-id` without `--library` or not a UUID, a `--media` entry with `tracks` (the library rejects sequences), none or more than one of `--url`, `--file`, `--media`, and `--library` given a value. It polls with the usual progress labels. Human output is `Imported <n> file(s) into the drive media library` (plus `(folder <id>)`) or `Library import failed: <error>` with exit 4; `--json` prints `{ ok, jobId, driveId, status, mediaStatus?, mediaSecondsUsed?, error?, result }` with the raw job result under `result`, because the result shape has never been observed live (success is `result.status === "success"` with no file reported as failed). `--no-wait` prints the submit response. New client method `DescriptClient.importDriveMedia`, `import/drive_media` joins the `JobStatus` union (its project fields are optional), new MCP arguments `library` and `folder_id` on `descript_import`, and the `descript-import` skill asks the user to confirm the destination first, since the files land in a shared space every Drive member can see and spend media minutes.
- **Changed - URL imports into an existing project name the media after the URL.** `import --project-id <id> --url <u>` used the fixed media reference `media.0`, so a second URL import into the same project collided. It now uses the URL's last path segment (percent-decoded, query string ignored, characters outside `A-Za-z0-9._-` replaced by `-`, for example `Take%201.m4a?sig=abc` becomes `Take-1.m4a`), which also gives the file a real name in Descript, and falls back to `media.0` when the segment has no extension, the URL ends in a slash or the URL does not parse. Descript reads the media type from that extension. New-project `--url` imports still use `media.0`. With `--project-id`, giving more than one of `--url`, `--file` and `--media` is now a usage error instead of a silent preference for `--media`.
- **Fixed - a 400 now shows what was invalid.** The API's validation errors say only "Invalid request payload input" at the top level and put the useful part in `details` (for example `"folder_id" must be a valid GUID`). Human output now lists each `details[].message` on its own line, before the Hint. `--json` output is unchanged, it already carried the whole body.
- **New - descript timeline.** `descript timeline <project-id> [composition-id] --format <format>` exports a composition as a timeline file for another editor and saves it, over `POST /jobs/export/timeline` (live-verified 2026-09-29/30, not yet in Descript's public spec). Free: no share page and no AI credits. Formats - `edl` (Samplitude EDL, Reaper and Samplitude), `sesx` (Adobe Audition), `fcp` (Final Cut Pro X, FCPXML 1.8), `premiere` (Premiere Pro XML), `davinci_resolve` (DaVinci Resolve XML), `aaf` (Pro Tools and Logic, binary). It submits the job, polls with the usual progress labels, then downloads `result.download_url` (a signed storage URL valid 24 hours) with a plain fetch that sends no Authorization header, and writes the bytes exactly (binary safe for aaf). `--out` is a file path or an existing folder (then the API's file name goes inside), and creates missing parent folders; with no `--out` the file is saved as `./<project_id>-<file name>`. Other flags - `--markers` or `--no-markers` (neither leaves `include_markers` out), `--track-per-file` (not fcp), `--source-frame-rate` (sends `snap_frame_rates: false`, premiere and davinci_resolve only), `--strip-spaces` (aaf only), `--callback-url`, `--no-wait`. Only the fields you set are sent, since the API rejects unknown fields. A missing or unknown format, `--markers` with `--no-markers`, and a flag on a format that does not take it are usage errors (exit 2, no request), as is a switch given a value (`--markers <word>` would otherwise swallow the next word). Human output is `Saved <path> (<bytes> bytes, <format>, composition <id>)` plus the download link and its expiry; `--json` prints `{ ok, jobId, projectId, compositionId, format, fileName, contentType, path, bytes, downloadUrl, downloadUrlExpiresAt }`. A failed job, a failed download and a file that cannot be written all exit 4, and the last two keep the download link in the message so the file can be fetched by hand. New client method `DescriptClient.exportTimeline`, the `export/timeline` job status joins the `JobStatus` union, new MCP tool `descript_timeline` (`format` required, `markers` true, false or left out) and new skill `descript-timeline`, model-invocable with no confirmation step. The MCP argv builder gained a `required` list for flag arguments.
- **Fixed - `descript jobs list --type` accepts every job type the API accepts.** The guard allowed only `import/project_media` and `agent`, so `--type publish` failed at parse time even though the API takes it. It now accepts `import/project_media`, `import/drive_media`, `agent`, `publish` and `export/timeline` (live-verified 2026-09-30), and an invalid value lists all five. The MCP `descript_jobs` description lists them too.
- **New - `drive` access level for publish, export and batch.** `--access-level drive` (MCP `access_level`, batch manifest `publish.access_level`) publishes a share page visible only to members of the Drive. Every default is unchanged: publish, export and batch still send `private` when no level is given, and `--drive-default-access` still opts out. The skills treat `drive` as an elevation that needs the user's affirmative language, like `unlisted` and `public`. An invalid level now lists all four in the error.
- **New - Underlord progress labels while polling.** In human mode, `agent`, `translate`, `import`, `publish` and `export` write each new job progress label (for example "Applying Studio Sound to clip 2...") to stderr as `  progress - <label>` while they wait. A multi-composition export prefixes each line with the composition title. `--json`, and so the MCP tools, print no progress, so machine output is unchanged.
- **New - descript search.** `descript search <query words...>` searches the Drive over `GET /search` (spec 1.2, live-verified 2026-09-30), free and read-only. It matches project, folder, layout pack and media file names, and with `--match content` transcripts and composition text, across projects, the drive media library and Brand Studio. Flags - `--type` (project, video, image, audio, project_folder, media_library_folder, layout_pack), `--match` (name, content), `--owner` (user UUIDs), `--updated-after`, `--updated-before`, `--sort relevance|newest|oldest`, `--limit 1-100`. List flags are comma-separated and go out as repeated query keys (`type=project&type=audio`, which needed array support in the HTTP client). Every positional word is part of the query, so it needs no quotes. Human output is one line per result (`type  name  id  url`, media lines add location and seconds) and a count, `No results` when empty; `--json` prints the raw response. An invalid enum value, a non-UUID owner, a bad limit or an empty query is a usage error (exit 2, no request), and a 404 is reported as "search not enabled for the token's user" instead of the generic missing-job hint. New MCP tool `descript_search` (`type`, `match` and `owner` take an array or a comma-separated string) and new skill `descript-search`, model-invocable with no confirmation step. `type=project_folder` and `type=media_library_folder` are the only public source of folder ids. The CLI now covers all 14 documented endpoints.
- **Docs - API and MCP capability audit (2026-09-30).** `docs/descript-openapi.json` refreshed to spec version 1.2 (the 2026-08-27 copy moved to `docs/legacy/`). New field report `docs/field-reports/2026-09-30-api-and-mcp-capability-audit.md` covers the new `GET /search` endpoint, live but undocumented v1 routes (timeline export in six formats, drive media library import, `update_compositions`), stale CLI guards (`jobs --type`, `publish --access-level drive`), and a comparison with Descript's official MCP connector. The `descript-api-reference` skill carries the same findings. The audit itself changed no CLI behaviour; the entries above are what it led to.

## 0.7.2 - 2026-09-29

Local file uploads work again, through both `descript import --file` and the MCP `descript_import` tool with `file`.

- **Fixed - `descript import --file` failed for every local file.** The upload was registered under the media reference `upload.media`, which has no file extension. Descript infers the media type from the reference, so each import stopped with "Uploaded file has invalid or unsupported media content" and left an empty project behind (seen 2026-09-29 with M4A, MP3 and WAV). The reference is now the file's basename with its extension kept and characters outside `A-Z a-z 0-9 . _ -` replaced by `-` (for example `L1-02 - Crowns.m4a` becomes `L1-02---Crowns.m4a`), and the composition clip uses the same reference.
- **Fixed - `--language` was ignored for `--file` uploads.** The skill documented it, but the CLI never passed it through. It is now set on the uploaded media item, as it already was for `--url` imports.
- **Fixed - `package-lock.json` still said 0.3.0.** Resynced to 0.7.1 (version lines only, no dependency changed). A test now fails when `package.json`, `package-lock.json` and `.claude-plugin/plugin.json` disagree, so a release cannot skip one again.

## 0.7.1 - 2026-09-21

No more silent drops. MCP argument handling, transcript timecodes and a private publish default, from the 2026-09-21 field note (`docs/field-reports/2026-09-21-mcp-transcript-timecodes-ignored-and-out-enoent.md`).

- **Fixed - MCP `descript_transcript` silently ignored `timecodes`.** The tool now accepts `timecodes` as the API-shaped object (`on_paragraphs`, `on_speakers`, `on_markers` as booleans, `frequency_seconds`, `offset_seconds` as numbers) and maps it onto the CLI's `--timecodes-*` flags, so both surfaces share one code path. Previously the argument was accepted, dropped, and the export came back without `[HH:MM:SS]` marks.
- **`descript_transcript` rejects what it does not understand** - an unknown top-level argument, a non-object `timecodes`, an unknown `timecodes` key, or a wrong value type returns `isError` with the allowed list before the CLI runs, instead of succeeding with quietly wrong output.
- **`--timecodes-on-speakers`** - new CLI flag for the API's `on_speakers` option (timecodes at speaker changes), which no surface could request before.
- **Fixed - every other MCP tool dropped arguments too.** `descript_projects` and `descript_jobs` discarded all list filters (a `name` filter returned the unfiltered first page), and the six passthrough tools turned snake_case arguments such as `access_level` and `composition_id` into flags the CLI never reads. All twelve tools now share one argv builder - snake_case or kebab-case accepted, objects sent as JSON, every list filter exposed, and unknown arguments, missing required arguments and flag-looking positionals rejected before the CLI runs.
- **Changed - the CLI rejects unknown flags.** A flag the command does not read (for example the typo `--timecode-on-paragraphs`) is now exit 2 with the allowed list, instead of a silent no-op. `COMMAND_FLAGS` in `registry.ts` is the single table, shared with the MCP shim and enforced by a source-scanning test. Scripts that passed a stray flag will now fail loudly.
- **Changed - publish is private unless told otherwise.** The usage text claimed `--access-level` defaulted to private, but the CLI sent nothing and the API then used the drive's configured default, which can be externally reachable. `descript publish`, the MCP `descript_publish` tool and batch manifest publish blocks now send `private` when no level is given. `--drive-default-access` (MCP `drive_default_access`) is the explicit way to use the drive default, and cannot be combined with `--access-level`. `descript export` already defaulted to private.
- **Fixed - MCP `initialize` reported version 0.5.0.** `serverInfo.version` was a hardcoded string; it is now read from `package.json`.
- **Fixed - `jobs get`, `jobs cancel` and `projects get` without an id** are usage errors; they used to call the API with the literal id `undefined`.
- **Fixed - `transcript --out` failed with ENOENT on a missing parent folder.** Missing parent folders are now created before the file is written.

## 0.7.0 - 2026-08-28

Standard-compliant export filenames, implementing the iDD language filename standard locked 2026-08-28 (`[Course Acronym] - [CC] - [LL] - [CODE Simplified Language Name] - [Lesson Name].ext`).

- **`descript export --names <file>`** - renders each exported file under the standard from a naming manifest (lesson fields plus the composition-to-language map captured at translation time). Files land FLAT under the rendered name instead of title-derived folders; the report records `renderedName` per item and `--resume` reuses it. Pre-flight validates the ENTIRE batch before any publish is submitted - missing or unknown language codes, missing template fields, and duplicate rendered names exit 2 listing every offender at zero cost.
- **Built-in language vocabulary** - canonical code to filename segment for English plus the 64 iDD translation languages, generated from the standard's computed data. Latin American Spanish keys as `es-419` and writes plain `ES Spanish Latino`; bare `es` is rejected as ambiguous with a disambiguation hint.
- **`--name-template "<template>"`** - overrides the standard template for non-iDD uses. Placeholders `{lang}`, `{title}`, `{id}`, plus any manifest field; `{slug}` is rejected in export mode (unknown pre-publish).
- **128-char guardrail** - rendered names over Vimeo's cap warn on stderr and set `nameOver128` in the report; the CLI never auto-trims (trimming the lesson name is an operator decision per the standard).

## 0.6.0 - 2026-08-28

Translation workflows plus export hardening, from the 2026-08-27/28 live findings (`docs/field-reports/2026-08-27-translated-srt-findings.md`).

- **`descript translate`** - translate a composition's captions via Underlord and capture WHICH new composition carries the language, at creation time (the only reliable moment - no language metadata exists afterward and variant titles are identical). Regional variants supported and live-verified (French (France) vs French (Canada)). Billable; exit 4 signals "agent asked a question, nothing created"; exit 5 signals the job billed but the mapping capture failed - do not re-run, the output carries the job id and recovery guidance. MCP tool `descript_translate` (12 tools total).
- **Export collision fix** - identical composition titles (guaranteed by regional variants) no longer overwrite each other; colliding folders get a " [slug]" suffix and the report's outputDir is authoritative.
- **Per-project publish serialization** - Descript allows one publish job per project at a time; export now chains same-project items automatically (parallelism still applies across projects) and waits out "already running" locks (30s x 10) instead of failing items, covering short-lived ghost jobs left by 5xx submissions (a lock held longer than the ~5 minute budget still fails the item; `--resume` recovers it).
- **Agent transparency** - agent and translate runs report `resolved_model`; `conversation_id` surfaced in JSON output. Reminder encoded in skills: agent prompts must be self-contained (conversations cannot be continued via the API).

## 0.5.0 - 2026-08-27

API surface refresh to the 2026-08-27 audit (`docs/field-reports/2026-08-27-api-drift-audit.md`).

- **`descript transcript`** - new command and skill for POST /export/transcript. Free, synchronous transcript export (txt, markdown, html, rtf, docx, srt) with speaker-label, marker, and timecode options. No publish, no share URL, no credits - replaces the publish-then-WebVTT path for transcript-only workflows. Exposed as MCP tool `descript_transcript`.
- **`descript models`** - new command for GET /agent/models. Live Underlord model catalog with cost tiers and aliases; the hardcoded model list is gone from `--help`. Prefer aliases (`claude-haiku`) over pinned ids. Exposed as MCP tool `descript_models`.
- **`descript projects get`** now lists existing publishes (share URL, media type, access level per composition) - read a share URL without republishing.
- **`descript import --workspace <name>`** - workspace placement for new projects (Personal, General, or custom).
- **Types refresh** - status contract stabilized ({drive_id, drive_name, api_version}); agent results carry `resolved_model` and `conversation_id`; publish success carries `media_type`; `HttpClient.requestRaw` added for file-body endpoints. OpenAPI baseline refreshed to 2026-08-27 (prior baseline archived in `docs/legacy/`).
- Not built on purpose - the `export/timeline` job type (dangling schema ref in the vendor spec, no public creation path yet).

## 0.4.1 - 2026-05-21

`descript export --resume <path>` ships. Recovers an interrupted or partial export by replaying a prior `export-report.json` without re-publishing already-published compositions. Implementation follows the design spec at `docs/specs/2026-05-21-export-resume-design.md`.

**Semantics** (per-item, per-format)

- `ok: true` items where all requested formats exist on disk are recorded as already complete with `resumed: false, reason: "already complete"`. No API calls fire.

- `ok: true` items where some files were deleted re-download via the prior slug. The publish step is skipped (slug already records a successful publish).

- `ok: false` items where the prior report records a slug retry only the failed formats via the slug path. No republish, no fresh server-side render.

- `ok: false` items where the slug is empty run the full publish-then-download path using the prior report's `projectId` and `compositionId`.

- Items missing both slug and projectId+compositionId fail with a clear "cannot resume" reason.

- All-items-already-complete batches exit 0 with `all_skipped: true` in the new `resume-report.json`.

**Resume report shape**

`<output-dir>/resume-report.json` carries `schema_version: 1`, `command: "export"`, `ok`, `resumed_from`, `all_skipped`, and `items` (each item carries `resumed: boolean`, `reason?: string`, `skipped: ExportFormat[]`, optional `partially_resumable: true`). Distinct filename from `export-report.json` so the prior report is not overwritten.

**Parse-time validation (exits 2 before any API call)**

- Non-existent path, malformed JSON, or missing `items` array.

- `--resume` combined with positional `<project-id>`, `--projects`, or `--composition-ids`. Mutex enforced.

- `--formats` set fully disjoint from the union of formats any item in the prior report attempted. Clear "run a fresh export instead" message.

**Workflow extensions**

- `ExportPublishedOptions` gains optional `skipFormats?: ExportFormat[]`. When set, the workflow excludes those formats from its inner loop and records them in `skipped[]` on the result.

- `ExportPublishedResult` and `ExportBatchReportItem` gain `skipped: ExportFormat[]` (always present, defaults `[]`). Backward-compatible with existing callers that ignore the field.

- `ExportBatchOptions` gains optional `writeReport?: boolean` (default `true`). The resume CLI handler sets it to `false` so it can write `resume-report.json` itself.

- New `src/workflows/exportResume.ts` module - `reconstructResumeItems`, `validateRequestedFormatsAgainstReport`, `buildResumeReport`. Pure functions plus `existsSync` checks.

**Pre-mortem 3 hardening** (per design spec)

The `getPublishedProjectMetadata` call returns a freshly-signed download URL on every invocation, which is what makes the "files deleted, slug-based re-download" path work. The HTTP layer at `src/client/http.ts:53,68-86` already retries on 429 via Retry-After. Item failure reasons include `slug_unreachable` for 404 / sustained 403 / other 4xx, distinguishing "Descript no longer hosts this artifact" from "transient permission glitch".

**Deferred**

- `--formats media` alias for audio publishes - still no use case has surfaced.

- `descript download-published --resume` - out of scope; the spec covers export resume only.

## 0.4.0 - 2026-05-21

Feature surface expansion. Closes the gap between Descript's documented API surface (per `docs/help-docs/Descript API.md`) and the plugin's CLI. 23 new CLI flags across three commands, plus the audio-publish write-mode smoke harness. No breaking changes; existing scripts continue to work.

This release was executed in parallel via three file-scoped worker agents (import, list-projects, list-jobs verticals) with the coordinator handling cross-cutting work. All workers stayed within their non-overlapping write scopes. Total test count went from 161 to 207.

**Import flag expansion** (3 new flags, per v0.4.0 plan Tasks 1-3)

- `descript import --folder <path>` adds `folder_name` to the import request, placing new projects under a nested folder (e.g. `Clients/Acme/Videos`).

- `descript import --language <code>` adds an ISO 639-1 language code to media items, overriding Descript's auto-detection.

- `descript import --project-id <id>` imports additional media into an existing project. The request shape omits `project_name` and `add_compositions`. Use the existing `--name` flag (without `--project-id`) to continue creating new projects.

**List-projects filter expansion** (11 new flags, per v0.4.0 plan Task 4)

- `descript projects list --name <str>` (case-insensitive substring), `--folder-path`, `--created-by` (UUID or `me`), `--created-after`, `--created-before`, `--updated-after`, `--updated-before`, `--sort` (`name|created_at|updated_at|last_viewed_at`), `--direction` (`asc|desc`), `--limit 1-100`, `--cursor` for pagination.

- New exported `ListProjectsQuery` interface in `src/client/types.ts`. Enum violations on `--sort` and `--direction` fail fast at parse time.

**List-jobs filter expansion** (6 new flags, per v0.4.0 plan Task 5)

- `descript jobs list --project-id`, `--type` (`import/project_media|agent` only - `publish` is not accepted by the API), `--created-after`, `--created-before`, `--limit 1-100`, `--cursor`.

- Enum violations on `--type` (including the common error `--type publish`) fail fast at parse time before any API call.

**Model picker pass-through with documented help text** (per v0.4.0 plan Task 6, per Architect's iteration-1 recommendation on the v0.3.3 ADR)

- `descript agent --model <name>` continues to pass any string through unvalidated. The CLI does not maintain an enum that would drift behind Descript's model list.

- The USAGE help text now lists the documented models as of 2026-05-20 (Auto, Claude Haiku 4.5, Claude Sonnet 4.6, Claude Opus 4.6, Claude Opus 4.7, GPT 5.2, Gemini 3 Pro, Gemini 3.1 Pro) with the explicit caveat that any string is accepted. For credit conservation the Haiku 4.5 model is the cost-efficient default. See `docs/help-docs/Underlord (beta) Your AI co-editor in Descript.md` for the upstream table.

**Audio-publish write-mode smoke** (per v0.4.0 plan Task 7)

- `npm run smoke:concurrency -- --mode write --confirm` (requires `DESCRIPT_SMOKE_MODE_WRITE=1` env var, both opt-in mechanisms required). Submits 5 publish jobs at varying concurrency and immediately cancels each to avoid wasting server-side renders. Measures 429 incidence and confirms the rate-limit recovery path via `Retry-After` headers.

- Refuses to run without both the env var AND the `--confirm` flag. Continues to exclude from `npm test` and CI.

**Composition-ID format documentation** (per v0.4.0 plan Task 10)

- `descript-api-reference` SKILL.md continues to document that `composition_id` accepts UUID, 5-character short ID, or full Descript project URL. The CLI passes through unchanged; the API normalises.

**Retry-After audit** (per v0.4.0 plan Task 8)

- Confirmed the implementation at `src/client/http.ts:53,68-86` and `tests/client/http.test.ts:36-53` is complete and shipped in v0.3.1. No new code or tests needed. `descript-api-reference` SKILL.md references the implementation by line range.

**Deferred to v0.4.1**

- `--resume` on `descript export` requires a dedicated design pass per field report §5.1.

- `--formats media` alias for `--formats mp4` not shipped (no audio-export use case has surfaced).

## 0.3.3 - 2026-05-20

Documentary-only release implementing the Stream B model-invocation policy decision (`docs/specs/2026-05-20-model-invocation-policy.md`). Closes the deferred question from the v0.3.0 followup field report §5.4 and the original v0.2.0 §3.6 complaint about the publish skill's gate being "over-defensive". No source code or test changes; `dist/` produces no behavioural diff.

- **`skills/descript-publish/SKILL.md` is now model-invocable.** `disable-model-invocation: true` removed from frontmatter. Confirmation pattern matches `descript-edit` and `descript-export`. Single-composition publishes are now reachable conversationally instead of via Bash-only, resolving the long-standing asymmetry where `descript-export` (which wraps publish) was model-invocable but `descript-publish` itself was not.

- **Publish defaults the access-level confirmation to `private`.** The confirmation step explicitly defaults to `--access-level private`; elevation to `unlisted` or `public` requires affirmative user language. This mirrors the existing default-private posture in `descript-export` and bounds the model-invocable path's blast radius (no external leakage at private).

- **`skills/descript-batch/SKILL.md` stays operator-only** via `disable-model-invocation: true`. Batch's blast radius (bulk write across many compositions, possible AI-credit billing via `agent_prompt` items) is categorically different from a single publish. The CLI's `batch plan` then `batch run --confirm` dance is the load-bearing safety mechanism; the skill flag is the honest signal of risk class.

- **Root `AGENTS.md`, `CLAUDE.md`, and `skills/descript-api-reference/SKILL.md` updated** to reflect the new gate matrix. New contributor rule of thumb - "Operator-gate any skill whose blast radius extends beyond a single composition, or that can spend AI credits transitively via `agent_prompt` items."

## 0.3.2 - 2026-05-20

Correctness backlog from the v0.3.0 followup field report (§2.1, §2.2, §2.3, §2.4, §3.1, §3.2). No CLI surface changes, no breaking changes. Bug fixes plus regression tests for previously-undocumented invariants.

- **`exportBatch.processOne` rejects items carrying both `slug` AND `projectId+compositionId`** (v0.3.0 followup §2.1). The two shapes are mutually exclusive by contract (slug = download mode, projectId+compositionId = publish-then-download mode). The current CLI never constructs such items, but the contract is now enforced at the boundary so a future caller cannot accidentally produce ambiguous behaviour.

- **Empty-slug guard after `slugFromShareUrl`** (v0.3.0 followup §2.2). If a publish job returns a share URL with no path segments (malformed URL, contract drift), `processOne` now returns a structured per-item failure with "could not extract slug from share URL" rather than letting an empty slug propagate to a downstream `published_projects/` 404.

- **`parseFormats` rejects empty `--formats` values at parse time** (v0.3.0 followup §2.4). `--formats ""` and `--formats " , , "` previously produced an empty format list and ran the batch silently with zero output. They now fail fast with a clear usage error and exit 2 before any API call.

- **`SPEAKER_RE` false-positive risk decision** (v0.3.0 followup §2.3). The existing comment block in `src/workflows/webvtt.ts` already documents the known false-positive risk (cue bodies starting with capitalised colon-bearing prefixes like "Time:", "Note:", "Q:"). No real-world failure has surfaced in production. Per the v0.3.2 decision rule, the regex stays as-is and the existing documentation remains the disclosure mechanism. Will revisit if a real failure appears.

- **End-to-end round-trip test for `export` then `download-published --report`** (v0.3.0 followup §3.1). New test in `tests/cli/cli.test.ts` locks the JSON contract between the two commands - export writes `export-report.json`, download-published reads it back via `--report` to regenerate transcripts using the same slugs. A future schema change to the report file that breaks this loop is now caught.

- **Three `parseVtt` edge case tests** (v0.3.0 followup §3.2). NOTE block at EOF without trailing blank line, timestamp-line followed immediately by EOF with no text lines, NOTE body containing a timestamp-looking pattern. None caused bugs in shipped code; the tests document the defensive parser behaviour against future refactors.

## 0.3.1 - 2026-05-20

Docs-only release. Closes the Underlord capability documentation gap surfaced in `docs/field-reports/2026-05-20-agent-docs-gap-and-v021-status.md` §2.1, plus the v0.3.0 followup polish items in §4. No source code or test changes; `dist/` is unchanged.

- **`skills/descript-edit/SKILL.md` rewritten in pointer-first form.** Surfaces the three highest-impact affordances inline (omitting `--composition-id` targets the whole project; Underlord queries as well as edits; AI credit cost is small and confirmable, Haiku 4.5 is the cost-efficient default) and points at `docs/help-docs/Underlord (beta) Your AI co-editor in Descript.md`, `How to write effective prompts for Descript's AI features.md`, and `Track and understand your media minutes and AI credits.md` for the full capability surface, model list, prompt framework, and per-operation cost table. Mis-scoping the agent endpoint (the v0.2.1 followup failure mode) is now structurally harder.

- **`skills/descript-api-reference/SKILL.md` rewritten in pointer-first form.** Per-endpoint highest-impact delta plus help-docs pointers. Includes the v0.2.1 followup §2.3 composition-ID format note (UUID, 5-char, full URL all accepted), the republish-keying behavior, the list-jobs `type` filter restriction (`import/project_media` or `agent` only, not `publish`), the 30-day jobs lookback, and the `Retry-After` honor implementation citation (`src/client/http.ts:53,68-86` and `tests/client/http.test.ts:36-53`).

- **`skills/descript-publish/SKILL.md` republish-keying note added.** Same `(project_id, composition_id, media_type)` reuses the prior share URL; Video and Audio publishes of the same composition produce two distinct share URLs.

- **README "Relationship to the official Descript CLI" section.** Positions this plugin against `@descript/platform-cli` per v0.2.1 followup §2.3. Both surfaces wrap the same API and can coexist.

- **Plugin manifest description gets a sixth activation area** for local MP4 + SRT + Markdown export. Per v0.3.0 followup §4.1. The capability shipped in v0.3.0 but was not surfaced in the marketplace listing.

- **`scripts/smoke/concurrency.ts` docblock cleanup.** Removes the unimplemented `--mode write` reference. The write-mode harness is planned for v0.4.0 alongside the rate-limit audit.

## 0.3.0 - 2026-05-20
- New `descript export <project-id> [composition-id]` command. Publishes one or many compositions (single composition, all compositions in a project, or fan-out across multiple projects via `--projects pid1,pid2`), then downloads the rendered media and writes SRT and Markdown transcripts from the WebVTT subtitles. The Markdown matches the field report's Section 5 format (per-cue paragraphs, `[HH:MM:SS]` timestamps, speaker label on speaker change, optional `[HH:MM:SS] END` marker via the default).

- New `descript download-published <slug>` command. Read-only companion that re-fetches the deliverables for a previously-published composition. Accepts a single slug, `--slugs s1,s2,...`, or `--report <path>` to read slugs back from a prior `export-report.json`. No publish, no API write, no cost. Right entry point for chapter-generation iteration.

- Every run writes `<output-dir>/export-report.json` or `download-report.json` containing per-item slugs, titles, output paths, written formats, and failed formats. Single-composition runs produce the same report shape as multi-composition runs so the closed loop with `--report` works uniformly.

- `--formats mp4,srt,md` flag (default all three). Skip formats to save time and disk - `--formats md` for chapter-gen iteration skips the MP4 download entirely. `--no-end-marker` omits the `[HH:MM:SS] END` line from Markdown for human-readable transcript use cases.

- `--concurrency N` flag with default 5, set empirically via the new `npm run smoke:concurrency` dev script (read-mode smoke against the iDD test project cleared 1, 2, 3, 5, 7, 10 with zero 429s; bottleneck above 5 is server latency, not rate-limit). Per-item failures isolate; the batch keeps going and the report identifies what failed.

- Filename and folder sanitisation per the project's Drive-sync rules - drops `< > ? # % * : |`, replaces `&` with "and", `/` and `\` with `-`, normalises curly quotes to straight, drops trademark glyphs, truncates to 200 chars. Empty-after-sanitise falls back to `untitled`.

- Two new skills - `descript-export` (model-invocable with mandatory in-skill confirmation, matching the `descript-edit` pattern) and `descript-download-published` (read-only and unrestricted).

- New `npm run smoke:concurrency` dev script for empirically discovering Descript's rate-limit ceiling. Excluded from `npm test` and CI.

## 0.2.1 - 2026-05-20
- Removed `drive` from the `--access-level` enum on `descript publish` and from the batch manifest's `publish.access_level` type. The value was rejected by the Descript API on every Drive tested (the API allows only `public`, `unlisted`, `private`) and Descript's web UI exposes only those three options. The CLI now fails fast at parse time with a clear error instead of after a network round-trip.

- Corrected cost-claim language in `CLAUDE.md` and the `descript-publish` and `descript-batch` skills. Publish is not billable on standard Descript plans (it creates a hosted share URL, which is a risk concern, not a cost concern). Batch is conditionally billable, only when a manifest includes items with `agent_prompt`. Pure import-and-publish batches are not themselves billable; the dry-run gate remains mandatory for risk reasons regardless.

- Kept `drive` in the `PublishedProjectMetadata.privacy` response union, since the API may return that value on previously published items even though it no longer accepts it on new publish requests.

- Added a hermetic CLI test asserting that `--access-level drive` is rejected locally without an API call (mirrors the existing `--resolution` rejection test).

## 0.2.0 - 2026-05-19
- New `descript config edit` subcommand. Creates and locks (0600) the credentials file and opens it in your editor, so the API token never passes through chat.

- Reworked the `descript-setup` skill with a mandatory guardrail against handling the token in chat, plus three secure setup paths (guided edit, manual hidden-folder edit, 1Password pull).

- Fixed `descript status` printing "undefined" against the live `/status` endpoint. It now reports an authenticated confirmation and is crash-safe on empty responses. The `--json` output is unchanged.

- `config set`, `config list`, and `config edit` now fail with a clear message instead of crashing when `credentials.json` is corrupt.

- Added `DESCRIPT_CONFIG_PATH` to point the CLI at an alternate credentials file, honored consistently by token resolution and the config commands.

- Test suite hardened to be hermetic, with no reliance on a real home config and no unmocked network calls.

## 0.1.0 - 2026-05-17
- Initial release. Full Descript API coverage (11 endpoints), polling, direct upload, batch runner, 7 skills, optional in-process MCP shim.
