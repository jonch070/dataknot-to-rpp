# Development Guide

This file provides technical guidance for contributors working on this project.

## Project Overview

This toolkit exports Data Knot corpus matching performances to REAPER RPP (project) files. It captures which corpus samples are triggered, when, and with what parameters during a Data Knot performance, then writes them as a plain-text REAPER project file for further editing.

**Core workflow**: Max/MSP patch with Data Knot -> JavaScript event recorder -> RPP file export -> Open in REAPER

## Architecture

### Component Structure

**JavaScript Engine**:
- `rpp_writer.js` - Single-track version (all events on one track)
- `rpp_writer_multitrack.js` - Multi-track version (each event on separate track)
- Two copies exist: one in `javascript/` (canonical) and one in `max_patches/` (working copy for Max)
- Max's `js` object doesn't reliably resolve `../` paths, so the patch uses a local copy
- **When modifying**: Update both copies to keep them in sync

**Max Patches** (`max_patches/*.maxpat`):
- `DataKnot_RPP_Export_v3.maxpat` - **SINGLE-TRACK VERSION** - All events on one track
- `DataKnot_RPP_Export_v3_MULTITRACK.maxpat` - **MULTI-TRACK VERSION** - Each event gets its own track
- JSON format, edit programmatically or manually in Max

**Signal Flow**:
```
Audio Input (ezadc~ or dk.demosound)
  |
dk.descriptors~ (analyzes audio features)
  |
dk.corpusmatch (finds matching corpus samples)
  | outlet 0 (sends: "<sample_index> <polybuffer_name>")
  |-> dk.corpusplayer~ -> Audio Output (ezdac~)
  |-> dk.plotter (visualization)
  |-> EVENT CAPTURE CHAIN:
      |-> timer (measures intervals between events)
      |-> unpack i s (splits sample_index and buffer_name)
          |-> pack f i s (bundles: time + sample_index + buffer_name)
              |-> "addevent $1 $2 $3" message
                  |-> rpp_writer.js
```

### Event Capture System

**dk.corpusmatch output format**: `<sample_index> <polybuffer_name>`
- Example: `124 10872polybuffer`
- sample_index: 0-127 (for typical corpora)
- polybuffer_name: Max's internal buffer reference (not needed for RPP)

**Timer system**:
- Measures milliseconds between each corpus match event
- JavaScript accumulates these intervals into absolute timeline positions

**File path construction**:
- JavaScript constructs full audio file paths from sample_index
- Users must set `corpuspath` before recording to match their corpus location
- Default filename pattern: `WuhanChina-XXXX.wav` (configurable in JS)

### RPP File Format

Plain-text, hierarchical structure:
```
<REAPER_PROJECT ...
  <TRACK
    <ITEM
      POSITION  <seconds>      # Timeline position
      NAME sample_<num>        # Item name
      LENGTH <seconds>         # Duration
      SOFFS <seconds>          # Sample offset (where in file to start)
      VOLPAN <vol> ...         # Volume (1.0 = 0dB)
      PLAYRATE <rate> ...      # Speed multiplier (1.0 = normal)
      <SOURCE WAVE
        FILE "<path>"          # Audio file path
      >
    >
  >
>
```

## Key JavaScript Functions

### rpp_writer.js Messages

**Recording Control**:
- `record 1` - Start recording events
- `record 0` - Stop recording
- `clear` - Clear all recorded events

**Event Creation**:
- `addevent <time_ms> <sample_index> <buffer_name>` - Captures corpus match events from Max patch
- `testevent <time> <sample> <start> <len> <vol> <rate> <path>` - Add test event (bypasses recording check)

**File Operations**:
- `write <filepath>` - Export RPP file
- `corpuspath <path>` - Set audio file path for corpus (REQUIRED before recording)

**Debugging**:
- `dump` - Print all events to Max console
- `getstatus` - Get event count and recording status

**Outlets**:
- Outlet 0: Status messages (event_added, write_complete, error, etc.)
- Outlet 1: Bang when write completes

## Max Patch Editing Guidelines

When modifying `.maxpat` files programmatically:

1. **Always read the file first** before editing
2. **Preserve exact JSON structure** - Max is strict about format
3. **Key object properties**:
   - `numoutlets` / `numinlets` - Must match actual object behavior
   - `outlettype` - Array of outlet types (`["", "bang"]` for rpp_writer.js)
   - `patchline` destination/source - Connect objects via array indices

4. **Common pitfalls**:
   - js object with wrong outlet count causes "patchcord outlet out of range" errors
   - Relative paths like `../javascript/file.js` don't resolve reliably - use local paths
   - Message box text changes affect parsing - ensure format matches expected input

## Testing Workflow

### Manual Test (bypasses corpus matching):
1. Open a v3 Max patch in Max
2. Click the `testevent` message boxes to add test events
3. Click `dump` to verify events in console
4. Click green `WRITE RPP FILE` button
5. Check `output/` folder for the RPP file
6. Open RPP in REAPER to verify

### Corpus Matching Test:
1. Open `DataKnot_RPP_Export_v3.maxpat` in Max
2. Load corpus: Click "read corpus_china.json" or use dk.corpuslist
3. **Important**: Send `corpuspath` message with path to your corpus audio files
4. Turn on recording toggle
5. Play sounds (use dk.demosound or live microphone)
6. Stop recording
7. Click green "WRITE RPP FILE" button
8. Open in REAPER

## File Organization

All paths are **relative** - entire folder is portable:
- `javascript/` - Canonical JavaScript source
- `max_patches/` - Max patches and working JS copy
- `examples/` - Example RPP files
- `output/` - Generated RPP files (user output directory)
- `archive/` - Deprecated patches kept for reference

## Dependencies

**External**:
- Max/MSP 8.6.5+
- Data Knot package (Rodrigo Constanzo) - installed in Max packages
- FluCoMa v1.0.9+ (audio analysis toolkit)
- REAPER (for opening exported files)

**Data Knot Objects Used**:
- `dk.descriptors~` - Audio feature analysis
- `dk.corpusmatch` - Corpus matching engine
- `dk.corpusplayer~` - Sample playback
- `dk.corpuslist` - Corpus loading/management
- `dk.plotter` - Visualization

## Debugging

**Max Console Messages** (`post()` in JavaScript):
- All rpp_writer.js functions post status to console
- Look for: "Event recorded", "Recording started/stopped", "Writing X events"
- Errors: "Not recording. Send 'record 1' first", "No events to write!"

**Common Issues**:
- "js: can't find file" -> JavaScript path incorrect (use local copy in max_patches/)
- "patchcord outlet out of range" -> js object outlet count mismatch
- "doesn't understand [message]" -> Object receiving wrong message type (usually harmless)
- No events recorded -> Recording toggle not ON, or dk.corpusmatch not connected

## Known Limitations

- Filename pattern hardcoded for WuhanChina corpus - edit JS for other corpora
- No SOFFS capture (all items start at beginning of audio file)
- No dynamic length (all items default to 0.5 seconds)
- No volume/playback rate capture from dk.corpusmatch

## Potential Improvements

- Dynamic corpus path detection from loaded JSON file
- MIDI export alongside audio
- Capture dk.corpusplayer~ parameters (if exposed)
- GUI for corpus selection

## Inspiration

Based on AudioGuide's REAPER export by Ben Hackbarth, which pioneered RPP export for concatenative synthesis.
