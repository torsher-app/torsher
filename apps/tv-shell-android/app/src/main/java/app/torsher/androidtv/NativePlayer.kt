package app.torsher.androidtv

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.Gravity
import android.view.SurfaceView
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.widget.FrameLayout
import androidx.annotation.OptIn
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.PlaybackParameters
import androidx.media3.common.Player
import androidx.media3.common.TrackSelectionOverride
import androidx.media3.common.Tracks
import androidx.media3.common.VideoSize
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DefaultDataSource
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.hls.HlsMediaSource
import java.util.concurrent.atomic.AtomicReference
import kotlin.math.abs
import kotlin.math.roundToInt

/**
 * Media3 ExoPlayer под прозрачной витриной. Витрина управляет им, как своим
 * `<video>`, и получает обратно снимки состояния с событиями HTML-видео:
 * OSD, дорожки, субтитры и прогресс остаются в вебе.
 */
@OptIn(UnstableApi::class)
class NativePlayer(
    private val context: Context,
    /** Поверхность под WebView; оболочка показывает её, пока плеер активен */
    val surface: SurfaceView,
    private val send: (String) -> Unit,
    private val onActiveChanged: (Boolean) -> Unit,
) {
    private var player: ExoPlayer? = null
    private val state = PlayerState()
    private val ticker = Handler(Looper.getMainLooper())

    // Метаданные отдаются один раз на поток, как loadedmetadata у <video>
    private var metadataSent = false
    private var pendingSeek: PendingSeek? = null
    private var queuedSeek: PlayerCommand.Seek? = null
    private var media = MediaLoad(null)
    private var sourceId: String? = null
    private var foreground = true

    private val tick = object : Runnable {
        override fun run() {
            if (player?.isPlaying == true) state.events += "timeupdate"
            publish()
            ticker.postDelayed(this, TICK_MS)
        }
    }

    fun handle(command: PlayerCommand) {
        when (command) {
            is PlayerCommand.Load -> load(command)
            PlayerCommand.Play -> play()
            PlayerCommand.Pause -> pause()
            is PlayerCommand.Seek -> seek(command)
            is PlayerCommand.Rate -> rate(command.rate)
            is PlayerCommand.Audio -> selectAudio(command.index)
            PlayerCommand.Stop -> release()
        }
    }

    private fun load(command: PlayerCommand.Load) {
        val wasActive = player != null
        disposePlayer()
        metadataSent = false
        pendingSeek = null
        queuedSeek = null
        state.reset()
        sourceId = command.sourceId
        val clock = if (command.hls) NativeHlsClock() else null
        val current = MediaLoad(clock)
        media = current
        val exo = ExoPlayer.Builder(context).build()
        player = exo
        exo.setVideoSurfaceView(surface)
        exo.setVideoFrameMetadataListener { timestampUs, _, _, _ ->
            current.frame.set(NativeFrame(timestampUs / 1000, clock?.offsetSeconds()))
        }
        exo.addListener(Listener())
        if (!wasActive) onActiveChanged(true)
        ticker.post(tick)
        state.events += "emptied"
        val item = MediaItem.fromUri(command.url)
        if (clock == null) {
            exo.setMediaItem(item)
        } else {
            val source = HlsMediaSource.Factory(DefaultDataSource.Factory(context))
                .setExtractorFactory(clock)
                .createMediaSource(item)
            exo.setMediaSource(source)
        }
        exo.prepare()
        publish()
    }

    private fun play() {
        val exo = player ?: return
        if (!foreground) {
            state.events += "pause"
            publish()
            return
        }
        if (exo.playbackState == Player.STATE_ENDED) exo.seekTo(0)
        if (!exo.playWhenReady) {
            exo.playWhenReady = true
            state.paused = false
            state.events += "play"
            publish()
        }
    }

    private fun pause() {
        val exo = player ?: return
        if (exo.playWhenReady) {
            exo.playWhenReady = false
            state.paused = true
            state.events += "pause"
            publish()
        }
    }

    private fun seek(command: PlayerCommand.Seek) {
        val exo = player ?: return
        if (pendingSeek != null) {
            // Сначала получить кадр текущей перемотки, затем применить последнюю запрошенную цель.
            queuedSeek = command
            return
        }
        val request = PendingSeek(
            id = command.seekId,
            requestedMs = (command.time * 1000).toLong(),
            previousPositionMs = exo.currentPosition,
            previousFrame = media.frame.get(),
            startedAtMs = SystemClock.elapsedRealtime(),
        )
        pendingSeek = request
        state.seeking = true
        state.seekId = request.id
        state.ended = false
        state.events += "seeking"
        publish()
        exo.seekTo(request.requestedMs)
        exo.createMessage { _, _ ->
            if (player === exo && pendingSeek === request) {
                request.processed = true
                publish()
            }
        }.setLooper(Looper.getMainLooper()).send()
    }

    private fun rate(rate: Float) {
        val exo = player ?: return
        exo.playbackParameters = PlaybackParameters(rate)
        state.rate = rate
        state.events += "ratechange"
        publish()
    }

    /** Порядок аудиогрупп Media3 совпадает с порядком аудиодорожек файла */
    private fun selectAudio(index: Int) {
        val exo = player ?: return
        val group = exo.currentTracks.groups.filter { it.type == C.TRACK_TYPE_AUDIO }.getOrNull(index) ?: return
        exo.trackSelectionParameters = exo.trackSelectionParameters
            .buildUpon()
            .setOverrideForType(TrackSelectionOverride(group.mediaTrackGroup, 0))
            .build()
    }

    /** Освободить декодер: витрина ушла с плеера или его закрыли */
    fun release() {
        if (player == null) return
        disposePlayer()
        pendingSeek = null
        queuedSeek = null
        media = MediaLoad(null)
        state.reset()
        sourceId = null
        surface.layoutParams = FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT)
        onActiveChanged(false)
    }

    private fun disposePlayer() {
        val exo = player ?: return
        player = null
        ticker.removeCallbacks(tick)
        exo.release()
    }

    /**
     * Кадр вписывается в экран с сохранением пропорций, как `object-fit:
     * contain` у `<video>`: поверхность встаёт по центру, поля остаются чёрными.
     */
    private fun fit(size: VideoSize) {
        val parent = surface.parent as? View ?: return
        if (size.width == 0 || size.height == 0 || parent.width == 0 || parent.height == 0) return

        val (width, height) = containSize(
            size.width * size.pixelWidthHeightRatio,
            size.height.toFloat(),
            parent.width,
            parent.height,
        )
        surface.layoutParams = FrameLayout.LayoutParams(width, height, Gravity.CENTER)
    }

    /** Свернули приложение: видео встаёт на паузу, витрина узнаёт об этом событием */
    fun pauseForBackground() {
        foreground = false
        pause()
        if (player != null) publish()
    }

    fun resumeToForeground() {
        foreground = true
        if (player != null) publish()
    }

    private fun publish() {
        val exo = player
        if (exo != null) {
            refreshReadiness(exo)
            if (!state.seeking) state.time = exo.currentPosition / 1000.0
            state.frameTime = media.frame.get()?.positionMs?.div(1000.0)
            state.duration = exo.duration.takeIf { it != C.TIME_UNSET }?.div(1000.0)
            state.buffered = exo.bufferedPosition / 1000.0
        }
        val next = queuedSeek
        val now = SystemClock.elapsedRealtime()
        if (next != null && pendingSeek?.mayYieldToNewTarget(now) != false) {
            pendingSeek = null
            queuedSeek = null
            state.events.remove("seeked")
            state.events.remove("canplay")
            seek(next)
            return
        }
        send(state.snapshot(sourceId, exo?.isPlaying == true && !state.seeking, foreground))
        state.events.clear()
    }

    private fun refreshReadiness(exo: ExoPlayer) {
        val frame = media.frame.get()
        val clock = media.clock
        val hasVideo = exo.currentTracks.isTypeSelected(C.TRACK_TYPE_VIDEO)
        val hasBuffer = state.error == null && exo.playbackState == Player.STATE_READY && (
            exo.isPlaying
                || exo.bufferedPosition - exo.currentPosition >= 500L
                || (exo.duration != C.TIME_UNSET && exo.bufferedPosition >= exo.duration - 250L &&
                    exo.bufferedPosition > exo.currentPosition)
            )
        val request = pendingSeek
        if (request != null && request.processed) {
            if (exo.playbackState == Player.STATE_ENDED ||
                (hasBuffer && (!hasVideo || request.confirmedBy(frame, exo.currentPosition, exo.duration)) &&
                    (clock == null || !hasVideo || frame?.tsOffset != null))
            ) {
                pendingSeek = null
                state.seeking = false
                state.events += "seeked"
                if (clock != null) state.tsOffset = if (hasVideo) frame?.tsOffset else clock.offsetSeconds()
            }
        } else if (request == null && clock != null) {
            state.tsOffset = frame?.tsOffset ?: clock.offsetSeconds()
        }

        val lastReady = state.readyState
        state.readyState = when {
            !metadataSent -> HAVE_NOTHING
            !state.seeking && hasBuffer && (!hasVideo || frame != null) -> HAVE_ENOUGH_DATA
            else -> HAVE_CURRENT_DATA
        }
        if (lastReady < HAVE_ENOUGH_DATA && state.readyState == HAVE_ENOUGH_DATA) state.events += "canplay"
    }

    private inner class Listener : Player.Listener {
        override fun onPlaybackStateChanged(playbackState: Int) {
            val exo = player ?: return
            when (playbackState) {
                Player.STATE_READY -> {
                    if (exo.currentTracks.containsType(C.TRACK_TYPE_VIDEO) &&
                        !exo.currentTracks.isTypeSelected(C.TRACK_TYPE_VIDEO) && state.error == null
                    ) {
                        val code = PlaybackException.ERROR_CODE_DECODING_FORMAT_UNSUPPORTED
                        state.error = PlayerErrorState(mediaErrorCode(code), PlaybackException.getErrorCodeName(code))
                        state.events += "error"
                        exo.playWhenReady = false
                    }
                    if (!metadataSent) {
                        metadataSent = true
                        state.duration = exo.duration.takeIf { it != C.TIME_UNSET }?.div(1000.0)
                        state.events += listOf("durationchange", "loadedmetadata", "loadeddata")
                    }
                }
                Player.STATE_BUFFERING -> {
                    if (exo.playWhenReady) state.events += "waiting"
                }
                Player.STATE_ENDED -> {
                    // <video> в конце сначала встаёт на паузу, потом шлёт ended
                    exo.playWhenReady = false
                    state.paused = true
                    state.ended = true
                    state.events += listOf("pause", "ended")
                }
                Player.STATE_IDLE -> Unit
            }
            publish()
        }

        override fun onIsPlayingChanged(isPlaying: Boolean) {
            // Экран держим, пока кадры идут: пауза на час отдаёт его системе
            surface.keepScreenOn = isPlaying
            if (isPlaying) {
                state.ended = false
                state.events += "playing"
                publish()
            }
        }

        override fun onTracksChanged(tracks: Tracks) {
            state.audio = tracks.groups
                .filter { it.type == C.TRACK_TYPE_AUDIO }
                .map { group ->
                    val format = group.getTrackFormat(0)
                    AudioTrackState(format.language, format.label, group.isSelected)
                }
            publish()
        }

        override fun onVideoSizeChanged(videoSize: VideoSize) {
            fit(videoSize)
        }

        override fun onRenderedFirstFrame() {
            publish()
        }

        override fun onPlayerError(error: PlaybackException) {
            queuedSeek = null
            pendingSeek = null
            state.seeking = false
            state.error = PlayerErrorState(mediaErrorCode(error.errorCode), error.errorCodeName)
            state.events += "error"
            publish()
        }
    }

    private companion object {
        const val TICK_MS = 250L
    }
}

@OptIn(UnstableApi::class)
private class MediaLoad(val clock: NativeHlsClock?) {
    val frame = AtomicReference<NativeFrame?>()
}

internal data class NativeFrame(val positionMs: Long, val tsOffset: Double?)

internal class PendingSeek(
    val id: Int?,
    val requestedMs: Long,
    private val previousPositionMs: Long,
    private val previousFrame: NativeFrame?,
    private val startedAtMs: Long,
) {
    var processed = false

    // Недоступный первый фрагмент не держит последнюю цель до своего таймаута.
    fun mayYieldToNewTarget(nowMs: Long): Boolean = nowMs - startedAtMs >= 500L

    // Завершение seek подтверждает возможность продолжить; комната отдельно сверяет PTS кадра.
    fun confirmedBy(frame: NativeFrame?, reachedMs: Long, durationMs: Long): Boolean {
        if (frame == null) return false
        if (frame !== previousFrame) return true
        val targetMs = if (durationMs == C.TIME_UNSET) requestedMs else requestedMs.coerceAtMost(durationMs - 1)
        return reachedMs == previousPositionMs && abs(targetMs - reachedMs) <= 1
    }
}

/** Размер кадра, вписанного в контейнер без обрезки */
fun containSize(videoWidth: Float, videoHeight: Float, boxWidth: Int, boxHeight: Int): Pair<Int, Int> {
    val video = videoWidth / videoHeight
    val box = boxWidth.toFloat() / boxHeight
    return if (video > box) boxWidth to (boxWidth / video).roundToInt()
    else (boxHeight * video).roundToInt() to boxHeight
}
