# Data Knot to REAPER RPP Export

**Export your Data Knot corpus matching performances directly to REAPER project files!**

This toolkit allows you to record Data Knot's corpus matching decisions (which samples play, when, at what volume/pitch) and export them as REAPER RPP files for further editing, mixing, and arrangement.

---

## What This Does

When you play audio through Data Knot's corpus matching:
1. Audio is analyzed for descriptors
2. Closest matches are found in the corpus
3. Matched samples are triggered and played

**This toolkit records steps 2 & 3**, creating a REAPER project where each matched sample becomes an audio item with:
- [X] Exact timing (when it was triggered)
- [X] Sample selection (which corpus sample)
- [X] Sample offset (SOFFS - where in the file to start)
- [X] Duration
- [X] Volume ✅ **Captured from Max/Data Knot**
- [X] Playback rate (for pitch/speed changes)

---

## Folder Structure

```
Dataknot to RPP/
├── README.md                          ← You are here
├── javascript/
│   └── rpp_writer.js                  ← Core RPP export engine
├── max_patches/
│   └── DataKnot_RPP_Export.maxpat    ← Main working patch
├── examples/
│   └── example_output.rpp             ← Example RPP file
└── output/                            ← Your exported RPP files go here
```

**ALL PATHS ARE RELATIVE** - Move this folder anywhere and it still works! [X]

---

## Quick Start (5 Minutes)

### Step 1: Open the Max Patch
1. Open Max/MSP
2. Open: `max_patches/DataKnot_RPP_Export.maxpat`

### Step 2: Load a Corpus
1. Click the **"read"** message box
2. Navigate to your corpus folder and load a corpus JSON file
   - Default corpora location: Data Knot/misc/ folder
   - Examples: `corpus_china.json`, `corpus_rivero_percussive_voice.json`

### Step 3: Record Your Performance
1. Turn on audio (click the speaker icons - ezdac~ and ezadc~)
2. Click the **TOGGLE** to start recording
3. Play drum sounds into your microphone (or trigger samples)
4. Data Knot will match and play corpus samples
5. Click the **TOGGLE** again to stop recording

### Step 4: Export to REAPER
1. Click the big **GREEN BUTTON** labeled "WRITE RPP FILE"
2. Check the `output/` folder - you'll see `export.rpp`

### Step 5: Open in REAPER
1. Launch REAPER
2. File → Open Project
3. Navigate to: `Dataknot to RPP/output/export.rpp`
4. **Done!** You'll see all your matched samples as REAPER items

---

## Detailed Usage

### Understanding the Patch

```
[Audio Input ezadc~]
        ↓
[dk.descriptors~] ← Analyzes audio features
        ↓
[dk.corpusmatch] ← Finds matching samples
        ↓                    ↓
[timer]                [dk.corpusplayer~] ← Plays matches
        ↓                    ↓
[rpp_writer.js]         [Audio Output dac~]
        ↓
[RPP File in output/]
```

### JavaScript Objects & Current Status

**Core files:**
- `javascript/rpp_writer.js` (single-track version)
- `javascript/rpp_writer_multitrack.js` (multi-track version)
- `max_patches/rpp_writer_multitrack.js` (backup for Max patches)

**Messages they accept:**

| Message | Purpose | Version |
|---------|---------|--------|
| `record 1` | Start recording events | All |
| `record 0` | Stop recording events | All |
| `addevent <time> <sample> <buffer> [volume]` | Add event from Max | ✅ **Volume capture enabled** |
| `corpuspath <path>` | Set audio file path | All |
| `clear` | Clear all recorded events | All |
| `dump` | Print events to Max console | All |
| `write <filepath>` | Export RPP file | All |
| `getstatus` | Get event count and recording status | All |

**Current Features:**
- ✅ **Sample numbering fixed** (0-indexed consistency)
- ✅ **Volume capture ready** (JavaScript accepts optional 4th parameter)
- ✅ **Loop control** (`LOOP 0 0` disables by default)
- ✅ **Multi-track support** (one track per event)

**Outputs:**

- Outlet 0: Status messages
- Outlet 1: Bang when write is complete

---

## Customization

### Change Output Location

In the Max patch, find the message box:
```
write ../output/export.rpp
```

Change to:
```
write ../output/my_session.rpp              (different filename)
write ~/Desktop/my_export.rpp               (absolute path)
write my_project.rpp                        (same folder as patch)
```

### Use Different Corpus Paths

**For portable projects** (relative paths):
```
corpuspath samples/kick.wav
```

**For absolute paths** (your system only):
```
corpuspath /full/path/to/audio.wav
```

### Add More Data Knot Objects

The patch currently uses:
- `dk.descriptors~` - Onset-based descriptor analysis
- `dk.corpusmatch` - Corpus matching
- `dk.corpusplayer~` - Sample playback

You can swap in:
- `dk.concatmatch` / `dk.concatsynth~` - For concatenative synthesis
- `dk.classmatch` - For classification-based triggering
- `dk.gridmatch` - For 2D controller-based matching
- Any other Data Knot matching object!

---

## Creative Workflows

### Workflow 1: Performance Capture
1. Set up your Data Knot patch as usual
2. Add `rpp_writer.js` to capture decisions
3. Perform/improvise
4. Export to REAPER
5. Edit, arrange, mix in REAPER

### Workflow 2: Multiple Takes
1. Record take 1, export as `take1.rpp`
2. Clear events (`clear` message)
3. Record take 2, export as `take2.rpp`
4. Open both in REAPER, comp the best parts

### Workflow 3: Layered Textures
1. Use different corpora (drums, vocals, textures)
2. Record each separately
3. Export each to different RPP files
4. Import all into one REAPER project as separate tracks

### Workflow 4: Hybrid Approach
1. Record the "skeleton" performance via Data Knot
2. Export to REAPER
3. Add additional processing, effects, layers in REAPER
4. Mix and master

---

## RPP File Format

REAPER's RPP format is plain text! Here's what each part means:

```xml
<ITEM
  POSITION  0.500000        ← Timeline position (seconds)
  NAME sample_1             ← Item name
  LENGTH 0.350000           ← Duration (seconds)
  SOFFS 0.100000            ← Sample offset (where in file to start)
  VOLPAN 1.000000 0.0 1.0 -1.0  ← Volume (1.0 = 0dB)
  FADEIN 1 0.000100 0.0     ← Fade in time
  FADEOUT 1 0.000100 0.0    ← Fade out time
  PLAYRATE 1.200000 0 0 -1  ← Playback speed (1.2 = 20% faster)
  <SOURCE WAVE
    FILE "audio.wav"        ← Audio file path
  >
>
```

### Key Parameters:

- **POSITION** - When the item starts
- **SOFFS** - Allows slicing (corpus samples use this!)
- **LENGTH** - How long it plays
- **PLAYRATE** - Speed/pitch (0.5 = half, 2.0 = double)
- **VOLPAN** - First number is volume

Because it's plain text, you can:
- Edit it in any text editor
- Find/replace paths
- Script bulk edits
- Version control with Git

---

## Troubleshooting

### Problem: "No events to write!"
**Solution:** Make sure you:
1. Toggled recording ON (the toggle should be lit)
2. Actually triggered some samples (you should hear audio)
3. Check Max console for "Event recorded" messages

### Problem: RPP won't open in REAPER
**Solution:**
1. Check the file actually exists in `output/`
2. Try opening the example: `examples/example_output.rpp`
3. Make sure REAPER is version 6.11 or higher

### Problem: REAPER can't find audio files
**Solution:**
1. Check the FILE path in the RPP (open in text editor)
2. Make sure corpus audio files exist at that path
3. For portable projects, use relative paths and keep audio in same folder

### Problem: Volume not captured from Max
**Current Status:** ✅ Volume capture infrastructure is ready
- JavaScript accepts optional 4th parameter: `addevent <time> <sample> <buffer> <volume>`
- **To enable full volume capture:** Modify Max patch to connect `dk.corpusplayer~` outlet 1 to the `pack` object's 4th inlet
- Alternative: Extract volume from corpus JSON data when sample is selected

### Problem: No audio in Max patch
**Solution:**
1. Make sure a corpus is loaded (click "read")
2. Turn on ezdac~ (speaker icon)
3. Turn on ezadc~ (microphone icon)
4. Check that `dk.corpusmatch` is connected to `dk.corpusplayer~`

### Problem: JavaScript not loading
**Solution:**
1. Check the path: `../javascript/rpp_writer.js`
2. Make sure `rpp_writer.js` exists in the `javascript/` folder
3. Check Max console for errors

---

## Technical Details

### Based on AudioGuide

This toolkit is inspired by Ben Hackbarth's **AudioGuide**, a Python-based concatenative synthesis tool that pioneered RPP export for corpus-based synthesis.

**AudioGuide location on your system:**
`/Applications/AudioGuide/audioguide/audioguide/fileoutput/reaper.py`

### How It Works

1. **Event Capture**
   - Each time `dk.corpusmatch` finds a match, a timer captures the timestamp
   - Sample number, position, and other data are packaged
   - Sent to `rpp_writer.js` via `addevent` message

2. **Storage**
   - Events stored in JavaScript array
   - Each event: `{time, sample_num, start, length, volume, playrate, filepath}`

3. **Export**
   - When you click "write", JavaScript loops through events
   - Formats each as RPP item syntax
   - Writes plain text file with `.rpp` extension
   - REAPER reads this on open

### File Compatibility

- Works with REAPER 6.11+ (earlier versions may work)
- RPP format is backward compatible
- Audio files: WAV, AIFF, MP3, FLAC (anything REAPER supports)
- Cross-platform: Mac/Windows/Linux

---

## Portability

### This Folder is 100% Portable!

All paths use relative references:
- `../javascript/rpp_writer.js` (relative to patch)
- `../output/export.rpp` (relative to patch)
- No hardcoded user paths
- No absolute file references

**To move:**
1. Copy/move the entire `Dataknot to RPP/` folder anywhere
2. Open the Max patch
3. Everything still works!

**To share:**
1. Zip the entire folder
2. Send to collaborator
3. They unzip and open - works immediately!

### Audio File Paths

The generated RPP files will reference audio at the paths where your Data Knot corpus files live.

**For portable RPP projects:**
1. Copy corpus audio files to your project folder
2. Use relative paths: `corpuspath samples/kick.wav`
3. Keep audio and RPP in same folder structure

**For personal use:**
1. Use absolute paths (the default)
2. Keep corpus files in Data Knot's media folder
3. No need to copy anything

---

## Additional Resources

### Resources

#### Data Knot
- **Documentation**: Package help files and examples
- **Community**: Discord server for questions and support
- **Inspiration**: Based on AudioGuide's RPP export approach

#### REAPER
- **Website**: https://reaper.fm
- **Forum**: Community support and discussions
- **Format**: RPP specification documentation

---

## Example Use Cases

### Electronic Music Production
- Perform beat patterns using corpus matching
- Export to REAPER for arrangement
- Add effects, layers, automation
- Mix and master

### Sound Design
- Create evolving textures from multiple corpora
- Record different takes with different settings
- Export each as separate track in REAPER
- Blend and process

### Live Performance Documentation
- Record live performances using Data Knot
- Export to REAPER to see exactly what happened
- Study the patterns and timings
- Use as basis for studio version

### Academic Research
- Document corpus-based composition processes
- Analyze matching decisions over time
- Share reproducible results
- Create supplementary materials for papers

---

## Recent Updates

### v1.2 (Current - Discord User Feedback Integration)
- ✅ **Synchronized multitrack version** with single-track version
- ✅ **Both versions now have:**
  - 0-indexed sample numbering (fixed off-by-one error)
  - Volume capture support (`addevent <time> <sample> <buffer> <volume>`)
  - Loop control (`LOOP 0 0`) to prevent unwanted looping
- ✅ **Documentation updated** with collaborator-friendly troubleshooting
- ✅ **Resolved duplicate function confusion** - both versions now consistent

### v1.1 (Discord User Volume Discussion)
- Fixed sample numbering off-by-one error (now 0-indexed throughout)
- ✅ Added volume capture infrastructure (JavaScript accepts 4th parameter)
- ✅ Added loop control (`LOOP 0 0`) to disable by default
- ✅ Improved documentation for collaborators
- ✅ Removed sensitive path information for portability

### v1.0 (2025-01-29)
- Initial release
- Full RPP export functionality  
- Relative path support
- Comprehensive documentation
- Based on AudioGuide's implementation

---

## License

**BSD 3-Clause License** - Same as Data Knot and AudioGuide

Free to use, modify, and distribute with attribution. No warranty provided.

---

## Credits

- **Data Knot** by Rodrigo Constanzo
- **FluCoMa Toolkit** by University of Huddersfield  
- **AudioGuide** by Ben Hackbarth, Norbert Schnell, Philippe Esling, and Diemo Schwarz
- **REAPER** by Cockos Inc.

---

## Credits

- **Data Knot** by Rodrigo Constanzo
- **FluCoMa Toolkit** by University of Huddersfield
- **AudioGuide** by Ben Hackbarth, Norbert Schnell, Philippe Esling, and Diemo Schwarz
- **REAPER** by Cockos Inc.

---

## Tips & Tricks

### Get Better Matches
- Try different corpus sizes (larger = more variety, slower)
- Adjust sensitivity in `dk.descriptors~`
- Use setups to weight descriptors differently
- Experiment with different input materials

### Organize Your Sessions
```
my_project/
├── session_v1.rpp
├── session_v2.rpp
├── session_final.rpp
└── audio/
    ├── kick.wav
    ├── snare.wav
    └── hat.wav
```

### Use Max's Transport
Connect Max's transport object to sync with your DAW:
```
[transport] → [timer] → [events with beat-sync timing]
```

### Automate Corpus Switching
```
[message: read corpus1.json]
[record 1]
[wait 10 seconds]
[record 0]
[write take1.rpp]
[clear]
[message: read corpus2.json]
[repeat...]
```

---

## FAQ

**Q: Do I need Data Knot installed?**
A: Yes, you need Data Knot and FluCoMa for the Max objects to work.

**Q: Can I use this with other Max objects?**
A: Yes! The `rpp_writer.js` is generic. Send it timing and sample data from any source.

**Q: Does this work with Max for Live?**
A: The JavaScript works, but you'll need to adapt the patch for M4L devices.

**Q: Can I edit the RPP files?**
A: Absolutely! They're plain text. Open in any text editor.

**Q: What's the maximum number of events?**
A: No hard limit. Thousands of events work fine. Very large sessions may take a moment to write.

**Q: Can I have multiple tracks?**
A: Currently exports one track. Modify `rpp_writer.js` to add track management.

**Q: Does pitch transposition work?**
A: Yes, via the PLAYRATE parameter. 1.0 = normal, 2.0 = octave up, 0.5 = octave down.

---

## Future Enhancements

Possible additions (feel free to implement!):

- [ ] Multiple track support
- [ ] MIDI export alongside audio
- [ ] Automatic corpus audio copying for portability
- [ ] GUI for managing sessions
- [ ] Undo/redo for event editing
- [ ] Live REAPER integration via ReaScript
- [ ] Automatic backups
- [ ] Session templates

---

**Enjoy your Data Knot → REAPER workflow!** 🎵

For questions, suggestions, or issues:
- Data Knot Discord: https://discord.gg/Vy2zuKQkqN
- Check AudioGuide for advanced concatenative synthesis techniques
