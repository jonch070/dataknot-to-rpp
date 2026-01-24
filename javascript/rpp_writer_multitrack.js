/**
 * rpp_writer_multitrack.js
 * MULTI-TRACK VERSION - Each event gets its own REAPER track
 * Exports Data Knot corpus matching events to REAPER RPP project files
 * Based on AudioGuide's reaper.py by Ben Hackbarth
 *
 * Usage:
 * - Send "record 1" to start recording events
 * - Send "record 0" to stop recording
 * - Send "event <data>" to add an event
 * - Send "write <filepath>" to export RPP file (one track per event)
 * - Send "clear" to reset all events
 */

autowatch = 1;

// Storage for recorded events
var events = [];
var isRecording = false;
var startTime = 0;
var corpusBuffer = "";
var corpusPath = "";
var cumulativeTime = 0.0;  // Track total elapsed time

// Default RPP header
var rppHeader = 'REAPER_PROJECT 0.1 "6.11/x64" 1591355987';

// Inlet/outlet setup
inlets = 1;
outlets = 2; // outlet 0: status messages, outlet 1: bang when done

function msg_int(v) {
    post("rpp_writer_multitrack: received int " + v + "\n");
}

function msg_float(v) {
    post("rpp_writer_multitrack: received float " + v + "\n");
}

/**
 * Handle bang messages (ignored but prevents error)
 */
function bang() {
    post("rpp_writer_multitrack: bang received (ignored)\n");
}

/**
 * Direct handler for dk.corpusmatch output
 * This takes raw output from dk.corpusmatch and records it with timing from internal clock
 * Usage: corpusmatch <sample_index> <buffer_name> [volume]
 */
var lastMatchTime = 0;
function match() {
    if (!isRecording) {
        post("rpp_writer_multitrack: Not recording. Send 'record 1' first.\n");
        return;
    }

    var a = arrayfromargs(arguments);

    // Debug: show what we received
    post("rpp_writer_multitrack: match received " + a.length + " args: " + a.join(", ") + "\n");

    if (a.length < 1) {
        post("rpp_writer_multitrack: match requires at least sample_index\n");
        return;
    }

    var sampleNum = parseInt(a[0]);
    if (isNaN(sampleNum)) {
        post("rpp_writer_multitrack: ERROR - sample_index is not a number: " + a[0] + "\n");
        return;
    }

    var bufferName = a[1] ? a[1].toString() : "";
    var eventVolume = a[2] ? parseFloat(a[2]) : 1.0;  // Volume from Max, default to 1.0

    // Calculate time since recording started
    var currentTime = new Date().getTime();
    var timeSinceStart = (currentTime - startTime) / 1000.0;  // Convert to seconds

    // Construct filepath from sample number
    var paddedNum = ("0000" + sampleNum).slice(-4);
    var filename = "WuhanChina-" + paddedNum + ".wav";

    var basePath = corpusPath;
    if (!basePath) {
        post("rpp_writer_multitrack: WARNING - No corpus path set!\n");
        basePath = "CORPUS_PATH_NOT_SET/";
    }
    if (basePath.charAt(basePath.length - 1) !== "/") {
        basePath = basePath + "/";
    }
    var fullPath = basePath + filename;

    var evt = {
        time: timeSinceStart,
        sample_num: sampleNum,
        start: 0.0,
        length: 0.5,
        volume: eventVolume,
        playrate: 1.0,
        filepath: fullPath
    };

    events.push(evt);
    post("rpp_writer_multitrack: Event [" + events.length + "]: time=" + evt.time.toFixed(3) + "s, sample=" + sampleNum + ", vol=" + evt.volume.toFixed(2) + " -> " + filename + "\n");
    outlet(0, "event_added", events.length);
}

/**
 * Start/stop recording
 * Usage: record 1 (start) or record 0 (stop)
 */
function record(state) {
    if (state === 1) {
        isRecording = true;
        startTime = new Date().getTime();
        cumulativeTime = 0.0;  // Reset cumulative time
        post("rpp_writer_multitrack: Recording started\n");
        outlet(0, "recording", 1);
    } else {
        isRecording = false;
        post("rpp_writer_multitrack: Recording stopped. Total events: " + events.length + "\n");
        outlet(0, "recording", 0);
    }
}

/**
 * Add an event
 * Usage: event <time> <sample_num> <start> <length> <volume> <playrate> <filepath>
 */
function event() {
    if (!isRecording) {
        post("rpp_writer_multitrack: Not recording. Send 'record 1' first.\n");
        return;
    }

    var a = arrayfromargs(arguments);

    if (a.length < 7) {
        post("rpp_writer_multitrack: event requires 7 arguments: time sample_num start length volume playrate filepath\n");
        return;
    }

    var evt = {
        time: parseFloat(a[0]),
        sample_num: parseInt(a[1]),
        start: parseFloat(a[2]),
        length: parseFloat(a[3]),
        volume: parseFloat(a[4]),
        playrate: parseFloat(a[5]),
        filepath: a[6].toString()
    };

    events.push(evt);
    post("rpp_writer_multitrack: Event recorded [" + events.length + "]: time=" + evt.time.toFixed(3) + "s, sample=" + evt.sample_num + "\n");
}

/**
 * Simplified event recording for direct Data Knot output
 * Usage: addevent <time_ms> <sample_index> <buffer_name>
 */
function addevent() {
    if (!isRecording) {
        post("rpp_writer_multitrack: Not recording. Send 'record 1' first.\n");
        return;
    }

    var a = arrayfromargs(arguments);

    // Timer gives us interval since last event in milliseconds
    // We need to accumulate to get absolute timeline position
    var intervalInSeconds = parseFloat(a[0]) / 1000.0;
    cumulativeTime += intervalInSeconds;

    var sampleNum = parseInt(a[1]) || 0;
    var bufferName = a[2] ? a[2].toString() : "";

    // Construct filepath from sample number
    // Default pattern: WuhanChina-0000.wav through WuhanChina-0127.wav (corpus_china.json)
    // Users should set corpuspath before recording to match their corpus location (updated)
    var paddedNum = ("0000" + sampleNum).slice(-4);  // Pad to 4 digits, samples are 1-indexed
    var filename = "WuhanChina-" + paddedNum + ".wav";

    // Use user-specified corpusPath, or warn if not set
    var basePath = corpusPath;
    if (!basePath) {
        post("rpp_writer_multitrack: WARNING - No corpus path set! Use 'corpuspath /path/to/corpus/' before recording.\n");
        basePath = "CORPUS_PATH_NOT_SET/";
    }
    // Ensure basePath ends with a slash to avoid filename concatenation issues
    if (basePath.charAt(basePath.length - 1) !== "/") {
        basePath = basePath + "/";
    }
    var fullPath = basePath + filename;

    var evt = {
        time: cumulativeTime,  // Absolute position on timeline
        sample_num: sampleNum,
        start: 0.0,           // We don't have SOFFS data from dk.corpusmatch
        length: 2.0,           // 2 seconds - user can extend or disable loop source
        volume: 1.0,          // Default volume
        playrate: 1.0,        // Default playback rate
        filepath: fullPath    // Constructed full path
    };

    events.push(evt);
    post("rpp_writer_multitrack: Event recorded [" + events.length + "]: time=" + evt.time.toFixed(3) + "s (+" + intervalInSeconds.toFixed(3) + "s), sample=" + evt.sample_num + "\n");
    outlet(0, "event_added", events.length);
}

/**
 * Set the corpus buffer name for referencing
 */
function corpusbuffer(bufname) {
    corpusBuffer = bufname.toString();
    post("rpp_writer_multitrack: Corpus buffer set to: " + corpusBuffer + "\n");
}

/**
 * Set the corpus file path
 */
function corpuspath(path) {
    corpusPath = path.toString();
    post("rpp_writer_multitrack: Corpus path set to: " + corpusPath + "\n");
}

/**
 * Clear all recorded events
 */
function clear() {
    events = [];
    isRecording = false;
    cumulativeTime = 0.0;
    post("rpp_writer_multitrack: Cleared all events\n");
    outlet(0, "cleared");
}

/**
 * Add a test event (bypasses recording check)
 * Usage: testevent <time> <sample_num> <start> <length> <volume> <playrate> <filepath>
 */
function testevent() {
    var a = arrayfromargs(arguments);

    if (a.length < 7) {
        post("rpp_writer_multitrack: testevent requires 7 arguments: time sample_num start length volume playrate filepath\n");
        return;
    }

    var evt = {
        time: parseFloat(a[0]),
        sample_num: parseInt(a[1]),
        start: parseFloat(a[2]),
        length: parseFloat(a[3]),
        volume: parseFloat(a[4]),
        playrate: parseFloat(a[5]),
        filepath: a[6].toString()
    };

    events.push(evt);
    post("rpp_writer_multitrack: TEST event added [" + events.length + "]: time=" + evt.time.toFixed(3) + "s, sample=" + evt.sample_num + "\n");
    outlet(0, "event_added", events.length);
}

/**
 * Write RPP file - MULTI-TRACK VERSION
 * Each event gets its own track
 * Usage: write <filepath>
 */
function write(filepath) {
    if (events.length === 0) {
        post("rpp_writer_multitrack: No events to write!\n");
        outlet(0, "error", "no_events");
        return;
    }

    var path = filepath.toString();

    // Make sure it has .rpp extension
    if (path.indexOf(".rpp") === -1) {
        path = path + ".rpp";
    }

    post("rpp_writer_multitrack: Writing " + events.length + " events to " + path + " (MULTI-TRACK MODE)\n");

    try {
        var f = new File(path, "write", "TEXT");

        if (!f.isopen) {
            post("rpp_writer_multitrack: ERROR - Could not open file for writing: " + path + "\n");
            post("rpp_writer_multitrack: Try using a simpler path like 'export.rpp' or check Max file permissions\n");
            outlet(0, "error", "file_open_failed");
            return;
        }

        // Write header
        f.writestring("<" + rppHeader + "\n");

        // Write one track per event
        for (var i = 0; i < events.length; i++) {
            var e = events[i];

            f.writestring("  <TRACK\n");
            f.writestring('   NAME "Event ' + (i + 1) + ' - Sample ' + e.sample_num + '"\n');

            // Write single item for this track
            f.writestring("     <ITEM\n");
            f.writestring("      POSITION  " + e.time.toFixed(6) + "\n");
            f.writestring("      NAME sample_" + e.sample_num + "\n");
            f.writestring("      LENGTH " + e.length.toFixed(6) + "\n");
            f.writestring("      SOFFS " + e.start.toFixed(6) + "\n");
            f.writestring("      VOLPAN " + e.volume.toFixed(6) + " 0.0 1.0 -1.0\n");
            f.writestring("      FADEIN 1 0.000100 0.0\n");
            f.writestring("      FADEOUT 1 0.000100 0.0\n");
            f.writestring("      PLAYRATE " + e.playrate.toFixed(6) + " 0 0 -1\n");
            f.writestring("      LOOP 0 0\n");  // Disable looping by default
            f.writestring("      <SOURCE WAVE\n");
            f.writestring('        FILE "' + e.filepath + '"\n');
            f.writestring("      >\n");
            f.writestring("     >\n");

            // Close track
            f.writestring("  >\n");
        }

        // Close project
        f.writestring(">\n");

        f.close();

        post("rpp_writer_multitrack: Successfully wrote " + events.length + " events on " + events.length + " tracks to " + path + "\n");
        outlet(0, "write_complete", path);
        outlet(1, "bang");

    } catch(e) {
        post("rpp_writer_multitrack: ERROR writing file: " + e + "\n");
        outlet(0, "error", e.toString());
    }
}

/**
 * Get status info
 */
function getstatus() {
    outlet(0, "events", events.length);
    outlet(0, "recording", isRecording ? 1 : 0);
}

/**
 * Print current events for debugging
 */
function dump() {
    post("rpp_writer_multitrack: === Event Dump ===\n");
    post("rpp_writer_multitrack: Total events: " + events.length + "\n");
    post("rpp_writer_multitrack: Recording: " + (isRecording ? "YES" : "NO") + "\n");
    post("rpp_writer_multitrack: MODE: MULTI-TRACK (one track per event)\n");

    for (var i = 0; i < events.length; i++) {
        var e = events[i];
        post("  [" + i + "] time=" + e.time.toFixed(3) + "s sample=" + e.sample_num +
             " len=" + e.length.toFixed(3) + "s vol=" + e.volume.toFixed(2) +
             " rate=" + e.playrate.toFixed(2) + "\n");
    }
}

post("rpp_writer_multitrack.js loaded (MULTI-TRACK MODE)\n");
