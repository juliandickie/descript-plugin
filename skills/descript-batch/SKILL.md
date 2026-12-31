---
name: descript-batch
description: Run a bulk Descript pipeline - import then agent-edit then publish across many items from a manifest. Use for large batch content operations across many videos.
disable-model-invocation: true
---

# Descript Batch

Operator-triggered. When a manifest includes agent_prompt items, the run spends AI credits and media seconds (potentially significant). Pure import-and-publish manifests are not themselves billable, but a bulk run still touches many projects at once and the dry-run gate is mandatory regardless.

## Instructions
1. Build a JSON manifest: { "concurrency": 2, "items": [ { "name": "...", "source": {"url": "..."}, "project_name": "...", "agent_prompt": "...", "publish": {"media_type":"Video","resolution":"1080p"} } ] }
   Batch is URL-only. For local files, use the descript-import skill for each item instead (the batch runner rejects file sources at plan time).
   A publish block publishes at `private` unless it names an `access_level` (`private`, `drive`, `unlisted` or `public`). `drive` is visible only to members of the Drive. Leave `access_level` out unless the user asked for a wider level in affirmative language, and call out any elevation when you present the plan. The plan shows the level for every item, for example `publish(Video 1080p private)`. A value that Descript never accepts, such as a misspelled level, stops the plan and the run before anything is billed. A Drive can still refuse a level it does not allow, and that shows only at the publish step, after the import and any agent edit.
2. ALWAYS plan first: `descript batch plan manifest.json --json`. Present the full plan and estimated spend to the user. Do not summarize it.
3. Only after explicit user approval: `descript batch run manifest.json --confirm --json`
4. Report per-item outcomes including failures. Never report partial success as success.
5. While a long batch runs, use the descript-jobs skill to monitor progress or cancel a runaway job.
