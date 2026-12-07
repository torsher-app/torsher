package app.torsher.androidtv

import android.view.KeyEvent
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ShellBridgeTest {
    @Test
    fun parsesShowcaseMessages() {
        assertEquals(ShowcaseMessage.Ready, parseShowcaseMessage("""{"type":"ready"}"""))
        assertEquals(ShowcaseMessage.BackUnhandled, parseShowcaseMessage("""{"type":"back.unhandled"}"""))
        assertEquals(ShowcaseMessage.ChangeServer, parseShowcaseMessage("""{"type":"server.change"}"""))
        assertEquals(
            ShowcaseMessage.KeepScreenOn(true),
            parseShowcaseMessage("""{"type":"screen.keepOn","on":true}"""),
        )
    }

    @Test
    fun ignoresUnknownAndBrokenMessages() {
        assertNull(parseShowcaseMessage("""{"type":"player.fly"}"""))
        assertNull(parseShowcaseMessage("not json"))
    }

    @Test
    fun documentStartScriptDeclaresTheShell() {
        val script = documentStartScript("1.0.0", deviceProfileJson(setOf("video/avc"), setOf("audio/mp4a-latm")))

        assertTrue(script.startsWith("window.TorsherShell = Object.freeze({"))
        assertTrue(script.contains(""""platform":"android""""))
        assertTrue(script.contains(""""bridge":"torsherBridge""""))
        assertTrue(script.contains(""""watchTogether":true"""))
    }

    @Test
    fun keyEventCarriesTheShowcaseKeyCode() {
        val event = JSONObject(ShellEvent.key(166))

        assertEquals("key", event.getString("type"))
        assertEquals(166, event.getInt("keyCode"))
    }

    @Test
    fun mapsRemoteKeysToShowcaseCodes() {
        assertEquals(166, showcaseKeyCode(KeyEvent.KEYCODE_BACK))
        assertEquals(179, showcaseKeyCode(KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE))
        assertEquals(228, showcaseKeyCode(KeyEvent.KEYCODE_MEDIA_FAST_FORWARD))
        assertNull(showcaseKeyCode(KeyEvent.KEYCODE_DPAD_UP))
    }

    @Test
    fun profileListsCodecsByFfprobeNames() {
        val profile = deviceProfileJson(
            setOf("video/avc", "video/hevc"),
            setOf("audio/mp4a-latm", "audio/eac3", "audio/vnd.dts"),
        )

        assertEquals("[\"h264\",\"hevc\"]", profile.getJSONArray("video").toString())
        assertEquals("[\"aac\",\"eac3\",\"dts\"]", profile.getJSONArray("audio").toString())
        assertEquals("[\"aac\",\"eac3\",\"dts\"]", profile.getJSONArray("hlsAudio").toString())
        assertTrue(profile.getBoolean("hls"))
        assertTrue(profile.getBoolean("audioTracks"))
    }

    @Test
    fun parsesPlayerCommands() {
        assertEquals(
            ShowcaseMessage.Player(PlayerCommand.Load("http://tv/a.mkv")),
            parseShowcaseMessage("""{"type":"player.load","url":"http://tv/a.mkv"}"""),
        )
        assertEquals(
            ShowcaseMessage.Player(PlayerCommand.Load("http://tv/b.mkv", "12")),
            parseShowcaseMessage("""{"type":"player.load","url":"http://tv/b.mkv","sourceId":"12"}"""),
        )
        assertEquals(
            ShowcaseMessage.Player(PlayerCommand.Seek(42.5)),
            parseShowcaseMessage("""{"type":"player.seek","time":42.5}"""),
        )
        assertEquals(
            ShowcaseMessage.Player(PlayerCommand.Load("http://tv/index.m3u8", "13", hls = true)),
            parseShowcaseMessage("""{"type":"player.load","url":"http://tv/index.m3u8","sourceId":"13","hls":true}"""),
        )
        assertEquals(
            ShowcaseMessage.Player(PlayerCommand.Seek(42.5, 6)),
            parseShowcaseMessage("""{"type":"player.seek","time":42.5,"seekId":6}"""),
        )
        assertEquals(
            ShowcaseMessage.Player(PlayerCommand.Audio(1)),
            parseShowcaseMessage("""{"type":"player.audio","index":1}"""),
        )
        assertNull(parseShowcaseMessage("""{"type":"player.seek","time":-1}"""))
        assertNull(parseShowcaseMessage("""{"type":"player.load"}"""))
    }

    @Test
    fun snapshotExportsTheCompletedSeekAndTheClockOfItsFrame() {
        val state = PlayerState().apply {
            seekId = 9
            tsOffset = -9.5
        }

        val result = JSONObject(state.snapshot("media"))
        assertEquals("media", result.getString("sourceId"))
        assertEquals(9, result.getInt("seekId"))
        assertEquals(-9.5, result.getDouble("tsOffset"), 0.0)
        assertFalse(result.getBoolean("seeking"))
    }

    @Test
    fun seekNeedsAFreshFrameUnlessTheAlreadyRenderedPositionWasKept() {
        val first = NativeFrame(2_000, -.08)
        val next = PendingSeek(4, 68_100, 2_000, first, 100)
        assertFalse(next.confirmedBy(first, 68_100, 100_000))
        assertTrue(next.confirmedBy(NativeFrame(68_120, -.08), 68_100, 100_000))
        assertTrue(next.confirmedBy(NativeFrame(68_000, -8.0), 66_200, 100_000))
        assertFalse(next.mayYieldToNewTarget(599))
        assertTrue(next.mayYieldToNewTarget(600))

        val same = PendingSeek(5, 2_000, 2_000, first, 100)
        assertTrue(same.confirmedBy(first, 2_000, 100_000))
    }
}
