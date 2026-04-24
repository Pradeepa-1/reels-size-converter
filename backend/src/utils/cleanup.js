// ============================================================
//  utils/cleanup.js
//  Deletes upload / output files that are older than MAX_AGE_MS.
//  Called on an hourly interval from index.js so disk usage stays bounded
//  even if users never call DELETE /cleanup/:jobId.
// ============================================================

const fs   = require('fs');
const path = require('path');

// Files older than this are eligible for removal.
// 2 hours is a reasonable window — enough for a slow conversion + download.
const MAX_AGE_MS = parseInt(process.env.FILE_MAX_AGE_HOURS || '2', 10) * 60 * 60 * 1000;

/**
 * Scan one or more directories and delete any file whose last-modified
 * timestamp is more than MAX_AGE_MS in the past.
 *
 * @param {...string} dirs  Absolute or relative directory paths
 */
function cleanupOldFiles(...dirs) {
  const now     = Date.now();
  let   deleted = 0;
  let   errors  = 0;

  for (const dir of dirs) {
    // Skip directories that don't exist yet (e.g. on first boot before any
    // uploads have occurred)
    if (!fs.existsSync(dir)) continue;

    let entries;
    try {
      entries = fs.readdirSync(dir);
    } catch (err) {
      console.error(`[Cleanup] Cannot read directory "${dir}":`, err.message);
      continue;
    }

    for (const entry of entries) {
      // Never delete .gitkeep placeholder files used to commit empty dirs
      if (entry === '.gitkeep') continue;

      const filePath = path.join(dir, entry);

      try {
        const stat = fs.statSync(filePath);

        // Only delete files, not nested directories
        if (!stat.isFile()) continue;

        const ageMs = now - stat.mtimeMs;
        if (ageMs > MAX_AGE_MS) {
          fs.unlinkSync(filePath);
          deleted++;
        }
      } catch (err) {
        // A race condition (file deleted between readdir and statSync) is
        // harmless — log other errors
        if (err.code !== 'ENOENT') {
          console.error(`[Cleanup] Error processing "${filePath}":`, err.message);
          errors++;
        }
      }
    }
  }

  if (deleted > 0 || errors > 0) {
    console.log(
      `[Cleanup] Removed ${deleted} file(s)` +
      (errors > 0 ? `, ${errors} error(s)` : '')
    );
  }
}

module.exports = { cleanupOldFiles };
