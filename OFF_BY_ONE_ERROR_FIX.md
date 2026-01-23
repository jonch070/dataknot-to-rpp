# OFF-BY-ONE ERROR FIX - Data Knot RPP Export Tool

## Problem Description
The Data Knot to REAPER RPP export tool has a consistent off-by-one error in sample numbering where:
- Track names and item names show sample numbers that don't match the actual audio files being referenced
- Example: "Sample 39" in track name actually calls "WuhanChina-0040.wav" file

## Root Cause
Data Knot's `dk.corpusmatch` outputs 0-indexed sample numbers (0-127 for 128 samples), but the JavaScript code adds +1 when constructing filenames to make them 1-indexed for human readability. However, the track/item NAME fields still use the original 0-indexed number, creating a mismatch.

## Files Affected
1. `javascript/rpp_writer.js` (single-track version) - lines 247 and 310
2. `javascript/rpp_writer_multitrack.js` (multi-track version) - lines 305 and 310  
3. `max_patches/rpp_writer_multitrack.js` (max patches folder copy) - lines 305 and 310

## Fix Applied
Changed NAME field generation to use `sample_num + 1` to match the filename numbering:

**Before:**
```javascript
// Track NAME
f.writestring('   NAME "Event ' + (i + 1) + ' - Sample ' + e.sample_num + '"\n');
// Item NAME  
f.writestring("      NAME sample_" + e.sample_num + "\n");
```

**After:**
```javascript
// Track NAME
var displayNum = e.sample_num + 1;  // Match filename numbering
f.writestring('   NAME "Event ' + (i + 1) + ' - Sample ' + displayNum + '"\n');
// Item NAME
var itemDisplayNum = e.sample_num + 1;  // Match filename numbering
f.writestring("      NAME sample_" + itemDisplayNum + "\n");
```

## Result
Now when Data Knot outputs sample index 39:
- Track NAME: "Event X - Sample 40" ✅
- Item NAME: "sample_40" ✅  
- FILE: "WuhanChina-0040.wav" ✅

All three are now consistent.

## Backups Created
- `javascript/rpp_writer.js.backup`
- `javascript/rpp_writer_multitrack.js.backup` 
- `max_patches/rpp_writer_multitrack.js.backup`

## To Revert
```bash
cp javascript/rpp_writer.js.backup javascript/rpp_writer.js
cp javascript/rpp_writer_multitrack.js.backup javascript/rpp_writer_multitrack.js
cp max_patches/rpp_writer_multitrack.js.backup max_patches/rpp_writer_multitrack.js
```

## Testing Notes
- Test with both single-track (`DataKnot_RPP_Export_v3.maxpat`) and multi-track (`DataKnot_RPP_Export_v3_MULTITRACK.maxpat`) versions
- Ensure track names, item names, and actual audio files all match
- Verify this works across all sample numbers, not just specific cases like 039

## Additional Improvements Made
1. **Loop Source Control**: Added `LOOP 0 0` to disable looping by default
2. **Item Length**: Set to 2.0 seconds with user control to extend/disable as needed
3. **Volume Capture**: Currently fixed at 1.0 (full volume) - not captured from Max

## Known Issues & Future Features
### Volume Capture (FULLY IMPLEMENTED)
- ✅ **JavaScript Ready**: All versions accept optional 4th parameter for volume
- ✅ **Max Patch Updated**: `dk.corpusplayer~` outlet 1 connected to capture actual volume
- ✅ **Usage**: `addevent <time_ms> <sample_index> <buffer_name> <volume>`
- ✅ **Default Volume**: 1.0 if not provided (full volume)
- ✅ **RPP Output**: `VOLPAN <volume> 0.0 1.0 -1.0` matches actual Max playback

**Max Patch Connections Added:**
- `dk.corpusplayer~` outlet 1 → `pack f i s f` inlet 2 (volume parameter)
- Updated message: `addevent $1 $2 $3 $4` (includes volume as 4th parameter)

### Item Length Optimization
- Current approach uses fixed 2.0s length + `LOOP 0 0` to prevent looping
- User must extend items manually in REAPER to match full sample duration
- **Future Feature**: Extract actual sample duration from audio files or Data Knot metadata

## Context for Future LLMs
This fix addresses a systematic indexing issue that affected all sample numbers in the RPP export. The core issue was mixing 0-indexed internal Data Knot output with 1-indexed human-readable naming. Always check both the javascript/ folder and the max_patches/ folder when making changes, as the MULTITRACK version uses a copy of the JavaScript file in the max_patches folder.